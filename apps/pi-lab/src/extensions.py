"""Additional virtual components. All transfers use the same bus models."""
class Buzzer(LED):
    beep = LED.blink


class Servo(_Device):
    def __init__(self,pin,initial_value=0,*,min_pulse_width=.001,max_pulse_width=.002,frame_width=.02,**kwargs):
        super().__init__(pin)
        if not 0 < min_pulse_width < max_pulse_width < frame_width:
            raise ValueError("Invalid servo pulse widths")
        self.low,self.high,self.period=min_pulse_width,max_pulse_width,frame_width
        self.value=initial_value

    @property
    def value(self):
        duty=_values.get(self._pin,0)
        if not duty:return None
        return round(2*(duty*self.period-self.low)/(self.high-self.low)-1,8)

    @value.setter
    def value(self,v):
        if v is not None and not -1<=v<=1:
            raise ValueError("Servo value must be between -1 and 1")
        fraction=0 if v is None else (v+1)/2
        duty=0 if v is None else (self.low+fraction*(self.high-self.low))/self.period
        _publish(self._pin,"OUT",duty)

    def min(self):self.value=-1
    def mid(self):self.value=0
    def max(self):self.value=1
    def detach(self):self.value=None


class AngularServo(Servo):
    def __init__(self,pin,initial_angle=0,*,min_angle=-90,max_angle=90,**kwargs):
        if min_angle==max_angle:raise ValueError("Select distinct servo limits")
        self.min_angle,self.max_angle=min_angle,max_angle
        super().__init__(pin,None,**kwargs)
        self.angle=initial_angle

    @property
    def angle(self):
        if self.value is None:return None
        return round(self.min_angle+(self.value+1)*(self.max_angle-self.min_angle)/2,6)

    @angle.setter
    def angle(self,a):
        self.value=None if a is None else 2*(a-self.min_angle)/(self.max_angle-self.min_angle)-1


class DistanceSensor:
    def __init__(self,echo,trigger=None,*,max_distance=1,threshold_distance=.3,**kwargs):
        sensor=_parts.get("ultrasonic",{})
        if sensor.get("pin")!=_bcm(echo) or trigger is not None and sensor.get("trigger")!=_bcm(trigger):
            raise ValueError("Check the HC-SR04 trigger and echo pins in Build circuit")
        if max_distance<=0:raise ValueError("max_distance must be positive")
        self.max_distance=max_distance
        self.threshold_distance=threshold_distance
        self.trigger=sensor["trigger"]

    @property
    def distance(self):
        _publish(self.trigger,"OUT",1)
        result=min(self.max_distance,_sample("ultrasonic")/100)
        _publish(self.trigger,"OUT",0)
        return result
    value=property(lambda self:self.distance/self.max_distance)
    in_range=property(lambda self:self.distance<=self.threshold_distance)
    def close(self):_publish(self.trigger,"OUT",0)


_zero.Buzzer=Buzzer
_zero.Servo=Servo
_zero.AngularServo=AngularServo
_zero.DistanceSensor=DistanceSensor


def _motion_regs(addr):
    data=bytearray(256)
    data[0x75]=0x68
    raw=[max(-32768,min(32767,round(_sample("imu",i)*(16384 if i<3 else 131)))) for i in range(6)]
    struct.pack_into(">7h",data,0x3B,*raw[:3],-3920,*raw[3:])
    return data


class Motion:
    def __init__(self,address=0x68,bus=1):
        _check_addr(address,"imu")
        self.addr,self.bus=address,SMBus(bus)
        self.bus.write_byte_data(address,0x6b,0)
    def _read(self,reg,scale):
        data=bytes(self.bus.read_i2c_block_data(self.addr,reg,6))
        return {k:v/scale for k,v in zip("xyz",struct.unpack(">hhh",data))}
    def get_accel_data(self,g=False):return self._read(0x3b,16384 if g else 16384/9.80665)
    def get_gyro_data(self):return self._read(0x43,131)
    def get_temp(self):return 25.
    def get_all_data(self):return [self.get_accel_data(),self.get_gyro_data(),self.get_temp()]


class IMU(Motion):
    def __init__(self,i2c,address=0x68):
        super().__init__(address,i2c.bus.bus)
    acceleration=property(lambda self:tuple(self.get_accel_data().values()))
    gyro=property(lambda self:tuple(math.radians(v) for v in self.get_gyro_data().values()))
    temperature=property(lambda self:self.get_temp())


class CharLCD:
    def __init__(self,i2c_expander='PCF8574',address=0x27,port=1,cols=16,rows=2,**kwargs):
        _check_addr(address,"lcd")
        if (cols,rows)!=(16,2) or port!=1:raise ValueError("Attach the 16x2 display on bus 1")
        self.address=address
        self.clear()
    def _emit(self):
        sim_io.display("lcd",bytes(self.buf))
        _trace("I²C",f"0x{self.address:02X}","LCD",bytes(self.buf).decode("latin1"))
    def clear(self):
        self.buf=bytearray(b' '*32)
        self.home()
        self._emit()
    def home(self):self.cursor_pos=(0,0)
    def write_string(self,text):
        row,col=self.cursor_pos
        for ch in str(text):
            if ch=='\r':col=0
            elif ch=='\n':row,col=(row+1)%2,0
            else:
                if col>=16:row,col=(row+1)%2,0
                self.buf[row*16+col]=ord(ch) if 32<=ord(ch)<=255 else 63
                col+=1
        self.cursor_pos=(row,col)
        self._emit()
    def write(self,num):self.write_string(chr(num))
    def close(self,clear=False):
        if clear:self.clear()


