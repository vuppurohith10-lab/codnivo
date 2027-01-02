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

// Test git log reachability from HEAD (branch, detached HEAD, merge commit)
s = createGitState();
s = runGitCommand(s, "git init").state;
s = runGitCommand(s, "git add .").state;
s = runGitCommand(s, 'git commit -m "base"').state;
const logBaseId = s.branches.main;
s = runGitCommand(s, "git checkout -b feat").state;
s = runGitCommand(s, 'echo feature > feature.txt').state;
s = runGitCommand(s, "git add .").state;
s = runGitCommand(s, 'git commit -m "feature"').state;
const onFeat = runGitCommand(s, "git log --oneline").output;
assert.ok(onFeat.includes("feature") && onFeat.includes("base"));
s = runGitCommand(s, "git switch main").state;
const onMain = runGitCommand(s, "git log --oneline").output;
const onMainGraph = runGitCommand(s, "git log --oneline --graph").output;
assert.ok(onMain.includes("base") && !onMain.includes("feature"));
assert.equal(onMainGraph.split("\n").length, onMain.split("\n").length);
// Detached HEAD at base still shows only base
s = runGitCommand(s, `git checkout ${logBaseId}`).state;
const detached = runGitCommand(s, "git log --oneline").output;
assert.ok(detached.includes("base") && !detached.includes("feature"));
// Merge commit lists both parents and base once each
s = runGitCommand(s, "git switch main").state;
s = runGitCommand(s, "touch main.txt").state;
s = runGitCommand(s, "git add .").state;
s = runGitCommand(s, 'git commit -m "main work"').state;
const mr = runGitCommand(s, "git merge feat");
assert.equal(mr.ok, true);
const afterMerge = runGitCommand(mr.state, "git log --oneline").output;
assert.ok(afterMerge.includes("feature") && afterMerge.includes("main work"));
assert.equal(afterMerge.split("\n").filter((l) => l.endsWith(" base")).length, 1);

console.log("Git & GitHub course & virtual terminal verified (34 lessons, 9 modules).");
