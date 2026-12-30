// Each frame describes a state after one event. No host processes or timers.
export function schedule(quantum) {
  const queue = [5, 2, 3].map((left, i) => ({ name: "ABC"[i], left }));
  const frames = [],
    trace = [],
    first = {};
  while (queue.length) {
    const job = queue.shift();
    first[job.name] ??= trace.length;
    for (let i = 0; i < quantum && job.left; i++) {
      job.left--;
      trace.push(job.name);
      frames.push({
        cells: [...trace],
        focus: trace.length - 1,
        info: `Tick ${trace.length - 1} · ${job.name} runs. ${job.left ? job.left + " ticks left." : "Job complete."} C first runs at ${first.C ?? "…"}.`,
      });
    }
    if (job.left) queue.push(job);
  }
  return frames;
}
export function paging(lru, optimal = false) {
  const slots = [],
    age = [];
  let faults = 0;
  const requests = [1, 2, 3, 1, 4, 1];
  return requests.map((page, t) => {
    let index = slots.indexOf(page);
    const hit = index >= 0;
    if (!hit) {
      faults++;
      index = slots.length < 3 ? slots.length : age.indexOf(Math.min(...age));
      if (optimal && slots.length === 3) {
        const next = slots.map((p) => {
          const use = requests.indexOf(p, t + 1);
          return use < 0 ? Infinity : use;
        });
        index = next.indexOf(Math.max(...next));
      }
      slots[index] = page;
    }
    if (!hit || lru) age[index] = t;
    return {
      cells: [...slots],
      focus: index,
      info: `Page ${page} · ${hit ? "Hit" : "Fault"} · ${faults} faults so far.`,
    };
  });
}
function sequence(cells, steps) {
  return steps.map(([focus, info]) => ({ cells, focus, info }));
}
export const models = {
  boot: {
    name: "Boot sequence",
    frames: () =>
      sequence(
        ["Firmware", "Linux", "PID 1", "Bash"],
        [
          [
            0,
            "Firmware initializes the machine. The boot chain places Linux in memory.",
          ],
          [
            1,
            "The kernel sets up memory and drivers and prepares the root filesystem.",
          ],
          [
            2,
            "Linux starts /init as PID 1 in this guest. It sets up /proc and the console.",
          ],
          [
            3,
            "Bash displays a prompt. You can now run a program in user space.",
          ],
        ],
      ),
  },
  call: {
    name: "Open a file",
    options: ["/proc/version", "Missing file"],
    frames: (missing) =>
      sequence(
        ["Program", "System call", "Kernel", "Result"],
        [
          [0, "User space · Bash requests an input file on descriptor 3."],
          [1, "A system call transfers control into the kernel."],
          [
            2,
            "The kernel resolves the filename and checks whether access is allowed.",
          ],
          [
            3,
            missing
              ? "ENOENT · No such file. The program must handle the failure."
              : "Success · Bash can now read through descriptor 3.",
          ],
        ],
      ),
  },
  cpu: {
    name: "CPU timeline",
    options: ["FCFS", "RR · 1 tick", "RR · 2 ticks"],
    hint: "A × 5    B × 2    C × 3",
    size: 10,
    frames: (i) => schedule([5, 1, 2][i]),
  },
  memory: {
    name: "Three page frames",
    options: ["FIFO", "LRU", "OPT"],
    hint: "Request order   1 → 2 → 3 → 1 → 4 → 1",
    size: 3,
    frames: (i) => paging(i === 1, i === 2),
  },
  race: {
    name: "Shared counter",
    options: ["Unlocked", "Mutex"],
    frames: (lock) => {
      const local = { A: 0, B: 0 };
      let total = 0;
      return (lock ? ["A", "A", "B", "B"] : ["A", "B", "A", "B"]).map(
        (name, i) => {
          const read = lock ? i % 2 === 0 : i < 2;
          if (read) local[name] = total;
          else total = local[name] + 1;
          return {
            cells: ["A · " + local.A, "B · " + local.B, "Total · " + total],
            focus: read ? (name === "A" ? 0 : 1) : 2,
            info: `${name} ${read ? "reads " + total : "writes " + total}.${i === 3 ? (lock ? " Both increments counted." : " One update was lost.") : ""}`,
          };
        },
      );
    },
  },
  links: {
    name: "One inode, two names",
    frames: () => [
      {
        cells: ["reading", "1 link", "—"],
        focus: 0,
        info: "Create reading. The inode has one name.",
      },
      {
        cells: ["reading", "2 links", "copy"],
        focus: 2,
        info: "ln creates a second name for the same inode.",
      },
      {
        cells: ["—", "1 link", "copy"],
        focus: 1,
        info: "rm removes the original name. The inode still has one link.",
      },
      {
        cells: ["—", "1 link", "copy"],
        focus: 2,
        info: "cat copy reads 23 through the surviving name.",
      },
    ],
  },
};

