import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Play,
  RotateCcw,
  Copy,
  Check,
  Download,
  FileText,
  Cloud,
  Sun,
  CloudRain,
  CloudSun,
  Square,
  Trash2,
} from "lucide-react";
import { programResult } from "../../ai/project-results.js";
import { useSandbox, useProjectRun } from "../../ai/SandboxProjects.jsx";
import { useNivoEditor } from "../../ai/NivoEditor.jsx";
import "../../styles/python.css";



const PYTHON_PRESETS = [
  {
    id: "hello",
    label: "Hello & loops",
    stdin: "",
    code: `# Python 3 Sandbox — Hello & Loops
name = "Codnivo"
for i in range(1, 5):
    print(f"{i}. Hello from {name}!")`,
  },
  {
    id: "calc",
    label: "Calculator",
    stdin: "12\n*\n8\n",
    code: `# Interactive Calculator (uses stdin below)
a = float(input("First number: "))
op = input("Operator (+ - * /): ").strip()
b = float(input("Second number: "))

if op == "+":
    print("Result:", a + b)
elif op == "-":
    print("Result:", a - b)
elif op == "*":
    print("Result:", a * b)
elif op == "/":
    print("Result:", "Cannot divide by zero" if b == 0 else a / b)
else:
    print("Unknown operator:", op)`,
  },
  {
    id: "oop",
    label: "OOP sensor logger",
    stdin: "",
    code: `# Object-Oriented Sensor Tracker
class Sensor:
    def __init__(self, name, unit):
        self.name = name
        self.unit = unit
        self.readings = []

    def add(self, value):
        self.readings.append(value)

    def average(self):
        return sum(self.readings) / len(self.readings) if self.readings else 0

temp = Sensor("BME280 Temp", "°C")
for v in (23.4, 24.1, 24.8, 25.0):
    temp.add(v)
print(f"{temp.name}: avg = {temp.average():.2f} {temp.unit}")`,
  },
  {
    id: "files",
    label: "Virtual file I/O",
    stdin: "",
    code: `# Write and read a virtual file
with open("notes.txt", "w") as f:
    f.write("Codnivo Python 3\\n")
    f.write("Zero-install sandbox!\\n")

with open("notes.txt", "r") as f:
    print(f.read())`,
  },
  {
    id: "pyqt",
    label: "PyQt5 preview UI",
    stdin: "",
    code: `from PyQt5.QtWidgets import QApplication, QMainWindow, QLabel, QPushButton, QVBoxLayout, QWidget

app = QApplication([])
win = QMainWindow()
win.setWindowTitle("Codnivo Control Panel")
root = QWidget()
layout = QVBoxLayout()
layout.addWidget(QLabel("Welcome to PyQt5 in browser!"))
layout.addWidget(QPushButton("Start telemetry"))
root.setLayout(layout)
win.setCentralWidget(root)
win.show()`,
  },
];

const PY_KEYWORDS = new Set([
  "False", "None", "True", "and", "as", "assert", "break", "case", "class",
  "continue", "def", "del", "elif", "else", "except", "finally", "for", "from",
  "global", "if", "import", "in", "is", "lambda", "match", "nonlocal", "not",
  "or", "pass", "raise", "return", "try", "while", "with", "yield",
]);
const PY_BUILTINS = new Set([
  "print", "input", "len", "range", "int", "float", "str", "bool", "list",
  "dict", "set", "tuple", "sum", "min", "max", "abs", "round", "sorted",
  "enumerate", "zip", "open", "type", "isinstance", "super", "repr", "format",
]);

