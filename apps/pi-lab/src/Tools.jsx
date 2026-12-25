import React from "react";
import { ChevronRight, CheckCircle2 } from "lucide-react";
import { examples } from "./circuits";
import { catalog } from "./devices";
import { SymbolIcon } from "./Builder";

const demos = {
  led: "Traffic light",
  button: "Button input",
  bme: "Weather station",
  lux: "Light meter",
  oled: "Weather station",
  camera: "Live object detection",
  tft: "TFT camera monitor",
  pir: "Motion switch",
  relay: "Motion switch",
  dht: "Climate display",
  ring: "Pixel chase",
  matrix: "Matrix level meter",
  adc: "Matrix level meter",
  imu: "Motion tracker",
  lcd: "Motion tracker",
  servo: "Parking assist",
  ultrasonic: "Parking assist",
  buzzer: "Parking assist",
};
export function Libraries({ parts, load, Dialog, close }) {
  return (
    <Dialog title="Python libraries" extra="lib-dialog" close={close}>
      <p>
        GPIO, SPI and I²C use virtual hardware. Pi Camera defaults to your
        system camera. Select a component to open a wired example.
      </p>
      <div className="package-grid">
        {Object.entries(catalog).map(([kind, item]) => (
          <button
            key={kind}
            onClick={() => load(examples.find((e) => e.name === demos[kind]))}
          >
            <SymbolIcon kind={kind} />
            <span>
              {item.name}
              <small>{item.api}</small>
            </span>
            {parts.some((p) => p.kind === kind) && (
              <CheckCircle2 aria-label="Connected" />
            )}
            <ChevronRight />
          </button>
        ))}
      </div>
      <p>Bundled for local processing</p>
      <div className="wheel-list">
        <code>NumPy 2.4.6</code>
        <code>Pillow 12.2.0</code>
        <code>OpenCV 4.11.0</code>
        <code>NanoDet</code>
        <code>YuNet</code>
      </div>
    </Dialog>
  );
}

