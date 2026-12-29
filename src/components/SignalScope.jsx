import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import "./scope.css";

const TRACE_COLORS = ["#38f2dc", "#fbbf24", "#a78bfa", "#fb7185"];
const MAX_CHANNELS = 4;

// Sample displayed logic/PWM/ADC levels without blocking the 3D render loop.
export default function SignalScope({ running, read }) {
  const dialog = useRef(null),
    latest = useRef(read);
  latest.current = read;
  const [open, setOpen] = useState(false);
  const [background, setBackground] = useState(false);
  return (
    <>
      <button
        type="button"
        aria-label="Signal inspector"
        className={background ? "scopeArmed" : undefined}
        title={background ? "View signal capture" : "Signal inspector"}
        onClick={() => {
          dialog.current.returnValue = "";
          dialog.current.showModal();
          setBackground(false);
          setOpen(true);
        }}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          width="18"
          height="18"
          aria-hidden="true"
        >
          <path d="M2 17h4V6h6v11h6V6h4" />
        </svg>
      </button>
      {createPortal(
        <dialog
          className="signalScope"
          ref={dialog}
          aria-label="Signal inspector"
          onClose={() => {
            if (dialog.current.returnValue === "capture") setBackground(true);
            else setOpen(false);
          }}
        >
          <div className="scopeHead">
            <div>
              <strong>Logic Analyzer &amp; Signal Scope</strong>
              <span className="scopeSub">Multi-channel waveform capture · up to 4 traces</span>
            </div>
            <button
              type="button"
              aria-label="Close signal inspector"
              onClick={() => dialog.current.close()}
            >
              Close
            </button>
          </div>
          {open && (
            <Recording
              running={running}
              latest={latest}
              background={background}
              minimize={() => dialog.current.close("capture")}
            />
          )}
        </dialog>,
        document.body,
      )}
    </>
  );
}

function computeStats(points, max) {
  if (!points.length) {
    return { now: 0, min: 0, maxVal: 0, duty: 0, edges: 0, hz: 0, spanMs: 0 };
  }
  const firstT = points[0][0];
  const lastT = points[points.length - 1][0];
  const spanMs = Math.max(0, lastT - firstT);
  const vals = points.map(([, v]) => v);
  const min = Math.min(...vals);
  const maxVal = Math.max(...vals);
  const threshold = max * 0.5;
  let highCount = 0;
  let edges = 0;
  let rising = 0;
  for (let i = 0; i < vals.length; i++) {
    if (vals[i] >= threshold) highCount++;
    if (i > 0) {
      if (vals[i] !== vals[i - 1]) edges++;
      if (vals[i - 1] < threshold && vals[i] >= threshold) rising++;
    }
  }
  const duty = Math.round((highCount / vals.length) * 100);
  const hz = spanMs > 200 && rising > 0 ? Number(((rising * 1000) / spanMs).toFixed(2)) : 0;
  return {
    now: vals[vals.length - 1],
    min,
    maxVal,
    duty,
    edges,
    hz,
    spanMs,
  };
}

function buildStepPath(points, firstT, span, max, topY, bandH) {
  if (!points.length) return "";
  return points
    .map(([ms, v], i) => {
      const x = Math.round((600 * (ms - firstT)) / span);
      const norm = Math.max(0, Math.min(1, v / (max || 1)));
      const y = (topY + bandH - 6 - (bandH - 12) * norm).toFixed(2);
      return (i ? "H" : "M") + x + (i ? "V" : " ") + y;
    })
    .join(" ");
}

