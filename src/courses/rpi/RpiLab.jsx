import React, { useEffect, useRef, useState } from "react";
import {
  Maximize2,
  Minimize2,
  ExternalLink,
  Cpu,
  ShieldCheck,
  Copy,
  Check,
  Download,
  Sparkles,
} from "lucide-react";
import { useNivoEditor } from "../../ai/NivoEditor.jsx";
import "../../styles/python.css";
import "../../styles/rpi.css";

// Embeds the full 3D Raspberry Pi 4 simulator (/pi-lab/) directly inline — matching
// Arduino Uno R3, ESP32 DevKit V1, and Pi Pico (no launch gate, zero Stress test tab).
export default function RpiLab({ exampleName = "Traffic light", code = "" }) {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);
  const [liveCode, setLiveCode] = useState(code);
  const [liveName, setLiveName] = useState(exampleName);
  const [piJson, setPiJson] = useState("");
  const [aiBanner, setAiBanner] = useState("");
  const [initialExample] = useState(exampleName || "Traffic light");
  const frameRef = useRef(null);
  const pendingMsg = useRef(null);

  const iframeSrc = `/pi-lab/?embed=1&example=${encodeURIComponent(initialExample)}`;

  useEffect(() => {
    setLiveCode(code);
    if (exampleName) {
      setLiveName(exampleName);
      frameRef.current?.contentWindow?.postMessage(
        { type: "codnivo:pi-example", name: exampleName },
        window.location.origin,
      );
    }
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
      if (proj.piJson) {
        setPiJson(proj.piJson);
        const msg = {
          type: "codnivo:pi-load",
          title: proj.title || "AI project",
          project: proj.piJson,
        };
        if (frameRef.current?.contentWindow) {
          frameRef.current.contentWindow.postMessage(msg, window.location.origin);
        } else {
          pendingMsg.current = msg;
        }
      }
      setAiBanner(`AI project loaded into 3D simulator: ${proj.title || "Raspberry Pi 4 project"}`);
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
          {liveName && <small>Preset: {liveName}</small>}
        </div>
        <div className="rpiLabActions">
          <span className="rpiIsoBadge" title="Runs inside an isolated same-origin worker sandbox">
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
            <button
              type="button"
              className="pyBtn ghost"
              onClick={downloadProject}
              title="Download JSON project file"
            >
              <Download aria-hidden="true" />
              Download .json
            </button>
          )}
          <a
            href={`/pi-lab/?example=${encodeURIComponent(liveName || initialExample)}`}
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
          <span>{aiBanner}</span>
        </div>
      )}

      <iframe
        ref={frameRef}
        src={iframeSrc}
        title="Codnivo Raspberry Pi 4 3D Simulator"
        sandbox="allow-scripts allow-same-origin allow-forms allow-downloads"
        allow="camera"
        loading="eager"
        onLoad={() => {
          if (pendingMsg.current) {
            frameRef.current?.contentWindow?.postMessage(
              pendingMsg.current,
              window.location.origin,
            );
            pendingMsg.current = null;
          }
        }}
      />
    </section>
  );
}
