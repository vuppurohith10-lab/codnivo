// Plain-English technical notes for every C17 (21 modules) and Arduino Uno R3 (12 modules) module.
// Cross-checked against official documentation and respected technical references:
//   C17: cppreference.com, GNU C Manual (gnu.org), Beej's Guide to C Programming (beej.us)
//   Arduino Uno R3: docs.arduino.cc, docs.wokwi.com, Microchip ATmega328P datasheet

const CPP = (label, path) => [
  "cppreference · " + label,
  "https://en.cppreference.com/w/c/" + path,
];
const BEEJ = (label, hash = "") => [
  "Beej's Guide · " + label,
  "https://beej.us/guide/bgc/html/" + (hash ? "#" + hash : ""),
];
const GNU = (label, hash = "") => [
  "GNU C Manual · " + label,
  "https://www.gnu.org/software/gnu-c-manual/gnu-c-manual.html" +
    (hash ? "#" + hash : ""),
];
const ARD = (label, path) => [
  "Arduino Docs · " + label,
  "https://docs.arduino.cc/" + path,
];
const WOK = (label, path) => [
  "Wokwi Docs · " + label,
  "https://docs.wokwi.com/parts/" + path,
];
const AVR = (label) => [
  "Microchip · ATmega328P Datasheet (" + label + ")",
  "https://www.microchip.com/en-us/product/ATmega328P",
];

