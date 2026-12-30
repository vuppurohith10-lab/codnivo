// These are original practical extensions after the video syllabus.
// Each shell exercise either uses a real guest service or explicitly models timings.
export const practicalSources = {
  ioSystems: [
    "UIC · Device I/O",
    "https://www.cs.uic.edu/~jbell/CourseNotes/OperatingSystems/13_IOSystems.html",
  ],
  pipes: [
    "Linux · Pipes and FIFOs",
    "https://man7.org/linux/man-pages/man7/pipe.7.html",
  ],
  queue: [
    "Linux · Message queues",
    "https://man7.org/linux/man-pages/man7/mq_overview.7.html",
  ],
  shared: [
    "Linux · Shared memory",
    "https://man7.org/linux/man-pages/man7/shm_overview.7.html",
  ],
  deadlines: [
    "Linux · Deadline scheduling",
    "https://docs.kernel.org/scheduler/sched-deadline.html",
  ],
  inheritance: [
    "Linux · Priority inheritance",
    "https://docs.kernel.org/locking/rt-mutex.html",
  ],
  watchdog: [
    "Linux · Watchdog timers",
    "https://docs.kernel.org/watchdog/watchdog-api.html",
  ],
  rename: [
    "Linux · File replacement",
    "https://man7.org/linux/man-pages/man2/rename.2.html",
  ],
};

