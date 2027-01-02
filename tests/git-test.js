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

// Test fast-forward merge spanning multiple commits + repeat merge
s = createGitState();
s = runGitCommand(s, "git init").state;
s = runGitCommand(s, "git add .").state;
const ffBase = runGitCommand(s, 'git commit -m "base"');
s = ffBase.state;
s = runGitCommand(s, "git checkout -b feat").state;
s = runGitCommand(s, 'echo feature1 > README.md').state;
s = runGitCommand(s, "git add .").state;
s = runGitCommand(s, 'git commit -m "feature 1"').state;
s = runGitCommand(s, 'echo feature2 > README.md').state;
s = runGitCommand(s, "git add .").state;
s = runGitCommand(s, 'git commit -m "feature 2"').state;
const ffTipId = s.branches.feat;
const ffCountBefore = s.commits.length;
s = runGitCommand(s, "git switch main").state;
r = runGitCommand(s, "git merge feat");
assert.equal(r.ok, true);
assert.match(r.output, /Fast-forward/);
assert.equal(r.state.branches.main, ffTipId);
assert.equal(r.state.commits.length, ffCountBefore);
assert.equal(r.state.files["README.md"], "feature2\n");
assert.equal(r.state.index["README.md"], "feature2\n");
assert.equal(runGitCommand(r.state, "git merge feat").output, "Already up to date.");

console.log("Git & GitHub course & virtual terminal verified (34 lessons, 9 modules).");