export const cModuleNotes = [
  // 0: Your first program
  {
    summary:
      "Every C program starts running inside main(), uses #include <stdio.h> to print text, and returns 0 when it finishes cleanly.",
    points: [
      "The compiler turns human-readable .c code into machine instructions your CPU can run.",
      "#include <stdio.h> unlocks input/output tools like printf() and scanf().",
      "Every single statement ends with a semicolon (;), and blocks live inside curly braces { }.",
      "return 0; politely tells the operating system \"everything worked with no errors\".",
    ],
    syntax: `#include <stdio.h>

int main(void) {
  printf("Hello, world!\\n");
  return 0;
}`,
    watchOut: [
      "Forgetting a semicolon (;) or closing brace (}) causes a compiler error.",
      "C is case-sensitive: Printf is not the same as printf.",
    ],
    sources: [
      CPP("main function", "language/main_function"),
      CPP("printf", "io/fprintf"),
      BEEJ("Hello, World!", "hello-world"),
    ],
  },
  // 1: Variables & input
  {
    summary:
      "A variable is a labeled box in memory that holds one type of value—like a whole number (int), decimal (double), or single letter (char).",
    points: [
      "Pick the right type: int for whole numbers, double for decimals, char for a single character.",
      "Format specifiers tell printf/scanf what type to expect: %d (int), %f / %lf (float/double), %c (char).",
      "scanf() needs the & (address-of) symbol before normal variables so it knows where to store the typed value.",
      "Always give variables a starting value before reading them, otherwise they contain unpredictable garbage.",
    ],
    syntax: `int age = 0;
printf("Enter age: ");
scanf("%d", &age);
printf("You are %d\\n", age);`,
    watchOut: [
      "Leaving out & in scanf(\"%d\", &age) can crash the program.",
      "Using %d with a double prints nonsense—match the specifier to the variable type.",
    ],
    sources: [
      CPP("Data types", "language/type"),
      CPP("scanf", "io/fscanf"),
      BEEJ("Variables and Statements", "variables-and-statements"),
    ],
  },
  // 2: Everyday math
  {
    summary:
      "C supports +, -, *, / and % (remainder), and follows standard math order (multiplication/division before addition/subtraction).",
    points: [
      "Dividing two whole numbers drops the decimal part (5 / 2 gives 2, not 2.5).",
      "To get a decimal result, make at least one side a decimal (5.0 / 2 or (double)a / b).",
      "The modulo operator (%) gives the remainder after whole-number division (7 % 3 gives 1).",
      "Use parentheses ( ) whenever you want to make the calculation order crystal clear.",
    ],
    syntax: `int whole = 5 / 2;          // 2
double exact = 5.0 / 2;     // 2.5
int rem = 7 % 3;            // 1`,
    watchOut: [
      "Dividing by zero is undefined behavior and will crash or corrupt results.",
      "Use % only with integer types, never with float or double.",
    ],
    sources: [
      CPP("Arithmetic operators", "language/operator_arithmetic"),
      CPP("Operator precedence", "language/operator_precedence"),
      GNU("Arithmetic", "Arithmetic-Operators"),
    ],
  },
  // 3: Making decisions
  {
    summary:
      "if, else if, else, and switch let your program choose different paths depending on whether a condition is true or false.",
    points: [
      "Use == to compare values for equality; single = assigns a value instead.",
      "Combine conditions with && (AND), || (OR), and ! (NOT).",
      "In C, 0 means false and any non-zero number means true.",
      "switch is clean for checking one integer/char against several exact values—remember break; after each case.",
    ],
    syntax: `if (score >= 90) {
  printf("Grade A\\n");
} else if (score >= 50) {
  printf("Pass\\n");
} else {
  printf("Try again\\n");
}`,
    watchOut: [
      "Writing if (x = 5) instead of if (x == 5) silently changes x and is always true.",
      "Forgetting break; in a switch lets execution \"fall through\" into the next case.",
    ],
    sources: [
      CPP("if statement", "language/if"),
      CPP("switch statement", "language/switch"),
      CPP("Comparison operators", "language/operator_comparison"),
    ],
  },
  // 4: Loops & repetition
  {
    summary:
      "Loops repeat a block of code automatically so you don't copy-paste the same lines over and over.",
    points: [
      "Use for when you know how many times to repeat (start; condition; step).",
      "Use while when you repeat until a condition changes.",
      "Use do { ... } while (...); when the body must run at least once before checking.",
      "Make sure something inside the loop moves toward stopping, or it becomes an infinite loop.",
    ],
    syntax: `for (int i = 1; i <= 5; i++) {
  printf("%d ", i);
}
// Output: 1 2 3 4 5`,
    watchOut: [
      "An off-by-one error (< vs <=) is the most common loop bug.",
      "A stray semicolon right after for (int i = 0; i < 5; i++); runs an empty loop.",
    ],
    sources: [
      CPP("for loop", "language/for"),
      CPP("while loop", "language/while"),
      BEEJ("Flow Control", "flow-control"),
    ],
  },
  // 5: Control flow patterns
  {
    summary:
      "break exits a loop early, continue skips to the next turn, and clear guard checks keep nested loops easy to read.",
    points: [
      "break stops the nearest loop or switch right away.",
      "continue jumps straight to the next iteration without running the remaining lines in this turn.",
      "Using early return or helper functions avoids deep, confusing pyramids of nested ifs.",
      "Keep loop counters simple and avoid modifying the same counter in two places.",
    ],
    syntax: `for (int i = 0; i < 10; i++) {
  if (i % 2 == 0) continue; // skip even
  if (i > 7) break;         // stop early
  printf("%d ", i);         // 1 3 5 7
}`,
    watchOut: [
      "break only leaves the innermost loop—not two nested loops at once.",
      "Avoid goto except for very clean single-exit error cleanup in C.",
    ],
    sources: [
      CPP("break", "language/break"),
      CPP("continue", "language/continue"),
      GNU("Statements", "Statements"),
    ],
  },
  // 6: Functions & scope
  {
    summary:
      "Functions break big programs into small, reusable, easy-to-test jobs; variables declared inside a function stay private to it.",
    points: [
      "A function signature lists return type, name, and parameter types: int add(int a, int b).",
      "C passes normal arguments \"by value\"—the function gets its own copy, leaving the caller's variable untouched.",
      "Declare prototypes at the top (or in a .h header) if you call a function before defining it.",
      "Local variables exist only inside the { } block where they were created (block scope).",
    ],
    syntax: `int add(int a, int b) {
  return a + b;
}

int sum = add(3, 4); // 7`,
    watchOut: [
      "Returning a pointer to a local variable is dangerous—that memory disappears when the function ends.",
      "Avoid overusing global variables; pass inputs as parameters instead.",
    ],
    sources: [
      CPP("Functions", "language/functions"),
      CPP("Scope", "language/scope"),
      BEEJ("Functions", "functions"),
    ],
  },
  // 7: Arrays & strings
  {
    summary:
      "An array stores a fixed row of items of the same type side by side in memory; a C string is simply a char array ending with '\\0'.",
    points: [
      "Indexing starts at 0: an array of length 5 has valid slots 0, 1, 2, 3, and 4.",
      "Every C string must end with the null terminator '\\0' so printf/strlen know where it stops.",
      "Use sizeof(arr) / sizeof(arr[0]) only in the same scope where the array was declared (not after passing it to a function).",
      "Include <string.h> for strlen, strcmp, and strncpy/memcpy helpers.",
    ],
    syntax: `int nums[3] = {10, 20, 30};
char name[] = "Codnivo"; // 8 bytes including '\\0'`,
    watchOut: [
      "C does not stop you from reading nums[10]—out-of-bounds access causes crashes or security bugs.",
      "Never compare strings with ==; use strcmp(a, b) == 0 instead.",
    ],
    sources: [
      CPP("Arrays", "language/array"),
      CPP("Strings", "string/byte"),
      BEEJ("Strings", "strings"),
    ],
  },
  // 8: Input & validation
  {
    summary:
      "Never trust raw user input blindly: check scanf's return value or read full lines safely with fgets() and parse them.",
    points: [
      "scanf(\"%d\", &x) returns how many items it successfully read (1 means valid integer).",
      "fgets(buf, sizeof(buf), stdin) prevents buffer overflows by capping how many characters are read.",
      "Always check min/max ranges (for example, age between 0 and 120) before using a value.",
      "strtol() gives cleaner error handling than atoi() when converting text to numbers.",
    ],
    syntax: `char line[64];
if (fgets(line, sizeof(line), stdin)) {
  // safely process line
}`,
    watchOut: [
      "Never use gets()—it was removed from C11 because it cannot limit input length.",
      "Remember fgets() keeps the trailing '\\n' if there is room in the buffer.",
    ],
    sources: [
      CPP("fgets", "io/fgets"),
      CPP("strtol", "string/byte/strtol"),
      BEEJ("File I/O", "file-inputoutput"),
    ],
  },
  // 9: Text processing
  {
    summary:
      "C treats text as a sequence of bytes/characters; use <ctype.h> helpers to inspect letters, digits, spaces, and case cleanly.",
    points: [
      "Use isalpha, isdigit, isspace, tolower, and toupper from <ctype.h> instead of fragile ASCII math.",
      "Always cast char to (unsigned char) when passing it to <ctype.h> functions.",
      "Process streams one character at a time using int ch = getchar(); until ch == EOF.",
      "Store getchar() in an int (not char) because EOF is typically -1 and doesn't fit safely in char.",
    ],
    syntax: `#include <ctype.h>
if (isdigit((unsigned char)ch)) {
  digits++;
}`,
    watchOut: [
      "Forgetting (unsigned char) with negative char values is undefined behavior in <ctype.h>.",
      "Using char ch = getchar(); can miss EOF on platforms where char is unsigned.",
    ],
    sources: [
      CPP("Character handling", "string/byte#Character_classification"),
      CPP("getchar", "io/getchar"),
      GNU("Character Types", "Character-Constants"),
    ],
  },
  // 10: Types, bits & precision
  {
    summary:
      "Every type takes a fixed number of bytes; <stdint.h> gives exact widths (int32_t, uint8_t), and bitwise ops work directly on 0s and 1s.",
    points: [
      "Use size_t for array lengths and byte counts, and <stdint.h> when exact bit width matters.",
      "Floating-point numbers (float/double) are approximations—compare them with a tiny tolerance, not ==.",
      "Bitwise operators: & (AND), | (OR), ^ (XOR), ~ (NOT), << (shift left), >> (shift right).",
      "Unsigned integers wrap cleanly modulo 2^N; signed integer overflow is undefined behavior.",
    ],
    syntax: `uint8_t flags = 0b00000100;
flags |= (1u << 0);   // set bit 0
flags &= ~(1u << 2);  // clear bit 2`,
    watchOut: [
      "Do not confuse logical && / || with bitwise & / |.",
      "Compare doubles with fabs(a - b) < 1e-9 instead of a == b.",
    ],
    sources: [
      CPP("Fixed width integers", "types/integer"),
      CPP("Bitwise operators", "language/operator_arithmetic#Bitwise_logic"),
      BEEJ("Types II", "types-ii-way-more-types"),
    ],
  },
  // 11: Program structure
  {
    summary:
      "Larger C programs split declarations into .h headers and logic into .c source files so each piece is easy to compile and maintain.",
    points: [
      "Header guards (#ifndef FOO_H / #define FOO_H / #endif) stop a header from being pasted twice.",
      "Use static on helper functions and file-local globals to keep them private to one .c file.",
      "Use const to promise a value or pointer target will not be modified.",
      "Compile with warnings turned on: gcc -std=c17 -Wall -Wextra -Wpedantic.",
    ],
    syntax: `#ifndef MATH_UTIL_H
#define MATH_UTIL_H
int square(int n);
#endif`,
    watchOut: [
      "Never put function bodies (non-inline) inside a shared .h file—you'll get linker duplicate errors.",
      "Keep each file focused on one clear job.",
    ],
    sources: [
      CPP("Preprocessor", "preprocessor"),
      CPP("Storage duration", "language/storage_duration"),
      BEEJ("Multifile Projects", "multifile-projects"),
    ],
  },
  // 12: Pointers & file I/O
  {
    summary:
      "A pointer holds the memory address of another variable, and FILE * handles let C read and write files on disk.",
    points: [
      "&x gives the address of x; *p reads or writes the value sitting at address p.",
      "Always initialize pointers (to a valid address or NULL) and check for NULL before using *p.",
      "fopen(path, mode) opens a file (\"r\" read, \"w\" write/overwrite, \"a\" append) and returns NULL on failure.",
      "Always call fclose(fp) when finished so buffered data is saved and system handles are released.",
    ],
    syntax: `FILE *fp = fopen("data.txt", "w");
if (fp) {
  fprintf(fp, "Hello file!\\n");
  fclose(fp);
}`,
    watchOut: [
      "Dereferencing a NULL pointer crashes immediately (segmentation fault).",
      "Forgetting fclose() can leave written data stuck in memory or leak file descriptors.",
    ],
    sources: [
      CPP("Pointers", "language/pointer"),
      CPP("fopen", "io/fopen"),
      BEEJ("Pointers", "pointers"),
    ],
  },
  // 13: Pointers in depth
  {
    summary:
      "Pointer arithmetic steps by sizeof(*ptr), array names decay into pointers to their first item, and const protects data from accidental edits.",
    points: [
      "Adding 1 to an int * moves forward by sizeof(int) bytes (usually 4), not 1 byte.",
      "arr[i] is shorthand for *(arr + i).",
      "const int *p means \"cannot change the integer through p\"; int *const p means \"cannot repoint p\".",
      "Pass pointers (with const when read-only) to avoid copying large structs and to let functions update caller values.",
    ],
    syntax: `void swap(int *a, int *b) {
  int tmp = *a;
  *a = *b;
  *b = tmp;
}`,
    watchOut: [
      "Never compute a pointer more than one slot past the end of an array.",
      "Use AddressSanitizer (-fsanitize=address) during learning to catch invalid memory reads/writes.",
    ],
    sources: [
      CPP("Pointer arithmetic", "language/operator_arithmetic#Additive_operators"),
      CPP("const qualifier", "language/const"),
      BEEJ("Pointers II", "pointers-ii-arithmetic"),
    ],
  },
  // 14: Structs & enums
  {
    summary:
      "A struct bundles related fields of different types into one custom record, while an enum names a fixed set of integer choices.",
    points: [
      "Use dot (.) on a struct value (s.score) and arrow (->) on a struct pointer (p->score).",
      "Designated initializers (.x = 1, .y = 2) make struct setup readable and safe.",
      "enum gives meaningful names like RED, YELLOW, GREEN instead of mysterious magic numbers 0, 1, 2.",
      "sizeof(struct ...) may include tiny padding bytes added for CPU alignment.",
    ],
    syntax: `typedef struct {
  int id;
  double price;
} Item;

Item pen = { .id = 1, .price = 1.50 };`,
    watchOut: [
      "Don't compare two structs with memcmp() blindly—padding bytes may hold garbage.",
      "Keep typedef names clear and consistent across headers.",
    ],
    sources: [
      CPP("Structs", "language/struct"),
      CPP("Enumerations", "language/enum"),
      BEEJ("Structs", "structs"),
    ],
  },
  // 15: Dynamic memory & time
  {
    summary:
      "malloc/calloc/realloc request heap memory whose size is only known at runtime—and every allocation must eventually be freed with free().",
    points: [
      "malloc(bytes) gives uninitialized memory; calloc(n, size) clears all bytes to 0.",
      "Always check if malloc/calloc/realloc returned NULL (out of memory).",
      "When using realloc, save the result into a temp pointer first so you don't lose the old block on failure.",
      "Use <time.h> (time, localtime, strftime) to read dates/timestamps cleanly.",
    ],
    syntax: `int *arr = calloc(n, sizeof *arr);
if (!arr) return 1;
/* use arr */
free(arr);
arr = NULL;`,
    watchOut: [
      "Forgetting free() causes a memory leak; freeing twice or using memory after free() causes crashes.",
      "Assign arr = NULL after free(arr) to prevent accidental reuse.",
    ],
    sources: [
      CPP("Dynamic memory", "memory"),
      CPP("Date and time", "chrono"),
      BEEJ("Manual Memory Allocation", "manual-memory-allocation"),
    ],
  },
  // 16: Linked records
  {
    summary:
      "A linked list connects heap-allocated nodes with next pointers, making insertions and deletions at the front instant without shifting arrays.",
    points: [
      "Each node stores its data plus a pointer to the next node (or NULL at the end).",
      "Arrays win on instant indexing (a[i]); linked lists win on cheap front inserts and growing dynamically.",
      "Always update the head pointer properly when inserting or removing the first node.",
      "Free a linked list by saving next before calling free(cur) so you never read freed memory.",
    ],
    syntax: `typedef struct Node {
  int val;
  struct Node *next;
} Node;`,
    watchOut: [
      "Losing track of the next pointer creates a leaked chain you can never free.",
      "Always test empty-list, single-node, and last-node cases.",
    ],
    sources: [
      CPP("Self-referential structs", "language/struct"),
      CPP("free", "memory/free"),
      BEEJ("Structs II", "structs-ii-more-fun-with-structs"),
    ],
  },
  // 17: Trees & hash tables
  {
    summary:
      "Binary search trees keep data sorted by left/right branches; hash tables map a key directly to a bucket for near-instant lookup.",
    points: [
      "In a BST, everything on the left is smaller and everything on the right is larger.",
      "An in-order traversal (left → node → right) visits BST keys in sorted order.",
      "Hash tables turn a key into an array index; collisions are handled with chains (lists) or probing.",
      "Average hash lookup is O(1), making it ideal for dictionaries, caches, and counting frequencies.",
    ],
    syntax: `size_t hash = 5381;
for (const char *p = key; *p; p++)
  hash = ((hash << 5) + hash) + (unsigned char)*p;`,
    watchOut: [
      "A skewed BST (inserting already-sorted keys without balancing) slows down to a linked list.",
      "Resize or limit load factor in a hash table so lookup stays fast.",
    ],
    sources: [
      CPP("Recursion / functions", "language/functions"),
      CPP("Dynamic arrays", "memory/calloc"),
      GNU("Data types & structures", "Structures"),
    ],
  },
  // 18: Testing & capstone
  {
    summary:
      "Reliable programs are verified with small focused tests covering normal inputs, empty cases, edge values, and invalid inputs.",
    points: [
      "Use assert(condition) from <assert.h> to verify assumptions during development.",
      "Test boundary cases: 0, 1, empty strings, maximum limits, and duplicate records.",
      "Keep business logic separate from printf/scanf so functions are easy to test automatically.",
      "Compile with warnings and run sanitizers (-fsanitize=address,undefined) whenever available.",
    ],
    syntax: `#include <assert.h>
assert(add(2, 3) == 5);
assert(add(-1, 1) == 0);`,
    watchOut: [
      "Never put important side effects inside assert(...) because NDEBUG disables assertions in release builds.",
      "Always test the error path—not just the happy path.",
    ],
    sources: [
      CPP("assert", "error/assert"),
      CPP("Error handling", "error"),
      GNU("Debugging & C standards", "Top"),
    ],
  },
  // 19: Classic C projects
  {
    summary:
      "Combining loops, arrays, structs, state updates, and clean functions lets you build complete terminal apps and games in pure C.",
    points: [
      "Sketch the data model (structs/arrays) and game/app states before writing code.",
      "Write one small function per action (draw board, check winner, apply move, save score).",
      "Validate every user choice before modifying game state or array indexes.",
      "Check both win/draw paths and clean replay/reset behavior.",
    ],
    syntax: `// Typical interactive loop
while (running) {
  render();
  if (!read_move(&move)) continue;
  running = update(&move);
}`,
    watchOut: [
      "Don't cram an entire game into main()—small functions make bugs far easier to spot.",
      "Reset every counter and board cell when starting a new round.",
    ],
    sources: [
      CPP("C language overview", "language"),
      CPP("C standard library", "header"),
      BEEJ("Complete Guide TOC", ""),
    ],
  },
  // 20: Beyond C: C++, OOP & Python
  {
    summary:
      "Once you understand C, languages like C++ and Python feel much clearer: C++ adds classes and destructors on top of C, while Python automates memory and resizing.",
    points: [
      "Object-oriented programming (OOP) groups data and the functions that act on it inside a class or struct.",
      "Encapsulation hides internal details behind a clean public interface so callers cannot break invariants.",
      "Python's list acts like a dynamic array in C; Python's dict acts like a hash table in C.",
      "Learning C first explains what C++ and Python do automatically under the hood.",
    ],
    syntax: `// C struct + helper function (manual OOP style)
typedef struct {
  int *data;
  size_t len, cap;
} Vec;`,
    watchOut: [
      "Always check for integer overflow before multiplying cap * 2 * sizeof(*data).",
      "Unlike Python, C never frees memory automatically—pair every allocation with free().",
    ],
    sources: [
      CPP("realloc", "memory/realloc"),
      CPP("size_t", "types/size_t"),
      BEEJ("Memory allocation", "manual-memory-allocation"),
    ],
  },
];