const policies = [
  "FCFS",
  "SJF",
  "SRTF",
  "HRRN",
  "LRTF",
  "Priority",
  "Multilevel queue",
  "Round robin · 1 tick",
];
// One CPU, zero switch cost. Break ties by arrival then name.
// Jobs B and C share the high queue, rotating after one tick.
export function compareCPU(policy, together = false) {
  const jobs = [5, 2, 3].map((burst, arrival) => ({
    name: "ABC"[arrival],
    burst,
    arrival: together ? 0 : arrival,
    queued: together ? 0 : arrival,
    left: burst,
    priority: 3 - arrival,
  }));
  const trace = [],
    frames = [];
  let running;
  for (let tick = 0; tick < 10; tick++) {
    const ready = jobs.filter((j) => j.left && j.arrival <= tick);
    function score(j) {
      if (policy.startsWith("Round robin")) return j.queued;
      if (policy === "SRTF") return j.left;
      if (policy === "LRTF") return -j.left;
      if (policy === "Priority") return j.priority;
      if (policy === "Multilevel queue")
        return j.name === "A" ? Infinity : j === running ? 1 : 0;
      if (j === running) return -Infinity;
      if (policy === "SJF") return j.burst;
      if (policy === "HRRN") return -(1 + (tick - j.arrival) / j.burst);
      return j.arrival;
    }
    running = ready.reduce((best, j) => (score(j) < score(best) ? j : best));
    running.first ??= tick;
    trace.push(running.name);
    running.left--;
    // New arrivals at the boundary precede the job being requeued.
    running.queued = tick + 1.5;
    if (!running.left) running.end = tick + 1;
    const metrics = jobs.map(
      (j) =>
        j.name +
        " · " +
        (j.end !== undefined
          ? "finished at " + j.end
          : tick < j.arrival
            ? "due at " + j.arrival
            : j.left + " left"),
    );
    if (tick === 9) {
      const mean = (fn) =>
        (jobs.reduce((sum, j) => sum + fn(j), 0) / 3).toFixed(2);
      metrics.push(
        "Mean wait " + mean((j) => j.end - j.arrival - j.burst),
        "Mean response " + mean((j) => j.first - j.arrival),
        "Mean turnaround " + mean((j) => j.end - j.arrival),
      );
    }
    frames.push({
      cells: [...trace],
      focus: tick,
      metrics,
      info: `Tick ${tick} · ${running.name} runs. ${ready.length > 1 ? "Eligible jobs: " + ready.map((j) => j.name).join(", ") + "." : "Only one job is ready."}`,
    });
  }
  return frames;
}
models.timing = {
  name: "Compare schedules",
  options: policies,
  defaults: { 15043: 1, 15565: 2, 17450: 3, 17948: 4, 18782: 5, 21841: 6 },
  hint: "CPU ticks needed · A × 5   B × 2   C × 3. Ties go to the earlier arrival, then alphabetical order.",
  size: 10,
  frames: (i, together) => compareCPU(policies[i], together),
};
models.states = {
  name: "Process state diagram",
  options: ["Read a file", "Time slice expires"],
  frames: (i) =>
    sequence(
      ["Ready", "Running", "Blocked", "Exited"],
      [
        [0, "The program is ready and waiting for CPU time."],
        [1, "The dispatcher gives it the processor."],
        ...(i
          ? [
              [
                0,
                "The time slice ends. The process returns to the ready queue.",
              ],
            ]
          : [
              [2, "A file read needs I/O. Another task can run."],
              [0, "The device completes the read. The task is ready again."],
            ]),
        [1, "The scheduler gives it another turn."],
        [
          3,
          "The program has finished. Its parent can collect its exit status.",
        ],
      ],
    ),
};
models.buffer = {
  name: "Two-slot buffer",
  options: ["Producer first", "Consumer first"],
  frames: (i) => {
    const slots = [];
    return (i ? [-1, 1, 1, -1] : [1, 1, 1, -1]).map((delta, n) => {
      const ok = delta === 1 ? slots.length < 2 : slots.length > 0;
      if (ok) {
        if (delta === 1) slots.push("Item " + (n + 1));
        else slots.shift();
      }
      return {
        cells: [slots[0] ?? "Empty", slots[1] ?? "Empty"],
        focus: slots.length === 2 ? 1 : 0,
        info:
          (delta === 1 ? "Producer" : "Consumer") +
          (ok ? " proceeds. " : " waits. ") +
          (2 - slots.length) +
          " empty, " +
          slots.length +
          " full.",
      };
    });
  },
};
models.banker = {
  name: "Banker’s safety check",
  options: ["Let A finish", "Try lending to B"],
  frames: (i) => [
    {
      cells: ["A holds 2", "B holds 2", "1 free"],
      focus: 2,
      info: "A needs 1 more. B needs 2 more. One board is available.",
    },
    ...(i
      ? [
          {
            cells: ["A holds 2", "B holds 3", "0 free"],
            focus: 1,
            info: "Trial grant to B. Each still needs 1, but no board is free.",
          },
          {
            cells: ["A holds 2", "B holds 2", "1 free"],
            focus: 2,
            info: "Unsafe. Roll back the trial and defer B’s request.",
          },
        ]
      : [
          {
            cells: ["A done", "B holds 2", "3 free"],
            focus: 0,
            info: "A borrows the spare and returns all 3 boards.",
          },
          {
            cells: ["A done", "B done", "5 free"],
            focus: 1,
            info: "B can now borrow 2 and return 4. The order A then B is safe.",
          },
        ]),
  ],
};
models.address = {
  name: "Translate a byte address",
  options: ["Address 35", "Address 47", "Address 48"],
  frames: (i) => {
    const n = [35, 47, 48][i],
      offset = n % 16,
      page = Math.floor(n / 16);
    return sequence(
      ["Virtual", "Page", "Frame", "Physical"],
      [
        [0, "Virtual address " + n + ". Each page holds 16 bytes."],
        [1, `Divide by 16. Page ${page}, offset ${offset}.`],
        [
          2,
          page === 2
            ? "The table maps page 2 to frame 7."
            : "Page 3 has no present mapping.",
        ],
        [
          3,
          page === 2
            ? `7 × 16 + ${offset} = ${112 + offset}. The offset stays unchanged.`
            : "Page fault. The OS must handle the missing mapping before access can continue.",
        ],
      ],
    );
  },
};
const paths = [
  [50, 20, 60, 80],
  [50, 60, 80, 20],
  [50, 60, 80, 99, 20],
  [50, 60, 80, 20],
];
models.disk = {
  name: "Disk head travel",
  options: ["FCFS", "SSTF", "SCAN", "LOOK"],
  defaults: { 83445: 3 },
  hint: "Start at 50 · Requests 20, 60, 80 · Sweep upward first",
  frames: (i) => {
    let total = 0;
    return paths[i].map((track, n) => {
      const distance = n ? Math.abs(track - paths[i][n - 1]) : 0;
      total += distance;
      return {
        cells: paths[i].map(String),
        focus: n,
        info: `Track ${track}${track === 99 ? " (edge, reverse here)" : ""} · Moved ${distance} · Total travel ${total} tracks.`,
      };
    });
  },
};

