import { strict as assert } from "node:assert";
import { labExamples, parseProject } from "../src/circuits.js";
import { validate, createPart, exampleCode } from "../src/devices.js";
import { withWorker } from "./worker-harness.mjs";

const screen = createPart("tft", []);
const adc = createPart("adc", [screen]);
assert.equal(validate([screen, adc]), "");
assert.match(validate([screen, { ...adc, ce: 0 }]), /CE0/);
assert.match(validate([screen, { kind: "button", pin: screen.dc }]), /GPIO 25/);
assert.match(validate([{ ...screen, dc: screen.rst }]), /GPIO 24/);
assert.deepEqual(
  parseProject(JSON.stringify({ parts: [screen], code: "pass" })).parts,
  [screen],
);
await withWorker(
  async (test) => {
    const projects = labExamples.filter(
      (e) =>
        e.parts.some((p) => p.kind === "camera") &&
        e.name !== "PIR camera trap" &&
        e.name !== "Full workbench",
    );
    // One worker, one camera at a time. Run the actual examples on known pixels.
    const script = projects
      .map(({ name, code }) => {
        const limited = code.replaceAll("while True:", "for _ in range(2):");
        return (
          "print(" +
          JSON.stringify(name) +
          ")\nexec(" +
          JSON.stringify(limited) +
          ",{})"
        );
      })
      .join("\n");
    const parts = [
      { kind: "camera", model: "Camera Module 3" },
      { kind: "tft", ce: 0, dc: 25, rst: 24 },
      { kind: "led", pin: 17, color: "Blue" },
    ];
    const output = await test(
      "Camera projects",
      `import cv2
from codnivo_vision import FaceDetector,ObjectDetector,draw
c=cv2.VideoCapture(0)
ok,f=c.read()
c.release()
assert ok
faces=FaceDetector().detect(f)
objects=ObjectDetector().detect(f)
assert len(faces)==1 and faces[0].confidence>.8
assert objects and objects[0].label=="person"
print("Detections",objects[0], faces[0])
${script}
import spidev, RPi.GPIO as GPIO
spi=spidev.SpiDev(0,0)
GPIO.setmode(GPIO.BCM)
GPIO.setup(25, GPIO.OUT)
for cmd,data in [(42,[0,0,0,0]),(43,[0,0,0,0]),(44,[248,0])]:
    GPIO.output(25,0)
    spi.writebytes([cmd])
    GPIO.output(25,1)
    spi.writebytes(data)

`,
      parts,
    );
    assert.equal(output.displays.tft[0], 320 * 240 * 4);
    assert.deepEqual(output.displays.tft.slice(2), [255, 0, 0, 255]);
    assert.ok(output.displays.vision);
    const climate = labExamples.find((e) => e.name === "Climate display");
    await test(
      "TFT weather",
      climate.code.replace("while True:", "for _ in range(1):"),
      climate.parts,
    );
    await test(
      "QR decode",
      `import cv2
qr=cv2.QRCodeEncoder_create().encode("Codnivo")
qr=cv2.resize(qr,None,fx=8,fy=8,interpolation=cv2.INTER_NEAREST)
print(cv2.QRCodeDetector().detectAndDecode(qr)[0])
assert cv2.QRCodeDetector().detectAndDecode(qr)[0]=="Codnivo"`,
      [],
    );
    const monitor = [screen, createPart("camera", [screen]), adc];
    const preview = await test(
      "Generated TFT + camera + ADC",
      exampleCode(monitor).replace("while True:", "for _ in range(2):"),
      monitor,
    );
    assert.ok(preview.displays.tft && preview.displays.camera);
  },
  { cameraSource: "sample", port: 4297 },
);
