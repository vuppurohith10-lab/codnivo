import React, { useEffect, useRef, useState } from "react";
import { Terminal } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";
import "@xterm/xterm/css/xterm.css";
import "./linux.css";

const examples = [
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
];

export default function LinuxLab({ active, levels, parts, pressed }) {
  const screen = useRef(null),
    worker = useRef(),
    term = useRef();
  const [boot, restart] = useState(0);
  const [status, setStatus] = useState("Booting");
  const [example, choose] = useState(0);
  const [scripts, edit] = useState(() => examples.map((e) => e[2]));
  const script = scripts[example];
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
    const fit = new FitAddon();
    t.loadAddon(fit);
    t.open(screen.current);
    const resize = new ResizeObserver(() => {
      if (screen.current?.clientWidth) fit.fit();
    });
    resize.observe(screen.current);
    t.writeln("Starting Linux 6.18  /  128 MiB  /  x86");
    setStatus("Booting");
    let ready = false;
    const fail = () => {
      w.terminate();
      clearTimeout(timeout);
      ready = false;
      t.writeln(
        "\r\nLinux could not start. Try Reset VM or switch to Pi Screen.",
      );
      setStatus("Boot failed");
    };
    const timeout = setTimeout(() => {
      if (!ready) fail();
    }, 90000);
    w.onerror = fail;
    w.onmessage = ({ data }) => {
      if (data.failed) return fail();
      if (data.out) t.write(data.out);
      if (data.ready) {
        ready = true;
        clearTimeout(timeout);
        setStatus("Ready");
      }
    };
    t.onData((input) => {
      if (!ready) return;
      if (input.includes("\r")) setStatus("Running");
      w.postMessage({ input });
    });
    w.postMessage({ base: new URL("./linux/", document.baseURI).href });
    return () => {
      clearTimeout(timeout);
      resize.disconnect();
      w.terminate();
      t.dispose();
    };
  }, [boot]);
  useEffect(() => {
    const pause = () =>
      worker.current.postMessage({ pause: !active || document.hidden });
    pause();
    document.addEventListener("visibilitychange", pause);
    return () => document.removeEventListener("visibilitychange", pause);
  }, [active, boot]);
  const send = () => {
    const snapshot = { ...levels };
    for (const part of parts) {
      if (part.kind === "button")
        snapshot[part.pin] = { value: pressed[part.pin] ? 1 : 0 };
      else snapshot[part.pin] ??= { value: 0 };
    }
    const pins = Object.entries(snapshot)
      .filter(([k]) => /^\d+$/.test(k))
      .map(([pin, s]) => pin + "\t" + (Number(s.value) || 0) + "\n")
      .join("");
    worker.current.postMessage({ script, pins });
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
        <span role="status">{status}</span>
        <button onClick={() => worker.current.postMessage({ input: "\x03" })}>
          Ctrl+C
        </button>
        <button
          title="Discard guest files and reboot Linux"
          onClick={() => restart((n) => n + 1)}
        >
          Reset VM
        </button>
      </div>
      <div ref={screen} className="linuxConsole" />
      <div className="linuxTools">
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
        <button
          className="linuxRun"
          disabled={status !== "Ready" || !script.trim()}
          onClick={send}
        >
          Run Bash
        </button>
      </div>
      <small>{examples[example][1]} Run writes ~/lab.sh and ~/gpio.tsv.</small>
      <textarea
        spellCheck={false}
        aria-label="Bash script"
        value={script}
        maxLength={4096}
        onChange={(e) =>
          edit(scripts.map((s, i) => (i === example ? e.target.value : s)))
        }
      />
      <small>
        Alpine Linux x86 · Temporary files · No network · GPIO snapshot only.{" "}
        <a href="./linux/NOTICE.txt" target="_blank" rel="noreferrer">
          Sources & licenses
        </a>
      </small>
    </section>
  );
}
