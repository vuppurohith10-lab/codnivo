import React, { useEffect, useState } from "react";
import { Play, RotateCcw, Copy, Check, Terminal, FileText, Cloud, Sun, CloudRain, CloudSun } from "lucide-react";
import { runPython } from "./python-sim.js";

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

// Parse only a safe allowlist of visual CSS properties from QSS strings.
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
  const starterCode =
    lesson?.code ??
    `# Python 3 Browser Playground\nname = "Codnivo"\nfor i in range(1, 4):\n    print(f"{i}. Hello from {name}!")`;
  const starterStdin = lesson?.stdin ?? "";
  const [code, setCode] = useState(starterCode);
  const [stdin, setStdin] = useState(starterStdin);
  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState(false);
  const [uiEvents, setUiEvents] = useState([]);

  useEffect(() => {
    onCodeChange?.(code);
  }, [code, onCodeChange]);

  function handleRun() {
    setUiEvents([]);
    setResult(runPython(code, stdin));
  }

  function handleReset() {
    setCode(starterCode);
    setStdin(starterStdin);
    setResult(null);
    setUiEvents([]);
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  }

  const guiWindow = result?.gui?.[0];
  const logEvent = (msg) => setUiEvents((prev) => [...prev.slice(-4), msg]);

  return (
    <section className={full ? "pythonLab full" : "pythonLab"} aria-label="Python 3 interactive runner">
      <div className="pyLabToolbar">
        <div className="pyLabTitle">
          <Terminal aria-hidden="true" />
          <span>Python 3 Runner</span>
          <small>Zero-install · Safe offline sandbox</small>
        </div>
        <div className="pyLabActions">
          <button type="button" className="pyBtn ghost" onClick={handleCopy} aria-label="Copy Python code">
            {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
            {copied ? "Copied" : "Copy"}
          </button>
          <button type="button" className="pyBtn ghost" onClick={handleReset} aria-label="Reset code">
            <RotateCcw aria-hidden="true" />
            Reset
          </button>
          <button type="button" className="pyBtn primary" onClick={handleRun}>
            <Play aria-hidden="true" />
            Run code
          </button>
        </div>
      </div>

      <textarea
        className="pyCodeEditor"
        aria-label="Python source code"
        spellCheck={false}
        autoCapitalize="off"
        autoComplete="off"
        rows={Math.min(20, Math.max(8, code.split("\n").length + 1))}
        value={code}
        onChange={(e) => setCode(e.target.value)}
      />

      <div className="pyLabIo">
        <label className="pyStdinWrap">
          <span>Input (stdin — one line per input() call)</span>
          <textarea
            aria-label="Python standard input"
            rows={3}
            spellCheck={false}
            placeholder="Optional input lines..."
            value={stdin}
            onChange={(e) => setStdin(e.target.value)}
          />
        </label>

        <div className="pyOutputWrap" aria-live="polite">
          <span>Console output</span>
          <pre className={result?.error ? "pyOut error" : "pyOut"}>
            {result === null
              ? "Click “Run code” to execute this Python program."
              : result.error
                ? result.error
                : result.output || (result.gui?.length ? "PyQt5 preview window rendered below." : "(Program finished with no printed output.)")}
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

      {result && Object.keys(result.files || {}).length > 0 && code.includes("open(") && (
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
