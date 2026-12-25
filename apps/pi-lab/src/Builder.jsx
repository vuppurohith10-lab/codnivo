import React, { useState, useRef, useEffect } from "react";
import {Selection} from "./Motion";
import { createScene } from "./scene";
import {
  Box,
  Scan,
  AudioLines,
  Thermometer,
  ToggleRight,
  Radar,
  CircleDot,
  MonitorPlay,
  Move3d,
  Radio,
  Rotate3d,
  Camera,
  ChartNoAxesColumn,
  CloudSun,
  CodeXml,
  Cpu,
  Grid3x3,
  Lightbulb,
  Monitor,
  MousePointerClick,
  Plus,
  Redo2,
  Search,
  Sun,
  Trash2,
  Undo2,
  X,
  Cable,
} from "lucide-react";
import {
  catalog,
  connections,
  createPart,
  validate,
  exampleCode,
  usesPin,
  isGPIO,
  cameras,
  port,
  nameOf,
  hex,
} from "./devices";
import { colors, pins, gpio } from "./circuits";

const icons = {
  tft: MonitorPlay,
  dht: Thermometer,
  relay: ToggleRight,
  pir: Radar,
  ring: CircleDot,
  buzzer: AudioLines,
  servo: Rotate3d,
  ultrasonic: Radio,
  imu: Move3d,
  lcd: Monitor,
  bme: CloudSun,
  lux: Sun,
  oled: Monitor,
  adc: ChartNoAxesColumn,
  matrix: Grid3x3,
  camera: Camera,
  led: Lightbulb,
  button: MousePointerClick,
};
export function SymbolIcon({ kind }) {
  const Icon = icons[kind];
  return (
    <span className="symbol" style={{ "--accent": catalog[kind].color }}>
      <Icon />
    </span>
  );
}

