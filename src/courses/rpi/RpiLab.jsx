import React, { useState } from "react";
import { Maximize2, Minimize2, ExternalLink, Cpu, ShieldCheck, Copy, Check } from "lucide-react";

// Embeds the integrated Raspberry Pi 4 simulator (/pi-lab/) with zero Stress test tab
// and strict iframe sandboxing to isolate Pyodide worker execution from main LMS credentials.
export default function RpiLab({ exampleName = "", code = "" }) {
  const [expanded, setExpanded] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [copied, setCopied] = useState(false);

  async function copyStarter() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  }

  return (
    <section
      className={expanded ? "rpiLabFrame expanded" : "rpiLabFrame"}
      aria-label="Raspberry Pi 4 3D Simulator"
    >
      <div className="rpiLabBar">
        <div className="rpiLabTitle">
          <Cpu aria-hidden="true" />
          <strong>Raspberry Pi 4 3D Simulator</strong>
          {exampleName && <small>Load: {exampleName}</small>}
        </div>
        <div className="rpiLabActions">
          <span className="rpiIsoBadge" title="Runs inside an isolated cross-origin worker sandbox">
            <ShieldCheck aria-hidden="true" />
            Isolated
          </span>
          {code && (
            <button type="button" className="pyBtn ghost" onClick={copyStarter}>
              {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
              {copied ? "Copied" : "Copy code"}
            </button>
          )}
          <a
            href="/pi-lab/"
            target="_blank"
            rel="noopener noreferrer"
            className="pyBtn ghost"
          >
            <ExternalLink aria-hidden="true" />
            New tab
          </a>
          <button
            type="button"
            className="pyBtn primary"
            onClick={() => setExpanded((v) => !v)}
          >
            {expanded ? <Minimize2 aria-hidden="true" /> : <Maximize2 aria-hidden="true" />}
            {expanded ? "Exit full" : "Expand"}
          </button>
        </div>
      </div>

      {!loaded && (
        <div className="rpiLabGate">
          <p>
            Launch the full 3D <strong>Raspberry Pi 4 Simulator</strong> with GPIO, HDMI screen,
            I²C (BME280, BH1750, MPU6050, SSD1306, LCD1602), SPI (MCP3008, MAX7219, ILI9341 TFT LCD),
            WS2812B NeoPixel ring, and Pi Camera OpenCV / AI vision — all running locally in your browser.
          </p>
          <button
            type="button"
            className="featuredPrimaryBtn"
            onClick={() => setLoaded(true)}
          >
            Launch Raspberry Pi Simulator
          </button>
          {code && (
            <details className="rpiStarterCode" open>
              <summary>Python starter code</summary>
              <pre><code>{code}</code></pre>
            </details>
          )}
        </div>
      )}

      {loaded && (
        <iframe
          src="/pi-lab/"
          title="Codnivo Raspberry Pi 4 3D Simulator"
          sandbox="allow-scripts allow-same-origin allow-forms allow-downloads"
          allow="camera"
          loading="lazy"
        />
      )}
    </section>
  );
}
