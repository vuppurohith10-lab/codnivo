import { strict as assert } from "node:assert";
import { catalog, createPart, exampleCode, validate } from "../src/devices.js";
import { withWorker } from "./worker-harness.mjs";

await withWorker(async (test, all) => {
  const verify = await test(
    "API check",
    `from smbus2 import SMBus, i2c_msg
import spidev, board, numpy, cv2, adafruit_bh1750
from gpiozero import MCP3008
from PIL import Image, ImageDraw
from picamera2 import Picamera2
import adafruit_ssd1306
assert board.I2C().scan() == [0x23,0x3c,0x76]
bus=SMBus(1)
assert bus.read_byte_data(0x76,0xd0)==0x60
try:
    bus.read_byte_data(0x77,0xd0)
    assert False
except OSError as e: assert e.errno==121
assert adafruit_bh1750.BH1750(board.I2C()).lux==480
assert MCP3008(0).raw_value==640
msg=i2c_msg.read(0x76,1)
bus.i2c_rdwr(i2c_msg.write(0x76,[0xd0]),msg)
assert list(msg)==[96]
lcd=adafruit_ssd1306.SSD1306_I2C(128,64,board.I2C())
im=Image.new('1',(128,64))
ImageDraw.Draw(im).rectangle((0,0,30,30),fill=1)
lcd.image(im)
lcd.show()
cam=Picamera2()
cam.start()
assert cam.capture_array().shape==(360,640,3)
cam.capture_file('test.jpg')
cam.stop()
assert Image.open('test.jpg').size==(640,360)
cap=cv2.VideoCapture(0)
ret,img=cap.read()
assert ret
gray=cv2.cvtColor(img,cv2.COLOR_BGR2GRAY)
assert cv2.countNonZero(cv2.Canny(gray,60,130))>100
cv2.imshow('result',gray)
cap.release()
print('Camera, Pillow, NumPy and OpenCV',cv2.__version__)`,
  );
  assert.ok(
    verify.photo > 1000 &&
      verify.displays.camera[0] > 1000 &&
      verify.displays.oled[1] === 255,
  );
  const maximum = [];
  for (const kind of [
    ...Object.keys(catalog).filter((k) => k !== "tft"),
    "led",
    "button",
    "led",
  ])
    maximum.push(createPart(kind, maximum));
  assert.equal(validate(maximum), "");
  const expanded = await test(
    "All 20 devices",
    exampleCode(maximum).replace("while True:", "for _ in range(3):"),
    maximum,
  );
  assert.ok(
    expanded.displays.lcd &&
      expanded.displays.matrix &&
      expanded.displays.oled &&
      expanded.photo,
  );
  await test(
    "CircuitPython SPI + motion",
    `import adafruit_mcp3xxx.mcp3008 as MCP
from adafruit_mcp3xxx.analog_in import AnalogIn
import board, busio, digitalio
import adafruit_mpu6050, smbus2
from gpiozero import AngularServo, DistanceSensor, Buzzer
spi = busio.SPI(board.SCK, MOSI=board.MOSI, MISO=board.MISO)
cs = digitalio.DigitalInOut(board.CE0)
adc = MCP.MCP3008(spi,cs)
chan = AnalogIn(adc, MCP.P0)
assert abs(chan.voltage - 3.3*640/1023)<0.001
assert 40900<chan.value<41100
assert abs(adafruit_mpu6050.MPU6050(board.I2C()).acceleration[2]-9.8)<0.01
assert smbus2.SMBus(1).read_byte_data(0x68,0x75)==104
servo=AngularServo(22)
servo.angle=45
assert servo.angle==45
assert DistanceSensor(echo=24, trigger=25).distance==0.42
sound=Buzzer(23)
sound.beep(.01,.01,n=2,background=False)
assert not sound.is_active`,
    maximum,
  );
  for (const model of ["Camera Module 2", "Camera Module 3", "HQ Camera"]) {
    const capture = await test(
      model,
      `from picamera2 import Picamera2
import cv2
with Picamera2() as cam:
    cam.configure(cam.create_still_configuration(main={"size":(320,240)}))
    cam.start()
    for i in range(30):
        img=cam.capture_array()
        assert img.shape==(240,320,3)
        cv2.imshow("edges",cv2.Canny(img,50,120))
    cam.capture_file("last.png")`,
      [{ kind: "camera", model }],
    );
    assert.ok(capture.photo > 500 && capture.displays.camera);
  }
  const load = await test(
    "Bus stress",
    `import spidev
import smbus
from gpiozero import LED
a=spidev.SpiDev(0,0)
b=spidev.SpiDev(0,1)
s=smbus.SMBus(1)
led=LED(17)
b.xfer2([12,1,11,7])
for i in range(25000):
    assert a.xfer2([1,128,0]) == [0,2,128]
    b.writebytes([1,i%256])
    assert s.read_byte_data(118,208)==96
    s.write_byte_data(118,244,i%256)
    led.toggle()
    print(i)
assert s.read_byte_data(118,244)==24999%256`,
    all.parts.filter((p) => p.kind !== "camera" && p.kind !== "oled"),
  );
  assert.equal(load.total, 100002);
  assert.ok(load.frames < 1000);
  const sample = await test(
    "Generated mixed project",
    all.code.replace("while True:", "for _ in range(2):"),
  );
  assert.ok(
    sample.displays.matrix && sample.displays.oled && sample.displays.camera,
  );
  await test(
    "Non-isolated JSPI fallback",
    `import time
from gpiozero import MCP3008
time.sleep(.1)
assert MCP3008().raw_value==640`,
    [{ kind: "adc", ce: 0 }],
    false,
  );
});
