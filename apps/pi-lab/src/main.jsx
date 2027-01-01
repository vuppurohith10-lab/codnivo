import React, { useState, useRef, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  BookOpen,
  Video,
  ChevronDown,
  Save,
  Play,
  Square,
  FileDown,
  FolderOpen,
  Download,
  CircleHelp,
  Check,
  Cable,
  X,
} from "lucide-react";
import Editor from "./Editor";
import Workbench from "./Workbench";
import useSimulator from "./useSimulator";
import { examples, parseProject, cameraProjects } from "./circuits";
import { defaults, catalog } from "./devices";
import { Builder, Configure } from "./Builder";
import { Libraries } from "./Tools";
import "@fontsource/jetbrains-mono/latin-400.css";
import "./style.css";
import "./lab.css";
import "./studio.css";
import "./motion.css";

const params =
  typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
const isEmbedded = params?.get("embed") === "1";

function savedWorkspace(id) {
  if (!/^[a-f0-9-]{36}$/.test(id)) return null;
  const prefix = "codnivo:project:" + id;
  try {
    const seed = JSON.parse(localStorage.getItem(prefix));
    const starter = parseProject(seed.piJson);
    return { key: prefix + ":draft", starter };
  } catch {
    return null;
  }
}
const workspace = savedWorkspace(params?.get("workspace"));
const key = workspace?.key ?? "codnivo:pi4-v2";

