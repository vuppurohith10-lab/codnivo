import React, { useEffect, useRef, useState } from "react";
import { Terminal } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";
import "@xterm/xterm/css/xterm.css";
import "./linux.css";
import { boardScripts, pinList, withPins } from "./bashGPIO.js";

const piExamples = [
  ...boardScripts,
  [
    "First script",
    "Print the first argument and current directory.",
    `#!/bin/bash
echo "Device: $1"
pwd
ls -a`,
  ],
  [
    "Processes",
    "Compare the script PID with its parent shell and find them in ps.",
    `echo "PID=$$ parent=$PPID"
ps -o pid,ppid,comm | head
cat /proc/$$/status | head`,
  ],
  [
    "GPIO snapshot",
    "Run the Python circuit, then compare pin levels across two snapshots.",
    `while read -r pin value; do
  echo "GPIO $pin = $value"
done < ~/gpio.tsv`,
  ],
  [
    "Exit status",
    "Missing files produce errors. Change the filename and try again.",
    `file=missing.log
if [[ ! -f "$file" ]]; then
  echo "Missing $file" >&2
  exit 2
fi
cat "$file"`,
  ],
  [
    "Pipelines",
    "Change the threshold and predict which samples will pass.",
    `printf '%s\\n' 42 19 38 27 > samples
awk '$1 >= 30 {print $1}' samples | sort -n`,
  ],
  [
    "My script",
    "Open a .sh file or type your own. Review it before running. This draft lasts until you leave the simulator.",
    '#!/bin/bash\necho "Hello from Bash"',
  ],
];

