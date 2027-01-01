import { useSandbox, useProjectRun } from "../../ai/SandboxProjects.jsx";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Play, RotateCcw, Terminal, GitBranch, FolderOpen, Cloud } from "lucide-react";
import { createGitState, headSnapshot, runGitCommand } from "./git-sim.js";
import { explainGitCommand } from "./git-explain.js";
import { useNivoEditor } from "../../ai/NivoEditor.jsx";
import "../../styles/git.css";

export default function GitLab({ starter = "git init\ngit status", title = "Git Sandbox" }) {
  const { project, report } = useSandbox();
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
  const [logs, setLogs] = useState([{ kind: "info", text: "Virtual Git terminal ready. Run the script or enter a command below." }]);
  const termRef = useRef(null);
  const promptRef = useRef(null);
  const recall = useRef({ index: null, draft: "" });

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

  useProjectRun(script, () => runLines(script, true));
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

  function runLines(text, fresh) {
    let cur = fresh ? createGitState() : state;
    const out = fresh ? [] : logs.slice();
    let failed = false;
    for (const raw of text.split("\n")) {
      const line = raw.trim();
      if (!line || line.startsWith("#")) continue;
      const { state: next, entries } = execute(line, cur);
      if (entries.some(entry => entry.kind === "err")) failed = true;
      cur = next;
      if (!entries.length) out.length = 0;
      else out.push(...entries);
    }
    setState(cur);
    setLogs(out.slice(-100));
    report?.(failed ? "Git command failed · Review the terminal"
      : "Git · " + cur.head.ref + " · " + cur.commits.length + " commits");
    recall.current.index = null;
  }

  function runCommand(e) {
    e.preventDefault();
    if (!cmd.trim()) return;
    runLines(cmd, false);
    setCmd("");
    promptRef.current.focus();
  }

  function promptKeys(e) {
    if (e.nativeEvent.isComposing || e.keyCode === 229 || e.shiftKey) return;
    if (e.key === "Enter") {
      runCommand(e);
      return;
    }
    if (e.altKey || e.ctrlKey || e.metaKey ||
        !["ArrowUp", "ArrowDown"].includes(e.key)) return;
    const el = e.currentTarget;
    const up = e.key === "ArrowUp";
    const { history } = state;
    // Leave caret navigation alone for selections and wrapped lines.
    if (!history.length || el.selectionStart !== el.selectionEnd ||
        (cmd.includes("\n") || el.offsetHeight > 56) && recall.current.index == null) return;
    const cursor = recall.current;
    if (cursor.index == null) {
      if (!up) return;
      cursor.draft = cmd;
      cursor.index = history.length;
    }
    e.preventDefault();
    cursor.index = Math.max(0, cursor.index + (up ? -1 : 1));
    if (cursor.index >= history.length) cursor.index = null;
    setCmd(cursor.index == null ? cursor.draft : history[cursor.index]);
  }

  function resetAll() {
    recall.current.index = null;
    setCmd("");
    setState(createGitState());
    setLogs([{ kind: "info", text: "Repository reset to a fresh directory." }]);
  }

  const files = useMemo(() => {
    const committed = headSnapshot(state);
    const names = new Set([...Object.keys(state.files), ...Object.keys(state.index), ...Object.keys(committed)]);
    return [...names].sort().map(name => {
      if (state.conflicts[name]) return { name, status: "conflict" };
      const changes = [];
      if (state.index[name] !== committed[name])
        changes.push(name in state.index ? "staged" : "deletion staged");
      if (state.files[name] !== state.index[name])
        changes.push(!(name in state.files) ? "deleted" : name in state.index ? "modified" : "untracked");
      return { name, status: changes.join(", ") || "clean" };
    });
  }, [state]);
  const explained = useMemo(() => explainGitCommand(script), [script]);

  return (
    <section className="gitLab" aria-label="Interactive Git and GitHub simulator">
      <div className="gitLabBar">
        <div className="gitDots" aria-hidden="true"><i /><i /><i /></div>
        <strong><Terminal aria-hidden="true" /> {title}</strong>
        <div className="gitBarActions">
          <button type="button" className="gitBtn ghost" onClick={resetAll}><RotateCcw aria-hidden="true" /> Reset</button>
          <button type="button" className="gitBtn primary" onClick={() => runLines(script, true)}><Play aria-hidden="true" /> Run script</button>
        </div>
      </div>

      <div className="gitLabGrid">
        <div className="gitTermPane">
          <label className="gitScriptLabel">
            Lesson command script
            <textarea
              value={script}
              onChange={(e) => setScript(e.target.value)}
              autoCapitalize="none" autoCorrect="off" spellCheck={false}
              rows={Math.min(10, Math.max(4, script.split("\n").length + 1))}
            />
          </label>
          <div className="gitConsole" ref={termRef} role="log" aria-live="polite">
            {logs.map((entry, idx) => (
              <pre key={idx} className={"gitLine " + entry.kind}>{entry.text}</pre>
            ))}
          </div>
          <form className="gitPrompt" onSubmit={runCommand}>
            <div className="gitCommand">
              <span aria-hidden="true">$</span>
              <textarea
                ref={promptRef}
                rows={1}
                value={cmd}
                onChange={(e) => {
                  recall.current.index = null;
                  setCmd(e.target.value);
                }}
                onKeyDown={promptKeys}
                placeholder="git status"
                autoCapitalize="none"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="send"
                aria-label="Enter Git command"
              />
            </div>
            <small>Enter to run · Shift+Enter for a new line</small>
            <button type="submit" className="gitBtn primary" disabled={!cmd.trim()}>
              <Play aria-hidden="true" /> Run
            </button>
          </form>
        </div>

        <section className="gitInspector" aria-label="Repository state">
          <div className="gitZone">
            <h3><FolderOpen aria-hidden="true" /> Working tree</h3>
            <ul>
              {files.map(({ name, status }) => (
                <li key={name} className={status === "conflict" ? "conflict" : ["clean","staged"].includes(status) ? "clean" : "dirty"}>
                  {name} ({status})
                </li>
              ))}
              {!files.length && <li className="muted">Empty folder</li>}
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
        </section>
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
