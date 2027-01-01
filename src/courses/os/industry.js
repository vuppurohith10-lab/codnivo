export const osIndustry = {
  id: "os",
  title: "Operating Systems",
  subtitle:
    "Follow a Linux process from launch to exit, then recover a failed data export.",
  coreSummary: "84 lessons · 14 modules",
  tiers: [
    {
      level: "Beginner",
      scope: "Trace commands, files and process IDs in Bash",
    },
    {
      level: "Intermediate",
      scope: "Predict scheduling, lock contention and memory use",
    },
    {
      level: "Advanced",
      scope: "Measure I/O, handle child failures and validate output",
    },
    {
      level: "Industry Capstone",
      scope: "Supervise a telemetry job and publish only valid batches",
    },
  ],
  standards: [
    "Linux procfs",
    "POSIX process control",
    "Bash",
    "Embedded Linux",
  ],
  labs: [
    {
      id: "os-supervise",
      title: "Collect a worker’s exit status",
      level: "Process supervision",
      language: "bash",
      goal: "A sensor worker can start successfully and still fail later. Find its PID and distinguish a clean exit from a failed one.",
      architecture:
        "Run this in the Linux guest. The shell records the last background PID in $!. Waiting for that exact PID returns the child’s status, even when it finishes first.",
      code: `(
  sleep 1
  exit 7
) &
child=$!
echo "worker pid=$child"
if wait "$child"; then
  echo "sample accepted"
else
  status=$?
  echo "sample rejected, exit=$status"
fi`,
      checklist: [
        "Verify that the parent prints a PID and then exit=7.",
        "Change exit 7 to exit 0. Only that run should accept the sample.",
        "Run twice. Explain why hard-coding the first PID would be unreliable.",
      ],
    },
    {
      id: "os-publish",
      title: "Keep the last good reading",
      level: "File recovery",
      language: "bash",
      goal: "A reader must see a complete temperature sample even if a new batch is malformed.",
      architecture:
        "Write to a temporary file next to the destination. A same-filesystem rename replaces the visible name atomically. Power-loss durability requires additional synchronization beyond this demonstration.",
      code: `(
  dir=$(mktemp -d) || exit 1
  cd "$dir" || exit 1
  printf '21\\n' > current || exit 1
  for reading in 24 bad 31; do
    printf '%s\\n' "$reading" > pending || exit 1
    if grep -Eq '^[0-9]{1,2}$' pending; then
      mv pending current || exit 1
    else
      echo "batch rejected"
    fi
    cat current
  done
)`,
      checklist: [
        "Confirm the sequence 24, rejection, 24, 31.",
        "Try 0 and 100. Explain the one-to-two digit rule.",
        "Compare with truncating current before validation. Which sample survives a failed update?",
      ],
    },
  ],
  capstone:
    "Build a guest telemetry collector that waits for the worker, checks an entire batch and publishes only a complete result. Submit normal, failed and malformed runs, including exit status and the last visible reading.",
};