export default function LinuxLab({
  active,
  levels,
  parts,
  pressed,
  courseExamples,
  lesson = 0,
  memory = 128,
  pythonActive = false,
  setPin,
  onRunning,
  watchBoard,
}) {
  const examples = courseExamples ?? piExamples;
  const requestedScript = useRef(
    new URLSearchParams(location.search).get("bash"),
  );
  const startScript = courseExamples
    ? lesson
    : Math.max(
        0,
        piExamples.findIndex(([name]) => name === requestedScript.current),
      );
  const [ram, setRam] = useState(memory);
  const [requestedRam, requestRam] = useState(memory);
  const screen = useRef(null),
    worker = useRef(),
    term = useRef();
  const [snapshot, showSnapshot] = useState(null);
  const [boot, restart] = useState(0);
  const [status, setStatus] = useState("Booting");
  const [example, choose] = useState(startScript);
  useEffect(() => choose(startScript), [startScript]);
  const [scripts, edit] = useState(() => examples.map((e) => e[2]));
  const script = scripts[example];
  const [sampled, setSampled] = useState({});
  const leds = pinList(parts, "led"),
    buttons = pinList(parts, "button");
  const board = useRef({}),
    allowed = useRef(new Set());
  const wiring = JSON.stringify([leds, buttons]);
  React.useLayoutEffect(() => {
    board.current = { setPin, pythonActive };
    allowed.current.clear();
    setSampled({});
  }, [wiring, setPin, pythonActive, boot, ram]);
  useEffect(() => {
    onRunning?.(status === "Running");
  }, [status, onRunning]);
  const fileInput = useRef(null);
  const [fileError, reportFileError] = useState("");
  async function openScript(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const draft = piExamples.length - 1;
    try {
      if (file.size > 16384) throw Error();
      const source = (await file.text()).replace(/\r\n?/g, "\n");
      if (source.length > 4096 || source.includes("\0") || !source.trim())
        throw Error();
      if (scripts[draft] !== piExamples[draft][2]) {
        // Preserve the custom draft if a second file is selected.
        reportFileError(
          "Save your custom draft and use Restore script in My script before opening another file.",
        );
        return;
      }
      edit((prev) => prev.map((s, i) => (i === draft ? source : s)));
      choose(draft);
      reportFileError("");
    } catch {
      reportFileError(
        "Open a nonempty text script with up to 4,096 characters.",
      );
    }
  }
  function download() {
    const url = URL.createObjectURL(
      new Blob([script + "\n"], { type: "text/plain" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "pi-lab.sh";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  useEffect(() => {
    const w = (worker.current = new Worker(
      new URL("./linux.worker.js", import.meta.url),
      { type: "module" },
    ));
    const t = (term.current = new Terminal({
      fontFamily: '"JetBrains Mono", monospace',
      fontSize: 13,
      scrollback: 750,
      cursorBlink: true,
      screenReaderMode: true,
      theme: { background: "#101a2a", foreground: "#e2ebf8" },
    }));
    showSnapshot(null);
    // Only interpret bounded numeric messages. Never execute or insert guest output as HTML.
    // Limit guest output to one update per LED per display frame. A new
    // circuit or Python run invalidates writes queued by an older script.
    let frame;
    const pending = new Map();
    const flush = () => {
      cancelAnimationFrame(frame);
      frame = undefined;
      for (const [pin, value] of pending) {
        if (!board.current.pythonActive && allowed.current.has(pin))
          board.current.setPin?.(pin, value);
      }
      pending.clear();
    };
    if (!courseExamples) {
      t.parser.registerOscHandler(902, (text) => {
        if (/^([0-9]|1[0-9]|2[0-7]) [01]$/.test(text)) {
          const [pin, value] = text.split(" ").map(Number);
          if (allowed.current.has(pin)) {
            pending.set(pin, value);
            frame ??= requestAnimationFrame(flush);
          }
        }
        return true;
      });
    }
    t.parser.registerOscHandler(901, (text) => {
      if (/^\d{1,8}( \d{1,8}){3}$/.test(text)) {
        const [pid, parent, total, available] = text.split(" ").map(Number);
        if (pid && total && available <= total && total <= ram * 1024)
          showSnapshot({ pid, parent, total, available });
      }
      return true;
    });
    const fit = new FitAddon();
    t.loadAddon(fit);
    t.open(screen.current);
    const resize = new ResizeObserver(() => {
      if (screen.current?.clientWidth) fit.fit();
    });
    resize.observe(screen.current);
    t.writeln(`Starting Linux 6.18  /  ${ram} MiB  /  x86`);
    setStatus("Booting");
    let ready = false;
    const fail = () => {
      w.terminate();
      clearTimeout(timeout);
      ready = false;
      t.writeln(
        "\r\nLinux could not start. Try Reset VM or the Light profile.",
      );
      setStatus("Boot failed");
    };
    const timeout = setTimeout(() => {
      if (!ready) fail();
    }, 90000);
    t.parser.registerOscHandler(900, (msg) => {
      if (msg === "ready") {
        flush();
        allowed.current.clear();
        ready = true;
        clearTimeout(timeout);
        setStatus("Ready");
      }
      return true;
    });
    w.onerror = fail;
    w.onmessage = ({ data }) => {
      if (data.failed) return fail();
      if (data.out) t.write(data.out);
    };
    t.onData((input) => {
      if (!ready) return;
      if (input.includes("\r")) setStatus("Running");
      w.postMessage({ input });
    });
    w.postMessage({
      memory: ram,
      base: new URL("./linux/", document.baseURI).href,
    });
    return () => {
      clearTimeout(timeout);
      cancelAnimationFrame(frame);
      resize.disconnect();
      w.terminate();
      t.dispose();
    };
  }, [boot, ram, courseExamples]);
  const visibleOrRunning = active || (!courseExamples && status === "Running");
  useEffect(() => {
    const pause = () =>
      worker.current.postMessage({
        pause: !visibleOrRunning || document.hidden,
      });
    pause();
    document.addEventListener("visibilitychange", pause);
    return () => document.removeEventListener("visibilitychange", pause);
  }, [visibleOrRunning, boot, ram]);
  function inspect() {
    const command = String.raw`printf '\033]901;%s %s %s\007' "$$" "$PPID" "$(awk '/^MemTotal:|^MemAvailable:/{print $2}' /proc/meminfo | xargs)"`;
    worker.current.postMessage({ input: "\x15" + command + "\r" });
    setStatus("Running");
  }
  const send = () => {
    const snapshot = { ...levels };
    for (const part of parts) {
      if (part.kind === "button")
        snapshot[part.pin] = {
          value: pressed[part.pin] || sampled[part.pin] ? 1 : 0,
        };
      else snapshot[part.pin] ??= { value: 0 };
    }
    const pins = Object.entries(snapshot)
      .filter(([k]) => /^\d+$/.test(k))
      .map(([pin, s]) => pin + "\t" + (Number(s.value) || 0) + "\n")
      .join("");
    const targets = pythonActive ? [] : leds;
    allowed.current = new Set(targets);
    worker.current.postMessage({
      script: courseExamples ? script : withPins(script, targets, buttons),
      pins,
    });
    setStatus("Running");
    term.current.focus();
  };
  return (
    <section
      hidden={!active}
      className="linuxLab"
      aria-label="Linux and Bash lab"
    >
      <div className="linuxTools">
        <strong>Linux · Bash</strong>
        <select
          aria-label="Linux memory"
          value={requestedRam}
          onChange={(e) => requestRam(Number(e.target.value))}
        >
          <option value="128">Light · 128 MiB</option>
          <option value="256">Medium · 256 MiB</option>
        </select>
        <span role="status">{status}</span>
        {requestedRam !== ram && (
          <div className="linuxRamConfirm">
            <span>Using {ram} MiB. Restarting discards guest files.</span>
            <button onClick={() => setRam(requestedRam)}>
              Restart with {requestedRam} MiB
            </button>
            <button onClick={() => requestRam(ram)}>Cancel</button>
          </div>
        )}
        <button
          disabled={status !== "Ready"}
          onClick={inspect}
          title="Replace the current command to read the shell PID, PPID and /proc/meminfo"
        >
          Inspect system
        </button>
        <button onClick={() => worker.current.postMessage({ input: "\x03" })}>
          Ctrl+C
        </button>
        <button
          title="Discard guest files and reboot Linux"
          disabled={requestedRam !== ram}
          onClick={() => restart((n) => n + 1)}
        >
          Reset VM
        </button>
        {!courseExamples && (
          <div className="linuxPins">
            {leds.map((pin) => (
              <span
                className="linuxLamp"
                key={pin}
                data-level={levels[pin]?.value ? 1 : 0}
              >
                BCM {pin} · {levels[pin]?.value ? "ON" : "OFF"}
              </span>
            ))}
            {buttons.map((pin) => (
              <button
                key={pin}
                aria-pressed={!!sampled[pin]}
                onClick={() =>
                  setSampled((prev) => ({ ...prev, [pin]: !prev[pin] }))
                }
              >
                Sample BCM {pin} · {sampled[pin] ? "held" : "released"}
              </button>
            ))}
            {pythonActive ? (
              <strong>Stop Python to drive LEDs</strong>
            ) : !leds.length ? (
              <span>Add an LED in Build circuit</span>
            ) : null}
            {watchBoard && <button onClick={watchBoard}>Watch in 3D</button>}
          </div>
        )}
        {snapshot && (
          <output className="osSnapshot">
            <b>Shell PID {snapshot.pid}</b>
            <span>Parent {snapshot.parent}</span>
            <meter
              aria-label="Available memory"
              min={0}
              max={snapshot.total}
              value={snapshot.available}
            />
            <span>
              {Math.round(snapshot.available / 1024)} /{" "}
              {Math.round(snapshot.total / 1024)} MiB available
            </span>
          </output>
        )}
      </div>
      <div ref={screen} className="linuxConsole" />
      <div className="linuxTools">
        {!courseExamples && (
          <select
            aria-label="Bash example"
            value={example}
            onChange={(e) => choose(Number(e.target.value))}
          >
            {examples.map(([name], i) => (
              <option key={name} value={i}>
                {i + 1}. {name}
              </option>
            ))}
          </select>
        )}
        <>
          {courseExamples ? (
            <strong>{examples[example][0]}</strong>
          ) : (
            <>
              <input
                hidden
                aria-label="Open Bash file"
                type="file"
                ref={fileInput}
                accept=".sh,text/x-shellscript,text/plain"
                onChange={openScript}
              />
              <button onClick={() => fileInput.current.click()}>
                Open .sh
              </button>
              <button onClick={download}>Save .sh</button>
            </>
          )}
          <button
            onClick={() => {
              reportFileError("");
              edit(scripts.map((s, i) => (i === example ? examples[i][2] : s)));
            }}
          >
            Restore script
          </button>
        </>
        <button
          className="linuxRun"
          disabled={status !== "Ready" || !script.trim()}
          onClick={send}
        >
          Run Bash
        </button>
      </div>
      <small>
        {fileError && <span role="alert">{fileError} </span>}
        {courseExamples
          ? "Edit the script and press Run Bash. Each run replaces ~/lab.sh and passes sensor-1 as $1."
          : examples[example][1]}
      </small>
      <textarea
        spellCheck={false}
        aria-label="Bash script"
        onKeyDown={(e) => {
          if (
            !courseExamples &&
            (e.ctrlKey || e.metaKey) &&
            e.key.toLowerCase() === "s"
          ) {
            e.preventDefault();
            download();
            return;
          }
          if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
            e.preventDefault();
            e.stopPropagation();
            if (status === "Ready" && script.trim()) send();
          }
        }}
        value={script}
        maxLength={4096}
        onChange={(e) =>
          edit(scripts.map((s, i) => (i === example ? e.target.value : s)))
        }
      />
      <small>
        Alpine Linux x86 · Temporary files · No network
        {!courseExamples && (
          <>
            {" "}
            · <code>gpio_read 17</code> reads the starting sample.{" "}
            <code>gpio_write 17 1</code> lights a connected LED. Run Bash adds
            these helpers to ~/lab.sh.
          </>
        )}{" "}
        <a href="./linux/NOTICE.txt" target="_blank" rel="noreferrer">
          Linux licenses
        </a>{" · "}
        <a href="/source" target="_blank" rel="noreferrer">Source code</a>
      </small>
    </section>
  );
}
