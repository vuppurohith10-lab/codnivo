import { useSandbox } from "../../ai/SandboxProjects.jsx";
import React, { useEffect, useRef, useState } from "react";
import { Play, RotateCcw, Terminal, GitBranch, FolderOpen, Cloud } from "lucide-react";
import { createGitState, runGitCommand } from "./git-sim.js";
import { explainGitCommand } from "./git-explain.js";
import { useNivoEditor } from "../../ai/NivoEditor.jsx";
import "../../styles/git.css";

export default function GitLab({ starter = "git init\ngit status", title = "Git Sandbox" }) {
  const { project } = useSandbox();
  if (project) {
    title = project.title;
    starter = project.code;
  }
  const [state, setState] = useState(() => createGitState());
  const [script, setScript] = useState(() => {
    try { return project ? localStorage.getItem(project.key) ?? starter : starter; }
    catch { return starter; }
  });
  const [cmd, setCmd] = useState("");
  const [logs, setLogs] = useState([{ kind: "info", text: "Virtual Git terminal ready. Click Run lesson script or type a command below." }]);
  const termRef = useRef(null);

  useEffect(() => {
    if (!project) setScript(starter);
  }, [starter]);

  useEffect(() => {
    termRef.current?.scrollTo({ top: termRef.current.scrollHeight });
  }, [logs]);

  useEffect(() => {
    if (project) {
      try { localStorage.setItem(project.key, script); } catch {}
    }
  }, [project, script]);

  useNivoEditor(() => ({
    code: script,
    signals: `Branch: ${state.head.ref} | Initialized: ${state.initialized} | Commits: ${state.commits.length}`,
  }));

  function execute(line, curState) {
    const res = runGitCommand(curState, line);
    if (res.output === "__CLEAR__") return { state: res.state, entries: [] };
    return {
      state: res.state,
      entries: [
        { kind: "cmd", text: "$ " + line },
        ...(res.output ? [{ kind: res.ok ? "out" : "err", text: res.output }] : []),
      ],
    };
  }

  function runCommand(e) {
    e?.preventDefault();
    const trimmed = cmd.trim();
    if (!trimmed) return;
    const { state: next, entries } = execute(trimmed, state);
    setState(next);
    setLogs((prev) => (entries.length ? [...prev.slice(-80), ...entries] : []));
    setCmd("");
  }

  function runScript() {
    let cur = createGitState();
    const out = [];
    for (const raw of script.split("\n")) {
      const line = raw.trim();
      if (!line || line.startsWith("#")) continue;
      const { state: next, entries } = execute(line, cur);
      cur = next;
      out.push(...entries);
    }
    setState(cur);
    setLogs(out.length ? out : [{ kind: "info", text: "No commands to run." }]);
  }

  function resetAll() {
    setState(createGitState());
    setLogs([{ kind: "info", text: "Repository reset to a fresh directory." }]);
  }

  const explained = explainGitCommand(script);

  return (
    <section className="gitLab" aria-label="Interactive Git and GitHub simulator">
      <div className="gitLabBar">
        <div className="gitDots" aria-hidden="true"><i /><i /><i /></div>
        <strong><Terminal aria-hidden="true" /> {title}</strong>
        <div className="gitBarActions">
          <button type="button" className="gitBtn ghost" onClick={resetAll}><RotateCcw aria-hidden="true" /> Reset</button>
          <button type="button" className="gitBtn primary" onClick={runScript}><Play aria-hidden="true" /> Run script</button>
        </div>
      </div>

      <div className="gitLabGrid">
        <div className="gitTermPane">
          <label className="gitScriptLabel">
            Lesson command script
            <textarea
              value={script}
              onChange={(e) => setScript(e.target.value)}
              spellCheck={false}
              rows={Math.min(10, Math.max(4, script.split("\n").length + 1))}
            />
          </label>
          <div className="gitConsole" ref={termRef} role="log" aria-live="polite">
            {logs.map((entry, idx) => (
              <pre key={idx} className={"gitLine " + entry.kind}>{entry.text}</pre>
            ))}
          </div>
          <form className="gitPrompt" onSubmit={runCommand}>
            <span>$</span>
            <input
              type="text"
              value={cmd}
              onChange={(e) => setCmd(e.target.value)}
              placeholder="Type git status, git add ., git commit -m &quot;msg&quot;..."
              aria-label="Enter Git command"
            />
            <button type="submit" className="gitBtn ghost">Run</button>
          </form>
        </div>

        <aside className="gitInspector" aria-label="Repository state">
          <div className="gitZone">
            <h3><FolderOpen aria-hidden="true" /> Working tree</h3>
            <ul>
              {Object.keys(state.files).sort().map((f) => (
                <li key={f} className={state.conflicts[f] ? "conflict" : state.index[f] === state.files[f] ? "clean" : "dirty"}>
                  {f} {state.conflicts[f] ? "(conflict)" : f in state.index ? (state.index[f] === state.files[f] ? "(staged)" : "(modified)") : "(untracked)"}
                </li>
              ))}
              {!Object.keys(state.files).length && <li className="muted">Empty folder</li>}
            </ul>
          </div>
          <div className="gitZone">
            <h3><GitBranch aria-hidden="true" /> Branches &amp; Commits</h3>
            <p className="gitMeta">
              HEAD → <b>{state.head.ref}</b>{state.head.type === "detached" ? " (detached)" : ""}
            </p>
            <div className="gitBranches">
              {Object.keys(state.branches).map((b) => (
                <span key={b} className={b === state.head.ref && state.head.type === "branch" ? "active" : ""}>{b}</span>
              ))}
              {!Object.keys(state.branches).length && <span className="muted">Not initialized</span>}
            </div>
            <ul className="gitCommits">
              {[...state.commits].reverse().slice(0, 6).map((c) => (
                <li key={c.id}><code>{c.id}</code> {c.message}</li>
              ))}
              {!state.commits.length && <li className="muted">No commits yet</li>}
            </ul>
          </div>
          <div className="gitZone">
            <h3><Cloud aria-hidden="true" /> Remote (origin)</h3>
            <p className="gitMeta">{state.remote.url || "No remote linked yet."}</p>
            {state.prs.length > 0 && (
              <p className="gitMeta">PRs: {state.prs.map((p, i) => `#${i + 1} ${p.title}`).join(", ")}</p>
            )}
          </div>
        </aside>
      </div>

      <details className="gitExplain">
        <summary>Plain-English breakdown of this script</summary>
        <ul>
          {explained.steps.map((s, i) => (
            <li key={i}><code>{s.line}</code> — {s.text}</li>
          ))}
        </ul>
      </details>
    </section>
  );
}
