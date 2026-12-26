import React from "react";
import {
  Cpu,
  CodeXml,
  Terminal,
  Layers,
  ShieldCheck,
  ArrowUpRight,
} from "lucide-react";

const tracks = [
  [Terminal, "C17", "c"],
  [CodeXml, "Python 3", "python"],
  [Cpu, "Arduino Uno", "arduino"],
  [Cpu, "ESP32", "esp32"],
  [Cpu, "Pi Pico", "pico"],
  [Layers, "Raspberry Pi 4", "rpi"],
];

export function AuthHeroShowcase() {
  return (
    <div className="authShowcase">
      <h1>
        Write code.
        <br />
        <span>Build circuits.</span>
      </h1>
      <p>
        Run C and Python, wire components in 3D and test your projects in the
        browser. Choose a track to see its syllabus.
      </p>
      <div className="authTracks" role="group" aria-label="Course syllabi">
        {tracks.map(([Icon, label, slug]) => (
          <a key={slug} href={"/syllabus/" + slug}>
            <Icon aria-hidden="true" />
            {label}
            <ArrowUpRight aria-hidden="true" />
          </a>
        ))}
      </div>
      <div className="authTrustRow">
        <ShieldCheck aria-hidden="true" /> Encrypted progress
        <span>Free guest access</span>
      </div>
    </div>
  );
}
