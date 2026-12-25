"""Virtual bus endpoints in the same Python worker as main.py."""
import struct
import math
from functools import lru_cache

_parts = {p["kind"]: p for p in json.loads(_circuit)}
_i2c = {p["address"]: k for k,p in _parts.items() if "address" in p}
_spi = {p["ce"]: k for k,p in _parts.items() if "ce" in p}
_reserved = ({2, 3} if _i2c else set()) | ({10,11} if _spi else set())
_reserved |= {8-ce for ce in _spi}
if "adc" in _parts:
    _reserved.add(9)


def _module(name, **attrs):
    obj = types.ModuleType(name)
    vars(obj).update(attrs)
    sys.modules[name] = obj
    return obj


def _sample(kind, index=0):
    if sim_io.needs_poll():
        _wait(0)
    return sim_io.sample(kind, index)


def _trace(bus, target, action, detail):
    sim_io.trace(bus, target, action, str(detail))


def _check_addr(addr, kind=None):
    if addr not in _i2c or (kind and _i2c[addr] != kind):
        _trace("I²C", f"0x{addr:02X}", "NACK", "No matching device")
        raise OSError(121, f"No matching I2C device at 0x{addr:02X}. Check the circuit and address.")
    return _i2c[addr]


@lru_cache(maxsize=8)
def _weather_regs(temp, humidity, pressure):
    # Synthetic calibration with linear terms. Standard BME280 compensation
    # reconstructs the panel values from the 20/20/16-bit data registers.
    mem = bytearray(256)
    mem[0xD0] = 0x60
    struct.pack_into("<HhhHhhhhhhhh",mem,0x88,27504,26435,0,32768,*([0]*8))
    struct.pack_into("<h",mem,0xE1,1024)
    t = round((temp*5120/26435 + 27504/1024)*16384)
    p = round(1048576 - pressure*100*32768/6250)
    mem[0xF7:0xFF] = (p<<4).to_bytes(3,"big") + (t<<4).to_bytes(3,"big") + round(humidity*64).to_bytes(2,"big")
    return bytes(mem)


_regs = {}
_oled_mem = bytearray(1024)
_oled_pos = 0
_oled_window = [0,127,0,7]
_oled_on = True
_oled_inv = False


def _emit_oled():
    data = bytes(_oled_mem) if _oled_on else bytes(1024)
    if _oled_on and _oled_inv:
        data = bytes(255-n for n in data)
    sim_io.display("oled", data)


