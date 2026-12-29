import React, { useEffect, useRef, useState } from "react";
import {
  Play,
  Square,
  Power,
  RotateCcw,
  Sun,
  Terminal,
  LayoutDashboard,
  Cpu,
  MonitorPlay,
  Send,
} from "lucide-react";
import {
  SCREEN_W,
  SCREEN_H,
  WALLPAPERS,
  renderPiScreen,
  hitTestPiScreen,
} from "./piScreen";

export default function PiScreenPanel({
  code,
  screenState,
  onAction,
  onCommand,
  onUpdateScreen,
}) {
  const file = useRef(null);
  const canvasRef = useRef(null);
  const inputRef = useRef(null);
  const [cmd, setCmd] = useState("");
  const [pointer, setPointer] = useState({ visible: false, x: 512, y: 300 });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 450);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    renderPiScreen(ctx, {
      ...screenState,
      time: performance.now() * 0.001,
      pointer,
    });
  }, [screenState, pointer, tick]);

  const toScreenCoords = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    return {
      x: Math.round(((e.clientX - rect.left) / rect.width) * SCREEN_W),
      y: Math.round(((e.clientY - rect.top) / rect.height) * SCREEN_H),
    };
  };

  const handleClick = (e) => {
    const { x, y } = toScreenCoords(e);
    const hit = hitTestPiScreen(x, y, screenState);
    if (!hit) return;
    if (hit.action === "focusTerminal") {
      inputRef.current?.focus();
    } else {
      onAction(hit.action);
    }
  };

  const submitCommand = (e) => {
    e.preventDefault();
    const trimmed = cmd.trim();
    if (!trimmed) return;
    onCommand(trimmed);
    if (trimmed.toLowerCase() === "cat main.py") file.current.showModal();
    setCmd("");
  };

  const running =
    screenState.status === "Running" || screenState.status === "Starting";

  return (
    <div className="piscreen-panel">
      <dialog ref={file} className="piSource" aria-label="main.py contents" onClose={()=>inputRef.current?.focus()}>
        <form method="dialog"><strong>main.py</strong><button>Close file</button></form>
        <pre tabIndex={0} aria-label="Python source">{code}</pre>
      </dialog>
      <div className="piscreen-bezel">
        <div className="piscreen-glass">
          <canvas
            ref={canvasRef}
            width={SCREEN_W}
            height={SCREEN_H}
            aria-label="Live interactive Raspberry Pi OS screen"
            onPointerMove={(e) => {
              const pt = toScreenCoords(e);
              setPointer({ visible: true, ...pt });
            }}
            onPointerLeave={() =>
              setPointer((p) => ({ ...p, visible: false }))
            }
            onClick={handleClick}
          />
        </div>
        <div className="piscreen-chin">
          <div className="piscreen-brand">
            <span
              className={"piscreen-led" + (screenState.power ? " on" : "")}
              title={screenState.power ? "Display active" : "Display off"}
            />
            <span>RASPBERRY PI · HDMI-A-1 · 1024×600</span>
          </div>
          <div className="piscreen-hw">
            <button
              className={"screen-chip" + (running ? " danger" : " primary-chip")}
              onClick={() => onAction("run")}
              title={running ? "Stop main.py" : "Run main.py"}
            >
              {running ? (
                <Square fill="currentColor" />
              ) : (
                <Play fill="currentColor" />
              )}
              {running ? "Stop" : "Run main.py"}
            </button>
            <button
              className="screen-chip"
              onClick={() => onAction("reboot")}
              title="Reboot Pi display"
            >
              <RotateCcw />
              Reboot
            </button>
            <button
              className={"screen-chip" + (!screenState.power ? " warn" : "")}
              onClick={() => onAction("power")}
              title={screenState.power ? "Turn monitor off" : "Turn monitor on"}
              aria-pressed={!screenState.power}
            >
              <Power />
              {screenState.power ? "Power" : "Wake"}
            </button>
          </div>
        </div>
      </div>

      <div className="piscreen-toolbar">
        <div className="piscreen-apps" role="group" aria-label="Pi Screen apps">
          {[
            ["desktop", "Desktop", LayoutDashboard],
            ["terminal", "Terminal", Terminal],
            ["gpio", "GPIO", Cpu],
            ["canvas", "Display", MonitorPlay],
          ].map(([id, label, Icon]) => (
            <button
              key={id}
              aria-pressed={screenState.app === id}
              onClick={() => onUpdateScreen({ app: id, menuOpen: false })}
            >
              <Icon />
              {label}
            </button>
          ))}
        </div>

        <label className="piscreen-ctrl" title="Display brightness">
          <Sun />
          <input
            type="range"
            min="35"
            max="100"
            value={screenState.brightness}
            onChange={(e) =>
              onUpdateScreen({ brightness: Number(e.target.value) })
            }
            aria-label="Screen brightness"
          />
          <span>{screenState.brightness}%</span>
        </label>

        <select
          className="piscreen-theme"
          aria-label="Desktop wallpaper"
          value={screenState.wallpaper}
          onChange={(e) => onUpdateScreen({ wallpaper: e.target.value })}
        >
          {Object.entries(WALLPAPERS).map(([key, item]) => (
            <option key={key} value={key}>
              {item.name}
            </option>
          ))}
        </select>
      </div>

      <form className="piscreen-cmd" onSubmit={submitCommand}>
        <span className="cmd-prompt">pi@codnivo:~ $</span>
        <input
          ref={inputRef}
          type="text"
          value={cmd}
          onChange={(e) => {
            setCmd(e.target.value);
            onUpdateScreen({ inputBuffer: e.target.value });
          }}
          placeholder="Type command: help, run, stop, ls, gpio readall, pin 17 on, clear, reboot"
          aria-label="Pi terminal command"
          spellCheck="false"
        />
        <button type="submit" aria-label="Send command" disabled={!cmd.trim()}>
          <Send />
          Enter
        </button>
      </form>
    </div>
  );
}
