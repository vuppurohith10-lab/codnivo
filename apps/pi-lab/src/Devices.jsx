import React, { useEffect, useState, useRef } from "react";
import {
  Activity, Camera, ScanLine,
  Download,
  Radio,
  Settings2,
  SlidersHorizontal,
} from "lucide-react";
import { sensorFields, nameOf, port, isGPIO, slots } from "./devices";
import { SymbolIcon } from "./Builder";
import { drawDisplay } from "./raster";

export function usePreview(bytes) {
  const [frame, setFrame] = useState(null);
  useEffect(() => {
    if (!bytes?.length) {
      setFrame(null);
      return;
    }
    let active = true;
    createImageBitmap(new Blob([bytes], { type: "image/jpeg" }))
      .then((bitmap) => {
        if (active) {
          const frame = document.createElement("canvas");
          frame.width = bitmap.width;
          frame.height = bitmap.height;
          frame.getContext("2d").drawImage(bitmap, 0, 0);
          setFrame(frame);
        }
        bitmap.close();
      })
      .catch(() => {
        if (active) setFrame(null);
      });
    return () => {
      active = false;
    };
  }, [bytes]);
  return frame;
}

function Preview({ frame }) {
  const ref = useRef();
  useEffect(() => {
    ref.current.getContext("2d").drawImage(frame, 0, 0);
  }, [frame]);
  return (
    <canvas
      className="preview"
      ref={ref}
      width={frame.width}
      height={frame.height}
      aria-label="Pi camera preview"
    />
  );
}
function Raster({ kind, bytes }) {
  const ref = useRef();
  const oled = kind === "oled",
    lcd = kind === "lcd",
    tft = kind === "tft";
  useEffect(() => drawDisplay(ref.current, kind, bytes), [kind, bytes]);
  return (
    <canvas
      aria-label={
        tft
          ? "TFT LCD"
          : kind === "ring"
            ? "NeoPixel ring"
            : oled
              ? "OLED display"
              : lcd
                ? "LCD display"
                : "LED matrix"
      }
      className={"raster " + kind}
      ref={ref}
      width={tft ? 320 : oled ? 128 : lcd ? 400 : 160}
      height={tft ? 240 : oled ? 64 : lcd ? 120 : 160}
    />
  );
}
function exportPhoto(photo) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([photo.bytes], { type: photo.mime }));
  a.download =
    photo.name.replace(/[^a-z0-9_.-]/gi, "_").replace(/\.[^.]+$/, "") +
    (photo.mime === "image/png" ? ".png" : ".jpg");
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function Detections({ bytes }) {
  if (!bytes?.length) return null;
  let result;
  try {
    result = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
  if (!Array.isArray(result?.items) || typeof result.model !== "string")
    return null;
  return (
    <section aria-label="Live detections" className="vision-results">
      <div>
        <strong>{result.model}</strong>
        <span>
          {result.items.length} detected · {Number(result.ms)} ms
        </span>
      </div>
      {result.items.slice(0, 8).map((item, i) => (
        <div key={i}>
          <b>{String(item.label)}</b>
          <span className="confidence" role="meter" aria-valuemin={0} aria-valuemax={100}
            aria-valuenow={Math.round(100*item.confidence)} aria-label={String(item.label)}>
            <i style={{transform:"scaleX("+Math.min(1,Math.max(0,Number(item.confidence)))+")"}}/>
          </span>
          <span>{Math.round(100 * item.confidence)}%</span>
        </div>
      ))}
    </section>
  );
}

export function Devices({ sim, parts, settings, onSample, edit, frame, ai }) {
  const [filter, setFilter] = useState("All");
  const [frozen, freeze] = useState(null);
  useEffect(() => {
    if (sim.activity.total === 0) freeze(null);
  }, [sim.activity.total]);
  const [channel, setChannel] = useState(0);
  const { traffic, total } = frozen || sim.activity;
  const records = traffic
    .filter((row) => filter === "All" || row.bus === filter)
    .reverse();
  return (
    <div className="devices">
      <div className="devices-title">
        <SlidersHorizontal />
        Device controls
        <button className="link" onClick={() => edit(-1)}>
          + Connect
        </button>
      </div>
      <div className="device-cards" data-vision={ai}>
        {parts.map((p, index) => {
          const { kind, pin } = p;
          const fields = sensorFields[kind];
          return (
            <article key={kind + index} className={"module " + kind} style={{"--order":Math.min(index,5)}}>
              <div className="unit-title">
                <SymbolIcon kind={kind} />
                <span>
                  {nameOf(p)}
                  <small>{port(p)}</small>
                </span>
                <button
                  className="icon"
                  title="Configure"
                  aria-label={"Settings for " + nameOf(p)}
                  onClick={() => edit(index)}
                >
                  <Settings2 />
                </button>
              </div>
              {kind === "camera" && (
                <>
                  <label className="camera-source">
                    Camera source
                    <select
                      aria-label="Camera source"
                      value={sim.cameraSource}
                      disabled={sim.active}
                      onChange={(e) => sim.setCameraSource(e.target.value)}
                    >
                      <option value="system">System camera</option>
                      <option value="sample">Sample photo</option>
                      <option value="virtual">Virtual scene</option>
                    </select>
                  </label>
                  <div
                    role="status"
                    className={"camera-status " + sim.cameraStatus}
                  >
                    {sim.cameraSource === "sample"
                      ? "NASA sample · Camera off"
                      : sim.cameraSource === "virtual"
                        ? "Generated landscape"
                        : sim.cameraStatus === "live"
                          ? "Live · System camera ready"
                          : sim.cameraStatus === "requesting"
                            ? "Allow camera access in your browser popup…"
                            : sim.cameraStatus === "unavailable"
                              ? sim.cameraError ||
                                "Camera unavailable. Allow permissions or switch to Virtual scene."
                              : "Click Enable camera (or Run) to request camera permission. Video only."}
                  </div>
                  {sim.cameraSource === "system" && (
                    <div className="camera-actions">
                      <button
                        type="button"
                        className="soft"
                        disabled={sim.active || sim.cameraStatus === "requesting"}
                        onClick={() => sim.requestCamera?.(sim.cameraFacing || "user")}
                      >
                        <Camera />
                        {sim.cameraStatus === "live"
                          ? "Camera ready"
                          : sim.cameraStatus === "requesting"
                            ? "Requesting…"
                            : "Enable camera"}
                      </button>
                      <button
                        type="button"
                        className="soft"
                        disabled={sim.active || sim.cameraStatus === "requesting"}
                        onClick={() =>
                          sim.requestCamera?.(
                            sim.cameraFacing === "environment" ? "user" : "environment",
                          )
                        }
                        title="Switch between front and rear camera"
                      >
                        {sim.cameraFacing === "environment" ? "Front cam" : "Rear cam"}
                      </button>
                      {["live", "requesting"].includes(sim.cameraStatus) && !sim.active && (
                        <button
                          type="button"
                          className="soft"
                          onClick={() => sim.stopCamera?.()}
                        >
                          Turn off
                        </button>
                      )}
                    </div>
                  )}
                  <div className={"camera-frame"+(frame?" ready":sim.active?" loading":"")}>
                  {frame ? (
                    <Preview frame={frame} />
                  ) : (
                    <div className="standby">{ai?<ScanLine/>:<Camera/>}
                      {sim.active ? sim.cameraStatus==="requesting"?"Waiting for permission":ai?"Starting detection":"Opening camera":"Waiting for capture"}
                    </div>
                  )}
                  </div>
                  <Detections bytes={sim.displays.vision} />
                  {frame && (
                    <button
                      className="link photo"
                      onClick={() =>
                        exportPhoto({
                          name: "preview.jpg",
                          mime: "image/jpeg",
                          bytes: sim.displays.camera,
                        })
                      }
                    >
                      <Download /> Save preview
                    </button>
                  )}
                  {sim.photo && (
                    <button
                      className="link photo"
                      onClick={() => exportPhoto(sim.photo)}
                    >
                      <Download />
                      Download capture
                    </button>
                  )}
                </>
              )}
              {["matrix", "oled", "lcd", "ring", "tft"].includes(kind) && (
                <Raster kind={kind} bytes={sim.displays[kind]} />
              )}
              {kind === "relay" && (
                <div
                  className={
                    "standby" + (sim.levels[pin]?.value ? " energized" : "")
                  }
                >
                  {sim.levels[pin]?.value
                    ? "Relay on · NO closed"
                    : "Relay off · NC closed"}
                </div>
              )}
              {kind === "pir" && (
                <button
                  className="soft manual"
                  aria-pressed={!!settings.pir[0]}
                  onClick={() => onSample("pir", 0, 1 - settings.pir[0])}
                >
                  {settings.pir[0] ? "Clear motion" : "Trigger motion"}
                </button>
              )}
              {kind === "servo" && (
                <div
                  className="servo-dial"
                  style={{
                    "--angle":
                      Math.min(
                        90,
                        Math.max(
                          -90,
                          Math.round(
                            ((sim.levels[pin]?.value || 0.075) - 0.075) * 3600,
                          ),
                        ),
                      ) + "deg",
                  }}
                >
                  <i />
                  {sim.levels[pin]?.value
                    ? (sim.levels[pin].value * 100).toFixed(1) + "% duty"
                    : "Idle"}
                </div>
              )}
              {kind === "buzzer" && (
                <div className="standby">
                  {sim.levels[pin]?.value ? "● Active" : "○ Silent"}
                </div>
              )}
              {kind === "adc" && (
                <div className="channels">
                  {fields.map((_, i) => (
                    <button
                      key={i}
                      onClick={() => setChannel(i)}
                      aria-pressed={channel === i}
                    >
                      {i}
                    </button>
                  ))}
                </div>
              )}
              {fields?.map(([label, unit, min, max, step], i) => {
                if (
                  kind === "pir" ||
                  (kind === "adc" && i !== channel) ||
                  (kind === "camera" && i === 2 && !ai)
                )
                  return null;
                const v = settings[kind][i];
                return (
                  <label className="sensor" key={i}>
                    {label}
                    <span className="sensor-value">
                      {v}
                      {unit}
                      {kind === "adc"
                        ? " · " + ((v * 3.3) / 1023).toFixed(2) + " V"
                        : ""}
                    </span>
                    <input
                      aria-label={label}
                      type="range"
                      value={v}
                      min={min}
                      max={max}
                      step={step}
                      onChange={(e) => onSample(kind, i, +e.target.value)}
                    />
                  </label>
                );
              })}
              {isGPIO(p) && (
                <button
                  className="soft manual"
                  disabled={kind === "led" && sim.active}
                  onClick={() =>
                    kind === "led"
                      ? sim.setManualPin(pin, sim.levels[pin]?.value ? 0 : 1)
                      : sim.input(pin, !sim.pressed[pin])
                  }
                >
                  {kind === "led"
                    ? sim.levels[pin]?.value
                      ? "LED on"
                      : "LED off"
                    : sim.pressed[pin]
                      ? "Release button"
                      : "Press button"}
                </button>
              )}
              {!isGPIO(p) && (
                <div className="port-list">
                  {kind === "camera"
                    ? "CSI ribbon · CAM0"
                    : slots(p)
                        .map(([n, pin]) => n + " " + pin)
                        .join(" · ")}
                </div>
              )}
            </article>
          );
        })}
        {!parts.length && <p>Connect a device to see its controls.</p>}
      </div>
      <section className="analyzer">
        <div className="devices-title">
          <Activity />
          Bus monitor <span>{total.toLocaleString("en-US")} transfers</span>
          <button
            className="trace-freeze"
            disabled={!total}
            onClick={() => freeze(frozen ? null : sim.activity)}
          >
            {frozen ? "Resume" : "Pause"}
          </button>
          <select
            aria-label="Filter bus"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            {["All", "I²C", "SPI", "CSI"].map((b) => (
              <option key={b}>{b}</option>
            ))}
          </select>
        </div>
        <div className="transactions">
          {records.slice(0, 40).map((row) => (
            <div className="record" key={row.id}>
              <span>#{row.id}</span>
              <b>{row.bus}</b>
              <span>{row.device}</span>
              <strong>{row.op}</strong>
              <span>{row.detail}</span>
            </div>
          ))}
          {!records.length && (
            <div className="no-events">
              <Radio />
              Run a bus or camera example to inspect its transfers.
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