def _oled_write(reg, data):
    global _oled_pos, _oled_inv, _oled_on
    if reg & 0x40:
        x0,x1,y0,y1 = _oled_window
        w = x1-x0+1
        for byte in data:
            _oled_mem[(y0+_oled_pos//w)*128+x0+_oled_pos%w] = byte
            _oled_pos = (_oled_pos+1) % (w*(y1-y0+1))
    else:
        i = 0
        while i < len(data):
            b = data[i]
            if b in (0x21,0x22) and i+2<len(data):
                lo,hi = data[i+1:i+3]
                pos = 0 if b==0x21 else 2
                if not (0 <= lo <= hi <= (127 if pos==0 else 7)):
                    raise ValueError("Invalid OLED address window")
                _oled_window[pos:pos+2] = [lo,hi]
                _oled_pos = 0
                i += 2
            elif b in (0xAE,0xAF):
                _oled_on = b==0xAF
            elif b in (0xA6,0xA7):
                _oled_inv = b==0xA7
            elif 0xB0<=b<=0xB7:
                _oled_window[:] = [0,127,b-0xb0,b-0xb0]
                _oled_pos = 0
            elif b in (0x81,0xA8,0xD3,0xD5,0xD9,0xDA,0xDB,0x8D,0x20):
                i += 1
            i += 1
    _emit_oled()


class SMBus:
    def __init__(self, bus=None, force=False):
        self.bus = None
        self.pointer = {}
        if bus is not None:
            self.open(bus)

    def open(self, bus):
        if bus not in (1,"/dev/i2c-1"):
            raise OSError("Connect to I2C bus 1")
        self.bus = 1

    def close(self): self.bus = None
    def __enter__(self): return self
    def __exit__(self, *args): self.close()

    def _device(self, addr):
        if self.bus is None:
            raise OSError("I2C bus is closed")
        return _check_addr(addr)

    def read_i2c_block_data(self, addr, register, length, force=None):
        kind = self._device(addr)
        if not (0<=register<=255 and 0<=length<=256):
            raise ValueError("Invalid register or read length")
        if kind=="bme":
            mem = _weather_regs(*(_sample("bme",i) for i in range(3)))
            data = [_regs.get((addr,i%256), mem[i%256]) for i in range(register, register+length)]
        elif kind=="imu":
            mem=_motion_regs(addr)
            data=[_regs.get((addr,i%256),mem[i%256]) for i in range(register,register+length)]
        elif kind=="lux":
            raw = min(65535, round(_sample("lux")*1.2*(2 if register in (0x11,0x21) else 1)))
            data = list((raw.to_bytes(2,"big")*128)[:length])
        else:
            data = [0]*length
        _trace("I²C", f"0x{addr:02X}", "READ", f"0x{register:02X} → {bytes(data[:16]).hex(' ')}")
        return data

    def read_byte_data(self, addr, register, force=None):
        return self.read_i2c_block_data(addr, register, 1)[0]

    def read_word_data(self, addr, register, force=None):
        return int.from_bytes(self.read_i2c_block_data(addr,register,2),"little")

    def read_byte(self, addr, force=None):
        reg = self.pointer.get(addr,0)
        self.pointer[addr]=(reg+1)%256
        return self.read_byte_data(addr,reg)

    def write_byte(self, addr, value, force=None):
        self._device(addr)
        self.pointer[addr]=value
        _trace("I²C", f"0x{addr:02X}", "WRITE", f"0x{value:02X}")

    def write_i2c_block_data(self, addr, register, data, force=None):
        kind = self._device(addr)
        data = bytes(data)
        if kind=="oled":
            _oled_write(register,data)
        elif kind=="imu":
            for i,b in enumerate(data):
                if register+i in (0x6B,0x19,0x1A):_regs[addr,register+i]=b
        elif kind=="bme":
            if register==0xE0 and data==b'\xb6':
                _regs.clear()
            for i,b in enumerate(data):
                if register+i in (0xF2,0xF4,0xF5):
                    _regs[addr,register+i]=b
        _trace("I²C",f"0x{addr:02X}","WRITE",f"0x{register:02X} ← {data[:16].hex(' ')} ({len(data)} B)")

    def write_byte_data(self,addr,register,value,force=None):
        self.write_i2c_block_data(addr,register,[value])

    def write_word_data(self,addr,register,value,force=None):
        self.write_i2c_block_data(addr,register,value.to_bytes(2,"little"))

    def write_quick(self,addr,force=None):
        self._device(addr)
        _trace("I²C",f"0x{addr:02X}","ACK","Device present")

    def i2c_rdwr(self,*messages):
        for msg in messages:
            if msg.reading:
                pos=self.pointer.get(msg.addr,0)
                msg[:] = self.read_i2c_block_data(msg.addr,pos,len(msg))
                if _i2c[msg.addr] in ("bme","imu"):self.pointer[msg.addr]=(pos+len(msg))%256
            elif len(msg)>1:
                self.write_i2c_block_data(msg.addr,msg[0],msg[1:])
            elif msg:
                self.write_byte(msg.addr,msg[0])
            else:
                self.write_quick(msg.addr)


class i2c_msg(bytearray):
    def __init__(self,addr,data,reading=False):
        super().__init__(data)
        self.addr,self.reading=addr,reading

    @classmethod
    def read(cls,addr,n): return cls(addr,n,True)
    @classmethod
    def write(cls,addr,data): return cls(addr,data)


class I2C:
    def __init__(self,scl=3,sda=2,frequency=100000,**kwargs):
        if (scl,sda)!=(3,2):
            raise ValueError("I2C1 requires SCL 3 and SDA 2")
        self.bus = SMBus(1)
        self.locked = False

    def try_lock(self):
        if self.locked: return False
        self.locked=True
        return True
    def unlock(self): self.locked=False
    def deinit(self): self.bus.close()
    def scan(self):
        _trace("I²C","I2C1","SCAN",", ".join(hex(v) for v in sorted(_i2c)))
        return sorted(_i2c)
    def writeto(self,addr,buffer,*,start=0,end=None,**kwargs):
        self.bus.i2c_rdwr(i2c_msg.write(addr,buffer[start:end]))
    def readfrom_into(self,addr,buffer,*,start=0,end=None):
        msg=i2c_msg.read(addr,len(buffer[start:end]))
        self.bus.i2c_rdwr(msg)
        buffer[start:end]=msg
    def writeto_then_readfrom(self,addr,buffer_out,buffer_in,*,out_start=0,out_end=None,in_start=0,in_end=None,**kwargs):
        self.writeto(addr,buffer_out,start=out_start,end=out_end)
        self.readfrom_into(addr,buffer_in,start=in_start,end=in_end)


class BME280:
    def __init__(self,i2c,address=0x77):
        _check_addr(address,"bme")
        self.bus,self.address=i2c.bus,address
        self.sea_level_pressure=1013.25
    def _read_sensor(self,index):
        self.bus.read_i2c_block_data(self.address,0xF7,8)
        return _sample("bme",index)
    temperature=property(lambda self:self._read_sensor(0))
    humidity=relative_humidity=property(lambda self:self._read_sensor(1))
    pressure=property(lambda self:self._read_sensor(2))
    altitude=property(lambda self:44330*(1-(self.pressure/self.sea_level_pressure)**0.1903))


class BH1750:
    def __init__(self,i2c,address=0x23):
        _check_addr(address,"lux")
        self.bus,self.address=i2c.bus,address
    @property
    def lux(self):
        return int.from_bytes(self.bus.read_i2c_block_data(self.address,0x10,2),"big")/1.2


class OLED:
    def __init__(self,width,height,i2c,*,addr=0x3C,**kwargs):
        from PIL import Image, ImageDraw
        _check_addr(addr,"oled")
        if (width,height)!=(128,64):
            raise ValueError("The attached SSD1306 is 128 × 64")
        self.width,self.height,self.addr,self.bus=width,height,addr,i2c.bus
        self._image=Image.new("1",(128,64))
        self._draw=ImageDraw.Draw(self._image)

    def fill(self,c): self._draw.rectangle((0,0,127,63),fill=int(bool(c)))
    def pixel(self,x,y,c): self._draw.point((x,y),fill=int(bool(c)))
    def text(self,string,x,y,c=1,**kwargs):
        self._draw.text((x,y),str(string),fill=int(bool(c)))
    def line(self,x,y,x2,y2,c): self._draw.line((x,y,x2,y2),fill=int(bool(c)))
    def hline(self,x,y,w,c): self.line(x,y,x+w-1,y,c)
    def vline(self,x,y,h,c): self.line(x,y,x,y+h-1,c)
    def rect(self,x,y,w,h,c): self._draw.rectangle((x,y,x+w-1,y+h-1),outline=int(bool(c)))
    def fill_rect(self,x,y,w,h,c):
        if w>0 and h>0:self._draw.rectangle((x,y,x+w-1,y+h-1),fill=int(bool(c)))
    def image(self,img):
        if img.size!=(128,64):raise ValueError("Expected 128 × 64 image")
        self._image.paste(img.convert("1"))
    def invert(self,value): self.bus.write_byte_data(self.addr,0,0xA7 if value else 0xA6)
    def poweron(self): self.bus.write_byte_data(self.addr,0,0xAF)
    def poweroff(self): self.bus.write_byte_data(self.addr,0,0xAE)
    def show(self):
        pix=self._image.load()
        buf=bytes(sum(1<<b for b in range(8) if pix[x,y+b]) for y in range(0,64,8) for x in range(128))
        self.bus.write_i2c_block_data(self.addr,0x40,buf)


_module("smbus2",SMBus=SMBus,i2c_msg=i2c_msg)
_module("smbus",SMBus=SMBus)
_module("board",SCL=3,SDA=2,SCLK=11,MOSI=10,MISO=9,I2C=I2C,**{f"D{i}":i for i in range(28)})
_module("busio",I2C=I2C)
_module("adafruit_bme280",Adafruit_BME280_I2C=BME280,basic=_module("adafruit_bme280.basic",Adafruit_BME280_I2C=BME280))
_module("adafruit_bh1750",BH1750=BH1750)
_module("adafruit_ssd1306",SSD1306_I2C=OLED)

_matrix=bytearray(16)

class SpiDev:
    def __init__(self,bus=-1,device=-1):
        self.device=None
        self.mode=0
        self.max_speed_hz=500000
        self.bits_per_word=8
        if bus>=0:self.open(bus,device)

    def open(self,bus,device):
        if bus!=0 or device not in (0,1):
            raise OSError("SPI0 supports CE0 and CE1")
        self.device=device

    def open_path(self,path):
        self.open(*map(int,path.removeprefix("/dev/spidev").split('.')))
    def close(self): self.device=None
    def __enter__(self): return self
    def __exit__(self,*args): self.close()
    def xfer2(self,values,speed_hz=0,delay_usec=0,bits_per_word=0):
        kind=_spi.get(self.device)
        if kind is None:
            raise OSError("No SPI device connected to this chip select")
        if (bits_per_word or self.bits_per_word)!=8:
            raise ValueError("The SPI models use 8-bit words")
        data=bytes(values)
        reply=[0]*len(data)
        if kind=="adc" and len(data)>=3 and data[0]&1:
            ch=(data[1]>>4)&7
            v=int(_sample("adc",ch))
            if not data[1]&128:
                v=max(0,v-int(_sample("adc",ch^1)))
            reply[1],reply[2]=v>>8,v&255
        if kind=="tft": _panel.transfer(data)
        if kind=="matrix":
            for reg,val in zip(data[::2],data[1::2]):
                _matrix[reg&15]=val
            if _matrix[15]&1:
                display=bytes([255]*8+[15])
            else:
                rows=[_matrix[i+1] if i<=(_matrix[11]&7) and _matrix[12]&1 else 0 for i in range(8)]
                display=bytes(rows+[_matrix[10]&15])
            sim_io.display("matrix",display)
        _trace("SPI",f"CE{self.device}","XFER",data[:14].hex(" ")+" → "+bytes(reply[:14]).hex(" "))
        return reply

    xfer=xfer3=xfer2
    def writebytes(self,values):self.xfer2(values)
    writebytes2=writebytes
    def readbytes(self,n):return self.xfer2(bytes(n))


class MCP3008:
    def __init__(self,channel=0,differential=False,max_voltage=3.3,device=0,port=0,**kwargs):
        if channel not in range(8):raise ValueError("Select ADC channel 0–7")
        if _spi.get(device)!="adc":raise OSError("No MCP3008 on this chip select")
        self.spi=SpiDev(port,device)
        self.channel,self.differential,self.max_voltage=channel,differential,max_voltage
    @property
    def raw_value(self):
        _,hi,lo=self.spi.xfer2([1,(self.channel+(0 if self.differential else 8))<<4,0])
        return (hi&3)*256+lo
    value=property(lambda self:self.raw_value/1023)
    voltage=property(lambda self:self.value*self.max_voltage)
    def close(self):self.spi.close()


_module("spidev",SpiDev=SpiDev)
_zero.MCP3008=MCP3008