_module("RPLCD",i2c=_module("RPLCD.i2c",CharLCD=CharLCD))
_module("mpu6050",mpu6050=Motion)
_module("adafruit_mpu6050",MPU6050=IMU)
def _environment(bus=None,address=0x76,*args,**kwargs):
    s=BME280(I2C(),address)
    return dict(temperature=s.temperature,pressure=s.pressure,humidity=s.humidity,altitude=s.altitude)
_module("bme280",read_all=_environment,sample=lambda *a,**kw:types.SimpleNamespace(**_environment(*a,**kw)),
        load_calibration_params=lambda bus,address:None)


class DigitalInOut:
    def __init__(self,pin):
        self.pin=_bcm(pin)
        self._value=True
        self.direction="input"
        self.pull=None
    def switch_to_output(self,value=False,**kwargs):
        self.direction="output"
        self.value=value
    def switch_to_input(self,pull=None):
        self.direction="input"
        self.pull=pull
        _pulls[self.pin]=pull=="up"
    @property
    def value(self):
        if self.direction=="input" and self.pin not in _reserved:return bool(_read(self.pin))
        return self._value
    @value.setter
    def value(self,v):
        self._value=bool(v)
        if self.pin in (7,8) and 8-self.pin in _spi:
            _cs_pins[self.pin]=not self._value
        else:_publish(self.pin,"OUT",int(bool(v)))
    def deinit(self):_cs_pins.pop(self.pin,None)
    def __enter__(self):return self
    def __exit__(self,*args):self.deinit()


_cs_pins={}
class SPI:
    def __init__(self,clock=11,MOSI=10,MISO=9,**kwargs):
        if clock!=11 or MOSI not in (None,10) or MISO not in (None,9):raise ValueError("Use SPI0 pins")
        self.locked=False
        self.frequency=100000
    def try_lock(self):
        if self.locked:return False
        self.locked=True
        return True
    def unlock(self):self.locked=False
    def configure(self,*,baudrate=100000,polarity=0,phase=0,bits=8):
        if bits!=8:raise ValueError("Use 8-bit SPI")
        self.frequency=baudrate
    def _transfer(self,data):
        chosen=[8-pin for pin,on in _cs_pins.items() if on]
        if len(chosen)!=1:raise RuntimeError("Drive exactly one connected chip select low")
        return bytes(SpiDev(0,chosen[0]).xfer2(data))
    def write(self,buf,*,start=0,end=None):self._transfer(buf[start:end])
    def readinto(self,buf,*,start=0,end=None,write_value=0):
        buf[start:end]=self._transfer(bytes([write_value])*len(buf[start:end]))
    def write_readinto(self,buffer_out,buffer_in,*,out_start=0,out_end=None,in_start=0,in_end=None):
        data=buffer_out[out_start:out_end]
        if len(data)!=len(buffer_in[in_start:in_end]):raise ValueError("SPI buffer lengths differ")
        buffer_in[in_start:in_end]=self._transfer(data)
    def deinit(self):self.unlock()


class AdafruitADC:
    def __init__(self,spi_bus,cs,ref_voltage=3.3,baudrate=100000):
        if cs.pin not in (7,8) or _spi.get(8-cs.pin)!="adc":raise OSError("MCP3008 chip select mismatch")
        self.spi,self.cs,self.reference_voltage=spi_bus,cs,ref_voltage
        self.cs.switch_to_output(True)
    def read(self,pin,is_differential=False):
        if pin not in range(8):raise ValueError("Select ADC input 0–7")
        buf=bytearray(3)
        self.cs.value=False
        try:self.spi.write_readinto(bytes([1,(pin+(0 if is_differential else 8))<<4,0]),buf)
        finally:self.cs.value=True
        return (buf[1]&3)*256+buf[2]


class AnalogIn:
    def __init__(self,mcp,positive_pin,negative_pin=None):
        if negative_pin is not None and negative_pin!=positive_pin^1:raise ValueError("Use an adjacent differential pair")
        self.converter,self.pin,self.diff=mcp,positive_pin,negative_pin is not None
    value=property(lambda self:round(self.converter.read(self.pin,self.diff)*65535/1023))
    voltage=property(lambda self:self.value*self.converter.reference_voltage/65535)


sys.modules['board'].SPI=sys.modules['busio'].SPI=SPI
sys.modules['board'].SCK=11
sys.modules['board'].CE0=8
sys.modules['board'].CE1=7
_module("digitalio",DigitalInOut=DigitalInOut,Direction=types.SimpleNamespace(OUTPUT="output",INPUT="input"),
        Pull=types.SimpleNamespace(UP="up",DOWN="down"))
_module("adafruit_mcp3xxx",mcp3008=_module("adafruit_mcp3xxx.mcp3008",MCP3008=AdafruitADC,**{f"P{i}":i for i in range(8)}),
        analog_in=_module("adafruit_mcp3xxx.analog_in",AnalogIn=AnalogIn))