function Library({ active, onChoose, drag = false }) {
  const [query, set] = useState("");
  const [bus, filter] = useState("All");
  const options = Object.keys(catalog)
    .filter((kind) => bus === "All" || catalog[kind].bus === bus)
    .filter((kind) =>
      [
        kind,
        catalog[kind].name,
        catalog[kind].bus.replace("²", "2"),
        catalog[kind].hint,
        catalog[kind].api,
        ...(kind === "camera" ? cameras : []),
      ]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase().replace("²", "2")),
    );
  return (
    <div className="library">
      <div className="search">
        <Search />
        <input
          type="search"
          aria-label="Search components"
          placeholder="Find a component"
          value={query}
          onChange={(e) => set(e.target.value)}
        />
      </div>
      <Selection className="bus-filter" value={bus}>
        {["All", "GPIO", "I²C", "SPI", "CSI"].map((k) => (
          <button
            key={k}
            aria-label={"Filter " + k}
            onClick={() => filter(k)}
            aria-pressed={k === bus}
          >
            {k}
          </button>
        ))}
      </Selection>
      <div className="catalog" key={bus}>
        {options.map((kind) => (
          <button
            key={kind}
            aria-label={catalog[kind].name}
            aria-pressed={active === kind}
            draggable={drag}
            onDragStart={(e) =>
              e.dataTransfer.setData("application/x-codnivo-part", kind)
            }
            onClick={() => onChoose(kind)}
          >
            <SymbolIcon kind={kind} />
            <span>
              {catalog[kind].name}
              <small>{catalog[kind].hint}</small>
            </span>
            {drag ? <Plus /> : <b>{catalog[kind].bus}</b>}
          </button>
        ))}
        {!options.length && <p>No matching components</p>}
      </div>
    </div>
  );
}
function Properties({ p, change, issue }) {
  const spec = catalog[p.kind];
  return (
    <section className="properties" key={p.kind}>
      <div className="chosen">
        <SymbolIcon kind={p.kind} />
        <span>
          {nameOf(p)}
          <small>{spec.api}</small>
        </span>
      </div>
      {p.kind === "led" && (
        <div className="field">
          Color <span>{p.color}</span>
          <div className="swatches">
            {Object.entries(colors).map(([name, color]) => (
              <button
                key={name}
                onClick={() => change({ ...p, color: name })}
                aria-label={name}
                aria-pressed={p.color === name}
                title={name}
                style={{ background: color }}
              />
            ))}
          </div>
        </div>
      )}
      {p.kind === "ultrasonic" && (
        <label className="field">
          Trigger
          <select
            value={p.trigger}
            onChange={(e) => change({ ...p, trigger: +e.target.value })}
          >
            {gpio.map((n) => (
              <option key={n} value={n}>
                GPIO {n}
              </option>
            ))}
          </select>
        </label>
      )}
      {usesPin(p) ? (
        <label className="field">
          {p.kind === "ultrasonic" ? "Echo" : "GPIO connection"}
          <select
            aria-label="GPIO connection"
            value={p.pin}
            onChange={(e) => change({ ...p, pin: +e.target.value })}
          >
            {gpio.map((n) => (
              <option key={n} value={n}>
                GPIO {n} · Physical pin {pins.indexOf(n) + 1}
              </option>
            ))}
          </select>
        </label>
      ) : p.kind === "camera" ? (
        <label className="field">
          Camera model
          <select
            value={p.model}
            onChange={(e) => change({ ...p, model: e.target.value })}
          >
            {cameras.map((m, i) => (
              <option key={m} value={m}>
                {m} · {["IMX219", "IMX708", "IMX477"][i]}
              </option>
            ))}
          </select>
        </label>
      ) : spec.address ? (
        <label className="field">
          I²C address
          <select
            value={p.address}
            onChange={(e) => change({ ...p, address: +e.target.value })}
          >
            {spec.address.map((n) => (
              <option key={n} value={n}>
                {hex(n)}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <label className="field">
          Chip select
          <select
            value={p.ce}
            onChange={(e) => change({ ...p, ce: +e.target.value })}
          >
            <option value="0">CE0 · GPIO 8</option>
            <option value="1">CE1 · GPIO 7</option>
          </select>
        </label>
      )}
      {p.kind === "tft" &&
        ["dc", "rst"].map((key) => (
          <label className="field" key={key}>
            {key === "dc" ? "Data / command" : "Reset pin"}
            <select
              value={p[key]}
              onChange={(e) => change({ ...p, [key]: +e.target.value })}
            >
              {gpio.map((n) => (
                <option key={n} value={n}>
                  GPIO {n}
                </option>
              ))}
            </select>
          </label>
        ))}
      {issue && (
        <p className="issue" role="alert">
          {issue}
        </p>
      )}
      <div className="wires">
        <b>Connections</b>
        {connections(p).map(([label, n]) => (
          <div key={label}>
            <span>{label}</span>
            <span>
              {typeof n === "number" ? "GPIO " + n : n}
              {n !== "CSI" ? " · Pin " + (pins.indexOf(n) + 1) : " · CAM0"}
            </span>
          </div>
        ))}
      </div>
      <p>
        {p.kind === "ultrasonic"
          ? "Echo uses a simulated voltage divider."
          : p.kind === "servo"
            ? "Servo movement follows the PWM signal."
            : p.kind === "camera"
              ? "Python will request your system camera. Choose Virtual scene in Devices to use a generated landscape."
              : p.kind === "led"
                ? "Includes a 330 Ω resistor."
                : p.kind === "button"
                  ? "Hold to connect to ground. Use an internal pull-up."
                  : p.kind === "matrix"
                    ? "The module models a 3.3 V to 5 V logic interface."
                    : "Change inputs and see live data in Devices."}
      </p>
    </section>
  );
}
export function Configure({ parts, index, pin, save, close, Dialog }) {
  const add = index === -1;
  const [generate, setGenerate] = useState(false);
  const [part, set] = useState(parts[index] || createPart("led", parts, pin));
  const next = add
    ? [...parts, part]
    : parts.map((p, i) => (i === index ? part : p));
  const issue = validate(next);
  return (
    <Dialog
      title={add ? "Add component" : "Edit component"}
      close={close}
      extra="part-dialog"
    >
      <div className="configure">
        <Library
          active={part.kind}
          onChoose={(kind) =>
            set(
              createPart(
                kind,
                parts.filter((_, i) => i !== index),
                pin,
              ),
            )
          }
        />
        <Properties p={part} change={set} issue={issue} />
      </div>
      <label className="generate">
        <input
          type="checkbox"
          checked={generate}
          onChange={(e) => setGenerate(e.target.checked)}
        />
        Replace main.py with generated Python
      </label>
      <div className="modalbuttons">
        {!add && (
          <button
            className="remove"
            onClick={() => {
              const rest = parts.filter((_, i) => i !== index);
              save(rest, generate ? exampleCode(rest) : undefined);
            }}
          >
            <Trash2 />
            Remove
          </button>
        )}
        <button className="soft" onClick={close}>
          Cancel
        </button>
        <button
          className="primary"
          disabled={!!issue}
          onClick={() => save(next, generate ? exampleCode(next) : undefined)}
        >
          {add ? "Add component" : "Apply"}
        </button>
      </div>
    </Dialog>
  );
}

function Diagram({ parts, selected, choose, add }) {
  const [drag, setDrag] = useState(false);
  return (
    <section
      className={"diagram" + (drag ? " dragging" : "")}
      onDragOver={(e) => {
        e.preventDefault();
        setDrag(true);
      }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDrag(false);
        const k = e.dataTransfer.getData("application/x-codnivo-part");
        if (Object.hasOwn(catalog, k)) add(k);
      }}
    >
      <div className="drawing">
        <div className="pi-block">
          <div>
            <Cpu />
            Pi 4 B
          </div>
          {parts.map((p, i) => (
            <button
              key={i}
              aria-label={"Select " + nameOf(p)}
              onClick={() => choose(i)}
            >
              <span>{port(p)}</span>
              <i style={{ background: catalog[p.kind].color }} />
            </button>
          ))}
          {!parts.length && <span>J8 · CSI</span>}
        </div>
        <div className="nodes">
          {parts.map((p, i) => (
            <div key={i} style={{ "--accent": catalog[p.kind].color }}>
              <span className="lead">
                <b>
                  {p.kind === "camera"
                    ? "15-pin"
                    : isGPIO(p)
                      ? "GPIO"
                      : catalog[p.kind].bus}
                </b>
              </span>
              <button aria-pressed={i === selected} onClick={() => choose(i)}>
                <SymbolIcon kind={p.kind} />
                <span>
                  {nameOf(p)}
                  <small>
                    {connections(p)
                      .map(([label]) => label)
                      .join(" · ")}
                  </small>
                </span>
              </button>
            </div>
          ))}
          {!parts.length && (
            <span className="empty">
              Click or drag a part here from the library.
            </span>
          )}
        </div>
      </div>
    </section>
  );
}

function CircuitPreview({ parts, choose, add, route }) {
  const canvas = useRef(),
    scene = useRef(),
    actions = useRef();
  const [failed, setFailed] = useState(false);
  const [hover, setHover] = useState();
  actions.current = { choose, route };
  useEffect(() => {
    const element = canvas.current;
    if (
      !element.getContext("webgl2", {
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      })
    ) {
      setFailed(true);
      return;
    }
    const rig = createScene(element, {
      preview: true,
      onHover: setHover,
      onPin: (i) => actions.current.route(i),
      onComponent: (i) => actions.current.choose(i),
    });
    scene.current = rig;
    return () => {
      rig.destroy();
      scene.current = null;
    };
  }, []);
  useEffect(() => scene.current?.setParts(parts), [parts]);
  return (
    <section
      className="circuit-preview"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        const kind = e.dataTransfer.getData("application/x-codnivo-part");
        if (Object.hasOwn(catalog, kind)) add(kind);
      }}
    >
      {failed ? (
        <p>3D preview requires WebGL 2. Use Wiring to edit this circuit.</p>
      ) : (
        <>
          <canvas ref={canvas} aria-label="Draft circuit in 3D" />
          <button
            aria-label="Fit draft"
            className="icon"
            title="Fit draft"
            onClick={() => scene.current.reset()}
          >
            <Scan />
          </button>
          {hover && (
            <div className="tip" style={{ left: hover.x, top: hover.y }}>
              {hover.label}
            </div>
          )}
        </>
      )}
    </section>
  );
}

