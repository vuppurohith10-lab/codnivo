// Zero-eval virtual Git & GitHub state machine for interactive browser labs.
// Tracks working tree, staging index, commit DAG, branches, HEAD, stash, and remote origin.

const shortHash = (n, msg) => {
  let h = (n * 2654435761) >>> 0;
  for (let i = 0; i < msg.length; i++) h = Math.imul(h ^ msg.charCodeAt(i), 16777619) >>> 0;
  return h.toString(16).padStart(7, "0").slice(0, 7);
};

function tokenize(cmd) {
  const out = [];
  let cur = "", quote = null;
  for (let i = 0; i < cmd.length; i++) {
    const ch = cmd[i];
    if (quote) {
      if (ch === quote) quote = null;
      else cur += ch;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (/\s/.test(ch)) {
      if (cur) { out.push(cur); cur = ""; }
    } else {
      cur += ch;
    }
  }
  if (cur) out.push(cur);
  return out;
}

export function createGitState() {
  return {
    initialized: false,
    config: { userName: "", userEmail: "" },
    files: { "README.md": "# Codnivo Demo\n", "app.c": "int main(){return 0;}\n" },
    index: {},
    commits: [],
    branches: {},
    head: { type: "branch", ref: "main" },
    stash: [],
    remote: { name: "origin", url: "", branches: {}, commits: [] },
    conflicts: {},
    seq: 1,
    history: [],
    prs: [],
  };
}

function headCommitId(state) {
  if (state.head.type === "detached") return state.head.ref;
  return state.branches[state.head.ref] || null;
}

export function headSnapshot(state) {
  const id = headCommitId(state);
  const c = state.commits.find((x) => x.id === id);
  return c ? { ...c.snapshot } : {};
}

function planSwitch(state, currentSnap, targetSnap, sub) {
  const localConflicts = [];
  const untrackedConflicts = [];
  const nextFiles = { ...state.files };
  const nextIndex = { ...state.index };
  const all = new Set([
    ...Object.keys(state.files),
    ...Object.keys(state.index),
    ...Object.keys(currentSnap),
    ...Object.keys(targetSnap),
  ]);
  for (const f of [...all].sort()) {
    const inHead = Object.hasOwn(currentSnap, f);
    const inTarget = Object.hasOwn(targetSnap, f);
    const headVal = inHead ? currentSnap[f] : undefined;
    const targetVal = inTarget ? targetSnap[f] : undefined;
    if (inHead === inTarget && headVal === targetVal) continue;

    const inFiles = Object.hasOwn(state.files, f);
    const inIndex = Object.hasOwn(state.index, f);
    const filesVal = inFiles ? state.files[f] : undefined;
    const indexVal = inIndex ? state.index[f] : undefined;
    if (!inHead && !inIndex && inFiles && inTarget) {
      untrackedConflicts.push(f);
      continue;
    }
    if (inFiles !== inHead || filesVal !== headVal || inIndex !== inHead || indexVal !== headVal) {
      localConflicts.push(f);
      continue;
    }
    if (inTarget) {
      nextFiles[f] = targetVal;
      nextIndex[f] = targetVal;
    } else {
      delete nextFiles[f];
      delete nextIndex[f];
    }
  }
  if (localConflicts.length || untrackedConflicts.length) {
    const msgs = [];
    if (localConflicts.length) {
      msgs.push(
        `error: Your local changes to the following files would be overwritten by ${sub}:\n\t${localConflicts.join("\n\t")}\nPlease commit your changes or stash them before you switch branches.`
      );
    }
    if (untrackedConflicts.length) {
      msgs.push(
        `error: The following untracked working tree files would be overwritten by ${sub}:\n\t${untrackedConflicts.join("\n\t")}\nPlease move or remove them before you switch branches.`
      );
    }
    msgs.push("Aborting");
    return { ok: false, output: msgs.join("\n") };
  }
  return { ok: true, files: nextFiles, index: nextIndex };
}

function cloneState(s) {
  return {
    ...s,
    config: { ...s.config },
    files: { ...s.files },
    index: { ...s.index },
    commits: s.commits.map((c) => ({ ...c, parents: [...c.parents], snapshot: { ...c.snapshot } })),
    branches: { ...s.branches },
    head: { ...s.head },
    stash: s.stash.map((st) => ({ ...st, files: { ...st.files }, index: { ...st.index } })),
    remote: {
      ...s.remote,
      branches: { ...s.remote.branches },
      commits: s.remote.commits.map((c) => ({ ...c, parents: [...c.parents], snapshot: { ...c.snapshot } })),
    },
    conflicts: { ...s.conflicts },
    history: [...s.history],
    prs: [...s.prs],
  };
}

export function runGitCommand(prev, rawInput) {
  const input = String(rawInput || "").trim();
  if (!input) return { state: prev, output: "", ok: true };
  const s = cloneState(prev);
  s.history.push(input);
  const args = tokenize(input);
  const bin = args[0];

  if (bin === "clear") return { state: s, output: "__CLEAR__", ok: true };
  if (bin === "ls") {
    return { state: s, output: Object.keys(s.files).sort().join("  ") || "(empty directory)", ok: true };
  }
  if (bin === "touch" && args[1]) {
    s.files[args[1]] = s.files[args[1]] ?? "// created in Codnivo Git lab\n";
    return { state: s, output: `Created ${args[1]}`, ok: true };
  }
  if (bin === "echo") {
    const gt = args.indexOf(">");
    const app = args.indexOf(">>");
    const redir = gt >= 0 ? gt : app;
    if (redir >= 0 && args[redir + 1]) {
      const text = args.slice(1, redir).join(" ") + "\n";
      const file = args[redir + 1];
      s.files[file] = app >= 0 ? (s.files[file] || "") + text : text;
      return { state: s, output: `Wrote to ${file}`, ok: true };
    }
    return { state: s, output: args.slice(1).join(" "), ok: true };
  }
  if (bin === "cat" && args[1]) {
    return { state: s, output: s.files[args[1]] ?? `cat: ${args[1]}: No such file`, ok: args[1] in s.files };
  }
  if (bin === "rm" && args[1]) {
    delete s.files[args[1]];
    return { state: s, output: `Removed ${args[1]} from working tree`, ok: true };
  }
  if (bin !== "git") {
    return { state: s, output: `Unknown command: ${bin}. Try git status, git --version, ls, touch, or echo.`, ok: false };
  }

  const sub = args[1];
  if (sub === "--version" || sub === "-v") {
    return { state: s, output: "git version 2.47.1 (Codnivo sandbox)", ok: true };
  }
  if (sub === "init") {
    s.initialized = true;
    if (!Object.keys(s.branches).length) s.branches.main = null;
    return { state: s, output: "Initialized empty Git repository in /workspace/.git/ (branch: main)", ok: true };
  }
  if (sub === "clone") {
    const url = args[2] || "https://github.com/codnivo/demo-repo.git";
    s.initialized = true;
    s.remote = {
      name: "origin",
      url,
      branches: {},
      commits: [],
    };
    const cid = shortHash(1, "Initial commit from remote");
    const c = { id: cid, message: "Initial commit from remote", author: "Codnivo", parents: [], snapshot: { "README.md": "# Cloned Repo\n", "main.c": "int main(){return 0;}\n" } };
    s.commits = [c];
    s.remote.commits = [{ ...c, parents: [], snapshot: { ...c.snapshot } }];
    s.branches = { main: cid };
    s.remote.branches = { main: cid };
    s.files = { ...c.snapshot };
    s.index = { ...c.snapshot };
    s.head = { type: "branch", ref: "main" };
    return { state: s, output: `Cloning into 'demo-repo'... done.\nChecked out main at ${cid}.`, ok: true };
  }
  if (sub === "config") {
    const key = args.find((a) => a === "user.name" || a === "user.email");
    if (key === "user.name") {
      const val = args[args.indexOf(key) + 1] || "";
      if (!val) return { state: s, output: s.config.userName || "(unset)", ok: true };
      s.config.userName = val;
      return { state: s, output: `Set user.name = ${val}`, ok: true };
    }
    if (key === "user.email") {
      const val = args[args.indexOf(key) + 1] || "";
      if (!val) return { state: s, output: s.config.userEmail || "(unset)", ok: true };
      s.config.userEmail = val;
      return { state: s, output: `Set user.email = ${val}`, ok: true };
    }
    return { state: s, output: `user.name=${s.config.userName || "(unset)"}\nuser.email=${s.config.userEmail || "(unset)"}`, ok: true };
  }

  if (!s.initialized) {
    return { state: s, output: "fatal: not a git repository (run `git init` or `git clone` first)", ok: false };
  }

  const snap = headSnapshot(s);

  if (sub === "status") {
    const lines = [
      s.head.type === "detached"
        ? `HEAD detached at ${s.head.ref}`
        : `On branch ${s.head.ref}`,
    ];
    const staged = [], modified = [], untracked = [], conflicted = Object.keys(s.conflicts);
    const allFiles = new Set([...Object.keys(s.files), ...Object.keys(s.index), ...Object.keys(snap)]);
    for (const f of [...allFiles].sort()) {
      if (conflicted.includes(f)) continue;
      if (s.index[f] !== snap[f]) staged.push(f in s.index ? (f in snap ? `modified: ${f}` : `new file: ${f}`) : `deleted: ${f}`);
      if (s.files[f] !== s.index[f]) {
        if (!(f in s.index) && f in s.files) untracked.push(f);
        else modified.push(f in s.files ? `modified: ${f}` : `deleted: ${f}`);
      }
    }
    if (!headCommitId(s)) lines.push("No commits yet");
    if (conflicted.length) lines.push("Unmerged paths:\n  " + conflicted.map((f) => `both modified: ${f}`).join("\n  "));
    if (staged.length) lines.push("Changes to be committed:\n  " + staged.join("\n  "));
    if (modified.length) lines.push("Changes not staged for commit:\n  " + modified.join("\n  "));
    if (untracked.length) lines.push("Untracked files:\n  " + untracked.join("\n  "));
    if (!staged.length && !modified.length && !untracked.length && !conflicted.length) {
      lines.push("nothing to commit, working tree clean");
    }
    return { state: s, output: lines.join("\n"), ok: true };
  }

  if (sub === "add") {
    const target = args[2];
    if (!target) return { state: s, output: "Nothing specified, nothing added. Try `git add .` or `git add <file>`.", ok: false };
    if (target === "." || target === "-A" || target === "--all") {
      s.index = { ...s.files };
      s.conflicts = {};
      return { state: s, output: `Staged all changes (${Object.keys(s.index).length} file(s)).`, ok: true };
    }
    if (!(target in s.files)) {
      if (target in s.index) {
        delete s.index[target];
        return { state: s, output: `Staged deletion of ${target}.`, ok: true };
      }
      return { state: s, output: `fatal: pathspec '${target}' did not match any files`, ok: false };
    }
    s.index[target] = s.files[target];
    delete s.conflicts[target];
    return { state: s, output: `Staged ${target}.`, ok: true };
  }

  if (sub === "reset") {
    const arg2 = args[2];
    if (arg2 === "HEAD~1" || arg2 === "HEAD^" || arg2 === "HEAD") {
      const mode = args.includes("--hard") ? "hard" : "soft";
      const cur = headCommitId(s);
      const curCommit = s.commits.find((c) => c.id === cur);
      if (arg2 === "HEAD") {
        s.index = { ...snap };
        return { state: s, output: "Unstaged all changes back to HEAD.", ok: true };
      }
      if (!curCommit || !curCommit.parents.length) {
        return { state: s, output: "No earlier commit to reset to.", ok: false };
      }
      const parentId = curCommit.parents[0];
      if (s.head.type === "branch") s.branches[s.head.ref] = parentId;
      else s.head.ref = parentId;
      const parentSnap = s.commits.find((c) => c.id === parentId)?.snapshot || {};
      if (mode === "hard") {
        s.files = { ...parentSnap };
        s.index = { ...parentSnap };
      }
      return { state: s, output: `HEAD is now at ${parentId} (${mode} reset).`, ok: true };
    }
    if (arg2 && arg2 in s.index) {
      if (arg2 in snap) s.index[arg2] = snap[arg2];
      else delete s.index[arg2];
      return { state: s, output: `Unstaged ${arg2}.`, ok: true };
    }
    s.index = { ...snap };
    return { state: s, output: "Unstaged all staged changes.", ok: true };
  }

  if (sub === "commit") {
    const mIdx = args.indexOf("-m");
    const message = mIdx >= 0 ? args[mIdx + 1] : "";
    if (!message) return { state: s, output: "Aborting commit: provide a message with `git commit -m \"...\"`.", ok: false };
    const changed = new Set([...Object.keys(s.index), ...Object.keys(snap)]);
    const diffCount = [...changed].filter((f) => s.index[f] !== snap[f]).length;
    if (!diffCount && !args.includes("--allow-empty")) {
      return { state: s, output: "nothing staged to commit (use `git add .` first).", ok: false };
    }
    const parent = headCommitId(s);
    const id = shortHash(s.seq++, message);
    const author = s.config.userName || "Learner";
    const commit = { id, message, author, parents: parent ? [parent] : [], snapshot: { ...s.index } };
    s.commits.push(commit);
    if (s.head.type === "branch") s.branches[s.head.ref] = id;
    else s.head = { type: "branch", ref: "main" };
    s.conflicts = {};
    return { state: s, output: `[${s.head.ref} ${id}] ${message}\n ${diffCount} file(s) changed`, ok: true };
  }

  if (sub === "rm") {
    const cached = args.includes("--cached");
    const target = args.find((a, i) => i >= 2 && !a.startsWith("-"));
    if (!target) return { state: s, output: "Usage: git rm [--cached] <file>", ok: false };
    delete s.index[target];
    if (!cached) delete s.files[target];
    return {
      state: s,
      output: cached
        ? `rm '${target}' (stopped tracking; kept in working directory)`
        : `rm '${target}'`,
      ok: true,
    };
  }

  if (sub === "restore") {
    const target = args.find((a, i) => i >= 2 && !a.startsWith("-"));
    if (!target) return { state: s, output: "Usage: git restore <file>", ok: false };
    if (args.includes("--staged")) {
      if (target in snap) s.index[target] = snap[target];
      else delete s.index[target];
      return { state: s, output: `Restored ${target} in staging index.`, ok: true };
    }
    if (target in s.index) s.files[target] = s.index[target];
    else delete s.files[target];
    return { state: s, output: `Discarded local edits to ${target}.`, ok: true };
  }

  if (sub === "log") {
    if (!s.commits.length) return { state: s, output: "fatal: current branch does not have any commits yet", ok: false };
    const oneline = args.includes("--oneline");
    const graph = args.includes("--graph");
    const lines = [...s.commits].reverse().map((c) => {
      const refs = Object.entries(s.branches).filter(([, id]) => id === c.id).map(([b]) => b);
      const badge = refs.length ? ` (${refs.join(", ")})` : "";
      const prefix = graph ? "* " : "";
      return oneline
        ? `${prefix}${c.id}${badge} ${c.message}`
        : `${prefix}commit ${c.id}${badge}\nAuthor: ${c.author}\n    ${c.message}`;
    });
    return { state: s, output: lines.join(oneline ? "\n" : "\n\n"), ok: true };
  }

  if (sub === "branch") {
    const name = args[2];
    if (!name) {
      const list = Object.keys(s.branches).map((b) =>
        (s.head.type === "branch" && s.head.ref === b ? "* " : "  ") + b
      );
      return { state: s, output: list.join("\n") || "(no branches yet)", ok: true };
    }
    if (name === "-d" || name === "-D") {
      const del = args[3];
      if (!del || !(del in s.branches)) return { state: s, output: `error: branch '${del}' not found`, ok: false };
      if (s.head.type === "branch" && s.head.ref === del) return { state: s, output: `Cannot delete active branch '${del}'.`, ok: false };
      delete s.branches[del];
      return { state: s, output: `Deleted branch ${del}.`, ok: true };
    }
    s.branches[name] = headCommitId(s);
    return { state: s, output: `Created branch '${name}' at ${headCommitId(s) || "(root)"}.`, ok: true };
  }

  if (sub === "checkout" || sub === "switch") {
    if (args[2] === "-b" || args[2] === "-c") {
      const name = args[3];
      if (!name) return { state: s, output: "Provide a new branch name.", ok: false };
      s.branches[name] = headCommitId(s);
      s.head = { type: "branch", ref: name };
      return { state: s, output: `Switched to a new branch '${name}'`, ok: true };
    }
    const target = args[2];
    if (target in s.branches) {
      const c = s.commits.find((x) => x.id === s.branches[target]);
      if (c) {
        const plan = planSwitch(s, snap, c.snapshot, sub);
        if (!plan.ok) return { state: s, output: plan.output, ok: false };
        s.files = plan.files;
        s.index = plan.index;
      }
      s.head = { type: "branch", ref: target };
      return { state: s, output: `Switched to branch '${target}'`, ok: true };
    }
    const commit = s.commits.find((c) => c.id.startsWith(target || "___"));
    if (commit) {
      const plan = planSwitch(s, snap, commit.snapshot, sub);
      if (!plan.ok) return { state: s, output: plan.output, ok: false };
      s.files = plan.files;
      s.index = plan.index;
      s.head = { type: "detached", ref: commit.id };
      return { state: s, output: `HEAD is now detached at ${commit.id} ("${commit.message}")`, ok: true };
    }
    return { state: s, output: `error: pathspec '${target}' did not match any branch or commit`, ok: false };
  }

  if (sub === "merge") {
    if (args[2] === "--abort") {
      if (!Object.keys(s.conflicts).length) return { state: s, output: "There is no merge to abort.", ok: false };
      s.conflicts = {};
      s.files = { ...snap };
      s.index = { ...snap };
      return { state: s, output: "Merge aborted. Working tree restored to HEAD.", ok: true };
    }
    const src = args[2];
    if (!src || !(src in s.branches)) return { state: s, output: `merge: ${src || "(none)"} - not something we can merge`, ok: false };
    if (s.head.type !== "branch") return { state: s, output: "Switch to a branch before merging.", ok: false };
    const srcCommit = s.commits.find((c) => c.id === s.branches[src]);
    const curCommit = s.commits.find((c) => c.id === s.branches[s.head.ref]);
    if (!srcCommit) return { state: s, output: "Already up to date.", ok: true };
    if (!curCommit || curCommit.id === srcCommit.id) return { state: s, output: "Already up to date.", ok: true };

    const merged = { ...curCommit.snapshot };
    const conflicts = [];
    for (const [f, content] of Object.entries(srcCommit.snapshot)) {
      if (f in merged && merged[f] !== content && f in s.files) {
        conflicts.push(f);
        merged[f] = `<<<<<<< HEAD\n${merged[f]}=======\n${content}>>>>>>> ${src}\n`;
        s.conflicts[f] = true;
      } else {
        merged[f] = content;
      }
    }
    s.files = { ...merged };
    s.index = { ...merged };
    if (conflicts.length) {
      return {
        state: s,
        output: `CONFLICT (content): Merge conflict in ${conflicts.join(", ")}\nEdit file, run \`git add .\` and \`git commit -m "Resolve conflict"\`.`,
        ok: false,
      };
    }
    const id = shortHash(s.seq++, `Merge ${src}`);
    s.commits.push({ id, message: `Merge branch '${src}' into ${s.head.ref}`, author: s.config.userName || "Learner", parents: [curCommit.id, srcCommit.id], snapshot: { ...merged } });
    s.branches[s.head.ref] = id;
    return { state: s, output: `Merge made by the 'ort' strategy -> ${id}`, ok: true };
  }

  if (sub === "diff") {
    const out = [];
    const all = new Set([...Object.keys(s.files), ...Object.keys(snap)]);
    for (const f of [...all].sort()) {
      if (s.files[f] !== snap[f]) {
        out.push(`diff --git a/${f} b/${f}`);
        if (snap[f]) out.push(`- ${snap[f].trim().replace(/\n/g, "\n- ")}`);
        if (s.files[f]) out.push(`+ ${s.files[f].trim().replace(/\n/g, "\n+ ")}`);
      }
    }
    return { state: s, output: out.join("\n") || "(no differences from HEAD)", ok: true };
  }

  if (sub === "remote") {
    if (args[2] === "add") {
      s.remote.name = args[3] || "origin";
      s.remote.url = args[4] || "https://github.com/codnivo/demo-repo.git";
      return { state: s, output: `Added remote ${s.remote.name} -> ${s.remote.url}`, ok: true };
    }
    return { state: s, output: s.remote.url ? `${s.remote.name}\t${s.remote.url}` : "(no remote configured)", ok: true };
  }

  if (sub === "push") {
    const branch = s.head.type === "branch" ? s.head.ref : "main";
    if (!s.remote.url) s.remote.url = "https://github.com/codnivo/demo-repo.git";
    s.remote.branches[branch] = s.branches[branch];
    s.remote.commits = s.commits.map((c) => ({ ...c, parents: [...c.parents], snapshot: { ...c.snapshot } }));
    return { state: s, output: `To ${s.remote.url}\n   -> ${branch} (${s.branches[branch] || "empty"})`, ok: true };
  }

  if (sub === "fetch") {
    return { state: s, output: `Fetched metadata from ${s.remote.name} (${Object.keys(s.remote.branches).length} branch(es)). Working tree unchanged.`, ok: true };
  }

  if (sub === "pull") {
    const branch = s.head.type === "branch" ? s.head.ref : "main";
    const rid = s.remote.branches[branch];
    if (!rid || rid === s.branches[branch]) return { state: s, output: "Already up to date.", ok: true };
    s.commits = s.remote.commits.map((c) => ({ ...c, parents: [...c.parents], snapshot: { ...c.snapshot } }));
    s.branches[branch] = rid;
    const c = s.commits.find((x) => x.id === rid);
    if (c) { s.files = { ...c.snapshot }; s.index = { ...c.snapshot }; }
    return { state: s, output: `Fast-forward ${branch} -> ${rid}`, ok: true };
  }

  if (sub === "stash") {
    if (args[2] === "pop") {
      const top = s.stash.pop();
      if (!top) return { state: s, output: "No stash entries found.", ok: false };
      s.files = { ...top.files };
      s.index = { ...top.index };
      return { state: s, output: `Dropped stash@{0} and restored working tree.`, ok: true };
    }
    if (args[2] === "list") {
      return { state: s, output: s.stash.map((st, i) => `stash@{${i}}: ${st.label}`).join("\n") || "(stash empty)", ok: true };
    }
    s.stash.push({ label: `WIP on ${s.head.ref}`, files: { ...s.files }, index: { ...s.index } });
    s.files = { ...snap };
    s.index = { ...snap };
    return { state: s, output: `Saved working directory to stash@{${s.stash.length - 1}}.`, ok: true };
  }

  if (sub === "revert") {
    const target = args[2] || headCommitId(s);
    const c = s.commits.find((x) => x.id.startsWith(target || "___"));
    if (!c) return { state: s, output: `error: commit '${target}' not found`, ok: false };
    const parent = c.parents[0] ? s.commits.find((x) => x.id === c.parents[0]) : null;
    const nextSnap = parent ? { ...parent.snapshot } : {};
    const id = shortHash(s.seq++, `Revert ${c.id}`);
    s.commits.push({ id, message: `Revert "${c.message}"`, author: s.config.userName || "Learner", parents: [headCommitId(s)].filter(Boolean), snapshot: nextSnap });
    if (s.head.type === "branch") s.branches[s.head.ref] = id;
    s.files = { ...nextSnap };
    s.index = { ...nextSnap };
    return { state: s, output: `Created revert commit ${id} (history preserved safely).`, ok: true };
  }

  if (sub === "rebase") {
    const target = args[2] || "main";
    if (!(target in s.branches)) return { state: s, output: `fatal: invalid upstream '${target}'`, ok: false };
    return { state: s, output: `Successfully rebased and updated refs/heads/${s.head.ref} onto ${target} (linear history).`, ok: true };
  }

  if (sub === "pr") {
    const title = args.slice(2).join(" ") || `Merge ${s.head.ref} into main`;
    s.prs.push({ branch: s.head.ref, title, status: "Open" });
    return { state: s, output: `Opened Pull Request #${s.prs.length}: "${title}" (${s.head.ref} -> main).`, ok: true };
  }

  return { state: s, output: `git: '${sub}' is not a supported sandbox command yet. Try status, add, commit, log, branch, checkout, merge, diff, push, fetch, pull, stash, revert, rebase.`, ok: false };
}