function Recording({ running, latest, background, minimize }) {
  const [channels, setChannels] = useState(() => latest.current());
  const availableKeys = Object.keys(channels);

  const [selected, setSelected] = useState(() => {
    const keys = Object.keys(latest.current());
    return keys.slice(0, Math.min(2, keys.length));
  });
  const [trigger, setTrigger] = useState("auto"); // auto | rising | falling
  const [windowMs, setWindowMs] = useState(5000);
  const [hold, freeze] = useState(false);
  const [armed, setArmed] = useState(false);
  const [history, setHistory] = useState([]); // Array<{ t, values: Record<string, number> }>
  const prevVals = useRef({});

  const activeList = useMemo(() => {
    const valid = selected.filter((k) => availableKeys.includes(k));
    return valid.length ? valid : availableKeys.slice(0, 1);
  }, [selected, availableKeys]);

  const toggleChannel = (key) => {
    setSelected((prev) => {
      if (prev.includes(key)) {
        return prev.length > 1 ? prev.filter((k) => k !== key) : prev;
      }
      if (prev.length >= MAX_CHANNELS) {
        return [...prev.slice(1), key];
      }
      return [...prev, key];
    });
  };

  useEffect(() => {
    if (hold || !running) return;
    let triggered = trigger === "auto";
    setArmed(!triggered);
    const start = performance.now();
    prevVals.current = {};
    setHistory([]);

    const sample = () => {
      const pins = latest.current();
      setChannels(pins);
      const t = Math.round(performance.now() - start);
      const vals = {};
      for (const [k, info] of Object.entries(pins)) {
        if (Number.isFinite(info?.value)) vals[k] = info.value;
      }

      if (!triggered) {
        const primary = activeList[0];
        const cur = vals[primary];
        const prev = prevVals.current[primary];
        const max = pins[primary]?.max || 1;
        const thresh = max * 0.5;
        if (prev !== undefined && cur !== undefined) {
          if (trigger === "rising" && prev < thresh && cur >= thresh) {
            triggered = true;
            setArmed(false);
          } else if (trigger === "falling" && prev >= thresh && cur < thresh) {
            triggered = true;
            setArmed(false);
          }
        }
        prevVals.current = vals;
        if (!triggered) return;
      }

      prevVals.current = vals;
      setHistory((prev) => {
        const next = [...prev, { t, values: vals }];
        const cutoff = t - windowMs;
        const firstIdx = next.findIndex((p) => p.t >= cutoff);
        return firstIdx > 0 ? next.slice(firstIdx) : next.slice(-240);
      });
    };

    sample();
    const timer = setInterval(sample, 50);
    return () => clearInterval(timer);
  }, [hold, running, trigger, windowMs, latest, activeList.join("|")]);

  useEffect(() => {
    if (!background || hold) return;
    if (!running) {
      freeze(true);
      return;
    }
    const timer = setTimeout(() => freeze(true), windowMs);
    return () => clearTimeout(timer);
  }, [background, hold, running, windowMs]);
  if (background) return null;

  const firstT = history[0]?.t ?? 0;
  const lastT = history.at(-1)?.t ?? 0;
  const span = Math.max(1, lastT - firstT);
  const bandH = activeList.length ? 224 / activeList.length : 112;

  const exportCsv = () => {
    const headers = ["elapsed_ms", ...activeList.flatMap((k) => [k, `${k}_max`])];
    const rows = history.map((pt) => {
      const cells = [pt.t - firstT];
      for (const k of activeList) {
        cells.push(pt.values[k] ?? "", channels[k]?.max ?? 1);
      }
      return cells.join(",");
    });
    const csv = [headers.join(","), ...rows].join("\r\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    link.download = `codnivo-scope-${activeList.length}ch.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };

  const statusText = !running
    ? "Stopped"
    : hold
      ? "Frozen"
      : armed
        ? `Armed (${trigger})`
        : "Capturing";

  return (
    <>
      <div className="scopeBar">
        <div className="scopeControls">
          <label>
            Trigger{" "}
            <select
              aria-label="Trigger mode"
              value={trigger}
              onChange={(e) => setTrigger(e.target.value)}
            >
              <option value="auto">Auto</option>
              <option value="rising">Rising edge</option>
              <option value="falling">Falling edge</option>
            </select>
          </label>
          <label>
            Window{" "}
            <select
              aria-label="Capture window"
              value={windowMs}
              onChange={(e) => setWindowMs(Number(e.target.value))}
            >
              <option value={2000}>2 s</option>
              <option value={5000}>5 s</option>
              <option value={10000}>10 s</option>
            </select>
          </label>
        </div>
        <output className={armed ? "armed" : ""}>{statusText}</output>
      </div>

      {!!availableKeys.length && (
        <div className="scopeChannels" role="group" aria-label="Select up to 4 channels">
          {availableKeys.map((k) => {
            const idx = activeList.indexOf(k);
            const active = idx !== -1;
            const col = active ? TRACE_COLORS[idx % TRACE_COLORS.length] : "#475569";
            return (
              <button
                key={k}
                type="button"
                className={active ? "chBtn active" : "chBtn"}
                style={{ "--ch-col": col }}
                aria-pressed={active}
                onClick={() => toggleChannel(k)}
              >
                <i style={{ backgroundColor: col }} />
                {k}
              </button>
            );
          })}
        </div>
      )}

      <div className="scopeCanvasWrap">
        <svg
          className="scopePlot"
          viewBox="0 0 600 224"
          preserveAspectRatio="none"
          role="img"
          aria-label={activeList.length ? `${activeList.join(", ")} waveforms` : "No channel available"}
        >
          {activeList.map((k, idx) => {
            const topY = idx * bandH;
            const max = channels[k]?.max || 1;
            const pts = history
              .filter((p) => Number.isFinite(p.values[k]))
              .map((p) => [p.t, p.values[k]]);
            const d = buildStepPath(pts, firstT, span, max, topY, bandH);
            const color = TRACE_COLORS[idx % TRACE_COLORS.length];
            return (
              <g key={k}>
                {idx > 0 && (
                  <line
                    x1="0"
                    y1={topY}
                    x2="600"
                    y2={topY}
                    stroke="#243a56"
                    strokeWidth="1"
                    strokeDasharray="4 4"
                  />
                )}
                <text
                  x="8"
                  y={topY + 14}
                  fill={color}
                  fontSize="11"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {k} (FS {max})
                </text>
                <path
                  d={d}
                  fill="none"
                  stroke={color}
                  strokeWidth="2.2"
                  vectorEffect="non-scaling-stroke"
                />
              </g>
            );
          })}
        </svg>
      </div>

      {history.length ? (
        <div className="scopeTable">
          {activeList.map((k, idx) => {
            const max = channels[k]?.max || 1;
            const pts = history
              .filter((p) => Number.isFinite(p.values[k]))
              .map((p) => [p.t, p.values[k]]);
            const st = computeStats(pts, max);
            const color = TRACE_COLORS[idx % TRACE_COLORS.length];
            return (
              <div className="scopeStatRow" key={k}>
                <span className="chName" style={{ color }}>
                  {k}
                </span>
                <span>
                  Now <b>{st.now}</b>
                </span>
                <span>
                  Min <b>{st.min}</b>
                </span>
                <span>
                  Max <b>{st.maxVal}</b>
                </span>
                <span>
                  Duty <b>{st.duty}%</b>
                </span>
                <span>
                  Edges <b>{st.edges}</b>
                </span>
                <span>
                  Est. <b>{st.hz > 0 ? `${st.hz} Hz` : "DC"}</b>
                </span>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="scopeEmpty">
          {!running
            ? "Start the simulation, then capture waveforms here."
            : armed
              ? `Waiting for a ${trigger} edge on ${activeList[0] || "primary channel"}…`
              : "Waiting for pin updates…"}
        </div>
      )}

      <p>
        Samples displayed states every ~50 ms. Fast changes can be missed. Recording on the board freezes after {windowMs / 1000} s.
        PWM shows commanded duty cycle.
      </p>
      <div className="scopeFoot">
        <button
          type="button"
          disabled={(!hold && !history.length) || !running}
          onClick={() => {
            if (hold) setHistory([]);
            freeze(!hold);
          }}
        >
          {hold ? "New capture" : "Freeze"}
        </button>
        <button type="button" disabled={hold || !running || !activeList.length} onClick={minimize}>
          Record on board
        </button>
        <button type="button" disabled={!history.length} onClick={exportCsv}>
          Export CSV ({activeList.length} ch)
        </button>
      </div>
    </>
  );
}
