import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { FolderOpen, Sparkles } from "lucide-react";

import { restoreSpec, blinkSettings } from "./project-revisions.js";
const Sandbox = createContext({});
export const useSandbox = () => useContext(Sandbox);
const indexKey = (track) => "codnivo:projects:" + track;
const projectKey = (id) => "codnivo:project:" + id;

function readIndex(track) {
  try {
    const index = JSON.parse(localStorage.getItem(indexKey(track)));
    const entries = index.entries.filter(
      ({ id, title }) =>
        /^[a-f0-9-]{36}$/.test(id) &&
        typeof title === "string" &&
        localStorage.getItem(projectKey(id)),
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
    if (typeof seed?.code === "string")
      return { ...seed, ...entry, key: key + ":draft" };
  } catch {}
  return null;
}

// Only the standalone sandbox mounts this provider. A project has an immutable
// starter, plus independent editor drafts, so Reset never destroys another lab.
export default function SandboxProjects({
  track,
  onTrack,
  children,
  disabled,
}) {
  // A pending run lives only in this mounted workspace. A reload, URL, or
  // saved project can never replay it.
  const [job, setJob] = useState(null);
  useEffect(() => {
    if (job && (disabled || job.target !== track)) setJob(null);
  }, [disabled, track, job]);
  if (disabled) return children;
  return (
    <ProjectShelf
      key={track}
      job={job}
      setJob={setJob}
      track={track}
      onTrack={onTrack}
    >
      {children}
    </ProjectShelf>
  );
}

export function useProjectRun(code, run, input) {
  const { claimRun, report } = useSandbox();
  const prior = useRef({ code, input });
  useEffect(() => {
    if (prior.current.code !== code || prior.current.input !== input)
      report?.("");
    prior.current = { code, input };
  }, [code, input, report]);
  useEffect(() => {
    if (claimRun?.(code)) run();
  }, [claimRun, code]);
}

function ProjectShelf({ track, onTrack, children, job, setJob }) {
  const launcher = useRef(null);
  const [index, setIndex] = useState(() => readIndex(track));
  const [project, setProject] = useState(() => readProject(index));
  const [result, setResult] = useState("");
  const [checks, setChecks] = useState(null);
  // A direct test request can arrive while the lazy board editor is loading.
  // Only the mounted project can claim it, once. Never persist test requests.
  const [checkRequest, setCheckRequest] = useState(null);
  const report = React.useCallback((message, samples = null) => {
    setResult(message);
    setChecks(samples);
  }, []);
  const spec = React.useMemo(
    () => restoreSpec(track, project),
    [track, project],
  );
  const settings = React.useMemo(() => blinkSettings(spec), [spec]);
  const [error, setError] = useState("");
  const action = job && job.id === project?.id ? job : null;
  const claimRun = React.useCallback(
    (code) => {
      if (!action?.pending.current) return false;
      action.pending.current = false;
      if (code !== action.code) {
        setError("Draft changed. Review it before running.");
        return false;
      }
      return true;
    },
    [action],
  );
  function create(target, seed, run = false, blink = null) {
    const id = crypto.randomUUID();
    const old = readIndex(target);
    const base = seed.title;
    let title = base,
      n = 1;
    while (old.entries.some((entry) => entry.title === title))
      title = base + " (" + ++n + ")";
    const next = { active: id, entries: [{ id, title }, ...old.entries] };
    try {
      localStorage.setItem(projectKey(id), JSON.stringify(seed));
      localStorage.setItem(indexKey(target), JSON.stringify(next));
    } catch {
      try {
        localStorage.removeItem(projectKey(id));
      } catch {}
      throw Error(
        "Could not save a new project. Check available browser storage. Your draft is unchanged.",
      );
    }
    report("");
    setJob({
      id,
      target,
      code: seed.code,
      pending: { current: run },
      run,
      blink,
      from: track,
      previous: project?.id || "",
    });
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
      report("");
      setJob(null);
      setProject(draft);
      setIndex(next);
      setError("");
    } catch {
      setError("Browser storage is unavailable.");
    }
  }

  return (
    <Sandbox.Provider
      value={{
        create,
        project,
        launcher,
        claimRun,
        report,
        result,
        checks,
        checkRequest: project && checkRequest?.project === project ? checkRequest : null,
        testCircuit() {
          report("Waiting for the circuit…");
          setCheckRequest({ project, pending: true });
        },
        spec,
        blink: action?.blink || settings,
      }}
    >
      <div className="sandboxProjects">
        <label>
          <FolderOpen aria-hidden="true" />
          <select
            aria-label="Sandbox project"
            value={project?.id || ""}
            onChange={(e) => select(e.target.value)}
          >
            <option value="">Default workspace</option>
            {index.entries.map(({ id, title }) => (
              <option key={id} value={id}>
                {title}
              </option>
            ))}
          </select>
        </label>
        <span className={result ? "nivoVerified" : ""} role="status">
          {error ||
            result ||
            (action?.pending.current
              ? "Nivo · Project created · Starting…"
              : project
                ? "Saved on this device"
                : "")}
        </span>
        {action && (
          <button
            type="button"
            className="nivoUndo"
            onClick={() => {
              if (action.from === track) select(action.previous);
              else {
                setJob(null);
                onTrack(action.from);
              }
            }}
          >
            Undo switch
          </button>
        )}
        <button
          ref={launcher}
          type="button"
          aria-controls="nivo"
          aria-keyshortcuts="Control+k Meta+k"
          title="Ask Nivo AI or build a project (Ctrl K / ⌘ K)"
          onClick={() =>
            window.dispatchEvent(new CustomEvent("codnivo:ask-nivo"))
          }
        >
          <Sparkles aria-hidden="true" /> Build with Nivo
        </button>
      </div>
      <React.Fragment key={project?.id || "default"}>{children}</React.Fragment>
    </Sandbox.Provider>
  );
}
