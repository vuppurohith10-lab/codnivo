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
} from "lucide-react";
import { useSandbox } from "../../ai/SandboxProjects.jsx";
import { useNivoEditor } from "../../ai/NivoEditor.jsx";
import "../../styles/python.css";
import "../../styles/rpi.css";

// Embeds the full 3D Raspberry Pi 4 simulator (/pi-lab/) directly inline — matching
// Arduino Uno R3, ESP32 DevKit V1, and Pi Pico (no launch gate, zero Stress test tab).
export default function RpiLab({ exampleName = "Traffic light", code = "" }) {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);
  const { project, claimRun, report, blink } = useSandbox();
  const liveName = project?.title ?? exampleName;
  const liveCode = project?.code ?? code;
  const [initialExample] = useState(exampleName || "Traffic light");
  const frameRef = useRef(null);
  const query = project ? "workspace=" + project.id : "example=" + encodeURIComponent(initialExample);
  const [bash] = useState(()=>new URLSearchParams(location.search).get("bash"));
  const iframeSrc = "/pi-lab/?embed=1&" + query + (bash ? "&bash=" + encodeURIComponent(bash) : "");

  useEffect(() => {
    if (!project) return;
    const levels = new Set();
    function onReady(event) {
      if (event.origin !== location.origin || event.source !== frameRef.current?.contentWindow ||
          event.data?.id !== project.id) return;
      if (event.data.type === "codnivo:pi-led") {
        const {status,value,starter} = event.data;
        if (!starter || !blink) {
          levels.clear();
          if (status === "Running") report(starter ? "Simulation running · Raspberry Pi" : "Edited draft · Starter checks paused");
          else if (status === "Error") report("Simulation stopped · Check the Python console");
          else if (status === "Ready") report("");
          return;
        }
        if (status === "Running" && (value === 1 || value === 0)) levels.add(value);
        if (status !== "Running") levels.clear();
        if (levels.size === 2) report("Verified HIGH and LOW · GPIO17 · " + blink.interval + " ms per state");
        else if (status === "Error") report("Simulation stopped · Check the Python console");
        else if (status === "Running") report("Running · Checking LED output…");
        else if (status === "Ready") report("");
        return;
      }
      if (event.data.type !== "codnivo:pi-ready") return;
      if (claimRun?.(project.code)) {
        event.source.postMessage({type:"codnivo:pi-start", id:project.id, code:project.code}, location.origin);
      }
    }
    window.addEventListener("message", onReady);
    return () => window.removeEventListener("message", onReady);
  }, [project, claimRun, blink, report]);

  function currentProject() {
    if (project) {
      try {
        return JSON.parse(localStorage.getItem(project.key) || project.piJson);
      } catch {}
    }
    return { code: liveCode, parts: [], settings: {} };
  }

  useEffect(() => {
    if (!project && exampleName) {
      frameRef.current?.contentWindow?.postMessage(
        { type: "codnivo:pi-example", name: exampleName },
        window.location.origin,
      );
    }
  }, [project, exampleName]);

  useNivoEditor(() => {
    const current = currentProject();
    return {
      code: current.code,
      piParts: project && Array.isArray(current.parts) ? current.parts : null,
      wiringChanged: project && JSON.stringify(current.parts) !== JSON.stringify(JSON.parse(project.piJson).parts),
      signals: "Board: Raspberry Pi 4 Model B (3.3V logic)\nProject: " + liveName,
    };
  });

  async function copyStarter() {
    try {
      await navigator.clipboard.writeText(currentProject().code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  }

  function downloadProject() {
    const content = JSON.stringify(currentProject(), null, 2);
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
          <a className="pyBtn ghost" href="/?page=os" target="_blank" rel="noreferrer">OS course</a>
          <span className="rpiIsoBadge" title="Python runs in a separate browser worker">
            <ShieldCheck aria-hidden="true" />
            Python worker
          </span>
          {liveCode && (
            <button type="button" className="pyBtn ghost" onClick={copyStarter}>
              {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
              {copied ? "Copied" : "Copy code"}
            </button>
          )}
          {liveCode && (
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
            href={"/pi-lab/?" + query}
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

      <iframe
        ref={frameRef}
        src={iframeSrc}
        title="Codnivo Raspberry Pi 4 3D Simulator"
        sandbox="allow-scripts allow-same-origin allow-forms allow-downloads"
        allow="camera 'self'; autoplay 'self'; fullscreen 'self'"
        loading="eager"
      />
    </section>
  );
}
