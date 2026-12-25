"""Additional GPIO and display adapters for the workbench."""

def _connected_pin(kind, pin):
    n = _bcm(pin)
    if _parts.get(kind, {}).get("pin") != n:
        raise ValueError(f"Check {kind} wiring on GPIO {n} in Build circuit.")
    return n


class MotionSensor(_Device):
    def __init__(self, pin, **kwargs):
        super().__init__(_connected_pin("pir",pin))

    @property
    def motion_detected(self):
        return bool(_read(self._pin))

    value = is_active = motion_detected

    def _until(self, state, timeout):
        start = time.monotonic()
        while self.motion_detected != state:
            if timeout is not None and time.monotonic()-start >= timeout: return False
            _sleep(.02)
        return True

    def wait_for_motion(self, timeout=None): return self._until(True,timeout)
    def wait_for_no_motion(self, timeout=None): return self._until(False,timeout)


class DHT22:
    def __init__(self, pin, **kwargs):
        self.pin = _connected_pin("dht",pin)

    temperature = property(lambda self:_sample("dht",0))
    humidity = property(lambda self:_sample("dht",1))
    def exit(self): pass


class NeoPixel:
    def __init__(self, pin, n, *, brightness=1, auto_write=True, **kwargs):
        self.pin = _connected_pin("ring",pin)
        if n!=12: raise ValueError("This ring has 12 pixels")
        self._pixels = [(0,0,0)]*n
        self.auto_write = auto_write
        self.brightness = brightness

    @property
    def brightness(self): return self._brightness
    @brightness.setter
    def brightness(self,value):
        if not 0<=value<=1: raise ValueError("Brightness must be in 0–1")
        self._brightness = value
        if self.auto_write: self.show()

    def __len__(self): return len(self._pixels)
    def __getitem__(self,i): return self._pixels[i]

    def _color(self,v):
        if isinstance(v,int): return tuple(v.to_bytes(3,"big"))
        if len(v)!=3: raise ValueError("Use an RGB triple")
        return tuple(bytes(v))

    def __setitem__(self,i,v):
        self._pixels[i] = self._color(v)
        if self.auto_write: self.show()

    def fill(self,color):
        self._pixels[:] = [self._color(color)]*12
        if self.auto_write: self.show()

    def show(self):
        sim_io.display("ring",bytes(round(v*self.brightness) for rgb in self._pixels for v in rgb))

    def deinit(self):
        self.fill(0)
        self.show()


_zero.MotionSensor = MotionSensor
_module("adafruit_dht",DHT22=DHT22)
_module("neopixel",NeoPixel=NeoPixel,RGB="RGB",GRB="GRB")


class _Panel:
    """ILI9341 landscape address window with RGB565 SPI writes."""
    def __init__(self):
        from PIL import Image
        self.frame = Image.new("RGB",(320,240))
        self.x = (0,319)
        self.y = (0,239)
        self.command = None
        self.args = bytearray()
        self.offset = 0

    def send(self):
        sim_io.display("tft",self.frame.convert("RGBA").tobytes())

    def transfer(self, data):
        if not data: return
        if not _values.get(_parts["tft"]["dc"]):
            self.command = data[-1]
            self.args.clear()
            self.offset = 0
            if self.command == 0x01: self.__init__(); self.send()
            if self.command == 0x28: sim_io.display("tft",b"")
            if self.command == 0x29: self.send()
            return
        if self.command in (0x2A,0x2B):
            self.args.extend(data[:4-len(self.args)])
            if len(self.args) == 4:
                a,b = struct.unpack(">HH",self.args)
                if a>b or b>=(320 if self.command==0x2A else 240):
                    raise ValueError("Invalid TFT window. Use a 320 × 240 landscape frame.")
                if self.command==0x2A: self.x = (a,b)
                else: self.y = (a,b)
            return
        if self.command != 0x2C: return
        self.args.extend(data)
        width = self.x[1]-self.x[0]+1
        area = width*(self.y[1]-self.y[0]+1)
        for i in range(0,len(self.args)-1,2):
            v = self.args[i]*256+self.args[i+1]
            xy = (self.x[0]+self.offset%width,self.y[0]+self.offset//width)
            self.frame.putpixel(xy,_rgb565(v))
            self.offset=(self.offset+1)%area
        del self.args[:len(self.args)//2*2]
        self.send()


def _rgb565(n):
    return ((n>>11&31)*255//31,(n>>5&63)*255//63,(n&31)*255//31)


class ILI9341:
    width,height = 240,320
    def __init__(self,spi,*,cs,dc,rst=None,rotation=0,**kwargs):
        p = _parts.get("tft")
        if not p or cs.pin != 8-p["ce"] or dc.pin != p["dc"] or (rst and rst.pin != p["rst"]):
            raise ValueError("Match TFT chip select, DC and RST in Build circuit.")
        self.rotation = rotation
        self.ce = p["ce"]
        cs.switch_to_output(True)
        dc.switch_to_output(True)
        if rst: rst.switch_to_output(True)

    def image(self,img,rotation=None,**kwargs):
        from PIL import ImageOps
        turn = self.rotation if rotation is None else rotation
        if turn not in (0,90,180,270): raise ValueError("Use a right angle")
        img = img.convert("RGB")
        if img.height>img.width: img=img.rotate(-90,expand=True)
        if turn in (180,270): img=img.rotate(180)
        _panel.frame = ImageOps.pad(img,(320,240))
        _panel.send()
        _trace("SPI",f"CE{self.ce}","TFT","320 × 240 RGB")

    def fill(self,color=0):
        _panel.frame.paste(_rgb565(color),(0,0,320,240))
        _panel.send()
        _trace("SPI",f"CE{self.ce}","FILL",hex(color))


if "tft" in _parts:
    _panel = _Panel()
    _module("adafruit_rgb_display",ili9341=_module("adafruit_rgb_display.ili9341", ILI9341=ILI9341))
