// Lesson IDs stay stable when chapters are reordered.
export const fieldNotes = {
  0: [
    "A Pi with no prompt",
    "If the kernel prints messages but no login appears, the machine has already passed firmware startup. Check whether the first user process and console service started.",
  ],
  1: [
    "A camera permission error",
    "A camera app can draw its interface before it opens the device. The kernel can deny that open request. The app should report the failed operation before trying to read frames.",
  ],
  2: [
    "Three command sessions",
    "With three busy sessions and a 10 ms quantum, each waits roughly 20 ms between turns on one CPU, ignoring overhead. Doubling the quantum doubles that gap.",
  ],
  3: [
    "Switching between apps",
    "An editor you just used can be older than an idle chat window. FIFO might evict the editor’s older page, while LRU favors keeping it because it was just accessed.",
  ],
  4: [
    "Two checkout requests",
    "Both requests see the last seat as free. Checking and reserving it in one atomic transaction lets only one customer book it.",
  ],
  5: [
    "A deleted log still uses space",
    "A running service may still hold an open file descriptor after the final name is removed. The storage can be reclaimed once the last open reference closes.",
  ],
  6: [
    "A scheduled backup",
    "A backup works from your terminal but fails overnight because the job starts in another directory. Print pwd and use an absolute path to the input.",
  ],
  7: [
    "A failed data upload",
    "A scheduler can retry a transfer that exits with a failure code. Printing an error and exiting successfully can make the scheduler record a false success.",
  ],
  8: [
    "A device log",
    "A filter passes only temperature readings to a graph. Send warnings to standard error so a line of diagnostic text cannot become a sample.",
  ],
  9: [
    "Two copies of a logger",
    "Two processes named bash write the same file. Compare their parent PIDs to see whether a service manager or a second terminal launched the extra copy.",
  ],
  10: [
    "Closing a recorder",
    "A parent asks the recording worker to stop, then waits before moving the output file. The worker gets time to finish writing its last block.",
  ],
  11: [
    "A shared classroom computer",
    "A saved project can be readable by the owner and hidden from classmates. Check the directory permissions as well as the file mode when a classmate cannot open it.",
  ],
  12: [
    "A binary that will not start",
    "A tool built for x86 can fail on an ARM Pi even when the file is executable. Compare the build target with the device architecture before changing permissions.",
  ],
  13: [
    "A missing tool after reflashing",
    "A command installed by hand disappears on the next image. Include its package in the image configuration so fresh boards get the same tool.",
  ],
  14: [
    "A disconnected sensor",
    "An empty response and a measured zero mean different things. Log the invalid sample and its time so a graph does not silently turn a broken connection into a cold reading.",
  ],
  15: [
    "A video call",
    "A camera delivers frames, a process encodes them and the network sends packets. If video freezes while audio continues, inspect each stage separately.",
  ],
  16: [
    "A photo kiosk",
    "Printing can take seconds. Letting the interface run while the printer is busy means the next customer can choose photos without waiting for the print to finish.",
  ],
  17: [
    "Two terminal windows",
    "Both windows can run the same Bash executable. Changing folders in one leaves the other alone because each process keeps its own current directory.",
  ],
  18: [
    "A paused download",
    "A downloader waiting for a packet may use almost no CPU. When a packet arrives, the OS makes it runnable. A busy CPU can still delay its next turn.",
  ],
  19: [
    "A printer backlog",
    "A print job waiting for paper cannot use more CPU to fix the problem. Keep it waiting for the device and schedule work that can actually proceed.",
  ],
  20: [
    "A slow search box",
    "A first suggestion appears in 80 ms but the full list takes 450 ms. Measure both first response and completion before deciding whether the interface feels faster.",
  ],
  21: [
    "A campus print queue",
    "A 200-page report arrives just before a one-page form. Arrival order is easy to explain, but the short form must wait for all 200 pages.",
  ],
  22: [
    "Image thumbnails",
    "A gallery can process small thumbnails before a panorama to finish more requests quickly. A continuous stream of small images could postpone the panorama indefinitely.",
  ],
  23: [
    "An export interrupted by a preview",
    "An export has 40 ms left when a 5 ms preview arrives. Pausing for the preview shortens its delay, assuming interruption is cheap and remaining work can be estimated.",
  ],
  24: [
    "An aging batch job",
    "A 10-minute report waiting for 30 minutes has ratio 4. A fresh one-minute job has ratio 1. The waiting report wins despite being longer.",
  ],
  25: [
    "Two nearly equal jobs",
    "With jobs of 5 and 4 ticks, repeatedly choosing the longer remaining job can cause frequent switches. Real switches consume CPU time that this classroom model leaves out.",
  ],
  26: [
    "A notification storm",
    "A stream of urgent notifications can keep a background backup waiting. A bounded priority boost for long waits gives the backup a chance to finish.",
  ],
  27: [
    "An interactive lab computer",
    "Put typing and overnight builds in separate queues. Reserving even one turn in ten for builds prevents constant keyboard activity from starving that queue.",
  ],
  28: [
    "A dashboard refresh",
    "A worker signals completion only after it finishes the reading. Otherwise the dashboard may redraw the previous value under a new timestamp.",
  ],
  29: [
    "Live map edits",
    "A driver reading a route while it changes could see a new street with old coordinates. Publish one complete route version for readers.",
  ],
  30: [
    "Booking a microscope",
    "One key enforces exclusive use. A fair queue decides who gets it next. A missing key holder can still block progress even when no one is using the microscope.",
  ],
  31: [
    "Starting a background service twice",
    "Two launchers check for a missing lock file before either creates it. An atomic creation operation can ensure only one wins the claim.",
  ],
  32: [
    "An idle producer",
    "A display that must alternate turns with a stopped sensor cannot refresh a clock. Wait for actual data dependencies instead of enforcing a turn for every update.",
  ],
  33: [
    "Two firmware workers",
    "The textbook flags explain how two contenders break a tie. Real processors can reorder memory operations. Use a supported mutex or appropriate atomics when implementing the design.",
  ],
  34: [
    "Competing for a shared bus",
    "Imagine two workers signaling intent and backing off on a tie. Compare the number of retries with a blocking lock. Retrying costs time and power on a battery-powered board.",
  ],
  35: [
    "A short kernel lock",
    "A CPU may spin briefly for a tiny protected update. If the owner sleeps while holding that resource, continuous retries can waste a whole CPU.",
  ],
  36: [
    "Publishing a new display buffer",
    "A renderer can exchange a pointer to a completed buffer atomically. The old buffer must remain valid until existing readers have finished using it.",
  ],
  37: [
    "A phone waiting for a message",
    "Sleeping saves power. Recheck the inbox after waking because another worker might already have handled the message.",
  ],
  38: [
    "A pool of camera buffers",
    "With four buffers, at most four outstanding captures can hold a permit. A forgotten release can eventually stall the camera even when memory is available.",
  ],
  39: [
    "Streaming audio",
    "If playback consumes data faster than decoding fills the queue, the listener hears gaps. A larger queue helps with bursts but increases startup latency.",
  ],
  40: [
    "A public dashboard",
    "Many users read one timetable. If a correction is waiting, admitting new readers forever can prevent the correction from appearing.",
  ],
  41: [
    "Two transfers at once",
    "Transfers between the same two accounts can request locks in opposite orders. Always acquire the lower account ID first to avoid that circular dependency.",
  ],
  42: [
    "A frozen video call",
    "The capture worker holds the camera and waits for an encoder. The recorder holds that encoder and waits for the camera. Both can remain stuck while CPU usage is low.",
  ],
  43: [
    "Finding a lock cycle",
    "Draw an arrow from each blocked thread to the thread holding its required lock. A closed loop of single-owner locks explains why adding more CPU cores will not help.",
  ],
  44: [
    "A device driver",
    "Always acquire the bus lock before the device lock in every code path. One error-handling path taking them in reverse can reintroduce a cycle.",
  ],
  45: [
    "A shared robotics lab",
    "A reservation system can test whether every group could finish before lending the last board. The test depends on knowing each group’s maximum request.",
  ],
  46: [
    "A transaction retry",
    "A database can abort one participant in a deadlock so another completes. A client retry should avoid repeating a payment or other external side effect.",
  ],
  47: [
    "A camera running out of RAM",
    "One uncompressed 640 × 480 RGB frame needs 921,600 bytes at three bytes per pixel. Four such buffers need about 3.5 MiB before other program data.",
  ],
  48: [
    "A missing shared library",
    "An application may exist on disk but fail at startup because the image lacks a required shared library. Check the runtime dependencies in the image recipe.",
  ],
  49: [
    "Allocating camera buffers",
    "A request for one contiguous 6 MiB region can fail with two free 4 MiB gaps. Total free memory alone cannot predict whether this request succeeds.",
  ],
  50: [
    "A packet buffer pool",
    "Putting a 100-byte reading in a dedicated 256-byte slot leaves 156 bytes unused. Fixed slots simplify reuse at the cost of wasted space.",
  ],
  51: [
    "A long-running controller",
    "Allocating and freeing different message sizes can leave small gaps. Tracking the largest free region helps explain why a large allocation fails after hours of operation.",
  ],
  52: [
    "Opening a large photo",
    "An editor can walk through consecutive image bytes while the operating system maps them to scattered physical frames. The software sees one continuous range.",
  ],
  53: [
    "A memory dump",
    "With 4 KiB pages, byte 4,100 is on page 1 at offset 4. To locate it in RAM, find that page’s frame and move four bytes from its start.",
  ],
  54: [
    "An accidental write",
    "A bad pointer targets a read-only code page. The MMU raises a fault so the kernel can intervene before the write corrupts that page.",
  ],
  55: [
    "Processing an image",
    "Visiting one pixel per page across a huge image can exhaust cached translations. Processing small tiles reuses nearby translations and data.",
  ],
  56: [
    "A sparse mapping",
    "An app maps a few files far apart in its virtual address space. A hashed lookup can index those mappings without reserving a record for every possible address.",
  ],
  57: [
    "A mostly empty address space",
    "An application uses code near one end and a stack near the other. Lower-level tables are needed only for populated regions.",
  ],
  58: [
    "A bounded memory region",
    "A 100-byte region accepts offset 99. Offset 100 crosses the boundary. This is why a length is one larger than the final valid zero-based offset.",
  ],
  59: [
    "A large reference manual",
    "Opening a mapped manual can be quick while scrolling to an untouched chapter pauses briefly. The initial access may have to fetch pages from storage.",
  ],
  60: [
    "A laptop that feels stuck",
    "Many large apps compete for RAM. If page faults stay high while useful work slows, closing an unused app can help the active working sets fit.",
  ],
  61: [
    "Looping over sensor readings",
    "A filter that repeatedly uses the latest eight readings can keep a small working set even if the archive contains a million samples.",
  ],
  62: [
    "Saving a tiny calibration file",
    "A 40-byte file may occupy an entire block. Its logical size and space consumed on disk can differ because allocation happens in units.",
  ],
  63: [
    "Choosing storage",
    "On a mechanical disk, scattered reads add head movement. Flash storage has no moving head, so the same mechanical seek model cannot estimate its latency.",
  ],
  64: [
    "Replacing a Pi’s storage card",
    "A card can contain an intact data partition but lack boot files. Check the boot chain separately before concluding that user files are lost.",
  ],
  65: [
    "Skipping through video",
    "Seeking to a later scene needs fast access to a particular block. An index can locate it without following a chain from the first frame.",
  ],
  66: [
    "Finding space for a recording",
    "Eight scattered free blocks may fit a recording in an indexed layout. A request for eight consecutive blocks needs an unbroken run in the bitmap.",
  ],
  67: [
    "A busy archive drive",
    "Serving only nearby requests can keep a distant track waiting. A sweep gives the head a reason to continue toward the distant request.",
  ],
  68: [
    "An editor with autosave",
    "The interface handles typing while another thread prepares a snapshot. A system call eventually sends the snapshot to the file system.",
  ],
  69: [
    "A live waveform",
    "A sampling thread produces readings while a rendering thread draws them. Copying a complete batch avoids drawing half of the next update.",
  ],
  70: [
    "Launching a command",
    "A shell can create a child, set up its output and run a different program there. The parent keeps its own directory and waits for the exit status.",
  ],
  71: [
    "Two processes, one virtual page number",
    "Two editors can both use virtual page 5 for different documents. Include the address-space identity in the lookup so each finds its own frame.",
  ],
};
