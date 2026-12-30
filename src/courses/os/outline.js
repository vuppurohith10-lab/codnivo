// Times are seconds in the outline supplied for yK1uBHPdp30.
// Original example scripts run inside the guest. Arithmetic illustrates a model.
export function addOutline(existing, topic) {
  existing(
    0,
    0,
    "Start with a familiar action. Turn on a laptop and open a terminal. Firmware prepares the machine, Linux takes control and a program called Bash reads what you type. Use Step below to follow that chain. You can complete the first check without typing commands.",
  );
  topic(
    220,
    "What does an operating system do?",
    "An operating system (OS) helps programs share the computer. The processor (CPU) runs instructions, RAM holds active data and storage keeps files. The kernel is the part of the OS that controls these resources.",
    "You edit a photo while listening to music. Your editor needs RAM for the pixels. The player needs regular turns on the CPU to keep its audio buffer full. When you save, the OS handles the file request.",
    [
      "Which resource holds the pixels while you edit?",
      "RAM",
      "The file name",
      "A keyboard",
      "RAM holds the working copy. Saving writes a copy to storage.",
    ],
    "uname -s\nhead -1 /proc/meminfo",
  );
  topic(
    1297,
    "OS types and multiprogramming",
    "Batch systems process queued work. Time sharing gives interactive users short turns. Real-time systems have timing requirements. Multiprogramming keeps several jobs available so the CPU can work while another waits for input or output (I/O).",
    "A print job needs 2 seconds of CPU and then waits 3 seconds. A second job needs 3 seconds of CPU. Running it during that wait finishes both in 5 seconds instead of 8, ignoring overhead.",
    [
      "Which job should run while the printer is busy?",
      "The ready calculation",
      "The blocked print job",
      "Neither job",
      "The calculation can use the CPU during the printer’s three seconds of I/O.",
    ],
    'sleep 1 &\necho "Working while the timer waits"\nwait\necho "Timer done"',
  );
  existing(
    3651,
    1,
    "Click Save in a text editor. The editor runs in user mode. A system call switches the CPU into kernel mode to check the file request. Control returns to user mode with a result. The same process can cross this boundary without a change of process.",
  );
  topic(
    5331,
    "A program and its processes",
    "A program is a stored set of instructions. A process is one running instance with its own process ID (PID), memory mappings and execution state.",
    "Start the same timer twice. Both timers use the sleep program, yet each gets its own PID. Stopping one would leave the other running.",
    [
      "How many running instances do two simultaneous timers create?",
      "Two",
      "One",
      "Zero",
      "The program on disk can be shared by separate processes.",
    ],
    'sleep 1 &\necho "Timer A $!"\nsleep 1 &\necho "Timer B $!"\nwait',
  );
  topic(
    6785,
    "Process states and transitions",
    "A new process becomes ready, runs when scheduled and may block while waiting for an event. When the event arrives it becomes ready again. Preemption moves a running process back to ready. An exited process has finished.",
    "A music player runs out of data. It blocks for a read, freeing the CPU. Once data arrives, it joins the ready queue. It still needs a turn before it can play the next sample.",
    [
      "Where does a blocked process go when its event arrives in this model?",
      "Ready",
      "Terminated",
      "New",
      "Completing the read makes the process eligible to run. The scheduler decides when it runs.",
    ],
    'sleep 1 &\nchild=$!\ngrep State /proc/$child/status\nwait "$child"\necho "Finished"',
  );
  topic(
    9023,
    "Scheduling queues",
    "A ready queue holds tasks that could run now. Device wait queues hold tasks that need an event first. The scheduler selects a ready task and the dispatcher gives it the CPU.",
    "A is running, B needs the printer and C is ready. When A’s turn ends, C can run. B must wait for the printer even if B arrived first.",
    [
      "Who can run next while B waits?",
      "C",
      "B",
      "The printer",
      "A blocked task cannot use CPU time until its event occurs.",
    ],
    'ready=(C A)\nwaiting=(B)\necho "Next: $ready. Waiting: $waiting"',
  );
  topic(
    10101,
    "Arrival, burst, waiting and turnaround",
    "Arrival is when a task becomes available. A CPU burst is uninterrupted CPU work between waits. Response time measures the delay to the first run. Turnaround measures arrival to completion. With one burst and no I/O, waiting equals turnaround minus CPU time.",
    "A arrives at 2, starts at 5 and finishes at 9. Response is 5 − 2 = 3. Turnaround is 9 − 2 = 7. The burst takes 4 ticks, so waiting is 7 − 4 = 3.",
    [
      "A job arrives at 1 and completes at 8. What is its turnaround?",
      "7 ticks",
      "8 ticks",
      "1 tick",
      "Subtract arrival from completion. Time before the job arrived does not count.",
    ],
    'arrival=2; start=5; finish=9\necho "Response $((start-arrival))"\necho "Turnaround $((finish-arrival))"',
  );
  topic(
    11200,
    "First come, first served (FCFS)",
    "Serve the oldest ready job until it finishes or blocks. A long job can delay many short ones. This is called the convoy effect.",
    "At a single checkout, A needs 5 minutes and B needs 2. If both arrive together and A is first, B waits 5 minutes. Reverse their order and A waits only 2.",
    [
      "If B goes first, when does A finish?",
      "Minute 7",
      "Minute 5",
      "Minute 2",
      "Both jobs still take 2 + 5 minutes. Their waiting times change.",
    ],
    'clock=0\nfor work in 5 2; do\n  echo "Start $clock"\n  ((clock+=work))\ndone\necho "Finish $clock"',
  );
  topic(
    15043,
    "Shortest job first (SJF)",
    "When the CPU is free, choose the ready job with the shortest predicted next burst. This version lets the chosen job finish. Real schedulers must usually estimate how long work will take.",
    "Three orders need A = 5, B = 2 and C = 3 ticks. With all ready, B runs first, then C and then A. Waiting times are 0, 2 and 5 ticks.",
    [
      "How long does A wait?",
      "5 ticks",
      "2 ticks",
      "10 ticks",
      "B and C use 2 + 3 ticks before A starts.",
    ],
    "printf '%s\\n' '5 A' '2 B' '3 C' > jobs\nsort -n jobs",
  );
  topic(
    15565,
    "Shortest remaining time first (SRTF)",
    "Reconsider the running job when a new one arrives. If the new burst is shorter than the current job’s remaining work, interrupt the current job. This is preemptive SJF.",
    "A needs 5 ticks. At tick 1, A has 4 left and B arrives needing 2. B runs from 1 to 3. A can resume when shorter ready jobs are done.",
    [
      "If B needed 6 ticks instead, who would run at tick 1?",
      "A",
      "B",
      "Neither",
      "A has only 4 ticks left. Compare remaining work, not original duration.",
    ],
    "left=4; incoming=2\nif (( incoming < left )); then echo B; else echo A; fi",
  );
  topic(
    17450,
    "Highest response ratio next (HRRN)",
    "At each completion choose the ready job with the largest (waiting time + service time) ÷ service time. Waiting raises the score, helping older jobs compete. The winner runs without preemption.",
    "B waits 4 ticks and needs 2. Its ratio is (4 + 2) ÷ 2 = 3. C waits 3 and needs 3, giving 2. Choose B. The ratio has no time units.",
    [
      "A job waits 6 and needs 3. What is its ratio?",
      "3",
      "2",
      "9",
      "Add service time to waiting time before dividing. (6 + 3) ÷ 3 = 3.",
    ],
    'awk \'BEGIN {print "B", (4+2)/2; print "C", (3+3)/3}\'',
  );
  topic(
    17948,
    "Longest remaining time first (LRTF)",
    "At each tick select the ready job with the most work left. This teaching policy can cause frequent switches. Use earlier arrival and then name to break ties here.",
    "A has 4 ticks left and B has 3. A runs once. They tie at 3, so A runs again if it arrived first. Now A has 2 and B has 3, so B runs.",
    [
      "Who runs when A has 2 ticks and B has 3?",
      "B",
      "A",
      "Neither",
      "B has the larger remaining burst.",
    ],
    "a=4; b=3\nwhile ((a+b)); do\n  if ((a>=b)); then echo A; ((--a)); else echo B; ((--b)); fi\ndone\necho Done",
  );
  topic(
    18782,
    "Priority scheduling and starvation",
    "Give every job a priority. In this example a smaller number wins and the scheduler can interrupt a job. Repeated high-priority arrivals can starve other jobs. Aging gradually improves a waiting job’s priority.",
    "A backup has priority 3. A priority 1 alarm arrives and interrupts it. With aging the waiting backup might move from 3 to 2 to 1, where an oldest-first tie break can help it.",
    [
      "Which job wins between priorities 2 and 4 here?",
      "Priority 2",
      "Priority 4",
      "Always the longest",
      "Lower numbers mean higher priority in this example. Other systems use different conventions.",
    ],
    'priority=3\nfor minute in 1 2; do\n  ((priority--))\n  echo "Minute $minute, priority: $priority"\ndone',
  );
  existing(
    19702,
    2,
    "Three people share one microphone. With a one-tick time limit, A, B and C each speak once before A speaks again. That limit is the quantum. Compare a longer turn with a shorter one using the timeline.",
  );
  topic(
    21841,
    "Multilevel queue scheduling",
    "Assign tasks to separate queues, such as interactive work and batch work. Each queue has its own policy. A rule between queues decides which gets the CPU. Here the interactive queue has strict priority and uses round robin. Batch jobs use FCFS.",
    "A backup is running when a keypress arrives. The interactive queue takes over. If it never empties, the backup can starve. Reserving some CPU time for the batch queue would change that outcome.",
    [
      "Can a batch job starve under strict priority?",
      "Yes, with continuous interactive work",
      "No, FCFS prevents it",
      "Only after it finishes",
      "FCFS sets order inside the batch queue. It cannot force the scheduler to select that queue.",
    ],
    'interactive=(key mouse); batch=(backup)\necho "Run $interactive before $batch"',
  );
  topic(
    22342,
    "Synchronization and coordination",
    "Concurrent tasks can make progress during the same period. Synchronization controls the order of actions when tasks depend on one another or share data.",
    "A sensor produces a reading and a display shows it. If the display runs first it shows stale data. Make the display wait until the producer signals that a reading is ready.",
    [
      "Which event should happen first?",
      "Publish the reading",
      "Display the new reading",
      "Discard the reading",
      "The display needs a completed reading before it can use it.",
    ],
    "(echo 24 > sample) &\nwait $!\ncat sample",
  );
  existing(
    23297,
    4,
    "Two clerks sell tickets. Each reads 10 tickets left, subtracts one and writes 9. Two sales should leave 8. The result depends on the timing of their operations. Step through the same mistake with an incrementing counter.",
  );
  topic(
    24607,
    "When do tasks need synchronization?",
    "A conflict occurs when tasks access the same data concurrently and at least one writes. A dependency also needs coordination when one task must finish before another can start.",
    "Two students can read the same timetable together. If one changes both the room and the time while the other reads, the reader might see a combination that never existed as a complete update.",
    [
      "Which pair can safely use an immutable timetable together?",
      "Two readers",
      "Two unsynchronized editors",
      "An editor and a reader mid-update",
      "Readers leave the data unchanged. A write needs coordination if others may observe a partial update.",
    ],
    'echo "Room 4 at 9" > timetable\ncat timetable &\ncat timetable &\nwait',
  );
  topic(
    25152,
    "The critical section problem",
    "A critical section is code that must access shared state as a unit. Mutual exclusion allows only one entrant. Progress lets an eligible contender proceed when the section is free. Bounded waiting limits how often others can go first.",
    "Only one person can use a lab key. One key ensures exclusion. An unattended desk can still block everyone. A numbered waiting line can prevent newcomers from repeatedly cutting ahead.",
    [
      "Which requirement prevents endless overtaking?",
      "Bounded waiting",
      "Mutual exclusion alone",
      "More processors",
      "Exclusion limits simultaneous access. Bounded waiting limits how many turns can pass before yours.",
    ],
    "line=(Ana Ben Chi)\nprintf '%s\\n' \"${line[@]}\"",
  );
  topic(
    25863,
    "Why a lock variable can fail",
    "Checking a shared flag and then setting it are separate actions. Another task can run between them. A correct lock needs an indivisible operation or a proven protocol.",
    "A reads free. Before A sets busy, B also reads free. Both now believe they may enter. Changing the flag later will not undo either decision.",
    [
      "What let both enter?",
      "The gap between check and set",
      "The flag name",
      "The length of the queue",
      "Both decisions used the same old value. The test and update must work together.",
    ],
    'busy=0\na=$busy; b=$busy\nbusy=1\necho "A saw $a and B saw $b"',
  );
  topic(
    27315,
    "Strict alternation",
    "A turn variable forces A and B to alternate. It can keep them apart but prevents progress when the next owner has no work.",
    "A uses the printer and gives the turn to B. B has gone home. A has another page but cannot print even though the printer is idle.",
    [
      "Which condition fails?",
      "Progress",
      "Exclusion",
      "File naming",
      "A ready entrant is held back by a task that is outside the critical section.",
    ],
    'turn=B\nif [[ $turn != A ]]; then echo "A must wait even when B is away"; fi',
  );
  topic(
    28070,
    "Peterson’s two-task solution",
    "Each of two tasks raises its intent flag and gives the other priority in a tie. A waits while B wants in and the turn favors B. The textbook proof assumes atomic reads and writes with sequential consistency.",
    "Both flags are true. A sets turn to B, then B sets it to A. A can enter and B waits. On real hardware use proper synchronization primitives and memory ordering.",
    [
      "Both want in and turn favors A. Who waits?",
      "B",
      "A",
      "Both forever",
      "B sees A interested and the tie break favoring A. A’s wait condition is false.",
    ],
    'otherWants=1; turn=A\nif [[ $otherWants == 1 && $turn == B ]]; then echo "A waits"; else echo "A enters"; fi',
  );
  topic(
    29629,
    "Dekker’s algorithm",
    "Two intent flags show interest and a turn variable breaks ties. When both compete, the task without priority temporarily withdraws, waits for its turn and tries again. Assume sequential consistency.",
    "A and B raise flags. The turn favors A. B lowers its flag so A can proceed. On exit A hands over the turn and clears its flag. B can try again.",
    [
      "What does the losing task do during a tie?",
      "Temporarily lowers its flag",
      "Enters immediately",
      "Resets the other task",
      "Backing off gives the favored task a clear path. Dekker’s protocol later retries.",
    ],
    'a=1; b=1; turn=A\nif [[ $turn == A ]]; then b=0; fi\necho "Intent flags: A=$a B=$b"',
  );
  topic(
    30321,
    "Atomic test and set (TSL)",
    "An atomic test-and-set instruction reads the old lock value and marks it busy as one operation. With 0 meaning free, only the caller that obtains 0 acquires it.",
    "The lock starts at 0. A takes the old 0 and leaves 1. B gets 1 and must wait. Continually retrying is called spinning and costs CPU time.",
    [
      "What old value indicates success here?",
      "0",
      "1",
      "Any value",
      "Only the first operation on a free lock sees zero. The Bash example shows the order, not a hardware instruction.",
    ],
    'lock=0\nfor task in A B; do\n  old=$lock; lock=1\n  echo "$task saw $old"\ndone',
  );
  topic(
    30814,
    "Atomic swap",
    "An atomic exchange swaps a private value with a shared lock in one indivisible step. A task starts with a private key of 1. Receiving 0 means it acquired the lock.",
    "Swap private 1 with shared 0. Shared becomes 1, private becomes 0. A second task exchanging another 1 gets 1 back. This script only models the values.",
    [
      "After the first swap, what is shared?",
      "1",
      "0",
      "Both values",
      "The shared lock receives the caller’s private 1.",
    ],
    'shared=0; key=1\ntemp=$shared; shared=$key; key=$temp\necho "Shared $shared, private $key"',
  );
  topic(
    32648,
    "Sleeping and waking up",
    "A blocked task gives up the CPU until an event makes it ready. A correct wait coordinates checking the condition and joining the wait queue so that a wake-up cannot slip through the gap.",
    "A worker sees an empty inbox. A message arrives just before the worker sleeps. If the notification is lost, work stays unread. Condition variables release the lock and wait atomically. Recheck the condition on waking.",
    [
      "Why recheck after waking?",
      "Another worker may have taken the item",
      "The clock stopped",
      "The file name changed",
      "Waking only makes the task eligible. It does not reserve a particular item.",
    ],
    'sleep 1 &\necho "Waiting for timer"\nwait $!\necho "Awake"',
  );
  topic(
    33681,
    "Counting semaphores",
    "A semaphore manages permits. A wait operation takes a permit if available or blocks. A post operation makes a permit available to a waiter. A binary semaphore has at most one available permit.",
    "A lab has two boards. A and B borrow one each. C waits until someone returns a board. The count of available boards goes from 2 to 1 to 0.",
    [
      "How many permits are free after two loans?",
      "0",
      "1",
      "2",
      "Both permits are in use. A return can let C proceed.",
    ],
    'free=2\nfor user in A B C; do\n  if ((free)); then ((free--)); echo "$user borrows"; else echo "$user waits"; fi\ndone',
  );
  topic(
    38596,
    "Producer and consumer",
    "A bounded buffer holds a limited number of items. A producer waits for an empty slot and a consumer waits for a full slot. A mutex protects changes to the shared queue.",
    "With two slots, start at empty = 2 and full = 0. Produce twice to reach 0 and 2. Consume once to reach 1 and 1. Reserve the slot before locking the queue so the other side can work.",
    [
      "What must a producer wait for in a full buffer?",
      "An empty slot",
      "Another full slot",
      "The CPU clock to stop",
      "Only removing an item frees capacity. Sleeping while holding the queue lock could block that removal.",
    ],
    'full=0\nfor change in 1 1 -1; do\n  ((full+=change))\n  echo "Empty $((2-full)), full $full"\ndone',
  );
  topic(
    39675,
    "Readers and writers",
    "Several readers may share a consistent record. A writer needs exclusive access. A fair policy can queue new readers behind a waiting writer to prevent starvation.",
    "Two people read a map. An editor asks to replace the map. If every arriving reader can enter immediately, the editor may never get a turn.",
    [
      "Which policy helps a waiting writer?",
      "Queue later readers behind it",
      "Admit every new reader first",
      "Allow two editors together",
      "Once the current readers finish the writer can proceed under the queued policy.",
    ],
    'readers=2\nwhile ((readers)); do echo "Writer waits for $readers"; ((--readers)); done\necho "Writer enters"',
  );
  topic(
    40618,
    "Dining philosophers",
    "Five diners share five forks. Each needs both adjacent forks. If everyone holds one and waits for the next, nobody can eat.",
    "Number the forks and always take the smaller number first. A diner between 5 and 1 must take 1 first. All waits now point toward larger numbers, making a circular chain impossible.",
    [
      "For forks 4 and 2, which comes first under this rule?",
      "2",
      "4",
      "Either at random",
      "All diners must follow the same increasing order to break the cycle.",
    ],
    'left=4; right=2\necho "First fork $((left<right ? left : right))"',
  );
  topic(
    45128,
    "What is deadlock?",
    "Deadlock means tasks cannot move because each needs a resource held by another in the group. Four necessary conditions are exclusive use, hold and wait, no forced removal and circular wait.",
    "A holds the only camera and needs the microphone. B holds the only microphone and needs the camera. Neither will release what it has before recording.",
    [
      "Would more CPU time solve this?",
      "No, the resources are still held",
      "Yes, immediately",
      "Only a faster CPU would",
      "The problem is ownership of devices. Neither task can complete its request.",
    ],
    'camera=A; mic=B\necho "$camera needs mic held by $mic"\necho "$mic needs camera held by $camera"',
  );
  topic(
    45907,
    "Resource allocation graphs",
    "Draw a task pointing to the resource it requests. Draw a resource pointing to its owner. A cycle proves deadlock when each resource type in the cycle has a single instance. With multiple instances a cycle alone is inconclusive.",
    "Trace A → microphone → B → camera → A. A second free camera could let B finish and release the microphone.",
    [
      "What does a resource-to-task arrow mean?",
      "An allocation",
      "A pending request",
      "A completed task",
      "The resource points to its current holder.",
    ],
    "printf '%s\\n' 'A -> mic' 'mic -> B' 'B -> camera' 'camera -> A'",
  );
  topic(
    46420,
    "Preventing and handling deadlock",
    "Prevention removes a necessary condition by design. Avoidance checks a proposed grant for safety. Detection allows a problem to occur and recovery intervenes afterwards.",
    "Require everyone to request the camera before the microphone. A task waiting for the camera cannot already hold the microphone. That removes the circular order in this example.",
    [
      "Which strategy uses a fixed lock order?",
      "Prevention",
      "Detection only",
      "Rollback after failure",
      "Ordering prevents a circular chain from forming in the first place.",
    ],
    'for task in A B; do echo "$task requests camera then microphone"; done',
  );
  topic(
    48030,
    "Banker’s algorithm",
    "A safe state has an order in which every task can finish even if it needs its declared maximum. Remaining need equals maximum minus held. Try a request on paper and grant it only if a safe order remains.",
    "Five boards exist. A holds 2 and needs 1 more. B holds 2 and needs 2 more. One is free. A can finish first and release its two held boards. Giving the spare to B instead leaves both needing one with none free.",
    [
      "Who can safely finish first in the initial state?",
      "A",
      "B",
      "Neither",
      "One free board meets A’s remaining need. Add its two held boards back and B can finish. Unsafe means there is no guarantee, not necessarily a current deadlock.",
    ],
    'free=1; heldA=2; needA=1\nif ((free>=needA)); then ((free+=heldA)); echo "After A: $free free"; fi',
  );
  topic(
    49945,
    "Detection and recovery",
    "Detection examines current outstanding requests and available resources. Mark tasks that can finish and release what they hold. A stuck group of resource holders may require recovery by rollback or termination.",
    "A and B each hold one device and request the other. Neither can finish. If B can safely roll back and release its device, A can complete. Consider lost work before choosing a victim.",
    [
      "What should recovery make possible?",
      "At least one blocked task can proceed",
      "All requests grow larger",
      "Every task keeps waiting",
      "Releasing the needed device breaks this cycle. Recovery must also preserve data consistency.",
    ],
    'available=0\necho "Before rollback $available"\n((available+=1))\necho "After releasing B’s device $available"',
  );
  topic(
    51623,
    "Memory management",
    "RAM holds active programs and their data. The OS allocates space and protects one process from another. A KiB is 1,024 bytes and a MiB is 1,024 KiB.",
    "Start with 16 MiB. The OS uses 4 and two apps use 5 and 3. In a simple budget, 16 − 4 − 5 − 3 leaves 4 MiB.",
    [
      "How much remains if a third app uses 2 MiB?",
      "2 MiB",
      "4 MiB",
      "6 MiB",
      "Subtract the new app’s 2 from the remaining 4.",
    ],
    'echo "Free $((16-4-5-3)) MiB"\nhead -3 /proc/meminfo',
  );
  topic(
    52940,
    "Loading and linking",
    "A linker connects code to libraries. Static linking includes selected library code in an executable. Dynamic linking resolves shared references at load time or later. The loader prepares a program in memory.",
    "Two apps each include a whole 2 MiB library. That adds 4 MiB across the files. Using a shared library can keep one copy on disk.",
    [
      "What prepares a program in memory?",
      "Loader",
      "Editor",
      "Disk scheduler",
      "Loading creates a runnable image. The script shows mappings in Bash.",
    ],
    "head -4 /proc/$$/maps",
  );
  topic(
    54744,
    "Memory allocation techniques",
    "A contiguous request needs one continuous range. First fit selects the first adequate gap. Best fit picks the smallest adequate gap. Worst fit picks the largest.",
    "Free gaps in order are 8, 4 and 10 KiB. A 3 KiB request uses 8 with first fit, 4 with best fit or 10 with worst fit.",
    [
      "Which gap does best fit select for 5 KiB?",
      "8 KiB",
      "4 KiB",
      "10 KiB",
      "4 is too small. Of the usable gaps 8 is the smaller.",
    ],
    'need=3\nfor size in 8 4 10; do\n  if ((size>=need)); then echo "First fit $size"; break; fi\ndone',
  );
  topic(
    55399,
    "Fixed partitioning",
    "Divide memory into predetermined slots. Unused space inside a reserved slot is internal fragmentation.",
    "A 6 KiB task occupies an 8 KiB slot. The remaining 2 KiB in that slot cannot hold a second task in this model.",
    [
      "How much is wasted by a 5 KiB job in an 8 KiB slot?",
      "3 KiB",
      "5 KiB",
      "8 KiB",
      "Reserved size minus request gives unused space.",
    ],
    'slot=8; job=6\necho "Unused $((slot-job)) KiB"',
  );
  topic(
    56104,
    "Variable partitioning",
    "Variable partitions can match request sizes. Freed regions can leave scattered holes. External fragmentation means that enough free bytes exist but a continuous range is unavailable.",
    "Two 3 KiB holes are separated by a live job. A 5 KiB job cannot fit even though 6 KiB is free. Moving the live job could combine the gaps.",
    [
      "Can one 4 KiB contiguous job fit now?",
      "No",
      "Yes, in the first gap",
      "Yes, in the second gap",
      "Each gap holds at most 3 KiB.",
    ],
    'a=3; b=3\necho "Free $((a+b)), largest gap $a"',
  );
  topic(
    57892,
    "Non-contiguous allocation and address spaces",
    "An address space is the set of addresses a process can use. The OS can map consecutive virtual locations to scattered physical memory.",
    "A two-page document looks continuous. Page 0 might live in physical frame 7 while page 1 lives in frame 2. The editor uses pages 0 and 1.",
    [
      "Must the physical frames be neighbors?",
      "No",
      "Always",
      "Only for text files",
      "The mapping hides physical placement.",
    ],
    'frames=(7 2)\nfor p in 0 1; do echo "Page $p -> frame ${frames[p]}"; done',
  );
  topic(
    58723,
    "Paging and page tables",
    "Virtual pages and physical frames have equal size. The page number selects a table entry. The offset measures the position within that page.",
    "With 16-byte pages, address 35 is 2 × 16 + 3. If page 2 maps to frame 7, its physical address is 7 × 16 + 3 = 115.",
    [
      "Which part stays unchanged during translation?",
      "Offset",
      "Page number always",
      "Frame number always",
      "The position within the page stays the same when the base changes.",
    ],
    'address=35; size=16; frame=7\necho "Page $((address/size)) offset $((address%size))"\necho "Physical $((frame*size+address%size))"',
  );
  topic(
    60107,
    "Memory management unit (MMU)",
    "The MMU is hardware that translates addresses and checks permissions using mappings configured by the OS. Invalid access raises a fault for the kernel to handle.",
    "A page is present but read-only. Reading byte 3 works. Writing the same byte can fault because the mapping lacks write permission.",
    [
      "Can access to a present page still fault?",
      "Yes",
      "Only if RAM is full",
      "Never",
      "Presence and permission are separate checks.",
    ],
    'permission=read\nif [[ $permission != write ]]; then echo "Write blocked in model"; fi',
  );
  topic(
    61516,
    "Paging performance, TLB and cache",
    "A translation lookaside buffer (TLB) caches recent translations. A data cache holds recently used data. A TLB miss can require a page table lookup even when the page is in RAM.",
    "Assume a hit costs 10 ns overall and a miss 50 ns overall. Nine hits and one miss take 140 ns. Divide by ten for an average of 14 ns.",
    [
      "What is the average with five hits and five misses?",
      "30 ns",
      "10 ns",
      "50 ns",
      "Five of each cost 300 ns over ten accesses. These are example costs.",
    ],
    'hits=9; misses=1\necho "Mean $(((hits*10+misses*50)/(hits+misses))) ns"',
  );
  topic(
    64183,
    "Hashed paging",
    "A hash selects a bucket of possible mappings. Check the address-space identifier and virtual page number to find the right entry. Several pages can land in the same bucket.",
    "Use page number modulo 4. Pages 5 and 9 both choose bucket 1. Comparing the original page numbers distinguishes them.",
    [
      "Which bucket receives page 13?",
      "1",
      "3",
      "4",
      "13 divided by 4 leaves remainder 1.",
    ],
    'for p in 5 9 13; do echo "Page $p bucket $((p%4))"; done',
  );
  topic(
    64665,
    "Multilevel paging",
    "A multilevel table splits the page number into indexes. An upper entry leads to a lower table. Unused regions can omit whole lower tables.",
    "Each lower table maps four pages. Page 11 uses directory index 2 and lower index 3 because 11 = 2 × 4 + 3. Count from zero.",
    [
      "Which directory index covers page 8?",
      "2",
      "0",
      "3",
      "Index 2 covers pages 8 through 11.",
    ],
    'page=11\necho "Directory $((page/4)) entry $((page%4))"',
  );
  topic(
    68482,
    "Segmentation",
    "A segment is a logical region such as code or a stack. In a base-and-length model accept offsets below the length and then add the base.",
    "A segment starts at 1000 and has length 40 bytes. Offset 12 maps to 1012. Offset 40 is outside the range of 0 through 39.",
    [
      "What is the last valid address?",
      "1039",
      "1040",
      "1000",
      "Forty bytes starting at 1000 include addresses 1000 through 1039.",
    ],
    "base=1000; length=40\nfor offset in 12 40; do\n  if ((offset<length)); then echo $((base+offset)); else echo Fault; fi\ndone",
  );
  topic(
    69610,
    "Virtual memory and demand paging",
    "Demand paging brings a page into use when first accessed. A valid but absent page can cause a recoverable page fault.",
    "An editor opens a large document. The OS can populate the first page without loading the whole file. The next access to that resident page can be a hit.",
    [
      "Does every page fault require a disk read?",
      "No",
      "Yes",
      "Only for editors",
      "A new anonymous page can be filled with zeros without reading a disk.",
    ],
    "for page in 1 1 2; do\n  if [[ ${seen[page]} ]]; then echo Hit; else echo Fault; seen[page]=1; fi\ndone",
  );
  existing(
    71594,
    3,
    "Imagine room for three books. FIFO removes the first book brought in. LRU removes the one left untouched longest. The ideal OPT rule removes the book needed farthest in the future. Compare the same request order below.",
  );
  topic(
    74893,
    "Thrashing",
    "When active pages exceed available frames, a system can spend most of its time handling faults instead of doing useful work. Sustained overload like this is thrashing.",
    "A loop accesses 1, 2, 3, 1, 2, 3. With two frames and LRU, every access faults. With three frames only the first three fault.",
    [
      "How many hits occur with three empty frames?",
      "3",
      "6",
      "0",
      "All three pages stay resident for the second pass.",
    ],
    "for page in 1 2 3 1 2 3; do\n  if [[ ${seen[page]} ]]; then echo Hit; else echo Fault; seen[page]=1; fi\ndone",
  );
  topic(
    76096,
    "The working set and locality",
    "Temporal locality means reusing data soon. Spatial locality means using nearby locations. A working set contains distinct pages used in a recent window of references.",
    "The last five references are 2, 3, 2, 4, 2. Count each page once. The working set contains 2, 3 and 4.",
    [
      "How many distinct pages occur in 7, 7, 8, 7?",
      "2",
      "3",
      "4",
      "Only pages 7 and 8 appear.",
    ],
    "printf '%s\\n' 2 3 2 4 2 > refs\nsort -u refs",
  );
  topic(
    76827,
    "How a file system works",
    "A file system tracks names, size, ownership and free space. It maps positions in files to storage blocks.",
    "A 6-byte note uses two 4-byte blocks in a simple system without compression or inline data. Two bytes in the last block are unused.",
    [
      "How many 4-byte blocks hold a 9-byte file?",
      "3",
      "2",
      "9",
      "Two blocks hold eight bytes. The last byte needs another block.",
    ],
    'bytes=6; block=4\necho "Blocks $(((bytes+block-1)/block))"',
  );
  topic(
    76900,
    "Disk tracks, sectors and heads",
    "A hard disk has rotating platters divided into tracks and sectors. The head moves to a track and waits for the right sector. Solid-state drives have no moving head.",
    "A request takes 4 ms to seek, 3 ms waiting for rotation and 1 ms to transfer. Total service time is 8 ms.",
    [
      "Which delay comes from moving the head?",
      "Seek time",
      "Transfer time",
      "Network time",
      "Seeking positions the head. Rotation brings a sector under it.",
    ],
    'seek=4; rotation=3; transfer=1\necho "$((seek+rotation+transfer)) ms"',
  );
  topic(
    78827,
    "Partitions, formatting and booting",
    "Partitioning divides storage into regions. Formatting creates file system structures. At boot firmware starts a chain that loads a kernel. Linux can then mount its root file system.",
    "Imagine dividing a notebook into sections and adding an index to each. Formatting builds an index. In the guest, inspect mounts without changing any disk.",
    [
      "Which operation creates a file system in a partition?",
      "Formatting",
      "Opening a terminal",
      "Changing a file name",
      "Formatting writes structures for organizing files and free space. It can erase data.",
    ],
    "head -5 /proc/mounts",
  );
  existing(
    79470,
    5,
    "A file contains data. A directory associates names with file system objects. Two names can point to one file, like two index cards pointing to the same library book. Removing one card leaves the other working.",
  );
  topic(
    80358,
    "Contiguous, linked and indexed allocation",
    "Contiguous allocation stores adjacent blocks. Linked allocation puts a next-block reference in each block. Indexed allocation keeps pointers together in an index.",
    "Data lives in blocks 7, 2 and 9. An index [7, 2, 9] gives the third location directly. Following links from 7 takes two hops to reach 9.",
    [
      "Which layout uses a separate list of block pointers?",
      "Indexed",
      "Contiguous only",
      "Linked only",
      "The index stores locations to avoid walking through earlier data blocks.",
    ],
    'index=(7 2 9)\necho "Third block ${index[2]}"',
  );
  topic(
    82147,
    "Free space management",
    "A bitmap can use one bit per block. A free list links available blocks instead. First check which bit value means free.",
    "Let 1 mean used. For blocks 0 through 5 the bitmap 101100 has free blocks 1, 4 and 5. Allocating block 1 changes it to 111100.",
    [
      "How many free blocks remain after allocation?",
      "2",
      "3",
      "4",
      "Only blocks 4 and 5 still have a zero.",
    ],
    'map=101100\nfor ((i=0;i<6;i++)); do\n  if [[ ${map:i:1} == 0 ]]; then echo "Free $i"; fi\ndone',
  );
  topic(
    83445,
    "Disk scheduling · FCFS, SSTF, SCAN and LOOK",
    "FCFS follows arrival order. Shortest seek time first (SSTF) picks the nearest pending track. SCAN sweeps to the edge before reversing. LOOK reverses at the last request in that direction.",
    "Start at 50 moving up on tracks 0–99. Requests arrive as 20, 60 and 80. LOOK visits 60, 80, 20. SCAN passes through 99 before returning to 20. Count motion until the last request.",
    [
      "How many tracks does LOOK travel?",
      "90",
      "99",
      "128",
      "It moves 10 to 60, then 20 to 80, then 60 back to 20. The total is 90.",
    ],
    'head=50; distance=0\nfor next in 60 80 20; do\n  delta=$((next-head))\n  ((distance+=delta<0 ? -delta : delta))\n  head=$next\ndone\necho "LOOK $distance tracks"',
  );
  topic(
    85369,
    "Connecting processes, threads and memory",
    "A process owns an address space. Threads execute inside it. A running thread can request a kernel service through a system call.",
    "An editor uses one worker to load images while another thread handles typing. A separate copy of the editor can run with its own memory mappings.",
    [
      "How does a program request a kernel service?",
      "A system call",
      "A directory name",
      "A disk track",
      "A system call provides a controlled entry into kernel code.",
    ],
    "grep -E '^(Name|Pid|Threads):' /proc/$$/status",
  );
  topic(
    85403,
    "Threads and multithreading",
    "A thread has its own stack and registers. Threads in a process share its address space. They can take turns on one core or run in parallel on multiple cores.",
    "A drawing app uses one thread for brush strokes and another to save the canvas. A snapshot or lock keeps an unfinished stroke out of the saved image.",
    [
      "Which is normally private to a thread?",
      "Its stack",
      "The entire process heap",
      "Every shared image",
      "Each thread needs its own chain of function calls.",
    ],
    "grep Threads /proc/$$/status\nls /proc/$$/task",
  );
  topic(
    87093,
    "System calls and fork",
    "On success, fork creates a child. The parent receives the child PID and the child receives zero. The child can replace its program with exec. The parent can collect its status with wait.",
    "One successful fork gives two processes. If both fork again successfully, four processes exist. The Bash example uses one subshell and BASHPID to show separate processes.",
    [
      "What does fork return to the child on success?",
      "0",
      "The parent PID",
      "A file descriptor",
      "The child sees zero. The parent sees a positive child PID. A failed fork returns −1 to the caller.",
    ],
    'echo "Parent $BASHPID"\n(echo "Child $BASHPID")\necho "Back in $BASHPID"',
  );
  topic(
    88803,
    "Inverted page tables",
    "An inverted page table has one entry per physical frame. Each identifies a virtual page and its address space. A hash can narrow the search. Shared mappings need extra bookkeeping.",
    "A machine has four frames and two processes with eight virtual pages each. A simple inverted table has four entries. If frame 2 holds page 5 of A, page 5 of B is a different lookup.",
    [
      "How many basic entries represent 16 physical frames?",
      "16",
      "32",
      "One per virtual address",
      "The table is organized by physical frame. Adding virtual pages alone does not add frames.",
    ],
    'owner=(A B A B); page=(1 5 5 2)\nfor i in 0 1 2 3; do echo "Frame $i -> ${owner[i]} page ${page[i]}"; done',
  );
}