function initial() {
  if (workspace) {
    try {
      return parseProject(localStorage.getItem(key));
    } catch {
      return workspace.starter;
    }
  }
  const requested = params?.get("example")?.trim().toLowerCase();
  if (requested) {
    const match = examples.find((ex) => ex.name.toLowerCase() === requested);
    if (match) return match;
  }
  try {
    return parseProject(
      localStorage.getItem(key) ?? localStorage.getItem("codnivo:pi4-v1"),
    );
  } catch {
    return examples[0];
  }
}
function download(name, source) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([source], { type: "text/plain" }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function Dialog({ title, children, close, extra = "" }) {
  const ref = useRef();
  useEffect(() => {
    ref.current.showModal();
  }, []);
  return (
    <dialog
      className={extra}
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="modal">
        <div className="modalhead">
          <h2>{title}</h2>
          <button className="icon" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
function App() {
  const [{ code, parts, settings = defaults }, setProject] = useState(initial);
  const [modal, setModal] = useState(null);
  const [query, search] = useState("");
  const [menu, setMenu] = useState("");
  const [full, setFull] = useState(false);
  const [toast, setToast] = useState("");
  const timer = useRef(),
    menubar = useRef(),
    file = useRef();
  const sim = useSimulator();
  const webcam =
    sim.cameraSource === "system" && parts.some((p) => p.kind === "camera");
  const notify = (text) => {
    setToast(text);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(""), 2600);
  };
  useEffect(() => {
    if (!workspace || !isEmbedded || window.parent === window) return;
    const id = params.get("workspace");
    function start(event) {
      if (event.origin !== location.origin || event.source !== window.parent ||
          event.data?.type !== "codnivo:pi-start" || event.data.id !== id) return;
      window.removeEventListener("message", start);
      if (event.data.code !== code || code !== workspace.starter.code ||
          parts.some(p => p.kind === "camera")) return;
      sim.run(code, parts, settings);
    }
    window.addEventListener("message", start);
    window.parent.postMessage({type:"codnivo:pi-ready", id}, location.origin);
    const timeout = setTimeout(() => window.removeEventListener("message", start), 3000);
    return () => {
      clearTimeout(timeout);
      window.removeEventListener("message", start);
    };
  }, [code, parts, settings]);
  const ledValue = sim.levels[17]?.value;
  useEffect(() => {
    if (!workspace || !isEmbedded || window.parent === window) return;
    const singleLed = parts.length === 1 && parts[0].kind === "led" && parts[0].pin === 17;
    window.parent.postMessage({
      type:"codnivo:pi-led", id:params.get("workspace"), status:sim.status,
      starter:code === workspace.starter.code && JSON.stringify(parts) === JSON.stringify(workspace.starter.parts),
      value:singleLed && ledValue != null ? Number(ledValue) : null
    }, location.origin);
  }, [ledValue, sim.status, parts, code]);
  const changeCode = (code) => setProject((old) => ({ ...old, code }));
  const close = () => setModal(null);
  const toggle = (name) => setMenu(menu === name ? "" : name);
  const needsCameraTab = isEmbedded && !window.crossOriginIsolated &&
    (typeof WebAssembly.Suspending !== "function" || typeof WebAssembly.promising !== "function");
  const run = () => {
    setMenu("");
    if (sim.active) sim.stop();
    else if (needsCameraTab && sim.cameraSource === "system" && parts.some(p => p.kind === "camera")) {
      // Engines without JSPI need a top-level, cross-origin-isolated worker.
      // Save the current circuit first so opening the new tab preserves edits.
      try {
        localStorage.setItem(key, JSON.stringify({ code, parts, settings }));
      } catch {
        notify("Download your edits before opening the camera lab in a new tab.");
        return;
      }
      sim.stopCamera();
      const url = new URL("./", location.href);
      if (workspace) url.searchParams.set("workspace", params.get("workspace"));
      window.open(url, "_blank", "noopener,noreferrer");
      notify("Click Run in the new tab to allow camera access. If blocked, use New tab.");
    } else sim.run(code, parts, settings);
  };
  useEffect(() => {
    const persist = () => {
      try {
        localStorage.setItem(key, JSON.stringify({ code, parts, settings }));
      } catch {
        notify(
          "Autosave unavailable. Download a project copy to keep changes.",
        );
      }
    };
    if (workspace) persist();
    const sync = workspace ? null : setTimeout(persist, 150);
    window.addEventListener("pagehide", persist);
    return () => {
      clearTimeout(sync);
      window.removeEventListener("pagehide", persist);
    };
  }, [code, parts, settings]);
  useEffect(() => {
    const outside = (e) => {
      if (!menubar.current.contains(e.target)) setMenu("");
    };
    const keys = (e) => {
      // Linux has its own editor shortcuts. Never start Python through
      // the window capture handler while typing a shell command.
      if (modal || e.target.closest?.(".linuxLab")) return;
      if (e.key === "Escape") {
        setMenu("");
        setFull(false);
      }
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        run();
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        download(
          "pi-project.json",
          JSON.stringify({ code, parts, settings }, null, 2),
        );
      }
    };
    document.addEventListener("pointerdown", outside);
    window.addEventListener("keydown", keys, true);
    return () => {
      document.removeEventListener("pointerdown", outside);
      window.removeEventListener("keydown", keys, true);
    };
  });
  useEffect(() => {
    const onMessage = (e) => {
      if (workspace || e.source !== window.parent || e.origin !== window.location.origin) return;
      if (e.data?.type === "codnivo:pi-load" && typeof e.data.project === "string") {
        try {
          const parsed = parseProject(e.data.project);
          load(parsed);
          notify(`Loaded: ${e.data.title || "AI project"}`);
        } catch {
          notify("Could not load project — check pin assignments.");
        }
      } else if (e.data?.type === "codnivo:pi-example" && typeof e.data.name === "string") {
        const match = examples.find(
          (ex) => ex.name.toLowerCase() === e.data.name.toLowerCase(),
        );
        if (match) load(match);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);
  function load(project) {
    setMenu("");
    close();
    sim.stop(true);
    setProject(project);
  }
  function requestLoad(project, reset = false) {
    setMenu("");
    if (
      reset ||
      JSON.stringify(settings) !== JSON.stringify(defaults) ||
      !examples.some(
        (ex) =>
          ex.code === code &&
          JSON.stringify(ex.parts) === JSON.stringify(parts),
      )
    ) {
      setModal({ type: "load", project, reset });
    } else load(project);
  }
  async function openFile(e) {
    const selected = e.target.files[0];
    if (!selected) return;
    e.target.value = "";
    try {
      if (selected.size > 1000000) throw Error();
      const text = await selected.text();
      requestLoad(
        selected.name.endsWith(".py")
          ? { code: text, parts, settings }
          : parseProject(text),
      );
    } catch {
      notify("Choose a valid Pi project or Python file under 1 MB.");
    }
  }
  return (
    <div className={"app" + (full ? " expanded" : "") + (isEmbedded ? " embed" : "")}>
      <header>
        <div className="brand">
          <img src="./mark.svg" alt="" />
          Codnivo
        </div>
        <span className="divider" />
        <h1>Raspberry Pi Simulator</h1>
        <nav ref={menubar}>
          <button
            className="soft construct"
            aria-label="Build circuit"
            title="Build circuit"
            onClick={() => {
              setMenu("");
              setModal({ type: "build" });
            }}
          >
            <Cable />
            <span>Build circuit</span>
          </button>
          <div className="holder">
            <button
              className="soft examples"
              aria-label="Examples"
              aria-expanded={menu === "examples"}
              onClick={() => {
                search("");
                toggle("examples");
              }}
            >
              <BookOpen />
              <span>Examples</span>
              <ChevronDown />
            </button>
            {menu === "examples" && (
              <div className="menu example-list">
                <div className="example-search">
                  <input
                    type="search"
                    placeholder="Search projects or components"
                    aria-label="Search projects"
                    value={query}
                    onChange={(e) => search(e.target.value)}
                  />
                </div>
                {["AI & camera", "Electronics & Python"].map((group, index) => {
                  const visible = examples.filter(
                    (ex) =>
                      (cameraProjects.includes(ex) ||
                        ["Camera preview", "Edge detection"].includes(
                          ex.name,
                        )) ===
                        (index === 0) &&
                      [
                        ex.name,
                        ex.description,
                        ...ex.parts.flatMap((p) => [
                          p.kind,
                          catalog[p.kind].name,
                          catalog[p.kind].api,
                        ]),
                      ]
                        .join(" ")
                        .toLowerCase()
                        .includes(query.toLowerCase().trim()),
                  );
                  return visible.length ? (
                    <section key={group}>
                      <h4>{group}</h4>
                      {visible.map((ex) => (
                        <button key={ex.name} onClick={() => requestLoad(ex)}>
                          <div>
                            {ex.name}
                            <small>{ex.description}</small>
                          </div>
                          {ex.code === code && <Check />}
                        </button>
                      ))}
                    </section>
                  ) : null;
                })}
                <p className="no-examples">No matching projects</p>
              </div>
            )}
          </div>
          <div className="holder">
            <button
              className="soft"
              aria-label="Save"
              title="Save or open a project"
              aria-expanded={menu === "save"}
              onClick={() => toggle("save")}
            >
              <Save />
              <span>Save</span>
            </button>
            {menu === "save" && (
              <div className="menu save">
                <h4>Project files</h4>
                <button
                  onClick={() => {
                    download(
                      "pi-project.json",
                      JSON.stringify({ code, parts, settings }, null, 2),
                    );
                    setMenu("");
                  }}
                >
                  <Download />
                  Download project
                </button>
                <button
                  onClick={() => {
                    download("main.py", code);
                    setMenu("");
                  }}
                >
                  <FileDown />
                  Download main.py
                </button>
                <button
                  onClick={() => {
                    file.current.click();
                    setMenu("");
                  }}
                >
                  <FolderOpen />
                  Open .json or .py
                </button>
                <a href="/source" target="_blank" rel="noreferrer" style={{display:"block", padding:"8px 12px", color:"inherit"}}>
                  Simulator source code
                </a>
              </div>
            )}
            <input
              hidden
              type="file"
              accept=".py,.json"
              onChange={openFile}
              ref={file}
            />
          </div>
          <button
            className="icon help"
            title="How to use the simulator"
            aria-label="Help"
            onClick={() => {
              setMenu("");
              setModal({ type: "help" });
            }}
          >
            <CircleHelp />
          </button>
          <span className="divider" />
          <button
            className={"primary run" + (sim.active ? " stop" : "")}
            onClick={run}
            data-run={sim.status}
            aria-label={sim.active ? "Stop simulation" : "Run simulation"}
            title={
              webcam && !sim.active
                ? "Run trusted code with system camera access · Ctrl / ⌘ + Enter"
                : "Ctrl / ⌘ + Enter"
            }
          >
            {sim.active ? (
              <Square fill="currentColor" />
            ) : webcam ? (
              <Video />
            ) : (
              <Play fill="currentColor" />
            )}
            {sim.active ? "Stop" : "Run"}
            <span> simulation</span>
          </button>
        </nav>
      </header>
      <main>
        <Editor
          {...sim}
          code={code}
          onChange={changeCode}
          libraries={() => setModal({ type: "libraries" })}
          notify={notify}
          onReset={() => requestLoad(examples[0], true)}
        />
        <Workbench
          settings={settings}
          build={() => setModal({ type: "build" })}
          onSample={(kind, index, value) => {
            sim.sample(kind, index, value);
            setProject((prev) => ({
              ...prev,
              settings: {
                ...settings,
                [kind]: settings[kind].map((n, i) => (i === index ? value : n)),
              },
            }));
          }}
          parts={parts}
          sim={sim}
          code={code}
          onRun={run}
          edit={(index, pin) => setModal({ type: "part", index, pin })}
          full={full}
          setFull={setFull}
        />
      </main>
      {modal?.type === "libraries" && (
        <Libraries
          Dialog={Dialog}
          close={close}
          parts={parts}
          load={requestLoad}
        />
      )}
      {modal?.type === "build" && (
        <Builder
          Dialog={Dialog}
          parts={parts}
          close={close}
          save={(next, generated) =>
            load({ parts: next, settings, code: generated ?? code })
          }
        />
      )}
      {modal?.type === "part" && (
        <Configure
          Dialog={Dialog}
          {...modal}
          parts={parts}
          close={close}
          save={(next, generated) =>
            load({ code: generated ?? code, parts: next, settings })
          }
        />
      )}
      {modal?.type === "help" && (
        <Dialog title="Using the simulator" close={close}>
          <div className="guide">
            <p><a href="/source" target="_blank" rel="noreferrer">Source code and licenses</a></p>
            <p>
              <b>Run Python</b> with Ctrl or ⌘ + Enter. Stop and rerun after
              editing. Changes save in this browser. Use Save to download or
              open files.
            </p>
            <p>
              <b>Run Bash.</b> Open Linux and select a script. Stop Python before writing LEDs.
              Run Bash takes a snapshot of the GPIO pins. Choose Watch in 3D to see LED changes.
              Return to Linux to interrupt a loop with Ctrl+C. Save .sh downloads the editable script.
            </p>
            <p>
              <b>Explore the board.</b> Drag to rotate, right-drag to pan, and
              scroll or pinch to zoom. Select a header pin to inspect it in
              Pinout. Signals highlights wire activity and shows the last six seconds of displayed GPIO levels on wide component cards.
            </p>
            <p>
              <b>AI &amp; camera.</b> Open Live object detection in Examples.
              Choose Sample photo or System camera in Devices before running.
              Adjust Confidence to filter detections. Processing time depends on
              your device.
            </p>
            <p>
              <b>Build circuit.</b> Combine up to 20 parts, including five LEDs
              or buttons, two SPI modules, I²C sensors and a CSI camera. Choose
              ILI9341 for the color TFT. Choose unique GPIO pins and chip
              selects. Enable Python generation to replace the current program
              with an example for your circuit.
            </p>
            <p>
              <b>Devices.</b> Adjust sensor readings and ADC channels during a
              run, watch the bus monitor, inspect displays and download camera
              captures. Pi Camera uses your system camera when Python starts it.
              Allow video access in the browser or select Virtual scene in
              Devices before running. Only run trusted camera code.
            </p>
            <p>
              <b>Libraries.</b> Common GPIO Zero, RPi.GPIO, spidev, SMBus,
              CircuitPython and Picamera calls connect to virtual hardware.
              NumPy, Pillow and OpenCV run in the Python worker. The desktop is
              simulated. The Linux tab boots a separate x86 guest with real processes. Pi hardware drivers and electrical faults are outside this model.
            </p>
          </div>
        </Dialog>
      )}
      {modal?.type === "load" && (
        <Dialog
          title={
            modal.reset ? "Restore traffic light?" : "Replace current project?"
          }
          close={close}
        >
          <p>
            This will replace the current code and wiring. You can download a
            copy from Save first.
          </p>
          <div className="modalbuttons">
            <button className="soft" onClick={close}>
              Cancel
            </button>
            <button className="primary" onClick={() => load(modal.project)}>
              {modal.reset ? "Restore" : "Replace"}
            </button>
          </div>
        </Dialog>
      )}
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
