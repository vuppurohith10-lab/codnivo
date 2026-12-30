import { appliedModules, practicalSources } from "./applied.js";
import { addOutline } from "./outline.js";
export const sources = {
  ...practicalSources,
  uic: [
    "University of Illinois Chicago · Operating Systems",
    "https://www.cs.uic.edu/~jbell/CourseNotes/OperatingSystems/",
  ],
  banker: [
    "Williams College · Banker’s algorithm",
    "https://www.cs.williams.edu/~tom/courses/432/outlines/lect16_2.html",
  ],
  disk: [
    "UIC · Mass storage",
    "https://www.cs.uic.edu/~jbell/CourseNotes/OperatingSystems/10_MassStorage.html",
  ],
  book: [
    "Operating Systems: Three Easy Pieces",
    "https://pages.cs.wisc.edu/~remzi/OSTEP/",
  ],
  mit: [
    "MIT 6.1810 · Operating System Engineering",
    "https://pdos.csail.mit.edu/6.1810/2025/schedule.html",
  ],
  calls: [
    "Linux manual · System calls",
    "https://man7.org/linux/man-pages/man2/intro.2.html",
  ],
  proc: [
    "Linux manual · Process status",
    "https://man7.org/linux/man-pages/man5/proc_pid_status.5.html",
  ],
  bash: ["Bash reference", "https://man7.org/linux/man-pages/man1/bash.1.html"],
  pi: [
    "Raspberry Pi OS documentation",
    "https://www.raspberrypi.com/documentation/computers/os.html",
  ],
  yocto: [
    "Yocto Project · Writing a recipe",
    "https://docs.yoctoproject.org/5.0/dev-manual/new-recipe.html",
  ],
};
export const osModules = [
  {
    name: "Introduction and background",
    start: 0,
    refs: ["book", "mit", "calls"],
    challenge: [
      "Follow one request across the kernel boundary.",
      "If opening a log fails, can the program safely write through the returned value?",
      "No. Test for an error before using the descriptor. The kernel checks access even when the program knows the path.",
    ],
  },
  {
    name: "Processes and CPU scheduling",
    start: 5331,
    refs: ["book", "uic", "proc"],
    challenge: [
      "Compare two jobs on one processor.",
      "A needs eight ticks and starts at zero. B needs two and arrives at tick one. When can B finish under FCFS and SRTF?",
      "FCFS keeps A until tick 8 and B finishes at 10. SRTF interrupts A at 1 and B finishes at 3, ignoring switching costs.",
    ],
  },
  {
    name: "Process synchronization",
    start: 22342,
    refs: ["book", "uic", "mit"],
    challenge: [
      "Protect a one-slot sensor buffer.",
      "Can a producer keep the queue lock while waiting for space in a full buffer?",
      "That could stop the consumer from removing the item. Reserve an empty slot first, then acquire the queue lock.",
    ],
  },
  {
    name: "Deadlock",
    start: 45128,
    refs: ["banker", "uic"],

    challenge: [
      "Distinguish a race from a deadlock.",
      "Two tasks each hold a lock and wait for the other lock. Will a shorter CPU time slice help?",
      "Neither can release its lock. Acquire locks in a consistent order to prevent the circular wait.",
    ],
  },
  {
    name: "Memory management",
    start: 51623,
    refs: ["book", "uic"],
    challenge: [
      "Translate a byte address using a page table.",
      "Pages hold 16 bytes. Virtual page 3 maps to frame 5. Where does address 51 land?",
      "Divide 51 by 16 to get page 3 with offset 3. The frame starts at 80. Adding the unchanged offset gives 83.",
    ],
  },
  {
    name: "File systems and disk scheduling",
    start: 76827,
    refs: ["disk", "book"],
    challenge: [
      "Choose a turnaround point for a disk head.",
      "The head travels upward from 40 toward requests at 60 and 10. The last track is 99. Where do SCAN and LOOK reverse?",
      "SCAN continues to track 99. LOOK reverses at 60 because no higher request remains, saving the extra trip to the edge and back.",
    ],
  },
  {
    name: "Threads, fork and inverted tables",
    start: 85369,
    refs: ["calls", "mit", "book"],
    challenge: [
      "Count processes after two successful forks.",
      "One process calls fork twice. Every child continues at the next instruction. How many processes reach the end?",
      "The first fork creates two execution paths. Both execute the second fork, so four processes reach the end.",
    ],
  },
  {
    name: "Linux and Bash",
    refs: ["bash", "proc"],
    challenge: [
      "Compare command success with visible output.",
      "A command prints nothing. Did it succeed?",
      "A silent command can succeed or fail. Check its exit status immediately with $? or use it as an if condition.",
    ],
  },
  {
    name: "Processes and I/O",
    refs: ["proc", "calls", "bash"],
    challenge: [
      "Explain the lifetime of a child process.",
      "A child has exited but still appears as Z in ps. What should its parent do?",
      "The kernel retains its exit information. The parent should wait for it to reap that record.",
    ],
  },
  {
    name: "Embedded Linux",
    refs: ["pi", "yocto", "book"],
    challenge: [
      "Plan a move from simulation to hardware.",
      "The guest script passes. What remains untested on an actual Raspberry Pi?",
      "Check the target CPU, image, drivers, pin numbering, timing and electrical limits on the board. The guest exercises Linux services only.",
    ],
  },
];
export const osLessons = [];
function lab(title, plain, exercise, code, q, model) {
  const id = osLessons.length;
  osLessons.push({ id, title, plain, exercise, code, q, model });
}
lab(
  "Course introduction · from power to a shell",
  "No coding experience is needed. Follow a computer from startup to running apps, then explore how it shares work, memory and files. Finish by running Bash scripts in Linux. The kernel is the part of the operating system that manages processor time, memory and devices.",
  "Step through startup. Predict which layer starts first. In Linux, compare the kernel release, PID 1 and your script’s shell.",
  `uname -sr
head -1 /proc/1/status
echo "Bash $BASH_VERSION / PID $$"`,
  [
    "Which component chooses the next runnable task?",
    "The kernel scheduler",
    "The shell prompt",
    "The boot firmware",
    "The kernel schedules runnable tasks throughout the session. Firmware prepares the machine for boot.",
  ],
  "boot",
);
lab(
  "User mode, kernel mode and system calls",
  "A program cannot directly read a protected device. It asks the kernel through a system call. Opening a path can return a file descriptor, a number the program uses for later reads. Library calls and shell commands can each involve several system calls.",
  "Compare access to an existing and a missing file. Bash opens the input on descriptor 3. The diagram is a model, not a live trace.",
  `if exec 3</proc/version; then
  read -r line <&3
  echo "$line"
  exec 3<&-
fi
cat /no-such-log || echo "Open failed"`,
  [
    "Where are access permissions enforced?",
    "In the kernel",
    "In the terminal font",
    "In the editor",
    "The kernel validates the request before granting a descriptor.",
  ],
  "call",
);
lab(
  "Round robin scheduling (RR)",
  "A process is a running instance of a program. A runnable process can wait for a CPU. First come, first served (FCFS) runs each job to completion here. Round robin (RR) rotates unfinished jobs after a time quantum. All three jobs arrive at tick zero on one CPU, with no switching cost.",
  "A needs 5 ticks, B needs 2 and C needs 3. Compare when C first runs under each policy. Then list real processes in the guest. Linux uses more complex policies.",
  `ps -o pid,ppid,stat,comm | head`,
  [
    "With RR and a one-tick quantum, when does C first run?",
    "At tick 2",
    "At tick 7",
    "At tick 0",
    "A runs at tick 0 and B at tick 1. C gets the third slot, starting at 2.",
  ],
  "cpu",
);
lab(
  "Page replacement · FIFO, LRU and OPT",
  "Each process sees virtual addresses. Page tables map virtual pages to physical frames. In this model, a missing page causes a fault, then a free frame or an eviction is needed. FIFO evicts the oldest arrival. LRU evicts the least recently used page.",
  "Follow 1, 2, 3, 1, 4, 1 with three frames. Does touching 1 protect it? Compare the fault totals. In Linux inspect guest memory in KiB.",
  `head -5 /proc/meminfo
grep '^Vm' /proc/$$/status | head`,
  [
    "Which page does LRU evict on the first access to 4?",
    "2",
    "1",
    "3",
    "The second access to 1 refreshes its recency. Page 2 was last used earliest.",
  ],
  "memory",
);
lab(
  "Race conditions and locks",
  "Threads in a process share memory. Adding one can take a read, a calculation and a write. Two threads can read the same old value and lose an update. A mutex lets one thread at a time perform the whole change.",
  "Compare two increments with and without a lock. Then run the Bash example. A subshell has its own variable state, unlike a shared thread counter.",
  `count=0
( count=1; echo "Child $count" )
echo "Parent $count"`,
  [
    "What must the mutex cover here?",
    "The full read, add and write",
    "Only the write",
    "Only the read",
    "Locking only the store still lets both threads compute from an old value.",
  ],
  "race",
);
lab(
  "Files, directories and hard links",
  "A directory maps names to filesystem objects. Two hard links point to the same inode. Removing one name leaves the data reachable by the other. A filesystem can live in RAM, so a successful write here does not guarantee survival across reboot.",
  "Watch the link count change. Run the script and compare the inode numbers in the first column and the link count after one name is removed.",
  `dir=$(mktemp -d) || exit 1
cd "$dir" || exit 1
echo 23 > reading
ln reading copy
ls -li
rm reading
ls -li
cat copy`,
  [
    "What survives after removing reading?",
    "The data through copy",
    "An empty copy",
    "No directory entries",
    "The second directory entry still references the same inode.",
  ],
  "links",
);
lab(
  "Navigate the Linux filesystem",
  "The prompt accepts commands. A slash starts an absolute path and a dot means the current directory. Bash starts a script in a separate process. Its cd changes its own working directory. Files it creates remain in the guest until reset.",
  "Start Linux and run the script. Type pwd at the prompt afterwards, then cat ~/station/readings. Compare the two working directories.",
  `pwd
mkdir -p ~/station
cd ~/station || exit 1
printf '%s\\n' 18 25 31 > readings
pwd
ls -la`,
  [
    "Why does the prompt stay in its old directory?",
    "The script changed its own directory",
    "cd failed by design",
    "The files were deleted",
    "A child’s working directory is separate from its parent’s.",
  ],
);
lab(
  "Bash arguments and exit codes",
  "The first argument is $1. Quotes preserve spaces. Commands return a status, with zero conventionally indicating success. Write diagnostics to standard error so pipelines can keep data separate.",
  "Run once, then change limit to 15. Look for the exit code and the device name. The lab passes sensor-1 as the argument.",
  `limit=30
sample=22
if (( sample > limit )); then
  echo "$1 too warm" >&2
  exit 2
fi
echo "$1 OK"`,
  [
    "At limit 15, what status does the script return?",
    "2",
    "0",
    "22",
    "The sample exceeds 15 and the error branch exits explicitly with 2.",
  ],
);
lab(
  "Pipes, filters and redirection",
  "A pipe connects one process’s standard output to another’s standard input. > replaces file contents and >> appends. Bash normally reports the last command’s status in a pipeline. With pipefail it reports the rightmost failure if any command fails.",
  "Predict which samples survive and in what order. Try sort without -n, then raise the threshold above 31.",
  `set -o pipefail
printf '%s\\n' 31 9 4 21 | awk '$1 >= 9' | sort -n > selected
cat selected`,
  [
    "What is the first line with numeric sort?",
    "9",
    "21",
    "4",
    "4 is filtered out and numeric ordering puts 9 before 21.",
  ],
);
lab(
  "Process IDs and /proc",
  "The kernel assigns a process ID (PID). The parent process ID (PPID) tells you which process currently parents it. Linux exposes runtime information in /proc. A process can disappear between listing and inspection.",
  "Compare $$ with Pid and $PPID with PPid. Find both shells in ps. Choose Inspect system to compare the interactive shell PID with the script’s parent. Run twice and compare IDs.",
  `echo "PID=$$ parent=$PPID"
grep -E '^(Name|State|Pid|PPid):' /proc/$$/status
ps -o pid,ppid,stat,comm |
  awk -v p="$$" -v parent="$PPID" 'NR==1 || $1==p || $1==parent'`,
  [
    "Which field identifies the parent?",
    "PPid",
    "Pid",
    "State",
    "Pid identifies this process. PPid records its parent.",
  ],
);
lab(
  "Background jobs and signals",
  "The shell can start another program in the background. A child can replace its program image using exec. The shell records the most recent background PID in $!. A signal requests action. wait collects the child’s exit status.",
  "Start a temporary sleeper and send TERM only to that child. Compare with a one-second sleep that finishes naturally by removing the kill line.",
  `sleep 1 &
child=$!
echo "Child $child"
kill -TERM "$child"
wait "$child"
echo "wait status $?"`,
  [
    "What collects the child’s completion status?",
    "wait",
    "echo",
    "pwd",
    "wait synchronizes with the child and reports its termination.",
  ],
);
lab(
  "Permissions and file descriptors",
  "Read, write and execute apply separately to owner, group and others. A program inherits open descriptors unless they are closed or marked close-on-exec. Redirecting a specific descriptor separates logs from normal output.",
  "Check the permission bits and use descriptor 3 for logging. Compare the terminal with the file. Change 600 to 400 and inspect the bits again. The guest runs as root, so a write can still succeed.",
  `log=$(mktemp) || exit 1
chmod 600 "$log"
ls -l "$log"
exec 3>"$log" || exit 1
echo "sample=24" >&3
exec 3>&-
cat "$log"`,
  [
    "Who has read permission in mode 600?",
    "Owner only",
    "Group only",
    "Everyone",
    "6 grants owner read and write. Both remaining digits are zero.",
  ],
);
lab(
  "Raspberry Pi and the Linux guest",
  "A Raspberry Pi 4 uses an ARM system on chip with memory and peripheral controllers. Raspberry Pi OS is Debian-based. This lab boots Alpine Linux on a virtual x86 CPU. Bash and process concepts transfer, while drivers, GPIO addresses and timings depend on the target.",
  "Inspect the architecture and kernel. Compare them with uname -m and uname -r on a real Pi if available. Use the Pi simulator for virtual pin snapshots.",
  `uname -m
uname -r
head -4 /proc/cpuinfo
if [[ -r /etc/os-release ]]; then head -3 /etc/os-release; fi`,
  [
    "What needs testing on target hardware?",
    "GPIO timing and drivers",
    "What pwd means",
    "Bash quoting rules",
    "The guest does not model a Pi SoC or real electrical signals.",
  ],
);
lab(
  "Yocto layers and recipes",
  "Yocto helps build custom Linux images. A layer groups metadata. A BitBake recipe describes how to fetch, build and install a component. An image recipe selects packages. A board support package supplies target-specific configuration.",
  "Stage a tiny command under a temporary root like the install step of a recipe. Run it there. Sketch the package and image changes using the linked manual. BitBake is outside this guest.",
  `stage=$(mktemp -d) || exit 1
mkdir -p "$stage/usr/bin"
tool="$stage/usr/bin/station"
printf '%s\\n' '#!/bin/bash' 'echo station-ready' > "$tool"
chmod 755 "$tool"
"$tool"`,
  [
    "What describes a component’s build and install tasks?",
    "A recipe",
    "A process ID",
    "A shell prompt",
    "A recipe supplies metadata and tasks. An image can then include the resulting package.",
  ],
);
lab(
  "Capstone · sensor event logger",
  "Build a small Linux service around a stream of simulated readings. Validate each record before comparing it, separate alerts from bad input and return a failure status if the data source is corrupt. A supervisor can use that status to decide what to do next.",
  "Expect one alert, one rejected record and exit 1. Add a reading of 30 and decide whether it should alert. Replace bad with 17, rerun, and verify exit 0. Explain which data would vanish on reboot.",
  `bad=0
: > alerts || exit 1
while read -r value; do
  if [[ ! $value =~ ^[0-9]{1,3}$ ]]; then
    echo "Rejected: $value" >&2
    bad=1
    continue
  fi
  if (( 10#$value > 30 )); then
    echo "$1 alert $value" >> alerts
  fi
done <<'DATA'
21
bad
34
DATA
cat alerts
exit "$bad"`,
  [
    "How can a supervisor detect invalid records?",
    "Read the exit status",
    "Check only the last alert",
    "Count the prompt characters",
    "The script remembers rejected records even when later input is valid.",
  ],
);
// Keep the original fifteen IDs stable for shared URLs and saved progress.
// Course position is separate from identity.
const chapters = osModules.filter((m) => m.start !== undefined);
export function timecode(seconds) {
  return [
    Math.floor(seconds / 3600),
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ]
    .map((x) => String(x).padStart(2, "0"))
    .join(":");
}
export function videoUrl(seconds) {
  return "https://www.youtube.com/watch?v=yK1uBHPdp30&t=" + seconds + "s";
}
const demos = {
  6785: "states",
  10101: "timing",
  11200: "timing",
  15043: "timing",
  15565: "timing",
  17450: "timing",
  17948: "timing",
  18782: "timing",
  21841: "timing",
  38596: "buffer",
  48030: "banker",
  58723: "address",
  83445: "disk",
};
function place(seconds, id, example) {
  const lesson = osLessons[id];
  Object.assign(lesson, { seconds, example });
  const m = chapters.findLast((m) => m.start <= seconds);
  (m.items ??= []).push(lesson);
}
addOutline(place, (seconds, title, plain, example, q, code) => {
  const id = osLessons.length;
  lab(
    title,
    plain,
    "Predict the output from the example. Run the Bash script, change one input and compare the result.",
    code,
    q,
    demos[seconds],
  );
  osLessons[id].scriptDemo = true;
  place(seconds, id, example);
});
const fieldExamples = [
  "Type pwd to see your current folder. Running cd inside a script moves the script to a different folder. The shell where you launched it stays where it was.",
  "A sensor reports 22. A limit of 30 accepts it. A limit of 15 sends a warning and returns status 2 so another program can tell something went wrong.",
  "Treat the pipe like a row of helpers. The first prints 31, 9, 4 and 21. The next removes 4. The last sorts the survivors as numbers to produce 9, 21, 31.",
  "If Bash has PID 410 and starts script 423, the script sees PID 423 and parent 410. Your numbers will differ. Look for the matching pair.",
  "Think of starting a kitchen timer while you work. The timer runs separately. Its PID lets you cancel only that timer. The shell can then collect the result.",
  "The three digits in 600 mean owner, group and everyone else. The first 6 is read (4) plus write (2). The remaining zeros grant neither permission.",
  "A Bash loop can behave identically on a Pi and here, yet a program expecting a Pi camera driver needs actual support for that device.",
  "Installing station under a temporary root lets you inspect its future path /usr/bin/station without installing it on your own laptop.",
  "For inputs 21, bad and 34, keep 21 quiet, reject bad, and log 34. The malformed record still matters even though the last reading was valid.",
];
for (const [i, example] of fieldExamples.entries()) {
  const lesson = osLessons[6 + i];
  lesson.example = example;
  (osModules[chapters.length + Math.floor(i / 3)].items ??= []).push(lesson);
}
// Keep saved IDs and published chapter links stable while inserting new
// practical modules before the embedded capstone.
for (const group of appliedModules) {
  group.applied = true;
  for (const lesson of group.items) {
    lesson.id = osLessons.length;
    osLessons.push(lesson);
  }
}
osModules.splice(osModules.length - 1, 0, ...appliedModules);
export const osSequence = osModules.flatMap((m) => {
  m.ids = m.items.map((l) => l.id);
  return m.items;
});
osSequence.forEach((l, i) => (l.position = i));
