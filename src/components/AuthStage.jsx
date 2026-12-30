import React from "react";
import { Cpu, CodeXml, Terminal, Layers, ArrowUpRight, GitBranch, Coffee } from "lucide-react";

const tracks = [
  [Terminal, "C17", "c"],
  [CodeXml, "Python 3", "python"],
  [Coffee, "Java 21", "java"],
  [GitBranch, "Git & GitHub", "git"],
  [Cpu, "Arduino Uno", "arduino"],
  [Cpu, "ESP32", "esp32"],
  [Cpu, "Pi Pico", "pico"],
  [Cpu, "STM32", "stm32"],
  [Layers, "Raspberry Pi 4", "rpi"],
  [Terminal, "OS & Linux", "os"],
];

export function AuthHeroShowcase() {
  return (
    <div className="authShowcase">
      <div className="labKicker"><Cpu aria-hidden="true" /> Interactive electronics lab</div>
      <h1>Write code.<br /><span>Build circuits.</span></h1>
      <p>Turn a few lines of code into a working 3D circuit. Start with a blinking LED or build your own sensor dashboard.</p>
    </div>
  );
}

export function Syllabi() {
  return (
    <div className="authTracks" role="group" aria-label="Course syllabi">
      {tracks.map(([Icon, label, slug]) => (
        <a key={slug} href={"/syllabus/" + slug} aria-label={label + " syllabus"}>
          <Icon aria-hidden="true" />{label}<ArrowUpRight aria-hidden="true" />
        </a>
      ))}
    </div>
  );
}
