import { programResult } from "../../ai/project-results.js";
import { useSandbox, useProjectRun } from "../../ai/SandboxProjects.jsx";
import React, { useEffect, useState } from "react";
import { Play, RotateCcw, Copy, Check, Download, Coffee } from "lucide-react";
import { runJavaProgram } from "./java-sim.js";
import { explainJavaCode } from "./java-explain.js";
import { useNivoEditor } from "../../ai/NivoEditor.jsx";
import "../../styles/java.css";

export default function JavaLab({ starter = "", stdinStarter = "", title = "Main.java" }) {
  const { project, report } = useSandbox();
  if (project) {
    title = project.title;
    starter = project.code;
  }
  const [code, setCode] = useState(() => {
    try { return project ? localStorage.getItem(project.key) ?? starter : starter; }
    catch { return starter; }
  });
  const [stdin, setStdin] = useState(stdinStarter);
  const [result, setResult] = useState({ ok: true, exitCode: 0, output: "Click Run to execute Main.java.", ms: 0, errorLine: null });
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!project) setCode(starter);
    setStdin(stdinStarter);
    setResult({ ok: true, exitCode: 0, output: "Ready to run Main.java.", ms: 0, errorLine: null });
  }, [starter, stdinStarter]);

  useEffect(() => {
    if (project) {
      try { localStorage.setItem(project.key, code); } catch {}
    }
  }, [project, code]);

  useNivoEditor(() => ({
    code,
    diagnostic: result.ok ? "" : result.output,
  }));

  useProjectRun(code, run);
  function run() {
    const next = runJavaProgram(code,stdin);
    setResult(next);
    report?.(programResult(project,code,next.ok,next.output,stdin));
  }

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {}
  }

  function downloadFile() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([code], { type: "text/plain" }));
    a.download = "Main.java";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  }

  const lines = code.split("\n");
  const explained = explainJavaCode(code);

  return (
    <section className="javaLab" aria-label="Java browser IDE">
      <div className="javaBar">
        <div className="gitDots" aria-hidden="true"><i /><i /><i /></div>
        <strong><Coffee aria-hidden="true" /> {title}</strong>
        <div className="javaActions">
          <button type="button" className="javaBtn ghost" onClick={copyCode}>
            {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />} {copied ? "Copied" : "Copy"}
          </button>
          <button type="button" className="javaBtn ghost" onClick={downloadFile}>
            <Download aria-hidden="true" /> .java
          </button>
          <button type="button" className="javaBtn ghost" onClick={() => setCode(starter)}>
            <RotateCcw aria-hidden="true" /> Reset
          </button>
          <button type="button" className="javaBtn primary" onClick={run}>
            <Play aria-hidden="true" /> Run
          </button>
        </div>
      </div>

      <div className="javaEditorWrap">
        <div className="javaGutter" aria-hidden="true">
          {lines.map((_, i) => (
            <span key={i} className={result.errorLine === i + 1 ? "errLine" : ""}>{i + 1}</span>
          ))}
        </div>
        <textarea
          className="javaArea"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          spellCheck={false}
          rows={Math.min(18, Math.max(8, lines.length + 1))}
          aria-label="Java source editor"
        />
      </div>

      <div className="javaIo">
        <label>
          Program input (stdin)
          <textarea
            rows={2}
            value={stdin}
            onChange={(e) => setStdin(e.target.value)}
            placeholder="Optional Scanner input lines..."
          />
        </label>
        <div className="javaOut">
          <div className="javaOutHead">
            <span>Output</span>
            <span className={result.ok ? "okBadge" : "errBadge"}>
              exit {result.exitCode} · {result.ms} ms
            </span>
          </div>
          <pre role="status">{result.output}</pre>
        </div>
      </div>

      <details className="javaExplain">
        <summary>Plain-English Java code walkthrough</summary>
        <ul>
          {explained.steps.map((s, i) => (
            <li key={i}><code>{s.line}</code> — {s.text}</li>
          ))}
        </ul>
      </details>
    </section>
  );
}
