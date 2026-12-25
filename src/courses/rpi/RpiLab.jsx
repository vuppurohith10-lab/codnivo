import React, { useEffect, useState } from "react";
import { Maximize2, Minimize2, ExternalLink, Cpu, ShieldCheck, Copy, Check, Download, Sparkles } from "lucide-react";
import { useNivoEditor } from "../../ai/NivoEditor.jsx";
import "../../styles/python.css";
import "../../styles/rpi.css";

// Embeds the integrated Raspberry Pi 4 simulator (/pi-lab/) with zero Stress test tab
// and strict iframe sandboxing to isolate Pyodide worker execution from main LMS credentials.
export default function RpiLab({ exampleName = "", code = "" }) {
  const [expanded, setExpanded] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [copied, setCopied] = useState(false);
  const [liveCode, setLiveCode] = useState(code);
  const [liveName, setLiveName] = useState(exampleName);
  const [piJson, setPiJson] = useState("");
  const [aiBanner, setAiBanner] = useState("");

  useEffect(() => {
    setLiveCode(code);
    setLiveName(exampleName);
  }, [code, exampleName]);

  useNivoEditor(() => ({
    code: liveCode,
    signals: `Board: Raspberry Pi 4 Model B (3.3V logic)\nPreset: ${liveName || "Custom project"}`,
  }));

  useEffect(() => {
    const onApply = (e) => {
      if (e.detail?.track !== "rpi" || !e.detail?.project) return;
      const proj = e.detail.project;
      if (proj.code) setLiveCode(proj.code);
      if (proj.simExample || proj.title) setLiveName(proj.title || proj.simExample);
      if (proj.piJson) setPiJson(proj.piJson);
      setLoaded(false);
      setAiBanner(`AI project ready: ${proj.title || "Raspberry Pi 4 project"}`);
      setTimeout(() => setAiBanner(""), 6000);
    };
    window.addEventListener("codnivo:apply-project", onApply);
    return () => window.removeEventListener("codnivo:apply-project", onApply);
  }, []);

  async function copyStarter() {
    try {
      await navigator.clipboard.writeText(liveCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  }

  function downloadProject() {
    const content =
      piJson ||
      JSON.stringify({ code: liveCode, parts: [], settings: {} }, null, 2);
    const blob = new Blob([content], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "codnivo-pi-project.json";
    a.click();
    URL.revokeObjectURL(url);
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
          {liveName && <small>Load: {liveName}</small>}
        </div>
        <div className="rpiLabActions">
          <span className="rpiIsoBadge" title="Runs inside an isolated cross-origin worker sandbox">
            <ShieldCheck aria-hidden="true" />
            Isolated
          </span>
          {liveCode && (
            <button type="button" className="pyBtn ghost" onClick={copyStarter}>
              {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
              {copied ? "Copied" : "Copy code"}
            </button>
          )}
          {(piJson || liveCode) && (
            <button type="button" className="pyBtn ghost" onClick={downloadProject} title="Download JSON importable into /pi-lab/">
              <Download aria-hidden="true" />
              Download .json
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

      {aiBanner && (
        <div className="pyAiBanner" role="status">
          <Sparkles aria-hidden="true" />
          <span>{aiBanner} — click Download .json or Copy code, then launch the simulator.</span>
        </div>
      )}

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
          {liveCode && (
            <details className="rpiStarterCode" open>
              <summary>Python starter code</summary>
              <pre><code>{liveCode}</code></pre>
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
