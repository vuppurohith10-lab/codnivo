import React, { useEffect, useState } from "react";
import { Play, RotateCcw, Cpu, Terminal } from "lucide-react";
import { createStm32State, simulateStm32Step } from "./stm32-sim.js";
import { explainStm32Code } from "./stm32-explain.js";
import { useNivoEditor } from "../../ai/NivoEditor.jsx";
import "../../styles/stm32.css";

export default function Stm32Lab({ starter = "", title = "Nucleo-F401RE HAL Simulator" }) {
  const [code, setCode] = useState(starter);
  const [sim, setSim] = useState(() => createStm32State());

  useEffect(() => {
    setCode(starter);
    setSim(createStm32State());
  }, [starter]);

  useNivoEditor(() => ({
    code,
    signals: `PA5=${sim.pins.PA5} PA0=${sim.adcPa0} T=${sim.tempC}C Servo=${sim.servoDeg}deg`,
  }));

  function runStep() {
    setSim((cur) => simulateStm32Step(cur, code));
  }

  function pressB1() {
    setSim((cur) => simulateStm32Step({ ...cur, pins: { ...cur.pins, PC13: 0 } }, code));
    setTimeout(() => {
      setSim((cur) => ({ ...cur, pins: { ...cur.pins, PC13: 1 } }));
    }, 250);
  }

  const rgbColor = `rgb(${sim.pwm.PB4 || 20}, ${sim.pwm.PC7 || 180}, ${sim.pwm.PB0 || 120})`;
  const explained = explainStm32Code(code);

  return (
    <section className="stmLab" aria-label="STM32 Nucleo-F401RE simulator">
      <div className="stmBar">
        <div className="gitDots" aria-hidden="true"><i /><i /><i /></div>
        <strong><Cpu aria-hidden="true" /> {title}</strong>
        <div className="stmActions">
          <button type="button" className="stmBtn ghost" onClick={() => setSim(createStm32State())}><RotateCcw aria-hidden="true" /> Reset</button>
          <button type="button" className="stmBtn ghost" onClick={pressB1}>Press B1 (PC13)</button>
          <button type="button" className="stmBtn primary" onClick={runStep}><Play aria-hidden="true" /> Run HAL step</button>
        </div>
      </div>

      <div className="stmGrid">
        <div className="stmCodePane">
          <textarea
            value={code}
            onChange={(e) => setCode(e.target.value)}
            spellCheck={false}
            rows={Math.min(14, Math.max(6, code.split("\n").length + 1))}
            aria-label="STM32 HAL C code editor"
          />
          <div className="stmConsole">
            <div className="stmConsoleHead"><Terminal aria-hidden="true" /> USART2 (PA2/PA3 · 115200 baud)</div>
            <pre role="status">{sim.uart.length ? sim.uart.join("\n") : "Click Run HAL step to inspect live serial output."}</pre>
          </div>
        </div>

        <aside className="stmBoard">
          <div className="stmLcd" aria-label="I2C LCD1602 preview">
            <div>{sim.lcd[0]}</div>
            <div>{sim.lcd[1]}</div>
          </div>

          <div className="stmBadges">
            <span className={sim.pins.PA5 ? "on" : ""}>LD2 PA5: {sim.pins.PA5 ? "ON" : "OFF"}</span>
            <span className={sim.pins.PA8 ? "on" : ""}>PA8: {sim.pins.PA8 ? "HIGH" : "LOW"}</span>
            <span className={sim.pins.PA9 ? "on" : ""}>PA9: {sim.pins.PA9 ? "HIGH" : "LOW"}</span>
            <span>Servo PB6: {sim.servoDeg}°</span>
            <span>DMA: {sim.dmaCount}</span>
            <span>Flash Boots: {sim.flashBoots}</span>
            <span className={sim.iwdgOk ? "on" : ""}>IWDG: {sim.iwdgOk ? "OK" : "RESET"}</span>
          </div>

          <div className="stmRgb">
            <span>RGB PWM (PB4/PC7/PB0)</span>
            <i style={{ background: rgbColor }} />
          </div>

          <div className="stmSliders">
            <label>
              Potentiometer PA0 ({sim.adcPa0} / 4095)
              <input type="range" min={0} max={4095} value={sim.adcPa0} onChange={(e) => setSim((s) => ({ ...s, adcPa0: Number(e.target.value) }))} />
            </label>
            <label>
              DHT22 Temp ({sim.tempC.toFixed(1)} °C)
              <input type="range" min={10} max={50} step={0.5} value={sim.tempC} onChange={(e) => setSim((s) => ({ ...s, tempC: Number(e.target.value) }))} />
            </label>
            <label>
              HC-SR04 Distance ({sim.distanceCm} cm)
              <input type="range" min={5} max={200} value={sim.distanceCm} onChange={(e) => setSim((s) => ({ ...s, distanceCm: Number(e.target.value) }))} />
            </label>
          </div>
        </aside>
      </div>

      <details className="stmExplain">
        <summary>Plain-English STM32 HAL walkthrough</summary>
        <ul>
          {explained.steps.map((s, i) => (
            <li key={i}><code>{s.line}</code> — {s.text}</li>
          ))}
        </ul>
      </details>
    </section>
  );
}
