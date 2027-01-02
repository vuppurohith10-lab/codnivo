import assert from "node:assert/strict";
import { gitStages, gitModules, gitLessons } from "../src/courses/git/git-course.js";
import { createGitState, runGitCommand } from "../src/courses/git/git-sim.js";
import { explainGitCommand } from "../src/courses/git/git-explain.js";

assert.equal(gitStages.length, 6);
assert.equal(gitModules.length, 9);
assert.equal(gitLessons.length, 34);

const seen = new Set();
for (const m of gitModules) for (const id of m.ids) { assert.ok(!seen.has(id)); seen.add(id); }
assert.equal(seen.size, 34);

for (const [idx, l] of gitLessons.entries()) {
  assert.equal(l.id, idx);
  assert.ok(l.videoUrl.startsWith("https://www.youtube.com/watch?v=mAFoROnOfHs"));
  assert.equal(l.q.length, 5);
  assert.ok(l.q[0].endsWith("?"));
  assert.ok(explainGitCommand(l.code).steps.length > 0);
}

// Exercise real virtual Git workflow
let s = createGitState();
s = runGitCommand(s, "git init").state;
assert.equal(s.initialized, true);
s = runGitCommand(s, 'git config --global user.name "Rohith"').state;
s = runGitCommand(s, "git add .").state;
let r = runGitCommand(s, 'git commit -m "init"');
s = r.state;
assert.equal(r.ok, true);
assert.equal(s.commits.length, 1);

s = runGitCommand(s, "git checkout -b feat").state;
assert.equal(s.head.ref, "feat");
s = runGitCommand(s, "touch new.c").state;
s = runGitCommand(s, "git add new.c").state;
s = runGitCommand(s, 'git commit -m "add new"').state;
s = runGitCommand(s, "git checkout main").state;
r = runGitCommand(s, "git merge feat");
s = r.state;
assert.equal(r.ok, true);
assert.ok("new.c" in s.files);

// Test push / stash / revert
r = runGitCommand(s, "git push origin main");
s = r.state;
assert.equal(r.ok, true);
s = runGitCommand(s, 'echo "wip" > README.md').state;
s = runGitCommand(s, "git stash").state;
assert.equal(s.stash.length, 1);
s = runGitCommand(s, "git stash pop").state;
assert.equal(s.stash.length, 0);

// Test merge conflict + --abort + --graph
s = createGitState();
s = runGitCommand(s, "git init").state;
s = runGitCommand(s, "git add .").state;
s = runGitCommand(s, 'git commit -m "base"').state;
s = runGitCommand(s, "git checkout -b side").state;
s = runGitCommand(s, 'echo "side" > README.md').state;
s = runGitCommand(s, "git add .").state;
s = runGitCommand(s, 'git commit -m "side edit"').state;
s = runGitCommand(s, "git checkout main").state;
s = runGitCommand(s, 'echo "main" > README.md').state;
s = runGitCommand(s, "git add .").state;
s = runGitCommand(s, 'git commit -m "main edit"').state;
r = runGitCommand(s, "git merge side");
assert.equal(r.ok, false);
s = r.state;
r = runGitCommand(s, "git merge --abort");
assert.equal(r.ok, true);
assert.equal(Object.keys(r.state.conflicts).length, 0);
assert.ok(runGitCommand(r.state, "git log --oneline --graph").output.startsWith("* "));

// Protect uncommitted files when switching branches (#28)
function makeSwitchRepo() {
  let repo = createGitState();
  for (const cmd of [
    "git init",
    "git add .",
    'git commit -m "base"',
    "git checkout -b feat",
    "echo feature > README.md",
    "git add .",
    'git commit -m "feature"',
    "git switch main",
  ]) {
    repo = runGitCommand(repo, cmd).state;
  }
  return repo;
}

for (const switchCmd of ["git switch feat", "git checkout feat"]) {
  // Unstaged edit conflicting with target branch (exact issue reproduction)
  let repo = makeSwitchRepo();
  repo = runGitCommand(repo, "echo local > README.md").state;
  let sw = runGitCommand(repo, switchCmd);
  assert.equal(sw.ok, false, `${switchCmd} should reject unstaged conflict`);
  assert.match(sw.output, /README\.md/);
  assert.equal(sw.state.head.ref, "main");
  assert.equal(runGitCommand(sw.state, "cat README.md").output, "local\n");

  // Staged edit conflicting with target branch
  repo = runGitCommand(repo, "git add README.md").state;
  sw = runGitCommand(repo, switchCmd);
  assert.equal(sw.ok, false, `${switchCmd} should reject staged conflict`);
  assert.match(sw.output, /README\.md/);
  assert.equal(sw.state.head.ref, "main");
  assert.equal(sw.state.files["README.md"], "local\n");
  assert.equal(sw.state.index["README.md"], "local\n");

  // Untracked file that target branch would overwrite
  repo = makeSwitchRepo();
  repo = runGitCommand(repo, "git switch feat").state;
  repo = runGitCommand(repo, "echo branch-note > note.txt").state;
  repo = runGitCommand(repo, "git add note.txt").state;
  repo = runGitCommand(repo, 'git commit -m "add note"').state;
  repo = runGitCommand(repo, "git switch main").state;
  repo = runGitCommand(repo, "echo local-note > note.txt").state;
  sw = runGitCommand(repo, switchCmd);
  assert.equal(sw.ok, false, `${switchCmd} should reject untracked overwrite`);
  assert.match(sw.output, /note\.txt/);
  assert.equal(sw.state.head.ref, "main");
  assert.equal(sw.state.files["note.txt"], "local-note\n");

  // Staged new file that target branch would overwrite
  repo = runGitCommand(repo, "git add note.txt").state;
  sw = runGitCommand(repo, switchCmd);
  assert.equal(sw.ok, false, `${switchCmd} should reject staged new file overwrite`);
  assert.match(sw.output, /note\.txt/);
  assert.equal(sw.state.head.ref, "main");
  assert.equal(sw.state.index["note.txt"], "local-note\n");

  // Unrelated modified, staged and untracked edits carry safely across a switch
  repo = makeSwitchRepo();
  repo = runGitCommand(repo, "echo changed > app.c").state;
  repo = runGitCommand(repo, "echo staged-new > helper.c").state;
  repo = runGitCommand(repo, "git add helper.c").state;
  repo = runGitCommand(repo, "echo scratch > notes.txt").state;
  sw = runGitCommand(repo, switchCmd);
  assert.equal(sw.ok, true, `${switchCmd} should carry unrelated edits`);
  assert.equal(sw.state.head.ref, "feat");
  assert.equal(sw.state.files["README.md"], "feature\n");
  assert.equal(sw.state.files["app.c"], "changed\n");
  assert.equal(sw.state.index["helper.c"], "staged-new\n");
  assert.equal(sw.state.files["notes.txt"], "scratch\n");
}

// Detached HEAD checkout also refuses to overwrite local edits
{
  const repo = makeSwitchRepo();
  const featId = repo.branches.feat;
  const dirty = runGitCommand(repo, "echo local > README.md").state;
  const sw = runGitCommand(dirty, `git checkout ${featId}`);
  assert.equal(sw.ok, false);
  assert.match(sw.output, /README\.md/);
  assert.equal(sw.state.head.type, "branch");
  assert.equal(sw.state.head.ref, "main");
  assert.equal(sw.state.files["README.md"], "local\n");
}

console.log("Git & GitHub course & virtual terminal verified (34 lessons, 9 modules).");
