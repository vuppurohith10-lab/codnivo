import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import "./scope.css";

// Sample the displayed state only. Never claim instruction or PWM-edge timing.
// Keep sampling out of the workbench render path and bound the recording.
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
          <header>
            <strong>Signal inspector</strong>
            <button
              type="button"
              aria-label="Close signal inspector"
              onClick={() => dialog.current.close()}
            >
              Close
            </button>
          </header>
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

function Recording({ running, latest, background, minimize }) {
  const [name, select] = useState("");
  const [samples, record] = useState([]);
  const [hold, freeze] = useState(false);
  const [channels, setChannels] = useState(() => latest.current());
  const active = name || Object.keys(channels)[0];
  useEffect(() => {
    if (!name && active) select(active);
  }, [active, name]);
  const max = channels[active]?.max || 1;
  useEffect(() => {
    if (hold || !running) return;
    const start = performance.now();
    record([]);
    const sample = () => {
      const pins = latest.current();
      setChannels(pins);
      const v = pins[active]?.value;
      if (Number.isFinite(v))
        record((prev) => [
          ...prev.slice(-199),
          [Math.round(performance.now() - start), v],
        ]);
    };
    sample();
    const timer = setInterval(sample, 50);
    return () => clearInterval(timer);
  }, [active, hold, running, latest]);
  useEffect(() => {
    if (!background) return;
    if (!running) freeze(true);
    const end = setTimeout(() => freeze(true), 5000);
    return () => clearTimeout(end);
  }, [background, running]);
  if (background) return null;
  const first = samples[0]?.[0] ?? 0;
  const span = Math.max(1, (samples.at(-1)?.[0] ?? 0) - first);
  const values = samples.map(([, v]) => v);
  const path = samples
    .map(
      ([ms, v], i) =>
        (i ? "H" : "M") +
        Math.round((600 * (ms - first)) / span) +
        (i ? "V" : " ") +
        (100 - 88 * Math.max(0, Math.min(1, v / max))).toFixed(2),
    )
    .join(" ");
  const changes = values.filter((v, i) => i > 0 && values[i - 1] !== v).length;
  const save = () => {
    const csv = [
      "elapsed_ms,value,scale_max",
      ...samples.map(([ms, v]) => [ms - first, v, max].join(",")),
    ].join("\r\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    link.download =
      "codnivo-" + active.replace(/[^A-Za-z0-9_-]+/g, "-") + ".csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };
  return (
    <>
      <div className="scopeBar">
        <label>
          Channel{" "}
          <select
            aria-label="Signal channel"
            disabled={!active || hold}
            value={active || ""}
            onChange={(e) => {
              select(e.target.value);
              record([]);
            }}
          >
            {Object.keys(channels).map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
        <output>{!running ? "Stopped" : hold ? "Frozen" : "Recording"}</output>
      </div>
      <svg
        className="scopePlot"
        viewBox="0 0 600 112"
        preserveAspectRatio="none"
        role="img"
        aria-label={active ? active + " waveform" : "No channel available"}
      >
        <path
          d={path}
          fill="none"
          stroke="#58edce"
          strokeWidth="2.5"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <div className="scopeStats">
        {samples.length ? (
          <>
            <span>
              Now <b>{values.at(-1)}</b>
            </span>
            <span>
              Min <b>{Math.min(...values)}</b>
            </span>
            <span>
              Max <b>{Math.max(...values)}</b>
            </span>
            <span>{changes} changes</span>
            <span>{samples.length > 1 ? span : 0} ms</span>
          </>
        ) : !running ? (
          "Start the simulation, then open the inspector."
        ) : (
          "Waiting for a pin update…"
        )}
      </div>
      <p>
        Samples the displayed levels about every 50 ms of real time. Fast edges
        can be missed. PWM shows the duty command. Full scale is {max}. Use
        “Record on board” to adjust inputs for five seconds, then reopen this
        tool to see the trace.
      </p>
      <footer>
        <button
          type="button"
          disabled={!active || !running || hold}
          onClick={minimize}
        >
          Record on board
        </button>
        <button
          type="button"
          disabled={!samples.length || !running}
          onClick={() => {
            if (hold) record([]);
            freeze(!hold);
          }}
        >
          {hold ? "New capture" : "Freeze"}
        </button>
        <button type="button" disabled={!samples.length} onClick={save}>
          Export CSV
        </button>
      </footer>
    </>
  );
}
