// One worked investigation per module, in syllabus order. Each starts with
// a concrete model, asks for a prediction, then explains the failure case.
import { osModules } from "../courses/os/os-course.js";
export const investigations = {
  os: osModules.map(m => m.challenge),
  c: [
    [
      "Separate program output from its exit status.",
      "A receipt printed, but flushing the stream failed. What should a script see?",
      "Return EXIT_FAILURE and report the problem on stderr. The receipt might still be incomplete. Check the write and the final flush.",
    ],
    [
      "Trace one line from the input buffer to the ticket price.",
      "Compare 3, 3x and a number longer than the input buffer.",
      "Only 3 earns a fare of Rs 150. A leftover x breaks the end check. A missing newline can mean the line was cut short. Never price the prefix.",
    ],
    [
      "Compare integer and floating point division.",
      "Split 7 units between 2 people. Does assigning 7 / 2 to double keep the half?",
      "Both operands are int, so the quotient is 3 before assignment. Use 7.0 / 2 for 3.5 and guard a variable divisor before dividing.",
    ],
    [
      "Draw the boundary between two branches.",
      "Delivery is free at 500. Which tests catch a change from >= to >?",
      "499 pays and 501 qualifies under either rule. Exactly 500 must qualify and exposes the bug.",
    ],
    [
      "Write down each balance before changing it.",
      "Start with 100 and process −100, −1, then a malformed amount.",
      "Accept the first withdrawal. Reject the second without changing zero. Stop on malformed input. A failed read must never reuse a previous amount.",
    ],
    [
      "Trace each resource from acquisition to cleanup.",
      "If a second allocation fails, what must happen to the first?",
      "Release the first block once and propagate failure. Initialize owned pointers to NULL so a shared cleanup path can safely call free.",
    ],
    [
      "Give a function an explicit contract.",
      "How can a lookup return a legitimate zero and still signal failure?",
      "Return a status and store the value through an output pointer only on success. Test a missing entry and a stored zero separately.",
    ],
    [
      "Count bytes including the terminator.",
      "Can a char array of size 4 hold both ABC and ABCD as C strings?",
      "ABC needs four bytes including the terminating zero. ABCD needs five. Reject it or clearly report truncation before using it as a string.",
    ],
    [
      "Distinguish an empty input, a read error and an incomplete line.",
      "A 16-byte buffer reads 15 characters with no newline. Is the record complete?",
      "Inspect the next character or reject incomplete records. It might be a newline, more text or EOF. Check ferror and consume any rejected remainder before retrying.",
    ],
    [
      "Define exactly when a word begins.",
      "Trace two spaces, a tab, tea and a final newline. How many words start?",
      "Only the transition into t starts a word. Keep getchar in an int and check ferror after EOF. Cast an ordinary signed char to unsigned char before isspace.",
    ],
    [
      "Identify the type of each operand before evaluating.",
      "What happens to −1 when compared to 1u with < ?",
      "The signed int converts to unsigned int, becoming UINT_MAX. The comparison is false. Reject negative values before converting a length.",
    ],
    [
      "Follow source through preprocessing, compilation and linking.",
      "A function has a declaration but no definition. Why might cc -c succeed?",
      "Compilation can type-check the call. The linker still needs a definition. Add the object file and put any required archive after its users.",
    ],
    [
      "Trace a file from open to final close.",
      "Can a write succeed while the file still fails to save?",
      "Yes. A buffered write may fail at close. Record both results, close once even on a write error and report failure if either failed.",
    ],
    [
      "Distinguish the lifetime of a pointer from that of its target.",
      "Can you return a pointer to an automatic local array if its bytes still look correct?",
      "The array dies on return. Reading through the pointer is invalid. Pass caller-owned storage with its capacity or transfer ownership of an allocation.",
    ],
    [
      "Compare logical fields with their byte representation.",
      "Can two equal records differ in a bytewise comparison?",
      "Padding bytes can differ. Compare the actual fields. Encode each wire field explicitly, with a documented width and byte order.",
    ],
    [
      "Calculate header and payload size before allocating.",
      "When does header + count × size wrap a size_t?",
      "For positive size, reject count above (SIZE_MAX − header) / size before multiplication. Check allocation and initialize each element before reading it.",
    ],
    [
      "Map each pointer in a record to its owner.",
      "Copy a device struct containing a context pointer. Will updates be independent?",
      "Both copies refer to the same context. Allocate separate state for independence or document a shared lifetime. Releasing the same state twice is invalid.",
    ],
    [
      "Choose a lookup rule that handles collisions.",
      "Two keys hash to slot 4. Can lookup stop after comparing the first key?",
      "Compare full keys and follow the collision strategy. In a chain, traverse until a match or the end. Test a missing third key in that bucket.",
    ],
    [
      "State an invariant before each inventory operation.",
      "Two callers both see one item left. Is an atomic decrement alone enough?",
      "The check and update must be one coordinated operation. Use a lock around the transaction or a compare-exchange loop. Test that exactly one sale succeeds.",
    ],
    [
      "Separate the game engine from terminal input.",
      "How would you test a win without typing any moves?",
      "Pass a board to a pure winner function. Check each row, column and diagonal, an empty board and a draw. Reject invalid moves before writing the board.",
    ],
    [
      "Compare resource ownership across languages.",
      "What must happen when a function exits early after opening a file?",
      "In C use an explicit cleanup path. A C++ stream can close on destruction and Python can use with. Handle errors at the point where a failed save matters.",
    ],
  ],
  python: [
    [
      "Check what input() actually returns.",
      "If the user enters 12, what does multiplying the returned value by 2 produce?",
      "The text repeats as 1212. Convert with int inside a try block, catch ValueError and check the allowed range before using the number.",
    ],
    [
      "List the accepted operations before doing arithmetic.",
      "What should a calculator do with 9 / 0 and 9 ? 3?",
      "Distinguish a zero divisor from an unsupported operator. Check the operation first and reject either case without reusing a previous result.",
    ],
    [
      "Treat a slice as a half-open interval.",
      "What do 'cat'[1:8] and 'cat'[8] do?",
      "The slice stops at the end and returns at. A single invalid index raises IndexError. Validate positions when the format requires a fixed length.",
    ],
    [
      "Trace the variable that makes the loop stop.",
      "What happens if continue runs before the only counter update?",
      "The loop may repeat forever. Advance on every path or use a for loop over range. Test zero iterations and exactly one.",
    ],
    [
      "Choose a container by the questions it must answer.",
      "A basket contains tea twice. What is lost if you build a set?",
      "A set removes duplicates. Use a dictionary of counts and update each count with basket.get(item, 0) + 1. Test an empty basket.",
    ],
    [
      "Make the winning choice an input to the game logic.",
      "How can you reproduce a loss without waiting for a random outcome?",
      "Pass a fixed opponent choice into a pure scoring function. Cover the nine move pairs separately from testing the random picker.",
    ],
    [
      "Track when default argument objects are created.",
      "Why might a second call to add(item, items=[]) include the first item?",
      "Defaults are evaluated once. Use None and allocate a fresh list inside the function. Check that two calls without a list stay independent.",
    ],
    [
      "Separate module import from running the application.",
      "Why does importing a helper unexpectedly start a prompt?",
      "Top-level statements execute during import. Move interactive work into main and call it under the __name__ == '__main__' guard.",
    ],
    [
      "Represent money with an explicit precision policy.",
      "A withdrawal is negative or larger than the balance. Which state changes?",
      "Neither request should mutate the balance. Parse whole minor units or decimal amounts, validate first and check the old balance after rejection.",
    ],
    [
      "Identify state that belongs to one instance.",
      "Two users share a class-level list of orders. How do you isolate them?",
      "Create self.orders inside __init__. Append to one user and verify the other list stays empty. A mutable class attribute is shared.",
    ],
    [
      "Put validation at the point where state changes.",
      "A property setter receives an impossible temperature. Should it store then raise?",
      "Validate before assigning the backing field. Raise ValueError and verify that the prior reading survives. Initialize through the same contract.",
    ],
    [
      "Separate file access from parsing its contents.",
      "How should a missing file differ from a corrupt record?",
      "Use with to close the file. Handle FileNotFoundError at open and ValueError near conversion. Report the record number and avoid hiding unrelated errors.",
    ],
    [
      "Give external calls a deadline and a failure path.",
      "A worker finishes after the request has expired. Should it overwrite fresh data?",
      "Tag each request and discard stale results. Set network timeouts and handle exceptions when collecting the worker result. Test reversed completion order.",
    ],
    [
      "Connect a widget signal to one small handler.",
      "A long task runs in a click handler. Why does the window freeze?",
      "The event loop cannot repaint. Move long work to a worker and deliver results through a signal on the GUI thread. Check this in a local PyQt installation.",
    ],
    [
      "Model the interface as idle, busy, success or failure.",
      "A user clicks Start twice and then closes the window. What must stop?",
      "Disable duplicate starts, cancel timers and arrange worker shutdown on close. Ignore late results. Test the sequence locally with a delayed mock response.",
    ],
  ],
  java: [
    [
      "Separate token reads from whole-line reads.",
      "Why can nextLine return an empty string immediately after nextInt?",
      "The line separator is still pending. Read complete lines and parse after trimming, or deliberately consume the remainder. Test a blank line too.",
    ],
    [
      "Check the numeric type before choosing a format.",
      "Why does formatting 5 / 2 as a decimal not recover 2.5?",
      "Integer division already produced 2. Divide by 2.0 and pass the resulting double to a floating-point format.",
    ],
    [
      "Distinguish identity from text equality.",
      "Two distinct strings hold the same letters. Will == always match them?",
      "No. It compares references. Use equals for content or Objects.equals if either reference may be null.",
    ],
    [
      "Choose a branch before evaluating the operation.",
      "What should happen for an unsupported operator and a missing divisor?",
      "Reject unknown operators in the default branch. Check operands separately and guard zero before division. Test both failures.",
    ],
    [
      "Trace loop bounds on the smallest input.",
      "How many iterations should visit an array of length zero?",
      "None. Start at zero and continue while i < length. Test an empty and a one-element array to expose <= errors.",
    ],
    [
      "List the parameter types at a call site.",
      "Can two methods differ only by return type?",
      "No. Overload selection depends on the method name and arguments. Give the methods distinct parameter lists or more specific names.",
    ],
    [
      "Decide whether a method owns the array it receives.",
      "A method sorts its array argument. Does the caller see the changes?",
      "Yes. Java copies the reference value. Clone the array first for an independent outer array and consider nested mutable elements separately.",
    ],
    [
      "Establish object invariants in the constructor.",
      "One overloaded constructor forgets a required check. Where should it live?",
      "Delegate with this(...) to a canonical constructor that validates before assignment. Run bad inputs through every public overload.",
    ],
    [
      "Describe the promise of an interface.",
      "How do you check a new implementation without relying on its internal fields?",
      "Run the same contract tests against both implementations. Include empty input and failure behavior so neither surprises callers.",
    ],
    [
      "Distinguish a missing value from a numeric zero.",
      "What happens when a null Integer is assigned to an int?",
      "Unboxing raises NullPointerException. Check for absence before conversion. Use try-with-resources to close any file that supplied the values.",
    ],
    [
      "Treat a read followed by a write as two operations.",
      "Two threads increment a map entry. Can one update disappear?",
      "Yes. Use a suitable ConcurrentHashMap atomic operation such as merge for one key. Join both threads before checking the final count on a JDK.",
    ],
  ],
  git: [
    [
      "Distinguish the working tree, index and last commit.",
      "A file changes again after git add. Which version does git commit record?",
      "The staged snapshot. Compare git diff with git diff --staged before committing. The second edit stays in the working tree.",
    ],
    [
      "Locate the root of the current repository.",
      "How do you verify the target folder before initializing a new project?",
      "Check the current directory and run git rev-parse --show-toplevel in a terminal. An existing parent repository deserves a deliberate decision before nesting another.",
    ],
    [
      "Separate a remote URL from a local branch.",
      "Does cloning let every contributor push to the original project?",
      "No. Inspect git remote -v and check write access separately. A contributor may need a fork and a pull request.",
    ],
    [
      "Review the index as a proposed commit.",
      "How can you unstage a tracked edit without losing it?",
      "With an existing HEAD, git restore --staged path resets the index entry. Check git diff and git status to confirm the edit remains.",
    ],
    [
      "Distinguish ignored files from tracked files.",
      "Why can an ignored build log still appear in a commit?",
      "Ignore rules do not untrack a file. Review git ls-files and, if appropriate, remove just the index entry with git rm --cached before committing.",
    ],
    [
      "Read both sides of a conflict before editing.",
      "After removing the markers, is the merge complete?",
      "Test the combined behavior, stage the resolved files and inspect git status. Complete the merge only after no unresolved entries remain.",
    ],
    [
      "Find the commit that owns a historical change.",
      "How can you inspect an earlier file without moving the current branch?",
      "Use git show REV:path in a terminal and compare it with the working version. A detached checkout is unnecessary for inspection.",
    ],
    [
      "Distinguish fetching commits from integrating them.",
      "A push was rejected because the remote advanced. What should you inspect?",
      "Fetch and compare the two histories. Integrate according to team policy, test and retry. A forced push could discard someone else’s commits.",
    ],
    [
      "Choose a recovery strategy by whether history is shared.",
      "A merged commit broke production. Should the team rewrite the shared branch?",
      "Usually prepare a revert commit, test it and open a reviewed fix. Reserve rebasing for coordinated or private history. A merge revert also needs a mainline choice.",
    ],
  ],
  arduino: [
    [
      "Follow setup once and loop repeatedly.",
      "An LED is high for 250 ms and low for 750 ms. What repeats each second?",
      "One full cycle, with the LED high for a quarter of it. Compare the two plateaus in the signal recording. Changing both delays changes the period.",
    ],
    [
      "Map a pull-up input to pressed and released states.",
      "Why does a button connected to ground read LOW when pressed?",
      "The pull-up establishes HIGH when open. Closing the switch pulls the signal to ground. Invert the logical test before displaying Pressed.",
    ],
    [
      "Map the simulated 10-bit reading to an 8-bit duty command.",
      "Why does dividing by 1023 before multiplying by 255 lose most of the range?",
      "Integer division discards fractions. Widen the input to long, multiply by 255L and then divide by 1023. Check 0, 512 and 1023.",
    ],
    [
      "Distinguish a button level from a new press.",
      "Holding a button toggles the light many times. What should trigger the change?",
      "Detect one debounced transition from released to pressed. Save the prior stable state and require a release before the next press.",
    ],
    [
      "Draw separate thresholds for starting and stopping an alarm.",
      "How do you prevent readings of 49 and 50 from repeatedly switching the buzzer?",
      "Turn on at 50 and turn off below 48. Keep the previous state between those boundaries. Test the same value while rising and falling.",
    ],
    [
      "Check the endpoints of the requested servo angle.",
      "An input goes beyond its calibrated range. What should the display show?",
      "Clamp the command to the allowed interval and show an out-of-range indicator. A commanded angle alone does not verify actual shaft position.",
    ],
    [
      "Define a timeout for a missing echo.",
      "A pulse measurement returns zero on timeout. Is the object touching the sensor?",
      "Treat a timeout as unavailable. Preserve the age of the last valid reading and test the fault branch with a supplied zero.",
    ],
    [
      "Index each LED in an array once.",
      "How do you keep a chaser valid after removing its last LED?",
      "Compute length where the array is declared. Pass that length with the pointer, guard zero and wrap at length. A pointer alone loses the count.",
    ],
    [
      "Schedule two tasks using elapsed time.",
      "What happens to an absolute deadline comparison when millis wraps?",
      "Subtract the saved unsigned timestamp from the current one and compare the elapsed value with the interval. Poll often enough to avoid missing an entire wrap.",
    ],
    [
      "Choose which settings must survive a reboot.",
      "A user changes one flag. How can you preserve every other bit?",
      "Use a mask to set or clear only the selected flag. Compare before saving and validate the stored version on restart. Simulated persistence cannot test physical wear.",
    ],
    [
      "Distinguish a full parking space from a sensor failure.",
      "How should a dashboard handle a missing measurement while a space is occupied?",
      "Mark the measurement stale and retain the last valid state separately. Test recovery with several consistent valid samples before changing availability.",
    ],
    [
      "Separate sensor sampling, alarm evaluation and display refresh.",
      "A display refresh takes longer than the desired button response. Which task should wait?",
      "Queue or throttle display changes while polling inputs frequently. Measure response during a redraw and avoid blocking delays in the input path.",
    ],
    [
      "Identify each I²C device by bus and address.",
      "Two devices use the same fixed address. Will changing their names fix it?",
      "Names only affect the program. Use a supported alternate address, separate bus or multiplexer. Test missing-device handling independently of the simulator.",
    ],
    [
      "Calculate the cost of repainting a display.",
      "How many payload bytes does a 240 × 320 RGB565 frame need?",
      "153600 bytes at two bytes per pixel. A small controller can stream tiles. Redraw a changed number without resending a complete frame.",
    ],
  ],
  esp32: [
    [
      "Identify the board variant before mapping its LED.",
      "The program runs but a different board shows no blink. What can you check first?",
      "Log the requested GPIO and compare it with that board’s schematic and LED polarity. A simulated pin assignment is specific to the selected model.",
    ],
    [
      "Separate input capability from output capability.",
      "Why might a GPIO read a button correctly but fail to drive an LED?",
      "Some pins on the original ESP32 are input only. Check the exact module pinout and reserved functions before selecting an output.",
    ],
    [
      "Separate ADC counts from voltage and PWM duty.",
      "Does a reading of 2048 prove that the input is exactly half of 3.3 V?",
      "It is near the middle of the simulated 12-bit code range. Physical voltage depends on attenuation and calibration. Compare against known references.",
    ],
    [
      "Measure the untouched baseline before picking a threshold.",
      "What happens if the touch signal slowly drifts through a fixed threshold?",
      "False touches appear. Track the idle baseline slowly, add separate press and release thresholds and avoid adapting while held.",
    ],
    [
      "Update only the changed LCD characters.",
      "Why can writing 9 over 100 leave 900 on screen?",
      "The shorter string overwrites only the first position. Pad the field to its full width and compare the result without clearing the entire LCD.",
    ],
    [
      "Keep the last good value and its timestamp together.",
      "A climate reading becomes invalid. Should the controller move the servo based on zero?",
      "Reject invalid data before mapping. Enter a documented fallback after a timeout and display a stale indicator. Test the recovery path too.",
    ],
    [
      "Keep interrupt work short.",
      "Two edges arrive before the loop clears a flag. How many are remembered?",
      "A Boolean records at most one pending event. If every event matters, use an interrupt-safe counter or queue with synchronized access and an overflow policy.",
    ],
    [
      "Separate retained settings from transient state.",
      "After waking, can the program assume its previous network connection still works?",
      "Reinitialize services and verify connectivity before sending. Persist only the settings needed across restarts and count reconnect failures.",
    ],
    [
      "Give connection attempts a deadline.",
      "If the network never appears, can the local dashboard keep updating?",
      "Use a retry state with increasing delays while sampling locally. Test the offline path with a mock status. The browser model does not measure radio coverage.",
    ],
    [
      "Label telemetry with its sample time.",
      "How can an old response overwrite a newer dashboard reading?",
      "Requests can finish out of order. Compare sequence numbers before displaying the result and mark stale samples explicitly.",
    ],
    [
      "Compute the work required for one redraw.",
      "If only a temperature label changes, what else needs updating?",
      "Cache the previous value and redraw the label’s rectangle only. Clear old digits on a shorter value and avoid resetting unrelated pixel animations.",
    ],
    [
      "Assign a single owner to a shared result.",
      "A producer updates temperature and timestamp separately. Can a consumer see a mixed pair?",
      "Yes. Send one complete record through a queue or synchronize the whole update. Test queue saturation. Simulated tasks cannot establish real multicore timing.",
    ],
  ],
  pico: [
    [
      "Distinguish a GPIO number from a header position.",
      "Why can the original Pico blink example need changes on Pico W?",
      "The onboard LEDs are driven differently. Select the actual board and its supported LED abstraction. Verify output on the matching simulator model.",
    ],
    [
      "Trace a button through its pull resistor.",
      "What happens if the input is open and there is no defined bias?",
      "A physical input may float. Choose a defined pull direction and map each state explicitly. Test a press, hold and release.",
    ],
    [
      "Map a 12-bit code to a normalized fraction.",
      "What is wrong with raw / 4095 in integer arithmetic?",
      "Every code below 4095 becomes zero. Divide by 4095.0 for a fraction. Endpoint scaling alone does not calibrate a temperature sensor.",
    ],
    [
      "Separate PWM duty from repetition frequency.",
      "Two outputs need different frequencies but share a PWM slice. Can independent duty values solve it?",
      "Channels on the same RP2040 slice share timing. Choose different slices for incompatible frequencies and verify the mapping in the board documentation.",
    ],
    [
      "Schedule the buzzer without stopping the display.",
      "What happens to the LCD if an alarm blocks the loop for two seconds?",
      "The displayed value becomes stale. Record an end timestamp and stop the tone when due while continuing display updates.",
    ],
    [
      "Validate distance before translating it to an angle.",
      "How should a missing echo differ from the smallest measurable distance?",
      "Keep a separate validity flag. Apply the mapping only to a valid in-range measurement. Test timeout and both endpoints.",
    ],
    [
      "Separate event capture from event handling.",
      "An interrupt sets a Boolean twice before the loop runs. Can it distinguish two presses?",
      "No. Debounce first and use a synchronized event counter when each press matters. Keep slow display operations out of the handler.",
    ],
    [
      "Give stored settings a format version.",
      "How should a new program interpret an older record with missing fields?",
      "Check version and length before decoding. Migrate known versions and fall back to defaults for unknown records. Exercise both cases.",
    ],
    [
      "Draw states for idle, waiting and crossing.",
      "A second request arrives while a crossing is active. What should happen?",
      "Define a queue or coalescing rule. Keep the current interval intact and serve any pending request after returning to the allowed state.",
    ],
    [
      "Define when an alarm can clear.",
      "Should a desk monitor silence its alarm after one missing reading?",
      "Keep fault and alarm states separate. Require a valid recovery sample and use hysteresis to avoid rapid changes at the limit.",
    ],
    [
      "Budget the display update rate.",
      "How many bytes hold a monochrome 128 × 64 image without padding?",
      "8192 bits require 1024 bytes. Compare full redraws with updating a few pages and account for protocol overhead.",
    ],
    [
      "Separate producer timing from consumer throughput.",
      "A PIO FIFO fills faster than the CPU drains it. Can a larger queue solve this forever?",
      "Only a burst fits in extra space. Match the sustained rates or add flow control. Validate actual PIO instruction timing on real hardware.",
    ],
  ],
  stm32: [
    [
      "Locate the logical LED in the Nucleo model.",
      "If the loop executes but PA5 stays unchanged, what initialization should you check?",
      "Verify the GPIO port clock, output mode and pin mask before the first write. Compare the requested state against the trace.",
    ],
    [
      "Translate electrical level into logical button state.",
      "If a press reads zero, which edge marks the press?",
      "A stable HIGH to LOW transition. Confirm the configured pull and polarity first. Test release separately to avoid two toggles per press.",
    ],
    [
      "Frame a serial command before interpreting it.",
      "The receiver gets ON followed later by a newline. When is it safe to act?",
      "Buffer up to a fixed limit and parse only at the delimiter. Discard oversized frames through the next delimiter so fragments cannot become commands.",
    ],
    [
      "Check conversion completion before reading an ADC value.",
      "After a conversion timeout, can the previous register value count as a fresh sample?",
      "No. Handle the failed status and flag stale data. Test the timeout path separately from the cases 0 and 4095.",
    ],
    [
      "Relate timer counts to PWM duty.",
      "With a counter running from 0 to 999 and output high below compare, what gives 25%?",
      "A compare value of 250 gives 250 high counts out of 1000. Verify polarity and mode before applying this to another timer.",
    ],
    [
      "Track independent deadlines for sound and display.",
      "How can a long melody make a status display appear frozen?",
      "Blocking delays stop updates. Advance one note at its deadline and update the display independently. Test a mid-note status change.",
    ],
    [
      "Separate sensor validity from actuator demand.",
      "A sensor library returns an invalid number. What should reach the servo?",
      "Avoid converting an invalid value to an integer. Check status and range first, choose a documented fallback and report the fault.",
    ],
    [
      "Mark which DMA buffer is safe to read.",
      "What happens if the application reads a buffer while DMA overwrites it?",
      "The sample can combine two transfers. Use half-transfer and completion events with clear ownership. Detect an overrun if processing falls behind.",
    ],
    [
      "Define what counts as a healthy cycle.",
      "Why can feeding a watchdog from a timer hide a stalled main loop?",
      "The interrupt may keep running. Refresh only after required tasks report progress. Deliberately stall a task in a controlled test and inspect reset cause.",
    ],
    [
      "List normal, warning and sensor-fault states.",
      "A failed sample follows a high reading. Which state should the monitor display?",
      "Prioritize a visible sensor fault and retain the last good reading with its age. Verify recovery and check that serial commands still respond.",
    ],
  ],
  rpi: [
    [
      "Choose one numbering scheme before wiring.",
      "Do BCM 17 and physical header position 17 mean the same thing?",
      "No. BCM identifies a GPIO, while physical numbering counts header positions. Record the selected mode and verify the mapping against the pinout.",
    ],
    [
      "Record allowed light transitions.",
      "What if the button is held through several phases?",
      "Handle a debounced press once and require a release to rearm. Verify that no transition enables conflicting lights.",
    ],
    [
      "Distinguish a duty command from a pixel color.",
      "Can updating one RGB pixel change the brightness of a separate PWM channel?",
      "They have independent state. Modify one output at a time, latch the pixel update and check that the other channel remains unchanged.",
    ],
    [
      "Assign each device an update schedule.",
      "A servo sweep monopolizes the loop. What happens to the screen clock?",
      "It stops advancing until the sweep ends. Use a monotonic deadline for each step and service the display between updates.",
    ],
    [
      "Set a maximum wait for each sensor transition.",
      "If the echo pin never changes, will a busy wait return?",
      "Only with a timeout. Bound both edge waits and propagate an unavailable reading. Verify the main loop remains responsive.",
    ],
    [
      "Track the unit and age of each sensor value.",
      "Can yesterday’s last good pressure value stand in for a fresh reading?",
      "Keep a timestamp and a validity flag. Show stale data explicitly and retry at a bounded rate. Do not mix pascals and hectopascals.",
    ],
    [
      "Use a fixed width for dynamic text.",
      "Why might an LCD still show 100 after printing 10?",
      "The last digit remains in display memory. Pad the updated field with spaces. On a graphical display, clear its bounding rectangle.",
    ],
    [
      "Separate chip selection from data transfer.",
      "Two SPI peripherals share the clock. How does each know which transfer is intended for it?",
      "Select the intended device only and use its required mode and speed. Restore the correct settings when switching devices.",
    ],
    [
      "Plan a rectangular update on a TFT.",
      "How many bytes represent a 20 × 10 RGB565 patch excluding commands?",
      "400 bytes. Set the target window before sending those pixels. Check both corners for off-by-one errors.",
    ],
    [
      "Start, verify and release a camera stream.",
      "If permission is denied, what should happen to the preview and capture controls?",
      "Report the denial without claiming a live image. Allow a deliberate retry, handle missing frames and stop every track on exit.",
    ],
    [
      "Compare model predictions with labeled frames.",
      "If no object is detected, does that prove the scene is empty?",
      "No. Measure missed detections and false alarms on known frames. Compare thresholds and record inference time separately from capture time.",
    ],
    [
      "Bound work across capture, processing and display.",
      "The camera provides 30 frames per second but inference handles 10. What happens to latency?",
      "An unbounded queue grows by about 20 frames each second. Keep a bounded latest-frame buffer for live display, count dropped frames and release resources on stop.",
    ],
  ],
};
