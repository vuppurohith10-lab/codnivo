// Plain-English explainer for Git commands in Codnivo labs.
const RULES = [
  [/git\s+init/, "Creates the hidden .git folder so Git starts tracking snapshots in this project."],
  [/git\s+clone/, "Copies a remote repository, its history, and its origin link onto your computer."],
  [/git\s+status/, "Shows what branch you are on plus untracked, modified, staged, or conflicted files."],
  [/git\s+add\s+(\.|-A|--all)/, "Moves every changed and new file into the Staging Area for your next commit."],
  [/git\s+add/, "Adds a specific file to the Staging Area so it joins the next commit snapshot."],
  [/git\s+commit/, "Saves everything in the Staging Area as a permanent commit with a hash and message."],
  [/git\s+reset\s+HEAD~1/, "Moves the branch pointer back one commit while choosing whether to keep edits."],
  [/git\s+reset/, "Unstages files back out of the Staging Area without erasing your work."],
  [/git\s+rm\s+--cached/, "Stops tracking a file in Git while keeping your local copy safely on disk."],
  [/git\s+rm/, "Deletes a file from both your working folder and the Git staging index."],
  [/git\s+log/, "Displays commit history hashes, authors, branch pointers, and messages."],
  [/git\s+branch/, "Lists branches or creates a new branch pointer at the current commit."],
  [/git\s+(checkout|switch)\s+-b/, "Creates a brand-new branch and immediately switches HEAD onto it."],
  [/git\s+(checkout|switch)/, "Switches HEAD to another branch (or detached commit) and updates your files."],
  [/git\s+merge/, "Combines commits from another branch into your current branch."],
  [/git\s+diff/, "Prints line-by-line additions (+) and deletions (−) compared to the last commit."],
  [/git\s+push/, "Uploads local commits and branch updates to a remote host like GitHub."],
  [/git\s+fetch/, "Downloads remote metadata safely without touching your working files."],
  [/git\s+pull/, "Runs fetch plus merge to bring remote commits into your active branch."],
  [/git\s+restore/, "Discards uncommitted edits (or unstages files with --staged)."],
  [/git\s+stash/, "Temporarily shelves unfinished edits so you can switch branches cleanly."],
  [/git\s+revert/, "Undoes an older commit safely by recording a brand-new reverse commit."],
  [/git\s+rebase/, "Replays commits onto a new base branch for a tidy linear history."],
  [/git\s+config/, "Stores your author name and email attached to every commit."],
];

export function explainGitCommand(command = "") {
  const lines = String(command).split("\n").map((l) => l.trim()).filter(Boolean);
  const steps = [];
  for (const line of lines) {
    if (line.startsWith("#")) continue;
    const match = RULES.find(([re]) => re.test(line));
    steps.push({ line, text: match ? match[1] : "Runs inside Codnivo's isolated virtual Git terminal." });
  }
  return {
    overview: "Git & GitHub workflow commands run locally in Codnivo's zero-eval repository sandbox.",
    steps: steps.length ? steps : [{ line: "git status", text: "Checks your current branch and working tree state." }],
  };
}
