import React, { createContext, useContext, useRef, useState } from "react";
import { FolderOpen, Sparkles } from "lucide-react";

const Sandbox = createContext({});
export const useSandbox = () => useContext(Sandbox);
const indexKey = (track) => "codnivo:projects:" + track;
const projectKey = (id) => "codnivo:project:" + id;

function readIndex(track) {
  try {
    const index = JSON.parse(localStorage.getItem(indexKey(track)));
    const entries = index.entries.filter(({ id, title }) =>
      /^[a-f0-9-]{36}$/.test(id) && typeof title === "string" && localStorage.getItem(projectKey(id)),
    );
    return { entries, active: index.active };
  } catch {
    return { entries: [], active: "" };
  }
}

function readProject(index) {
  const entry = index.entries.find((item) => item.id === index.active);
  if (!entry) return null;
  const key = projectKey(entry.id);
  try {
    const seed = JSON.parse(localStorage.getItem(key));
    if (typeof seed?.code === "string") return { ...seed, ...entry, key: key + ":draft" };
  } catch {}
  return null;
}

// Only the standalone sandbox mounts this provider. A project has an immutable
// starter, plus independent editor drafts, so Reset never destroys another lab.
export default function SandboxProjects({ track, onTrack, children, disabled }) {
  if (disabled) return children;
  return <ProjectShelf track={track} onTrack={onTrack}>{children}</ProjectShelf>;
}

function ProjectShelf({ track, onTrack, children }) {
  const launcher = useRef(null);
  const [index, setIndex] = useState(() => readIndex(track));
  const [project, setProject] = useState(() => readProject(index));
  const [error, setError] = useState("");
  function create(target, seed) {
    const id = crypto.randomUUID();
    const old = readIndex(target);
    const base = seed.title;
    let title = base, n = 1;
    while (old.entries.some((entry) => entry.title === title)) title = base + " (" + ++n + ")";
    const next = { active: id, entries: [{ id, title }, ...old.entries] };
    try {
      localStorage.setItem(projectKey(id), JSON.stringify(seed));
      localStorage.setItem(indexKey(target), JSON.stringify(next));
    } catch {
      try { localStorage.removeItem(projectKey(id)); } catch {}
      throw Error("Could not save a new project. Check available browser storage. Your draft is unchanged.");
    }
    if (target !== track) onTrack(target);
    else {
      setIndex(next);
      setProject(readProject(next));
      setError("");
    }
  }

  function select(active) {
    const next = { ...readIndex(track), active };
    const draft = readProject(next);
    if (active && !draft) return setError("Unable to open this saved project.");
    try {
      localStorage.setItem(indexKey(track), JSON.stringify(next));
      setProject(draft);
      setIndex(next);
      setError("");
    } catch {
      setError("Browser storage is unavailable.");
    }
  }

  return (
    <Sandbox.Provider value={{ create, project, launcher }}>
      <div className="sandboxProjects">
        <label>
          <FolderOpen aria-hidden="true" />
          <select aria-label="Sandbox project" value={project?.id || ""} onChange={(e) => select(e.target.value)}>
            <option value="">Default workspace</option>
            {index.entries.map(({ id, title }) => <option key={id} value={id}>{title}</option>)}
          </select>
        </label>
        <span role="status">{error || (project ? "Saved on this device" : "")}</span>
        <button
          ref={launcher}
          type="button"
          aria-controls="nivo"
          aria-keyshortcuts="Control+k Meta+k"
          title="Ask Nivo AI or build a project (Ctrl K / ⌘ K)"
          onClick={() => window.dispatchEvent(new CustomEvent("codnivo:ask-nivo"))}
        >
          <Sparkles aria-hidden="true" /> Build with Nivo
        </button>
      </div>
      <React.Fragment key={project?.id || "default"}>{children}</React.Fragment>
    </Sandbox.Provider>
  );
}