function practice(title, plain, example, exercise, code, q, model) {
  return { title, plain, example, exercise, code, q, model };
}
export const appliedModules = [
  {
    name: "Devices and interrupts",
    refs: ["ioSystems", "book"],
    challenge: [
      "Catch a short button pulse without wasting CPU time.",
      "A switch is high from 3 to 5 ms and the controller samples at 0 and 10 ms. What if the pin can latch a rising edge?",
      "Both samples see low. A latched edge records the event until the driver services it, provided the hardware supports it and the latch is cleared correctly.",
    ],
    items: [
      practice(
        "Polling and interrupts",
        "Polling repeatedly asks a device whether something changed. An interrupt asks the processor to handle an event. A device may also remember an event in a status bit until software handles it.",
        "A parcel counter checks a beam every 10 ms. A small box blocks the beam from 3 to 5 ms. At both 0 and 10 ms the beam is clear. The counter reports zero boxes. An edge detector that records the transition can catch it.",
        "Compare the two modes below. In the Bash timing model change interval from 10 to 1. Count the HIGH samples. Two samples can still describe one box.",
        `interval=10
for ((t=0;t<=10;t+=interval)); do
  state=LOW
  if ((t>=3 && t<5)); then state=HIGH; fi
  echo "$t ms $state"
done`,
        [
          "Why did the original counter miss the box?",
          "The pulse fell between samples",
          "The beam was never blocked",
          "The processor had no storage",
          "The pulse lasted 2 ms and both sample times were outside it. A sampled level and a recorded edge give different information.",
        ],
        "pulse",
      ),
      practice(
        "Interrupt handlers and deferred work",
        "An interrupt handler deals with the urgent part of an event. A driver can acknowledge the device, save a small record and schedule the remaining work for later. A long handler can delay other work.",
        "A rotary encoder produces an edge every 2 ms. Writing a log takes 5 ms. A handler that spends those 5 ms writing cannot keep up. Queueing a compact timestamp lets the handler return sooner, but the logger still needs enough throughput.",
        "Use the model to compare arrivals and completions. Change worker_ms from 5 to 2. A queue absorbs a burst but cannot fix a sustained overload.",
        `window=20; edge_ms=2; worker_ms=5
arrived=$((window/edge_ms))
capacity=$((window/worker_ms))
echo "Events $arrived, worker capacity $capacity"
if ((arrived>capacity)); then echo "Backlog $((arrived-capacity))"; fi`,
        [
          "Ten events arrive per window and only four can finish. How much does the backlog grow?",
          "Six events",
          "Four events",
          "Zero events",
          "Ten arrive and four leave. A larger queue postpones overflow but does not increase the worker’s service rate.",
        ],
      ),
      practice(
        "DMA and double buffering",
        "Direct memory access (DMA) lets a controller move data between a device and memory after setup. With two buffers a device can fill one while a program processes the other. They must agree on who owns each buffer.",
        "A camera fills one buffer every 20 ms. Processing a frame takes 14 ms. While the camera fills B, the CPU finishes A with 6 ms to spare. If processing rises to 26 ms, the next frame may arrive before a buffer is free.",
        "Change processing to 26. The script models a steady stream after the first buffer is full. Compare the processing time with the time to reuse that buffer.",
        `period=20; processing=14
for pair in A:B B:A; do
  echo "CPU \${pair%:*}, camera \${pair#*:}"
done
echo "Margin $((period-processing)) ms"`,
        [
          "At 26 ms processing per 20 ms frame, what happens over time?",
          "Work falls behind",
          "The camera always waits automatically",
          "DMA processes the image",
          "DMA transfers data. When processing is slower than incoming frames, the system needs backpressure, a lower rate or a drop policy.",
        ],
      ),
    ],
  },
  {
    name: "Communication between processes",
    refs: ["pipes", "queue", "shared"],
    challenge: [
      "Choose how two processes should exchange samples.",
      "A temperature display needs only the newest value. A billing log must keep every reading. Is one replaceable shared value enough for both?",
      "The display can read a protected latest value. The log needs a queue or durable stream with an overflow and recovery policy so updates cannot silently replace each other.",
    ],
    items: [
      practice(
        "Named pipes and end of stream",
        "A named pipe (FIFO) lets two processes find the same byte stream using a filesystem name. Data flows through the kernel. Once all writers close and buffered bytes are consumed, the reader sees end of file.",
        "A sensor worker sends one measurement per line to a display. The reader stops after the writer closes. If an extra process keeps the write end open, the reader can keep waiting even after the last measurement.",
        "Run the real FIFO in the guest. Add another reading before the writer exits and count the lines the reader prints.",
        `dir=$(mktemp -d) || exit 1
pipe="$dir/readings"
mkfifo "$pipe" || exit 1
printf '%s\\n' 21 24 26 > "$pipe" &
writer=$!
while read -r value; do echo "Display $value"; done < "$pipe"
wait "$writer"
echo "End of stream"`,
        [
          "When can a reader see end of file on an empty pipe?",
          "All write ends are closed",
          "A writer pauses briefly",
          "One line was read",
          "An empty pipe with a live writer can receive more data. Once all writers close, a drained pipe yields end of file.",
        ],
      ),
      practice(
        "Message queues and backpressure",
        "Message queues keep records separate. A finite queue can fill up. Backpressure asks the sender to slow down or wait. Systems that cannot wait need a deliberate policy for overflow.",
        "A dashboard receives readings 18, 19 and 25. Its queue holds two. Dropping the oldest keeps 19 and 25, which suits a live display. A recorder that must keep every sample needs a different design.",
        "The Bash array models a queue with two slots. Increase capacity to 3. Check which sample disappears and whether the producer has to wait.",
        `capacity=2
queue=()
for sample in 18 19 25; do
  if (( \${#queue[@]} == capacity )); then
    echo "Dropped \${queue[0]}"
    queue=("\${queue[@]:1}")
  fi
  queue+=("$sample")
done
echo "Queued \${queue[*]}"`,
        [
          "Which policy best preserves every sample when the sender can pause?",
          "Block the sender until a slot opens",
          "Overwrite the oldest",
          "Ignore new samples",
          "A waiting producer retains its message. Dropping a record loses information.",
        ],
      ),
      practice(
        "Shared memory and consistent snapshots",
        "Processes can map the same memory region to share data. Protect multi-field updates with a suitable process-shared lock or another proven synchronization protocol. Shared access by itself gives no guarantee that fields belong together.",
        "A station changes from sample 7 at 21 °C to sample 8 at 26 °C. If the reader sees the new ID and the old temperature it displays a pair that never existed as a complete sample.",
        "Follow the order of writes in this single-script model. Move the first echo below the temperature assignment. A real concurrent program needs synchronization around the whole update.",
        `id=7; temp=21
id=8
echo "Mid-update $id $temp"
temp=26
echo "Published $id $temp"`,
        [
          "Which pair is inconsistent in this update?",
          "8 and 21 °C",
          "7 and 21 °C",
          "8 and 26 °C",
          "The reader sampled the fields at different stages. Guard both fields with the same synchronization mechanism.",
        ],
      ),
    ],
  },
  {
    name: "Real-time scheduling",
    refs: ["deadlines", "inheritance", "book"],
    challenge: [
      "Budget time for the entire input-to-output path.",
      "A job is released every 20 ms and must finish within 15 ms. It waits 4 ms, runs 7 ms and needs 5 ms for output. Is it on time?",
      "The path takes 16 ms, one millisecond late. Finishing before the next release does not imply meeting an earlier deadline.",
    ],
    items: [
      practice(
        "Deadlines, periods and slack",
        "A period is the time between releases. A relative deadline is the allowed delay from release to completion. Slack here means deadline minus actual response time. A hard deadline must be met on every required release. A soft deadline miss can reduce quality.",
        "A display refreshes every 20 ms. Reading takes 4 ms, processing 5 ms and drawing 14 ms. Total response time is 23 ms, so the frame misses by 3 ms. Cutting drawing to 8 ms leaves 3 ms spare.",
        "Compare both drawing times below. Try the same numbers in the Pi lab’s Deadline monitor. These are calculations, not a guarantee of real-time performance in a browser.",
        `deadline=20
for draw in 14 8; do
  elapsed=$((4+5+draw))
  echo "Draw $draw ms, slack $((deadline-elapsed)) ms"
done`,
        [
          "A job released at 10 ms is due 15 ms later. It finishes at 26 ms. How late is it?",
          "1 ms",
          "11 ms",
          "On time",
          "The absolute deadline is 10 + 15 = 25 ms. The job finishes one millisecond later.",
        ],
        "deadline",
      ),
      practice(
        "Latency, jitter and drift",
        "Latency measures delay from an event to a response. Jitter describes timing variation. Drift accumulates when a loop waits a full period after finishing its work instead of planning from a fixed schedule.",
        "An audio task should start at 0, 10, 20 and 30 ms. It starts at 0, 12, 20 and 33 ms. Delays are 0, 2, 0 and 3 ms. Reporting only the 1.25 ms average hides the 3 ms peak.",
        "Change 33 to 39 in the timing trace. Compare the worst delay with a 5 ms budget. These timestamps are a sample trace, not VM measurements.",
        `due=0; worst=0
for actual in 0 12 20 33; do
  lag=$((actual-due))
  echo "Due $due, actual $actual, late $lag"
  if ((lag>worst)); then worst=$lag; fi
  ((due+=10))
done
echo "Worst $worst ms"`,
        [
          "A task runs for 2 ms then sleeps for 10 ms. Ignoring overhead, how far apart are starts?",
          "12 ms",
          "10 ms",
          "2 ms",
          "The work and relative sleep both take time. Scheduling from the original time base avoids adding work time to every period.",
        ],
      ),
      practice(
        "Priority inversion and inheritance",
        "A high-priority task can be blocked by a low-priority lock owner. A medium-priority task may delay the owner, keeping the high-priority task waiting. With priority inheritance the owner temporarily receives a priority boost so it can release the lock.",
        "A low-priority logger needs 2 more ms holding a bus lock. A high-priority sensor waits for it. An unrelated 6 ms compression job preempts the logger, making the sensor wait 8 ms. A boost can reduce the wait to 2 ms in this trace.",
        "Compare both schedules. Try increasing the unrelated work in the script. The arithmetic models a single CPU and one lock, without changing the guest scheduler.",
        `owner=2; unrelated=6
echo "Without boost $((owner+unrelated)) ms"
echo "With boost $owner ms"`,
        [
          "Which task receives the temporary boost?",
          "The low-priority lock owner",
          "The unrelated compressor",
          "The already blocked sensor",
          "The owner needs CPU time to finish its critical section and release the bus.",
        ],
        "inversion",
      ),
    ],
  },
  {
    name: "Failure and recovery",
    refs: ["watchdog", "rename", "bash"],
    challenge: [
      "Separate a live process from a healthy service.",
      "A worker still has a PID, but the latest sample is ten minutes old. What should the supervisor check?",
      "Check the timestamp or sequence number of completed work. A process can be alive while making no progress. Use bounded retries and preserve the last good reading.",
    ],
    items: [
      practice(
        "Watchdogs and heartbeats",
        "A watchdog expects a periodic sign of healthy progress. If the sign stops, a supervisor can flag a fault or attempt recovery. A hardware watchdog may even reset a device. This lab only evaluates timestamps.",
        "A greenhouse sensor usually reports every 2 seconds. The last good measurement arrived at second 4. With a timeout of 5 seconds, a check at second 9 flags stale data. A process ID alone would not reveal the stalled sensor.",
        "Change the last successful reading to second 7. Compare the first stale check. This script never opens a watchdog device.",
        `last=4; timeout=5
for now in 6 8 9 10; do
  if ((now-last>=timeout)); then
    echo "Stale at $now"
    break
  fi
  echo "Healthy at $now"
done`,
        [
          "What makes a useful heartbeat for this sensor?",
          "A completed fresh reading",
          "A PID that still exists",
          "An unchanged file name",
          "A fresh result confirms forward progress on the actual work.",
        ],
      ),
      practice(
        "Supervising and restarting workers",
        "A supervisor starts a worker, waits for its exit status and decides whether to retry. Limit retries and add delays so a failing worker cannot monopolize the processor.",
        "A display sensor is unavailable twice during startup. Attempts one and two return status 1. Attempt three succeeds. If the device never appears, a retry limit lets the system report a fault.",
        "Run the subshell workers. Change the success threshold from 3 to 4 to exhaust the retry budget. The script uses short pauses for the demo.",
        `for try in 1 2 3; do
  ( ((try>=3)) ) &
  worker=$!
  if wait "$worker"; then echo "Recovered on $try"; exit 0; fi
  echo "Retry after failure $try"
  sleep 0.1
done
echo "Service unavailable"
exit 1`,
        [
          "What prevents an unlimited restart loop?",
          "A retry budget",
          "A new PID each time",
          "Printing more logs",
          "Limit attempts and report persistent failure. A delay alone still allows infinite retries.",
        ],
      ),
      practice(
        "Atomic file replacement",
        "A program can write a temporary file and replace the destination with a rename in the same filesystem. Readers opening the path see the old file or the new one. Power-loss durability requires additional synchronization and persistent storage.",
        "A dashboard reads a settings file as an editor saves it. Writing directly into the live path could expose half a line. Preparing the complete file beside the original lets the editor publish it in one rename.",
        "Read the output before and after mv. Comment out the mv line to model a failed update before publication. The original should remain intact. Guest files disappear when Linux restarts.",
        `dir=$(mktemp -d) || exit 1
cd "$dir" || exit 1
echo "limit=20" > settings
echo "limit=30" > settings.new || exit 1
cat settings
mv settings.new settings || exit 1
cat settings`,
        [
          "Why put the temporary file beside the destination?",
          "Keep both paths on the same filesystem",
          "Make every write permanent",
          "Hide the file from all readers",
          "A move across filesystems can require copying. Same-filesystem rename can replace the path atomically.",
        ],
      ),
    ],
  },
];