function highlightPython(source) {
  const tokenRe =
    /(#[^\n]*|f?(?:"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|@\w+|\b\d+(?:\.\d+)?\b|\b[A-Za-z_]\w*\b|[^\s\w]+)/g;
  const parts = [];
  let last = 0;
  let m;
  let idx = 0;
  while ((m = tokenRe.exec(source))) {
    if (m.index > last) parts.push(source.slice(last, m.index));
    const tok = m[0];
    let color = "#e6eef9";
    if (tok.startsWith("#")) color = "#7c8da6";
    else if (/^f?["']/.test(tok)) color = "#a5e089";
    else if (tok.startsWith("@")) color = "#fbbf24";
    else if (/^\d/.test(tok)) color = "#f7a668";
    else if (PY_KEYWORDS.has(tok)) color = "#c792ea";
    else if (PY_BUILTINS.has(tok)) color = "#7ecbff";
    else if (/^[A-Za-z_]\w*$/.test(tok)) color = "#e6eef9";
    else color = "#89ddff";
    parts.push(<span key={idx++} style={{ color }}>{tok}</span>);
    last = tokenRe.lastIndex;
  }
  if (last < source.length) parts.push(source.slice(last));
  return parts;
}

const SAMPLE_WEATHER = {
  london: { name: "London", temp: 14, desc: "Scattered clouds", icon: "cloud" },
  tokyo: { name: "Tokyo", temp: 21, desc: "Clear sky", icon: "sun" },
  hyderabad: { name: "Hyderabad", temp: 31, desc: "Sunny", icon: "sun" },
  "new york": { name: "New York", temp: 18, desc: "Light rain", icon: "rain" },
  delhi: { name: "Delhi", temp: 29, desc: "Haze", icon: "partly" },
  bengaluru: { name: "Bengaluru", temp: 24, desc: "Few clouds", icon: "partly" },
  paris: { name: "Paris", temp: 16, desc: "Overcast clouds", icon: "cloud" },
};

function WeatherIcon({ kind }) {
  if (kind === "sun") return <Sun aria-hidden="true" className="pyWeatherIcon sun" />;
  if (kind === "rain") return <CloudRain aria-hidden="true" className="pyWeatherIcon rain" />;
  if (kind === "partly") return <CloudSun aria-hidden="true" className="pyWeatherIcon" />;
  return <Cloud aria-hidden="true" className="pyWeatherIcon" />;
}

function InteractiveWidget({ node, logEvent }) {
  const [clicked, setClicked] = useState(0);
  const [checked, setChecked] = useState(!!node.checked);
  const [textVal, setTextVal] = useState(node.text || "");
  if (!node) return null;

  if (node.kind === "QLabel") {
    const safeStyle = parseSafeStyle(node.style);
    return (
      <div className="pyQtLabel" style={{ textAlign: node.align || "left", ...safeStyle }}>
        {node.pixmap ? (
          <img
            className="pyQtPixmap"
            src={node.pixmap.startsWith("/") ? node.pixmap : "/course-python.jpg"}
            alt={node.text || "PyQt5 preview image"}
          />
        ) : (
          node.text
        )}
      </div>
    );
  }
  if (node.kind === "QPushButton") {
    const safeStyle = parseSafeStyle(node.style);
    return (
      <button
        type="button"
        className="pyQtBtn"
        style={safeStyle}
        onClick={() => {
          const next = clicked + 1;
          setClicked(next);
          logEvent(`Clicked "${node.text}" (${next}×)`);
        }}
      >
        {node.text || "Button"}
      </button>
    );
  }
  if (node.kind === "QCheckBox") {
    return (
      <label className="pyQtCheck">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => {
            setChecked(e.target.checked);
            logEvent(`${node.text}: ${e.target.checked ? "Checked" : "Unchecked"}`);
          }}
        />
        <span>{node.text}</span>
      </label>
    );
  }
  if (node.kind === "QRadioButton") {
    return (
      <label className="pyQtRadio">
        <input
          type="radio"
          name="py-qt-radio-group"
          onChange={() => logEvent(`Selected: ${node.text}`)}
        />
        <span>{node.text}</span>
      </label>
    );
  }
  if (node.kind === "QLineEdit") {
    return (
      <input
        type="text"
        className="pyQtInput"
        value={textVal}
        placeholder={node.placeholder || "Type here..."}
        onChange={(e) => {
          setTextVal(e.target.value);
          logEvent(`Input text: "${e.target.value}"`);
        }}
      />
    );
  }
  if (node.layout) {
    return <InteractiveLayout layout={node.layout} logEvent={logEvent} />;
  }
  if (node.children?.length) {
    return (
      <div className="pyQtStack">
        {node.children.map((ch, idx) => (
          <InteractiveWidget key={idx} node={ch} logEvent={logEvent} />
        ))}
      </div>
    );
  }
  return <div className="pyQtEmpty">Empty window canvas</div>;
}

function InteractiveLayout({ layout, logEvent }) {
  const cls =
    layout.kind === "QHBoxLayout"
      ? "pyQtRow"
      : layout.kind === "QGridLayout"
        ? "pyQtGrid"
        : "pyQtStack";
  return (
    <div className={cls}>
      {layout.items.map((item, i) =>
        item.layout ? (
          <InteractiveLayout key={i} layout={item.layout} logEvent={logEvent} />
        ) : (
          <InteractiveWidget key={i} node={item.widget} logEvent={logEvent} />
        ),
      )}
    </div>
  );
}

function parseSafeStyle(css) {
  const out = {};
  if (!css) return out;
  const allow = {
    color: "color",
    "background-color": "backgroundColor",
    background: "backgroundColor",
    "font-size": "fontSize",
    "font-weight": "fontWeight",
    "border-radius": "borderRadius",
    padding: "padding",
  };
  for (const part of String(css).split(";")) {
    const idx = part.indexOf(":");
    if (idx < 0) continue;
    const k = part.slice(0, idx).trim().toLowerCase();
    const v = part.slice(idx + 1).trim();
    if (allow[k] && !/url\(|expression|javascript:/i.test(v)) {
      out[allow[k]] = v;
    }
  }
  return out;
}

function DigitalClockPreview() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="pyClockScreen">
      <span>{now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</span>
      <small>Live QTimer · 1000 ms interval</small>
    </div>
  );
}

function StopwatchPreview() {
  const [ms, setMs] = useState(0);
  const [running, setRunning] = useState(false);
  useEffect(() => {
    if (!running) return;
    const started = Date.now() - ms;
    const id = setInterval(() => setMs(Date.now() - started), 33);
    return () => clearInterval(id);
  }, [running]);
  const hrs = String(Math.floor(ms / 3600000)).padStart(2, "0");
  const min = String(Math.floor((ms % 3600000) / 60000)).padStart(2, "0");
  const sec = String(Math.floor((ms % 60000) / 1000)).padStart(2, "0");
  const cs = String(Math.floor((ms % 1000) / 10)).padStart(2, "0");
  return (
    <div className="pyStopwatch">
      <div className="pyStopwatchTime">{`${hrs}:${min}:${sec}.${cs}`}</div>
      <div className="pyQtRow">
        <button type="button" className="pyQtBtn start" onClick={() => setRunning(true)}>Start</button>
        <button type="button" className="pyQtBtn stop" onClick={() => setRunning(false)}>Stop</button>
        <button type="button" className="pyQtBtn" onClick={() => { setRunning(false); setMs(0); }}>Reset</button>
      </div>
    </div>
  );
}

function WeatherPreview() {
  const [city, setCity] = useState("Hyderabad");
  const [data, setData] = useState(SAMPLE_WEATHER.hyderabad);
  const [error, setError] = useState("");
  const lookup = (e) => {
    e.preventDefault();
    const key = city.trim().toLowerCase();
    if (SAMPLE_WEATHER[key]) {
      setData(SAMPLE_WEATHER[key]);
      setError("");
    } else {
      setError("Try: London, Tokyo, Hyderabad, Delhi, Bengaluru, New York, or Paris.");
    }
  };
  return (
    <form className="pyWeatherCard" onSubmit={lookup}>
      <div className="pyQtRow">
        <input
          type="text"
          className="pyQtInput"
          value={city}
          onChange={(e) => setCity(e.target.value)}
          placeholder="Enter city name"
          aria-label="City name"
        />
        <button type="submit" className="pyQtBtn start">Get Weather</button>
      </div>
      {error ? (
        <p className="pyWeatherErr">{error}</p>
      ) : (
        <div className="pyWeatherResult">
          <WeatherIcon kind={data.icon} />
          <div>
            <strong>{data.temp}°C</strong>
            <span>{data.name} · {data.desc}</span>
          </div>
          <small>Offline mock API</small>
        </div>
      )}
    </form>
  );
}

export default function PythonLab({ lesson, onCodeChange, full = false }) {
  const { project, report } = useSandbox();
  const codeKey = project?.key ?? "codnivo_py_sandbox_code";
  const inputKey = project ? "stdin_" + project.key : "codnivo_py_sandbox_stdin";
  const starterCode = project?.code ?? lesson?.code ?? PYTHON_PRESETS[0].code;
  const starterStdin = project?.stdin ?? lesson?.stdin ?? "";
  const [code, setCode] = useState(() => {
    if (full) {
      try {
        return localStorage.getItem(codeKey) ?? starterCode;
      } catch {}
    }
    return starterCode;
  });
  const [stdin, setStdin] = useState(() => {
    if (full) {
      try {
        return localStorage.getItem(inputKey) ?? starterStdin;
      } catch {}
    }
    return starterStdin;
  });
  const [result, setResult] = useState(null);
  const [elapsedMs, setElapsedMs] = useState(null);
  const [copied, setCopied] = useState(false);
  const [uiEvents, setUiEvents] = useState([]);
  const [phase, setPhase] = useState("");
  const active = useRef(null);
  const source = useRef(null);
  const preview = !full || /^\s*(?:from|import)\s+PyQt5\b/m.test(code);
  const engine = preview ? (full ? "PyQt5 preview" : "Course runner") : "CPython 3";
  const preRef = useRef(null);
  const numRef = useRef(null);

  useEffect(() => {
    onCodeChange?.(code);
    if (full) {
      try {
        localStorage.setItem(codeKey, code);
      } catch {}
    }
  }, [code, onCodeChange, full, codeKey]);

  useEffect(() => {
    if (full) {
      try {
        localStorage.setItem(inputKey, stdin);
      } catch {}
    }
  }, [stdin, full, inputKey]);

  useNivoEditor(() => ({
    code,
    diagnostic: result?.error || "",
    signals: stdin ? `stdin:\n${stdin}` : "",
  }));

  useEffect(() => () => cancelRun(), []);

  function cancelRun() {
    const run = active.current;
    if (!run) return;
    active.current = null;
    clearTimeout(run.timer);
    run.worker.terminate();
  }

  function clearOutput() {
    cancelRun();
    setPhase("");
    setResult(null);
    setElapsedMs(null);
    setUiEvents([]);
  }

  const highlighted = useMemo(() => highlightPython(code + "\n"), [code]);
  const lineCount = useMemo(() => code.split("\n").length, [code]);
  const errLine = useMemo(() => {
    const m = result?.error?.match(/line\s+(\d+)/i);
    return result?.line || (m ? Number(m[1]) : 0);
  }, [result]);

  function jumpToError() {
    const editor = source.current;
    const lines = code.split("\n");
    const start = lines.slice(0, errLine - 1).join("\n").length + (errLine > 1 ? 1 : 0);
    editor.focus();
    editor.setSelectionRange(start, start + (lines[errLine - 1]?.length || 0));
    editor.scrollTop = (errLine - 3) * parseFloat(getComputedStyle(editor).lineHeight);
  }

  useProjectRun(code, handleRun, stdin);
  function handleRun() {
    if (active.current) {
      clearOutput();
      report?.("Run stopped");
      setResult({ output: "Stopped." });
      return;
    }
    clearOutput();
    let worker;
    try {
      worker = new Worker(new URL("./python.worker.js", import.meta.url), { type: "module" });
    } catch {
      report?.("Worker unavailable · Reload and try again");
      setResult({ error: "Could not start the Python worker. Reload and try again." });
      return;
    }
    const run = { worker, start: performance.now() };
    report?.("Running · Starting Python…");
    active.current = run;
    setPhase(preview ? "Starting preview…" : "Loading CPython 3…");
    function finish(data) {
      if (active.current !== run) return;
      cancelRun();
      setPhase("");
      setElapsedMs(Math.max(1, Math.round(performance.now() - run.start)));
      report?.(programResult(project,code,!data.error,data.output,stdin));
      setResult(data);
    }
    run.timer = setTimeout(() => finish({ error: "Python took too long to load. Check your connection." }), 90000);
    worker.onerror = () => finish({ error: "Could not load the Python worker. Try again." });
    worker.onmessage = ({ data }) => {
      if (active.current !== run) return;
      if (data.ready) {
        clearTimeout(run.timer);
        run.start = performance.now();
        run.timer = setTimeout(() => finish({ error: "Time limit reached (12 seconds)." }), 12000);
        setPhase("Running…");
      } else if (data.result) finish(data.result);
    };
    worker.postMessage({ code, stdin, preview });
  }

  function handleReset() {
    setCode(starterCode);
    setStdin(starterStdin);
    clearOutput();
    if (full) {
      try {
        localStorage.removeItem(codeKey);
        localStorage.removeItem(inputKey);
      } catch {}
    }
  }

  function handleDownload() {
    const blob = new Blob([code], { type: "text/x-python;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "main.py";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {}
  }

  function onEditorKeyDown(e) {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      handleRun();
      return;
    }
    if (phase || e.nativeEvent.isComposing || e.altKey || e.ctrlKey || e.metaKey) return;
    const el = e.currentTarget;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    if (e.key === "Tab" && start === end) {
      e.preventDefault();
      const next = code.slice(0, start) + "    " + code.slice(end);
      clearOutput();
      setCode(next);
      requestAnimationFrame(() => {
        el.selectionStart = el.selectionEnd = start + 4;
      });
    } else if (e.key === "Enter" && !e.shiftKey) {
      const lineStart = code.lastIndexOf("\n", start - 1) + 1;
      const current = code.slice(lineStart, start);
      const baseIndent = current.match(/^\s*/)?.[0] || "";
      const extra = /:\s*$/.test(current.trimEnd()) ? "    " : "";
      if (baseIndent || extra) {
        e.preventDefault();
        const insert = "\n" + baseIndent + extra;
        const next = code.slice(0, start) + insert + code.slice(end);
        clearOutput();
        setCode(next);
        requestAnimationFrame(() => {
          el.selectionStart = el.selectionEnd = start + insert.length;
        });
      }
    }
  }

  const height = full
    ? 390
    : Math.max(196, Math.min(410, lineCount * 24 + 34));
  const guiWindow = result?.gui?.[0];
  const logEvent = (msg) => setUiEvents((prev) => [...prev.slice(-4), msg]);

  return (
    <section
      className={full ? "pythonLab pyIde full" : "pythonLab pyIde"}
      aria-label="Python 3 compiler and runner"
    >
      <div className="pyIdeBar">
        <span className="pyDots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span className="pyFilename">main.py</span>
        {full && <span className="pyEngine">{engine}</span>}
        {full && (
          <select
            className="pyPresetSelect"
            aria-label="Load Python starter preset"
            defaultValue=""
            onChange={(e) => {
              const p = PYTHON_PRESETS.find((x) => x.id === e.target.value);
              if (!p) return;
              setCode(p.code);
              setStdin(p.stdin);
              clearOutput();
              e.target.value = "";
            }}
          >
            <option value="" disabled>Presets…</option>
            {PYTHON_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>{p.label}</option>
            ))}
          </select>
        )}
        <div className="grow" />
        <button type="button" className="pyIdeIconBtn" onClick={handleReset} title="Reset code" aria-label="Reset code">
          <RotateCcw aria-hidden="true" />
        </button>
        <button type="button" className="pyIdeIconBtn" onClick={handleCopy} title="Copy code" aria-label="Copy Python code">
          {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
        </button>
        <button type="button" className="pyIdeIconBtn" onClick={handleDownload} title="Download main.py" aria-label="Download main.py">
          <Download aria-hidden="true" />
        </button>
        <button type="button" className="pyRunBtn" onClick={handleRun} title={phase ? "Stop" : "Run code (Ctrl/⌘ + Enter)"}>
          {phase ? <Square aria-hidden="true" fill="currentColor" /> : <Play aria-hidden="true" fill="currentColor" />}
          {phase ? "Stop" : "Run code"}
        </button>
      </div>

      <div className="pySource" style={{ height }}>
        <pre ref={numRef} className="pyLines" aria-hidden="true">
          {Array.from({ length: lineCount }, (_, i) => (
            <span key={i} className={errLine === i + 1 ? "errLine" : ""}>
              {i + 1}
              {"\n"}
            </span>
          ))}
        </pre>
        <pre ref={preRef} className="pyHighlight" aria-hidden="true">
          {highlighted}
        </pre>
        <textarea
          id="py-source-code"
          readOnly={!!phase}
          ref={source}
          className="pyTextarea"
          aria-label="Python source code"
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          wrap="off"
          value={code}
          onChange={(e) => { clearOutput(); setCode(e.target.value); }}
          onKeyDown={onEditorKeyDown}
          onScroll={(e) => {
            if (preRef.current) {
              preRef.current.scrollTop = e.target.scrollTop;
              preRef.current.scrollLeft = e.target.scrollLeft;
            }
            if (numRef.current) numRef.current.scrollTop = e.target.scrollTop;
          }}
        />
      </div>

      <div className="pyLabIo">
        <label className="pyStdinWrap">
          <span>Input (stdin — one line per input() call)</span>
          <textarea
            aria-label="Python standard input"
            rows={3}
            spellCheck={false}
            placeholder="Optional input lines..."
            value={stdin}
            readOnly={!!phase}
            onChange={(e) => { clearOutput(); setStdin(e.target.value); }}
          />
        </label>

        <div className="pyOutputWrap" aria-live="polite">
          <div className="pyOutHead">
            <span>Console output</span>
            <div className="pyOutMeta">
              {errLine > 0 && <button type="button" className="pyJump" onClick={jumpToError}>Line {errLine}</button>}
              {elapsedMs !== null && (
                <small className={result?.error ? "err" : "ok"}>
                  {result?.error ? "exit 1" : "exit 0"} · {elapsedMs} ms
                </small>
              )}
              {result !== null && (
                <button
                  type="button"
                  className="pyClearOutBtn"
                  onClick={() => { setResult(null); setElapsedMs(null); }}
                  aria-label="Clear console output"
                >
                  <Trash2 aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
          <pre className={result?.error ? "pyOut error" : "pyOut"}>
            {phase || (result === null
              ? "Click “Run code” (or Ctrl/⌘ + Enter) to execute this Python program."
              : result.error
                ? [result.output, result.error].filter(Boolean).join("\n")
                : result.output ||
                  (result.gui?.length
                    ? "PyQt5 preview window rendered below."
                    : "(Program finished with no printed output.)"))}
          </pre>
        </div>
      </div>

      {result?.apiNotes?.length > 0 && (
        <div className="pyMetaNote">
          {result.apiNotes.map((n, i) => (
            <div key={i}>{n}</div>
          ))}
        </div>
      )}

      {guiWindow && (
        <div className="pyQtWindow" aria-label="PyQt5 desktop preview">
          <div className="pyQtTitleBar">
            <span className="pyQtDots" aria-hidden="true">
              <i className="r" />
              <i className="y" />
              <i className="g" />
            </span>
            <strong>{guiWindow.title}</strong>
            <small>PyQt5 Preview</small>
          </div>
          <div className="pyQtBody">
            {lesson?.guiMode === "clock" ? (
              <DigitalClockPreview />
            ) : lesson?.guiMode === "stopwatch" ? (
              <StopwatchPreview />
            ) : lesson?.guiMode === "weather" ? (
              <WeatherPreview />
            ) : (
              <InteractiveWidget node={guiWindow.widget} logEvent={logEvent} />
            )}
          </div>
          {uiEvents.length > 0 && (
            <div className="pyQtLog">
              <strong>Live UI events:</strong> {uiEvents.join(" · ")}
            </div>
          )}
        </div>
      )}

      {result && Object.keys(result.files || {}).length > 0 && (!preview || code.includes("open(")) && (
        <details className="pyFilesDrawer">
          <summary>
            <FileText aria-hidden="true" />
            Virtual files ({Object.keys(result.files).length})
          </summary>
          <ul>
            {Object.entries(result.files).map(([name, content]) => (
              <li key={name}>
                <code>{name}</code>
                <pre>{content}</pre>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
