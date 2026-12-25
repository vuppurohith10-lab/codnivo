"""CSI frames from the browser camera or an animated test scene."""
import io
import os
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance

_camera = _parts.get("camera")
_sensors = {"Camera Module 2":"imx219","Camera Module 3":"imx708","HQ Camera":"imx477"}
_enabled=False


@lru_cache(maxsize=1)
def _landscape():
    image=Image.new("RGB",(960,540))
    d=ImageDraw.Draw(image)
    for y in range(540):
        k=min(1,y/340)
        d.line((0,y,960,y),fill=(int(45+200*k),int(132+89*k),int(224-29*k)))
    d.ellipse((683,72,785,174),fill="#fff5cc")
    for x,y in [(120,145),(460,80),(610,185),(825,124)]:
        for a,b,r in [(0,4,17),(25,-7,23),(57,1,19),(76,7,14)]:
            d.ellipse((x+a-r,y+b-r,x+a+r,y+19),fill="#fff4e5")
    for x,y,w in [(103,138,265),(283,211,213),(456,112,277),(645,192,227),(908,127,290)]:
        d.polygon([(x-w,369),(x,y),(x+w,369)],fill="#4870a6")
        d.polygon([(x,y),(x+w,369),(x-56,369)],fill="#789fc2")
        d.polygon([(x-w*.31,y+(369-y)*.31),(x,y),(x+w*.31,y+(369-y)*.31),
                   (x+19,y+37),(x-2,y+56),(x-24,y+35)],fill="#f3f5ff")
    d.rectangle((0,336,960,540),fill="#228ca6")
    for i in range(200):
        x,y=i*163%960,340+i*49%197
        d.line((x,y,x+(i%5+1)*7,y),fill="#53b9be" if i%5 else "#90e2d6",width=2)
    for x,y in [(100,300),(756,323),(-95,388)]:
        d.ellipse((x-45,y,x+320,y+73),fill="#105760")
        for j in range(37):
            a=x+j*8
            h=26+(j*17%60)
            d.polygon([(a-18,y+36),(a,y-h),(a+16,y+36)],fill="#136268" if j%2 else "#184760")
    return image


def _system_frame(w,h):
    if sim_io.camera_async() and not can_run_sync():
        raise RuntimeError("System camera needs cross-origin isolation or WebAssembly JSPI.")
    result = sim_io.camera_read(w, h, max(1, min(3, _sample("camera",1))))
    if sim_io.camera_async():
        result = run_sync(result)
    if getattr(result, "error", None):
        raise RuntimeError(result.error)
    frame = Image.frombytes("RGBA", (w,h), bytes(result.pixels.to_py())).convert("RGB")
    brightness = _sample("camera") / 100
    if brightness != 1:
        frame = ImageEnhance.Brightness(frame).enhance(brightness)
    return frame


@lru_cache(maxsize=1)
def _photo():
    return Image.open("/models/sample.png").convert("RGB")


def _scene(w,h,model):
    if _sample_photo:
        from PIL import ImageOps
        photo = _photo()
        half = 256 / max(1,_sample("camera",1))
        photo = photo.crop((256-half,256-half,256+half,256+half))
        photo = ImageOps.pad(photo,(w,h),color=(19,25,35))
        return ImageEnhance.Brightness(photo).enhance(_sample("camera")/100)
    frame=_landscape().copy()
    draw=ImageDraw.Draw(frame)
    t=time.monotonic()
    x=round(300+167*math.sin(t*.44))
    y=round(123+44*math.sin(t*.65))
    draw.line((x-17,y+55,x-8,y+81,x+8,y+81,x+17,y+55),fill="#402c2a",width=3)
    for r,c in [(56,"#bf323c"),(40,"#ffd788"),(23,"#f45832"),(9,"#ff9746")]:
        draw.ellipse((x-r,y-56,x+r,y+61),fill=c)
    draw.rectangle((x-10,y+80,x+10,y+94),fill="#8e4828")
    crop={"imx219":24,"imx708":0,"imx477":58}[model]
    zoom=max(1,_sample("camera",1))
    tw=(960-2*crop)/zoom
    th=tw*h/w
    if th>540/zoom:th=540/zoom;tw=th*w/h
    tw,th=max(2,tw),max(2,th)
    frame=frame.crop((480-tw/2,270-th/2,480+tw/2,270+th/2))
    brightness=_sample("camera")/100
    if brightness!=1:frame=ImageEnhance.Brightness(frame).enhance(brightness)
    return frame.resize((w,h),Image.Resampling.BILINEAR)


def _preview(image):
    preview=image.copy()
    preview.thumbnail((640,480))
    output=io.BytesIO()
    preview.convert('RGB').save(output,format="JPEG",quality=85)
    sim_io.display("camera",output.getvalue())


def _save_file(image,path,format=None):
    ext=os.path.splitext(str(path))[1].lower()
    fmt=(format or ("png" if ext==".png" else "jpeg")).lower()
    if fmt=="jpg":fmt="jpeg"
    if fmt not in ("jpeg","png"):
        raise ValueError("Camera captures support PNG or JPEG")
    b=io.BytesIO()
    image.save(b,format=fmt.upper())
    data=b.getvalue()
    if hasattr(path,"write"):path.write(data)
    else:
        with open(path,"wb") as fp:fp.write(data)
        sim_io.file(os.path.basename(str(path)),"image/"+fmt,data)
    _trace("CSI","CAM0","SAVE",f"{fmt.upper()} · {len(data)} bytes")