export function Builder({ parts, close, save, Dialog }) {
  const [history, setHistory] = useState([parts]);
  const [pos, setPos] = useState(0),
    [selected, choose] = useState(0),
    [generate, setGenerate] = useState(false);
  const [message, say] = useState("");
  const [preview, showPreview] = useState(false);
  const board = history[pos],
    p = board[selected];
  const issue = validate(board);
  const scrollRef = useRef();
  function update(next, index) {
    const steps = [...history.slice(0, pos + 1), next].slice(-60);
    setHistory(steps);
    setPos(steps.length - 1);
    choose(Math.max(0, index));
    say("");
  }
  function jump(to) {
    setPos(to);
    choose(Math.max(0, Math.min(selected, history[to].length - 1)));
    say("");
  }
  function add(kind) {
    const obj = createPart(kind, board);
    const next = [...board, obj];
    const reason = validate(next);
    if (reason) {
      say(reason);
      return;
    }
    update(next, board.length);
    requestAnimationFrame(() => {
      const pane = scrollRef.current?.querySelector(".diagram");
      if (pane) pane.scrollTop = pane.scrollHeight;
    });
  }
  function route(index) {
    const n = pins[index];
    if (!p) return say("Choose a part from the library first.");
    let next;
    if (usesPin(p) && typeof n === "number") next = { ...p, pin: n };
    else if (catalog[p.kind].bus === "SPI" && (n === 7 || n === 8))
      next = { ...p, ce: 8 - n };
    else
      return say(
        usesPin(p)
          ? "Choose a numbered GPIO pin."
          : catalog[p.kind].bus === "SPI"
            ? "Choose GPIO 8 for CE0 or GPIO 7 for CE1."
            : "This module uses fixed bus connections.",
      );
    const updated = board.map((v, i) => (i === selected ? next : v));
    const reason = validate(updated);
    if (reason) return say(reason);
    update(updated, selected);
  }
  const code = exampleCode(board);
  return (
    <Dialog title="Build circuit" close={close} extra="build-dialog">
      <div className="builder" ref={scrollRef}>
        <aside>
          <strong>Component library</strong>
          <Library drag onChoose={add} />
        </aside>
        <div className="diagram-panel">
          <div className="diagram-tools">
            <button
              aria-pressed={!preview}
              onClick={() => {
                showPreview(false);
                say("");
              }}
            >
              <Cable />
              Wiring
            </button>
            <button
              aria-pressed={preview}
              onClick={() => {
                showPreview(true);
                say("");
              }}
            >
              <Box />
              3D preview
            </button>
            <span>{board.length} connected</span>
            <button
              title="Undo"
              aria-label="Undo"
              disabled={!pos}
              onClick={() => jump(pos - 1)}
            >
              <Undo2 />
            </button>
            <button
              title="Redo"
              aria-label="Redo"
              disabled={pos === history.length - 1}
              onClick={() => jump(pos + 1)}
            >
              <Redo2 />
            </button>
            <button onClick={() => update([], 0)} disabled={!board.length}>
              Clear
            </button>
          </div>
          {preview ? (
            <>
              <CircuitPreview
                parts={board}
                choose={(i) => {
                  choose(i);
                  say("");
                }}
                add={add}
                route={route}
              />
              <div className="draft-hint">
                {p ? nameOf(p) + " · " + port(p) : "No devices connected"}
                <small>
                  Click a part to select it. Click a GPIO or chip select pin to
                  rewire.
                </small>
              </div>
            </>
          ) : (
            <Diagram
              parts={board}
              selected={selected}
              choose={(i) => {
                say("");
                choose(i);
              }}
              add={add}
            />
          )}
          {message && (
            <div role="alert" className="issue">
              {message}
            </div>
          )}
        </div>
        <aside className="inspector">
          {p ? (
            <>
              <Properties
                p={p}
                change={(obj) =>
                  update(
                    board.map((v, i) => (i === selected ? obj : v)),
                    selected,
                  )
                }
                issue={issue}
              />
              <button
                className="remove"
                onClick={() =>
                  update(
                    board.filter((_, i) => i !== selected),
                    selected - 1,
                  )
                }
              >
                <Trash2 /> Remove component
              </button>
            </>
          ) : (
            <p>Choose a component to configure its connections.</p>
          )}
        </aside>
      </div>
      <div className="modalbuttons">
        <label className="generate">
          <input
            type="checkbox"
            checked={generate}
            onChange={(e) => setGenerate(e.target.checked)}
          />
          <CodeXml />
          Replace main.py with generated Python
        </label>
        <button className="soft" onClick={close}>
          Cancel
        </button>
        <button
          className="primary"
          onClick={() => save(board, generate ? code : undefined)}
          disabled={!!issue}
        >
          Apply circuit
        </button>
      </div>
    </Dialog>
  );
}
