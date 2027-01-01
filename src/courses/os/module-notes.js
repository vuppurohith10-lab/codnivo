import { osModules, sources } from "./os-course.js";

// The Linux commands run in the guest. The other snippets are traces or formulas.
const notes = [
  [
    "An operating system shares hardware between programs. The kernel is the part that runs with permission to control that hardware.",
    "After startup, services and applications run as processes. A shell is a program that launches other programs.",
    "A system call requests a protected operation. While one program waits for a device, another ready program can use the CPU.",
    "Do not confuse a change of privilege with switching the running task. A syscall can return to its original caller.",
    "application → system call → kernel → result or error → application",
  ],
  [
    "A program is a set of instructions. A process is one running instance. The scheduler chooses which ready task runs next.",
    "A blocked task is waiting for an event. A ready task could run if the CPU were available. The dispatcher starts or resumes the selected task.",
    "FCFS uses arrival order. SJF chooses the shortest next burst. SRTF can preempt a longer job. Round robin limits the time per turn.",
    "Waiting time counts time in the ready queue. A program blocked on I/O is not waiting for a CPU during that interval.",
    "response = first start − arrival\nturnaround = finish − arrival\nwaiting = turnaround − CPU time − blocked time",
  ],
  [
    "A race happens when the result depends on how operations overlap. Protect the smallest sequence that must behave as one action.",
    "A mutex gives one owner access to a critical section. A counting semaphore can track the number of available slots or items.",
    "In a bounded queue, reserve space before inserting. Publish the item only after the write is complete.",
    "Checking a plain flag and setting it in a separate instruction leaves a gap where another thread can also enter.",
    "producer → wait for space → lock → insert → unlock → signal item\nconsumer → wait for item → lock → remove → unlock → signal space",
  ],
  [
    "A deadlock is a set of tasks that cannot progress because each is waiting for a resource held by another task in the set.",
    "Look for exclusive resources, holding while waiting, no forced release and a circular wait. Breaking any required condition prevents this kind of deadlock.",
    "Banker’s algorithm tests whether some completion order remains possible after a proposed grant. It relies on known maximum needs.",
    "An unsafe state means completion is no longer guaranteed. It does not prove a deadlock is already present.",
    "remaining need = maximum claim − allocation\nIf need fits available, simulate completion and return its allocation.",
  ],
  [
    "A process uses virtual addresses. The memory management unit translates them into physical locations using page tables.",
    "A page and a frame have equal size. Translation changes the page number into a frame number while preserving the offset.",
    "The TLB caches translations. When active pages exceed available memory, repeated eviction and reload can dominate useful work.",
    "A TLB miss can be resolved from a valid page table entry. Only some misses lead to a page fault.",
    "page = floor(address ÷ page size)\noffset = address mod page size\nphysical address = frame × page size + offset",
  ],
  [
    "A file system maps names to stored data and records which blocks are available. Disk scheduling decides the order of pending storage requests.",
    "On Linux, a directory entry associates a name with an inode. Hard links give the same inode another name.",
    "Contiguous allocation uses adjacent blocks. Linked allocation follows pointers. Indexed allocation keeps block locations in an index.",
    "SCAN goes to a disk boundary before reversing. LOOK can turn at the final pending request in that direction. State the starting direction first.",
    "head movement = sum of absolute differences between consecutive tracks\nInclude the starting head and any required boundary visits.",
  ],
  [
    "Threads share a process’s address space. A successful fork creates a child process with its own view of memory.",
    "Each thread has its own stack and execution state. Protect mutable objects accessed by multiple threads.",
    "An inverted page table organizes mappings by physical frame. A lookup needs the address-space identity as well as the virtual page.",
    "After fork both processes continue from the call. Handle failure separately before counting children or waiting.",
    "fork result < 0  → failure\nfork result = 0  → child\nfork result > 0  → parent received the child PID",
  ],
  [
    "Bash reads commands and connects programs. Start by finding your working directory, listing its contents and testing one command at a time.",
    "Quote variable expansions to keep a value with spaces together. A script receives its first argument as $1 and its argument count as $#.",
    "A pipe sends standard output to the next command. A single > replaces a file’s contents, while >> appends.",
    "By default a pipeline reports the last command’s status. Use Bash pipefail when failures in earlier stages should count.",
    "pwd\nprintf '%s\\n' blue red blue | grep -c '^blue$'\nstatus=$?\nprintf 'Exit code %s\\n' \"$status\"",
  ],
  [
    "A process ID identifies a live process. File descriptors are small numbers that identify open I/O resources inside a process.",
    "The usual descriptors are 0 for input, 1 for output and 2 for errors. The shell can redirect each independently.",
    "A parent can wait for a child, obtain its termination status and release its remaining process record.",
    "A background command can start successfully and fail later. Save its PID and collect its result.",
    'sleep 1 &\nworker=$!\nprintf \'PID %s\\n\' "$worker"\nwait "$worker"\nprintf \'Exit code %s\\n\' "$?"',
  ],
  [
    "A device can be polled for changes or signal an event with an interrupt. Choose a method based on event duration, rate and response time.",
    "The immediate handler records essential state and acknowledges the source. Deferred work can process larger amounts of data later.",
    "DMA transfers data between a device and memory. Two buffers let a device fill one while software processes the other.",
    "The CPU still needs to coordinate buffer ownership. A slow consumer can read memory that the device has already started replacing.",
    "time to fill one half = samples per half ÷ samples per second\nprocessing time + handoff delay must fit within that time",
  ],
  [
    "Processes normally have separate memory. A pipe, queue or shared memory region gives them a defined way to exchange data.",
    "A pipe carries a stream of bytes. A message queue preserves message boundaries. A full bounded queue needs a policy for slowing producers or dropping work.",
    "Shared memory avoids repeated copying but requires a rule for when a reader may use a complete record.",
    "A read can return fewer bytes than requested. Define lengths or delimiters and keep incomplete records for the next read.",
    "printf '%s\\n' 17 22 31 | wc -l\n# Three newline-terminated records",
  ],
  [
    "Real-time systems have a latest acceptable completion time. A fast average can still hide an occasional missed deadline.",
    "The period measures time between releases. A relative deadline measures the allowed time from release to completion. Jitter describes variation in timing.",
    "Priority inheritance can temporarily raise the priority of a lock owner delaying a higher-priority task.",
    "Include time spent waiting for resources and preemptions. Timing in the browser cannot certify deadlines on a real device.",
    "response time = completion − release\nslack at completion = relative deadline − response time",
  ],
  [
    "A reliable service detects lost progress, limits retries and preserves the last complete result during recovery.",
    "A heartbeat should reflect meaningful work. A supervisor can restart failed workers with a delay to avoid a rapid restart loop.",
    "Prepare replacement data in a temporary file on the same filesystem. Check each operation before publishing the new file.",
    "Atomic replacement and durable storage are separate guarantees. Check synchronization errors as well as the result of rename.",
    "write temporary file → sync file → close → rename → sync parent directory",
  ],
  [
    "An embedded Linux image combines a boot path, a kernel and a root filesystem. An application depends on the services and drivers in that image.",
    "A bootloader starts the kernel. The kernel mounts the root filesystem and launches the first userspace process, which can start other services.",
    "Yocto recipes describe how to build packages. Layers organize related metadata. Select the machine and include the required packages in the image.",
    "The browser guest teaches Linux commands and process behavior. Check the actual Pi separately for GPIO, driver support and physical timing.",
    "uname -m\nuname -r\ncat /proc/1/status | head -n 5",
  ],
];

export const osModuleNotes = notes.map(
  ([summary, first, second, caution, syntax], index) => ({
    summary,
    points: [first, second],
    watchOut: [caution],
    syntax,
    sources: osModules[index].refs.map((key) => sources[key]),
  }),
);