class Picamera2:
    def __init__(self,camera_num=0,**kwargs):
        if not _camera or camera_num!=0:
            raise RuntimeError("Attach a camera to CSI in Build circuit.")
        self.model=_sensors[_camera["model"]]
        self.camera_properties={"Model":self.model}
        self.started=False
        self.configure(self.create_preview_configuration())

    @staticmethod
    def global_camera_info():
        return [{"Model":_sensors[_camera["model"]],"Num":0}] if _camera else []

    def create_preview_configuration(self,main=None,**kwargs):
        return {"main":{"size":(640,360),"format":"RGB888",**(main or {})}}
    create_still_configuration=create_video_configuration=create_preview_configuration

    def configure(self,config):
        if self.started:raise RuntimeError("Stop the camera before reconfiguring it")
        if isinstance(config,str):config=self.create_preview_configuration()
        self.config=self.create_preview_configuration(config["main"])
        w,h=self.config["main"]["size"]
        if not (0<w<=1920 and 0<h<=1080):
            raise ValueError("Choose a size up to 1920 × 1080 for the Pi Camera")
        if self.config["main"]["format"] not in ("RGB888","BGR888","XRGB8888","XBGR8888"):
            raise ValueError("Use RGB888, BGR888, XRGB8888 or XBGR8888")
    def camera_configuration(self):return self.config
    def start(self,show_preview=False,**kwargs):
        global _enabled
        if self.started:return
        if _enabled:raise RuntimeError("Camera already in use")
        _enabled=self.started=True
        _trace("CSI","CAM0","START",self.model)
        try:
            self.capture_image()
        except BaseException:
            self.stop()
            raise
    def stop(self):
        global _enabled
        if self.started:
            _enabled=self.started=False
            if _system_camera:sim_io.camera_close()
            _trace("CSI","CAM0","STOP",self.model)
    close=stop
    def __enter__(self):return self
    def __exit__(self,*args):self.close()
    def start_preview(self,*args,**kwargs):
        if self.started:self.capture_image()
    def stop_preview(self):sim_io.display("camera",b"")
    def capture_metadata(self):
        return {"SensorTimestamp":time.monotonic_ns(),"ExposureTime":10000,"AnalogueGain":1.0}
    def capture_image(self,name="main",**kwargs):
        if not self.started:raise RuntimeError("Call camera.start() before capturing")
        size=self.config[name]["size"]
        frame=_system_frame(*size) if _system_camera else _scene(*size,self.model)
        if "cv2.imshow(" not in _source: _preview(frame)
        _trace("CSI","CAM0","FRAME",f"{size[0]} × {size[1]} · {self.model}")
        return frame
    def capture_array(self,name="main",**kwargs):
        pixels=np.array(self.capture_image(name))
        fmt=self.config[name]["format"]
        if fmt in ("RGB888","XRGB8888"):pixels=pixels[:,:,::-1].copy()
        if fmt.startswith("X"):
            pixels=np.dstack((pixels,np.full(pixels.shape[:2],255,dtype=np.uint8)))
        return pixels
    def capture_buffer(self,name="main"):return self.capture_array(name).reshape(-1)
    def capture_file(self,file_output,name="main",format=None,**kwargs):
        _save_file(self.capture_image(name),file_output,format)
        return self.capture_metadata()
    def switch_mode_and_capture_file(self,config,file_output,**kwargs):
        old=self.config
        self.stop()
        self.configure(config)
        self.start()
        try:return self.capture_file(file_output,**kwargs)
        finally:
            self.stop()
            self.configure(old)
            self.start()


class PiCamera(Picamera2):
    def _set_size(self,size):
        if self.started:self.stop()
        self.configure(self.create_preview_configuration(main={"size":size}))
    resolution=property(lambda self:self.config["main"]["size"],_set_size)
    def start_preview(self,*args,**kwargs):self.start()
    def capture(self,output,format=None,**kwargs):
        self.start()
        self.capture_file(output,format=format)


_module("picamera2",Picamera2=Picamera2,Preview=types.SimpleNamespace(QTGL=1,QT=2,NULL=0))
_module("picamera",PiCamera=PiCamera)

if "cv2" in _source or "codnivo_vision" in _source:
    import cv2
    class _Capture:
        def __init__(self,index=0,*args):
            self.cam=Picamera2(index)
            self.cam.start()
        def isOpened(self):return self.cam.started
        def read(self):return (True,self.cam.capture_array()) if self.isOpened() else (False,None)
        def release(self):self.cam.close()
    def _cvimage(frame):
        return Image.fromarray(frame if frame.ndim==2 else frame[:,:,:3][:,:,::-1]).convert("RGB")
    def _imwrite(path,frame,*args):
        _save_file(_cvimage(frame),path)
        return True
    cv2.VideoCapture=_Capture
    cv2.imshow=lambda name,frame:_preview(_cvimage(frame))
    cv2.imwrite=_imwrite
    cv2.waitKey=lambda delay=0:(_sleep(max(1,delay)/1000),-1)[1]
    cv2.destroyAllWindows=lambda:None