models.pulse = {
  name: "Parcel counter",
  options: ["Poll every 10 ms", "Latched interrupt", "Poll every 1 ms"],
  frames: (mode) => {
    const times = [0, 3, 4, 5, 10];
    const cells = times.map((t) => t + " ms");
    return times.map((t, i) => {
      const high = t >= 3 && t < 5;
      const sample = mode === 2 || t % 10 === 0;
      const event =
        mode === 1
          ? t === 3
            ? "Rising edge latched."
            : t === 4
              ? "Driver collects the latched event."
              : "No rising edge."
          : sample
            ? "Poll reads " + (high ? "HIGH." : "LOW.")
            : "No poll at this time.";
      return {
        cells,
        focus: i,
        info: `Beam ${high ? "blocked" : "clear"}. ${event}`,
        metrics: [
          `Boxes detected: ${(mode === 2 && t >= 3) || (mode === 1 && t >= 4) ? 1 : 0}`,
          "Count rising transitions only. Selected times shown.",
        ],
      };
    });
  },
};
models.deadline = {
  name: "Frame deadline",
  options: ["14 ms draw", "8 ms draw"],
  frames: (fast) => {
    const duration = [4, 5, fast ? 8 : 14];
    let elapsed = 0;
    return ["Read", "Compute", "Draw"].map((action, i) => {
      elapsed += duration[i];
      const margin = 20 - elapsed;
      return {
        cells: ["Read", "Compute", "Draw"],
        focus: i,
        metrics: ["Elapsed " + elapsed + " ms", "Deadline 20 ms"],
        info: `${action} takes ${duration[i]} ms. ${margin < 0 ? "Missed by " + -margin + " ms." : margin + " ms left."}`,
      };
    });
  },
};
models.inversion = {
  name: "The bus lock",
  options: ["No inheritance", "Priority inheritance"],
  frames: (boost) =>
    sequence(
      ["Logger", "Sensor", "Compressor"],
      [
        [0, "The logger has the lock and needs 2 more ms."],
        [1, "At 0 ms the sensor asks for the same lock. It must wait."],
        ...(boost
          ? [
              [
                0,
                "The logger inherits the sensor’s priority, finishes and releases the lock at 2 ms.",
              ],
              [1, "The sensor can proceed after 2 ms. The compressor waits."],
            ]
          : [
              [2, "The compressor runs for 6 ms while the lock owner waits."],
              [
                0,
                "The logger finally runs from 6 to 8 ms and unlocks the bus.",
              ],
              [1, "The sensor can proceed after 8 ms."],
            ]),
      ],
    ),
};