export const arduinoModuleNotes = [
  // 0: Arduino basics
  {
    summary:
      "Arduino Uno R3 is a 5V board powered by the ATmega328P chip (16 MHz). Every sketch has setup() (runs once) and loop() (repeats forever).",
    points: [
      "14 digital pins (D0–D13): 6 support PWM dimming (~3, 5, 6, 9, 10, 11). Pin 13 connects to the built-in orange L LED.",
      "6 analog input pins (A0–A5) measure 0–5V as numbers from 0 to 1023 (10-bit ADC).",
      "setup() configures pins and starts Serial; loop() continuously checks inputs and updates outputs.",
      "digitalWrite(pin, HIGH) outputs 5V; LOW outputs 0V.",
    ],
    syntax: `void setup() {
  pinMode(LED_BUILTIN, OUTPUT);
}
void loop() {
  digitalWrite(LED_BUILTIN, HIGH);
  delay(500);
  digitalWrite(LED_BUILTIN, LOW);
  delay(500);
}`,
    watchOut: [
      "Never draw more than ~20 mA recommended (40 mA absolute max) from a single Uno pin.",
      "Pins D0 (RX) and D1 (TX) are used by USB Serial—leave them free when using Serial Monitor.",
    ],
    sources: [
      ARD("Uno R3 Hardware", "hardware/uno-rev3/"),
      ARD("setup()", "programming/language-reference/structure/sketch/setup/"),
      AVR("Uno R3 MCU"),
    ],
  },
  // 1: Digital I/O & Serial
  {
    summary:
      "Digital pins read or send simple ON/OFF (5V / 0V) signals, while Serial lets your Arduino print live messages to your computer over USB.",
    points: [
      "Always place a resistor (220 Ω–330 Ω) in series with an external LED so it doesn't burn out.",
      "INPUT_PULLUP turns on a tiny internal resistor so a button reads HIGH normally and LOW when pressed to GND.",
      "Serial.begin(9600) opens communication; Serial.println() prints text plus a newline.",
      "digitalRead(pin) returns HIGH or LOW.",
    ],
    syntax: `pinMode(2, INPUT_PULLUP);
if (digitalRead(2) == LOW) {
  Serial.println("Button pressed!");
}`,
    watchOut: [
      "A bare button with plain INPUT floats randomly—use INPUT_PULLUP or an external pull-down resistor.",
      "Match Serial Monitor baud rate (9600) to Serial.begin(9600).",
    ],
    sources: [
      ARD("pinMode()", "programming/language-reference/functions/digital-io/pinmode/"),
      ARD("Serial", "programming/language-reference/functions/communication/serial/"),
      WOK("Pushbutton", "wokwi-pushbutton"),
    ],
  },
  // 2: PWM & analog signals
  {
    summary:
      "analogRead() measures real voltages (0–1023) on A0–A5, and analogWrite() fakes smooth dimming/speed (0–255) using fast PWM pulses.",
    points: [
      "PWM (Pulse Width Modulation) switches a pin ON/OFF very rapidly; wider ON pulses look brighter.",
      "Only pins marked ~ (3, 5, 6, 9, 10, 11) support hardware analogWrite() on Uno R3.",
      "analogRead(A0) gives 0 at 0V and 1023 at 5V.",
      "Use map(val, 0, 1023, 0, 255) to convert a knob reading straight to LED brightness.",
    ],
    syntax: `int raw = analogRead(A0);           // 0..1023
int bright = map(raw, 0, 1023, 0, 255);
analogWrite(9, bright);`,
    watchOut: [
      "Don't pass 0–1023 directly into analogWrite()—it wraps around because PWM expects 0–255.",
      "Using analogWrite() on non-PWM pins only turns them fully ON or OFF.",
    ],
    sources: [
      ARD("analogWrite()", "programming/language-reference/functions/analog-io/analogwrite/"),
      ARD("analogRead()", "programming/language-reference/functions/analog-io/analogread/"),
      WOK("Potentiometer", "wokwi-potentiometer"),
    ],
  },
  // 3: Logic & interactive input
  {
    summary:
      "Combine if/else, button edge detection (debouncing), and Serial.read() to turn raw inputs into reliable multi-step interactions.",
    points: [
      "Mechanical buttons bounce ON/OFF rapidly for a few milliseconds—track previous state and wait ~20–50 ms.",
      "A toggle flips state only when the button *changes* from unpressed to pressed (edge detection).",
      "Always check Serial.available() > 0 before calling Serial.read().",
      "Use clear named states like RED, YELLOW, GREEN for traffic-light style logic.",
    ],
    syntax: `if (Serial.available() > 0) {
  char cmd = Serial.read();
  if (cmd == '1') digitalWrite(13, HIGH);
  if (cmd == '0') digitalWrite(13, LOW);
}`,
    watchOut: [
      "Remember newline characters ('\\n') sent by Serial Monitor—ignore them in command switches.",
      "Checking button == LOW without tracking lastState toggles dozens of times per press.",
    ],
    sources: [
      ARD("Debounce Tutorial", "built-in-examples/digital/Debounce/"),
      ARD("Serial.available()", "programming/language-reference/functions/communication/serial/available/"),
      ARD("if...else", "programming/language-reference/structure/control-structure/if/"),
    ],
  },
  // 4: Sound & RGB light
  {
    summary:
      "tone() plays musical frequencies on a piezo buzzer, and an RGB LED mixes red, green, and blue PWM brightness to create any color.",
    points: [
      "tone(pin, frequencyHz, durationMs) generates a square wave to make pitches (e.g., 440 Hz = note A4).",
      "Call noTone(pin) to silence a continuous note.",
      "An RGB LED combines 3 tiny LEDs (R, G, B) inside one package—each channel needs its own PWM pin and resistor.",
      "Common-cathode LEDs use 255 for full bright; common-anode LEDs invert values (255 - brightness).",
    ],
    syntax: `tone(8, 440, 250); // Play A4 for 250 ms
analogWrite(9, 255); // Red
analogWrite(10, 80); // Green
analogWrite(11, 0);  // Blue`,
    watchOut: [
      "tone() uses Timer2 on Uno, which temporarily disables PWM on pins 3 and 11.",
      "Never forget series resistors on each RGB color leg.",
    ],
    sources: [
      ARD("tone()", "programming/language-reference/functions/advanced-io/tone/"),
      WOK("Piezo Buzzer", "wokwi-buzzer"),
      WOK("RGB LED", "wokwi-rgb-led"),
    ],
  },
  // 5: Motion & display
  {
    summary:
      "Servo motors rotate precisely between 0° and 180°, and a 16×2 I2C LCD prints text using only 2 data wires (A4 SDA & A5 SCL).",
    points: [
      "#include <Servo.h> lets you write angles directly with myServo.write(90).",
      "On Uno R3, I2C uses fixed pins: A4 (SDA = data) and A5 (SCL = clock).",
      "Common I2C LCD addresses are 0x27 or 0x3F.",
      "setCursor(col, row) counts from 0: top-left is (0, 0), second row starts at (0, 1).",
    ],
    syntax: `myServo.write(90);
lcd.setCursor(0, 0);
lcd.print("Angle: 90 deg");`,
    watchOut: [
      "Avoid calling lcd.clear() every loop—it causes visible flicker; overwrite padded text instead.",
      "Real servos draw heavy current; power large servos from an external 5V supply sharing GND with Uno.",
    ],
    sources: [
      ARD("Servo Library", "libraries/servo/"),
      WOK("LCD1602 I2C", "wokwi-lcd1602"),
      WOK("Servo Motor", "wokwi-servo"),
    ],
  },
  // 6: Real-world sensors
  {
    summary:
      "Ultrasonic (HC-SR04) measures distance using sound echo time; DHT22 reads room temperature and humidity digitally.",
    points: [
      "HC-SR04 sends a 10 µs TRIG pulse, listens for the ECHO pulse with pulseIn(), and converts time to cm (time × 0.0343 / 2).",
      "Sound travels at ~343 m/s (0.0343 cm/µs), divided by 2 because the pulse travels out and back.",
      "DHT22 needs a ~2 second pause between readings—never poll it hundreds of times per second.",
      "Always check isnan(temp) to catch occasional bad sensor reads cleanly.",
    ],
    syntax: `long us = pulseIn(ECHO, HIGH, 30000);
float cm = us * 0.0343f / 2.0f;`,
    watchOut: [
      "Always give pulseIn() a timeout (like 30000 µs) so the board never hangs waiting for a lost echo.",
      "DHT sensors can return NaN briefly on startup or loose wiring.",
    ],
    sources: [
      ARD("pulseIn()", "programming/language-reference/functions/advanced-io/pulsein/"),
      WOK("HC-SR04", "wokwi-hc-sr04"),
      WOK("DHT22", "wokwi-dht22"),
    ],
  },
  // 7: Functions & arrays
  {
    summary:
      "Store pin numbers in arrays to animate LEDs cleanly with loops, and replace blocking delay() with millis() so tasks stay responsive.",
    points: [
      "int pins[] = {4, 5, 6, 7}; lets a single for loop configure or animate all LEDs.",
      "millis() returns how many milliseconds passed since power-on (as unsigned long).",
      "Always check (millis() - lastTime >= interval) — subtraction handles the ~49.7-day rollover safely.",
      "Non-blocking millis() lets buttons respond immediately even while LEDs blink.",
    ],
    syntax: `unsigned long now = millis();
if (now - lastTick >= 500) {
  lastTick = now;
  ledOn = !ledOn;
  digitalWrite(13, ledOn);
}`,
    watchOut: [
      "Always use unsigned long (not int) to store millis() timestamps—int overflows after 32.7 seconds!",
      "Avoid writing millis() >= nextTime; subtraction avoids overflow bugs.",
    ],
    sources: [
      ARD("Blink Without Delay", "built-in-examples/digital/BlinkWithoutDelay/"),
      ARD("millis()", "programming/language-reference/functions/time/millis/"),
      ARD("Arrays", "programming/language-reference/variables/data-types/array/"),
    ],
  },
  // 8: Timing & interrupts
  {
    summary:
      "State machines organize complex behavior into clear modes, and hardware interrupts react instantly to pin changes on D2 and D3.",
    points: [
      "On Arduino Uno R3, only pins D2 and D3 support attachInterrupt() directly.",
      "Always wrap pin numbers with digitalPinToInterrupt(pin).",
      "Any variable changed inside an ISR (interrupt function) and read in loop() must be marked volatile.",
      "Keep ISRs tiny: set a flag, then do Serial prints or LCD updates safely inside loop().",
    ],
    syntax: `volatile bool triggered = false;
void onPress() { triggered = true; }

attachInterrupt(digitalPinToInterrupt(2), onPress, FALLING);`,
    watchOut: [
      "Never call delay() or long Serial.println() inside an ISR—it can freeze the microcontroller.",
      "Forgetting volatile lets the compiler cache a stale copy of the flag inside loop().",
    ],
    sources: [
      ARD("attachInterrupt()", "programming/language-reference/functions/external-interrupts/attachinterrupt/"),
      ARD("volatile", "programming/language-reference/variables/variable-scope-qualifiers/volatile/"),
      AVR("External Interrupts"),
    ],
  },
  // 9: Memory & low-level bits
  {
    summary:
      "EEPROM keeps small settings alive even when power is unplugged, and bit operators let you pack flags or read hardware registers cleanly.",
    points: [
      "ATmega328P provides 1 KB (1024 bytes) of EEPROM, rated for ~100,000 write cycles per cell.",
      "Prefer EEPROM.update(addr, val) over write()—it skips writing if the byte hasn't changed, saving wear.",
      "SRAM on Uno R3 is only 2 KB—avoid huge String concatenations in tight loops.",
      "Bitwise masks (&, |, <<, >>) control individual bits without disturbing neighbors.",
    ],
    syntax: `#include <EEPROM.h>
EEPROM.update(0, brightness);
byte saved = EEPROM.read(0);`,
    watchOut: [
      "Never call EEPROM.write() inside an unthrottled loop()—you can wear out a cell in seconds!",
      "Unplugging power clears RAM variables, but keeps EEPROM values intact.",
    ],
    sources: [
      ARD("EEPROM Library", "libraries/eeprom/"),
      ARD("Memory Overview", "learn/programming/memory-guide/"),
      AVR("1 KB EEPROM & 2 KB SRAM"),
    ],
  },
  // 10: Smart station projects
  {
    summary:
      "Multi-part stations link sensors (input) → threshold logic (brain) → buzzer, LED, and LCD outputs (feedback) on one clean timing loop.",
    points: [
      "Separate each job into clear functions: readSensor(), decideAlert(), updateDisplay().",
      "Use hysteresis (slightly different ON/OFF thresholds) so alerts don't chatter at the boundary.",
      "Keep refresh rates comfortable (e.g. 200–500 ms for displays, ~2 s for DHT22).",
      "Log structured readings to Serial so you can calibrate thresholds easily.",
    ],
    syntax: `int cm = readDistance();
if (cm < 15) setAlert("DANGER", true);
else if (cm < 40) setAlert("CAUTION", false);
else setAlert("CLEAR", false);`,
    watchOut: [
      "Test each sensor and actuator individually before wiring the full station together.",
      "Double-check shared GND across all modules.",
    ],
    sources: [
      ARD("Built-in Examples", "built-in-examples/"),
      WOK("HC-SR04", "wokwi-hc-sr04"),
      WOK("LCD1602 I2C", "wokwi-lcd1602"),
    ],
  },
  // 11: Capstone dashboard
  {
    summary:
      "The capstone dashboard unites button, potentiometer, servo, RGB LED, LCD, and Serial commands using non-blocking scheduling and clean state.",
    points: [
      "Combine analog input (A0), digital button (INPUT_PULLUP), PWM RGB LED, servo angle, and I2C LCD.",
      "Keep every subsystem updated by millis() timers so nothing stalls the UI or Serial parser.",
      "Handle mode switching cleanly (e.g. manual knob vs auto sweep vs Serial command).",
      "Validate Serial commands and clamp angles to 0–180° before driving the servo.",
    ],
    syntax: `angle = constrain(angle, 0, 180);
myServo.write(angle);
// Update LCD & RGB LED on a gentle millis() timer`,
    watchOut: [
      "Confirm no two parts accidentally share the same digital pin (remember I2C uses A4 & A5).",
      "Check power budget when driving a servo, LCD backlight, and RGB LED simultaneously.",
    ],
    sources: [
      ARD("Language Reference", "programming/language-reference/"),
      WOK("Arduino Uno R3", "wokwi-arduino-uno"),
      AVR("ATmega328P Architecture"),
    ],
  },
];
