import { osModuleNotes as os } from "../courses/os/module-notes.js";
import { noteExamples } from "./note-examples.js";
import { seatCount } from "../courses/c/input.js";
import { guides } from "../simulators/hardware/component-guides.js";

function withExamples(track, notes) {
  return notes.map((note, index) => ({
    ...note,
    example: noteExamples[track][index],
  }));
}

export const osModuleNotes = withExamples("os", os);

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
const AVR = (label) => [
  "Microchip · ATmega328P Datasheet (" + label + ")",
  "https://www.microchip.com/en-us/product/ATmega328P",
];

export const cModuleNotes = withExamples("c", [
  // 0: Your first program
  {
    summary:
      "In a hosted program like this one, your code begins in main. Include stdio.h when using its input and output functions. Embedded startup code may follow a different contract.",
    points: [
      "The compiler turns human-readable .c code into machine instructions your CPU can run.",
      "#include <stdio.h> unlocks input/output tools like printf() and scanf().",
      "A semicolon ends an expression statement such as a function call. Braces group statements into a block.",
      "Returning zero reports success to the host. Check important operations before choosing the status.",
    ],
    syntax: `#include <stdio.h>

int main(void) {
  if (puts("Hello, world!") == EOF) return 1;
  if (fflush(stdout) == EOF) return 1;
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
      "printf expects an int for %d, a long for %ld and a double for %f. For scanf, %f needs a float pointer and %lf needs a double pointer.",
      "Check input before using it. strtol converts a decimal prefix and leaves an end pointer. Reject leftover characters and check errno for ERANGE.",
      "Use a value only after initialization. Reading an uninitialized automatic int can have undefined behavior.",
    ],
    syntax: seatCount,
    watchOut: [
      "A successful conversion can still leave trailing text. Test a blank line, 3x and an oversized number.",
      "Mismatching a variadic argument and its format specifier can cause undefined behavior.",
    ],
    sources: [
      CPP("strtol", "string/byte/strtol"),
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
      "Check zero before integer division. Undefined behavior has no guaranteed symptom.",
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
      "An automatic local object expires when its block ends. Returning its address does not extend its lifetime.",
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
      "Use sizeof arr / sizeof arr[0] where arr still has an array type. An array parameter adjusts to a pointer. Pass its length separately.",
      "Include <string.h> for strlen, strcmp, and strncpy/memcpy helpers.",
    ],
    syntax: `int nums[3] = {10, 20, 30};
char name[] = "Codnivo"; // 8 bytes including '\\0'`,
    watchOut: [
      "Out-of-bounds access has undefined behavior. It may appear to work. Test the last valid index and reject the next one.",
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
      "Read a complete record, validate the conversion and check the application’s range before changing state.",
    points: [
      "A scanf return count does not prove the whole token matched. Numeric conversion outside the destination range can have undefined behavior.",
      "fgets limits the read. Check its result, then verify that the buffer contains the expected newline before parsing this line-based format.",
      "Clear errno before strtol and test ERANGE immediately afterwards. Reject a missing number, trailing text and values outside policy.",
    ],
    syntax: seatCount,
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
      "Convert a plain char to unsigned char before classification. Keep an int returned by getchar intact until you have tested it for EOF.",
      "Process streams one character at a time using int ch = getchar(); until ch == EOF.",
      "At EOF, check ferror(stdin) to distinguish an input error from normal exhaustion.",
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
    tool: "bytes",
    practice: {
      title: "Change one bit without losing the others",
      question: "An 8-bit status byte starts at 0xA4. Set bit 1 and then clear bit 2. What value follows each step? Count from bit 0 on the right.",
      answer: "0xA4 is 1010 0100. OR with 0000 0010 gives 0xA6. Clearing bit 2 gives 1010 0010, or 0xA2. A direct assignment of 2 would discard the upper flags.",
      code: "unsigned status = 0xA4u;\nstatus |= 1u << 1;\nstatus &= ~(1u << 2);",
    },
    summary:
      "Integer widths depend on the implementation. Exact-width typedefs such as uint8_t are optional. Use limits.h for bounds and sizeof for the storage required on your target.",
    points: [
      "Use size_t for array lengths and byte counts, and <stdint.h> when exact bit width matters.",
      "Floating-point numbers (float/double) are approximations—compare them with a tiny tolerance, not ==.",
      "Bitwise operators: & (AND), | (OR), ^ (XOR), ~ (NOT), << (shift left), >> (shift right).",
      "Unsigned integers wrap cleanly modulo 2^N; signed integer overflow is undefined behavior.",
    ],
    syntax: `#include <stdint.h>
uint8_t flags = 0x04;
flags |= (1u << 0);   // set bit 0
flags &= ~(1u << 2);  // clear bit 2`,
    watchOut: [
      "Do not confuse logical && / || with bitwise & / |.",
      "For approximate results, choose tolerances from the problem’s scale and acceptable error. No single epsilon fits every calculation.",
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
      "A pointer to const prevents modification through that pointer. It does not make a mutable object immutable through other aliases.",
      "Compile with warnings turned on: gcc -std=c17 -Wall -Wextra -Wpedantic.",
    ],
    syntax: `#ifndef MATH_UTIL_H
#define MATH_UTIL_H
int square(int n);
#endif`,
    watchOut: [
      "Keep a single external definition in a source file. Small static inline definitions in a guarded header have internal linkage.",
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
      "Check both the write and fclose. Buffered output can fail at close. Never reuse a closed stream.",
    ],
    syntax: `FILE *fp = fopen("data.txt", "w");
if (!fp) return 1;
int written = fprintf(fp, "Hello file!\\n");
int closed = fclose(fp);
if (written < 0 || closed != 0) return 1;`,
    watchOut: [
      "Dereferencing a null pointer has undefined behavior. A crash is only one possible result.",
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
    practice: {
      title: "Follow a pointer through a sample buffer",
      question: "What does the function return? If the buffer only held two readings, which access would be invalid?",
      answer: "The pointer starts at 12. Incrementing it advances by one element to 18. The offset of 1 then selects 35. In a two-element buffer this would dereference the one-past pointer. Pass a length and check it before reading.",
      code: "int sample(void) {\n  int data[] = {12, 18, 35};\n  int *p = data;\n  ++p;\n  return p[1];\n}",
    },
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
      "Keep pointer arithmetic within one array or at its one-past position. Never dereference the one-past pointer.",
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
    practice: {
      title: "Decode a sensor packet",
      question: "A three-byte packet contains a one-byte ID followed by a 16-bit reading, most significant byte first. The bytes are 07 12 34 in hex. What should the receiver show?",
      answer: "ID 7 and reading 4660. The high byte contributes 18 × 256 and the low byte adds 52. A C struct can have padding, and its integer byte order depends on the target. Decode the bytes explicitly.",
      code: "unsigned char packet[] = {7, 0x12, 0x34};\nunsigned value = ((unsigned)packet[1] << 8) | packet[2];",
    },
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
      "Dynamic storage lives until released or successfully reallocated. Choose an owner, check the size calculation and release the allocation exactly once.",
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
      "Freeing the same allocation twice or accessing it after free has undefined behavior.",
      "Clearing one pointer does not invalidate other copies automatically. End all borrows before freeing storage.",
    ],
    sources: [
      CPP("Dynamic memory", "memory"),
      CPP("Date and time", "chrono"),
      BEEJ("Manual Memory Allocation", "manual-memory-allocation"),
    ],
  },
  // 16: Linked records
  {
    practice: {
      title: "Debug a queue that loses a button press",
      question: "Run this C17 model in the C sandbox. It uses a fixed array instead of allocating a node on each press. Head is the next write, tail the next read. Start at (0,0). Enqueue 7, 8, 9 and 10 without reading. Which event is dropped? Why is the usable capacity three?",
      answer: "After three writes the indices are (3,0). Advancing head would make it equal to tail, the empty state. The fourth write returns false. Reading 7 frees one slot. Retrying 10 wraps head to 0 and preserves 8, 9, 10. Change the producer to count failed writes. On a real target, keep the interrupt short and protect shared indices with target-appropriate atomics or a critical section. Volatile alone cannot synchronize the two contexts.",
      code: "#include <assert.h>\n#include <stdio.h>\nenum { N = 4 };\nstatic unsigned q[N], head, tail;\nstatic int push(unsigned x) {\n    unsigned next = (head + 1) % N;\n    if (next == tail) return 0;\n    q[head] = x;\n    head = next;\n    return 1;\n}\nstatic int pop(void) {\n    if (tail == head) return -1;\n    int x = (int)q[tail];\n    tail = (tail + 1) % N;\n    return x;\n}\nint main(void) {\n    assert(pop() == -1);\n    for (unsigned x = 7; x <= 10; x++)\n        if (!push(x)) printf(\"Dropped %u\\n\", x);\n    int first = pop();\n    assert(first == 7);\n    int ok = push(10);\n    assert(ok && head == 0);\n    for (int i = 8; i <= 10; i++) {\n        int x = pop();\n        assert(x == i);\n        printf(\"Read %d\\n\", x);\n    }\n    assert(pop() == -1);\n}",
    },
    summary:
      "A linked list connects nodes with pointers. With the head available, inserting a prepared node at the front takes constant time. Nodes may have automatic, static or allocated storage.",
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
]);

export const arduinoModuleNotes = withExamples("arduino", [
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
    practice: {
      title: "Read an active-low button",
      question: "In Build circuit, add a button on D2. With the input pull-up enabled and the button wired to ground, predict the readings for released, pressed, released.",
      answer: "Expect 1, 0, 1. The pull-up holds an open input high. Closing the switch connects it to ground. Test for LOW when you want a press to turn on an LED.",
      code: "void setup() {\n  pinMode(2, INPUT_PULLUP);\n  Serial.begin(9600);\n}\nvoid loop() {\n  Serial.println(digitalRead(2));\n  delay(100);\n}",
    },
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
      guides["pushbutton"],
    ],
  },
  // 2: PWM & analog signals
  {
    tool: "divider",
    practice: {
      title: "Compare a dial with a PWM output",
      question: "A dial on A0 reads 512 out of 1023. Predict the PWM value on D9 and the approximate fraction of each cycle spent high.",
      answer: "Integer division gives 128 out of 255, about half the cycle. The output switches between logic levels. A constant reading on a slow display can hide those transitions.",
      code: "int duty = analogRead(A0) / 4;\nanalogWrite(9, duty);",
    },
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
      guides["potentiometer"],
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
      guides["buzzer"],
      guides["rgb-led"],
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
      guides["lcd1602"],
      guides["servo"],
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
    syntax: `unsigned long us = pulseIn(ECHO, HIGH, 30000);
if (us == 0) { Serial.println("No echo"); return; }
float cm = us * 0.0343f / 2.0f;`,
    watchOut: [
      "Always give pulseIn() a timeout (like 30000 µs) so the board never hangs waiting for a lost echo.",
      "DHT sensors can return NaN briefly on startup or loose wiring.",
    ],
    sources: [
      ARD("pulseIn()", "programming/language-reference/functions/advanced-io/pulsein/"),
      guides["hc-sr04"],
      guides["dht22"],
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
      guides["hc-sr04"],
      guides["lcd1602"],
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
      guides["arduino-uno"],
      AVR("ATmega328P Architecture"),
    ],
  },
  // 12: I²C OLED, BME280 & automation
  {
    summary:
      "Share one two-wire I²C bus (A4 SDA, A5 SCL) between SSD1306 OLED (0x3C) and BME280 (0x76), and automate loads with LDR light sensing, PIR motion, and relays.",
    points: [
      "Multiple I²C peripherals share SDA/SCL safely as long as their 7-bit addresses differ.",
      "Always call oled.display() to flush pixel updates from RAM to the SSD1306 panel.",
      "Pair low-current LDR/PIR readings with an isolated relay module for external lamps or fans.",
    ],
    syntax: `Wire.begin();
oled.begin();
bme.begin(0x76);`,
    watchOut: [
      "Add pull-up resistors (usually built into breakout boards) on I²C SDA/SCL lines.",
      "Use the simulated relay with a virtual load in this lab. Keep mains electricity out of breadboard projects.",
    ],
    sources: [
      ARD("Wire Library", "learn/communication/wire/"),
      guides["arduino-uno"],
    ],
  },
  // 13: SPI TFT LCD, NeoPixels & MAX7219
  {
    summary:
      "Drive high-speed color ILI9341 TFT LCDs and MAX7219 8×8 LED matrices over hardware SPI (D10–D13), plus addressable WS2812B NeoPixel strips on one signal pin.",
    points: [
      "SPI uses MOSI (D11), MISO (D12), SCK (D13), and an active-LOW Chip Select (CS) per device.",
      "ILI9341 adds DC (data vs command) and RST pins for fast 16-bit RGB565 graphics.",
      "WS2812B NeoPixels daisy-chain RGB color data over a single pin via strip.show().",
    ],
    syntax: `digitalWrite(CS, LOW);
SPI.transfer(row + 1);
SPI.transfer(mask);
digitalWrite(CS, HIGH);`,
    watchOut: [
      "Only pull one SPI device's CS pin LOW at a time on a shared bus.",
      "Use an external 5V supply with common GND for long NeoPixel strips.",
    ],
    sources: [
      ARD("SPI Library", "programming/language-reference/functions/communication/spi/"),
      AVR("ATmega328P Architecture"),
    ],
  },
]);

const ESP_DOC = (label, path = "") => [
  "Espressif Docs · " + label,
  "https://docs.espressif.com/projects/arduino-esp32/en/latest/" + path,
];

export const esp32ModuleNotes = withExamples("esp32", [
  // 0: ESP32 essentials
  {
    summary:
      "ESP32 DevKit V1 is a 3.3V dual-core microcontroller (240 MHz) with built-in Wi-Fi, Bluetooth LE, 520 KB SRAM, and 4 MB Flash.",
    points: [
      "Strictly 3.3V logic on GPIO pins — never feed 5V straight into an ESP32 input.",
      "Serial Monitor typically runs at 115200 baud instead of Arduino Uno's 9600.",
      "Most DevKit V1 boards wire the onboard blue status LED to GPIO 2.",
      "Use ESP.getChipModel(), ESP.getCpuFreqMHz(), and ESP.getFreeHeap() to inspect the chip.",
    ],
    syntax: `Serial.begin(115200);
Serial.println(ESP.getChipModel());
Serial.println(ESP.getFreeHeap());`,
    watchOut: [
      "Powering a GPIO input with 5V can permanently damage the ESP32 chip.",
      "Mismatched Serial Monitor baud rate (9600 vs 115200) prints unreadable symbols.",
    ],
    sources: [
      ESP_DOC("ESP32 API", "api/esp.html"),
      guides["esp32-devkit-c-v4"],
    ],
  },
  // 1: GPIO & safe pins
  {
    summary:
      "ESP32 exposes many GPIO pins, but some are input-only or used for boot strapping — choose safe general-purpose pins for LEDs and buttons.",
    points: [
      "Safe general-purpose pins: GPIO 16, 17, 18, 19, 21, 22, 23, 25, 26, 27, 32, and 33.",
      "GPIOs 34, 35, 36, and 39 are strictly input-only and have no internal pull-up resistors.",
      "Use INPUT_PULLUP on buttons wired to GND so they read HIGH normally and LOW when pressed.",
      "Always place a 220–330 Ω resistor in series with external LEDs.",
    ],
    syntax: `pinMode(15, INPUT_PULLUP);
pinMode(26, OUTPUT);
digitalWrite(26, digitalRead(15) == LOW ? HIGH : LOW);`,
    watchOut: [
      "Trying to drive an LED from GPIO 34–39 will never work (input-only).",
      "Avoid pulling boot strapping pins (GPIO 0, 2, 12) wrong at startup or flashing may fail.",
    ],
    sources: [
      ESP_DOC("GPIO API", "api/gpio.html"),
      guides["pushbutton"],
    ],
  },
  // 2: 12-bit ADC & LEDC PWM
  {
    practice: {
      title: "Catch a scaling error",
      question: "A GPIO34 reading of 2048 should put a 12-bit gauge near halfway. Why does a gauge that divides by 1023 immediately hit its limit?",
      answer: "A 12-bit reading has 4096 possible codes from 0 to 4095. Using 1023 treats a quarter-scale input as full scale. Test the display at 0, 2048 and 4095. Expect roughly 0%, 50% and 100%.",
      code: "int percent = analogRead(34) * 100 / 4095;",
    },
    summary:
      "ESP32 reads analog voltages at 12-bit precision (0–4095 across 0–3.3V) and generates smooth hardware PWM using the LEDC peripheral.",
    points: [
      "analogRead() returns 0–4095 on ESP32 (4× finer than Arduino Uno's 0–1023).",
      "Use ADC1 pins (GPIO 32–39) whenever Wi-Fi is active; ADC2 conflicts with the Wi-Fi radio.",
      "Modern Arduino-ESP32 v3 sets up PWM with ledcAttach(pin, freqHz, resolutionBits) and ledcWrite(pin, duty).",
      "8-bit LEDC resolution takes duty values from 0 (off) to 255 (full).",
    ],
    syntax: `analogReadResolution(12);
int raw = analogRead(34);     // 0..4095
ledcAttach(25, 5000, 8);
ledcWrite(25, map(raw, 0, 4095, 0, 255));`,
    watchOut: [
      "Avoid ADC2 pins for analog sensors while Wi-Fi is running.",
      "Do not pass 0–4095 directly to an 8-bit ledcWrite() — map it to 0–255 first.",
    ],
    sources: [
      ESP_DOC("ADC API", "api/adc.html"),
      ESP_DOC("LEDC PWM API", "api/ledc.html"),
    ],
  },
  // 3: Touch sensor & RGB
  {
    summary:
      "Classic ESP32 includes 10 built-in capacitive touch pins (T0–T9), and three LEDC PWM pins easily mix any RGB color.",
    points: [
      "touchRead(pin) measures pin capacitance — untouched reads ~65–80 and drops sharply below ~35 when touched.",
      "Common touch pins include T0 (GPIO 4), T3 (GPIO 15), T4 (GPIO 13), T7 (GPIO 27), T8 (GPIO 33), T9 (GPIO 32).",
      "Drive R, G, and B channels independently with ledcWrite() to blend custom status colors.",
      "Use RGB states (e.g., green OK, cyan connecting, red alert) to give clear visual feedback.",
    ],
    syntax: `if (touchRead(4) < 35) {
  ledcWrite(25, 0); ledcWrite(26, 220); ledcWrite(27, 255);
}`,
    watchOut: [
      "Calibrate your touch threshold because wire length and environment affect the baseline.",
      "Use separate series resistors on the R, G, and B legs of your LED.",
    ],
    sources: [
      ESP_DOC("Touch Sensor API", "api/touch.html"),
      guides["rgb-led"],
    ],
  },
  // 4: I2C LCD & sound
  {
    summary:
      "ESP32's default I2C pins are GPIO 21 (SDA) and GPIO 22 (SCL) — different from Uno's A4/A5 — making LCD1602 displays quick to wire.",
    points: [
      "Connect I2C LCD SDA → GPIO 21 and SCL → GPIO 22 (most backpacks use address 0x27 or 0x3F).",
      "setCursor(col, row) is zero-indexed: top-left corner is (0, 0).",
      "Overwrite padded text instead of calling lcd.clear() every loop to avoid flicker.",
      "Use tone(pin, freqHz, durationMs) for crisp audible alerts and boot chimes.",
    ],
    syntax: `LiquidCrystal_I2C lcd(0x27, 16, 2);
lcd.init(); lcd.backlight();
lcd.setCursor(0, 0);
lcd.print("ESP32 Online    ");`,
    watchOut: [
      "Remember ESP32 uses GPIO 21/22 for I2C, NOT A4/A5 like Arduino Uno.",
      "If using a 5V LCD module on real hardware, add a bidirectional logic-level shifter for SDA/SCL.",
    ],
    sources: [
      guides["lcd1602"],
      guides["buzzer"],
    ],
  },
  // 5: Sensors & servo
  {
    summary:
      "Pair DHT22 climate sensors, HC-SR04 ultrasonic ranging, and servo motors with JSON formatting to prepare real IoT telemetry.",
    points: [
      "Always check isnan(t) || isnan(h) before trusting a DHT22 reading.",
      "HC-SR04 distance in cm = (pulseIn(ECHO, HIGH, 30000) * 0.0343) / 2.",
      "Map ESP32's 12-bit dial (0–4095) into servo angles (0–180°) with map().",
      "Format sensor readings as JSON (e.g., {\"temp\":25,\"hum\":58}) for web dashboards and MQTT.",
    ],
    syntax: `unsigned long us = pulseIn(ECHO, HIGH, 30000);
if (us == 0) { Serial.println("No echo"); return; }
int cm = us * 0.0343 / 2;
int angle = map(analogRead(34), 0, 4095, 0, 180);`,
    watchOut: [
      "Always step down a real 5V HC-SR04 ECHO pin to 3.3V using a two-resistor voltage divider.",
      "Give servos their own stable 5V supply sharing GND with the ESP32 on physical builds.",
    ],
    sources: [
      guides["dht22"],
      guides["hc-sr04"],
      guides["servo"],
    ],
  },
  // 6: Timing & interrupts
  {
    summary:
      "Non-blocking millis() keeps Wi-Fi and buttons snappy, and ESP32 supports hardware interrupts on nearly every input GPIO.",
    points: [
      "Always compare (millis() - lastTick >= interval) using unsigned long timestamps.",
      "Unlike Uno (D2 & D3 only), ESP32 allows attachInterrupt() on almost all GPIOs.",
      "Mark variables shared between an ISR and loop() as volatile.",
      "Keep ISRs minimal — increment a flag/counter and handle Serial or display updates in loop().",
    ],
    syntax: `volatile int hits = 0;
void onEdge() { hits++; }
attachInterrupt(digitalPinToInterrupt(15), onEdge, FALLING);`,
    watchOut: [
      "Never use delay() or heavy Serial prints inside an interrupt handler (ISR).",
      "Long blocking delays starve buttons and Wi-Fi keep-alive tasks.",
    ],
    sources: [
      ESP_DOC("GPIO Interrupts", "api/gpio.html"),
      ARD("Blink Without Delay", "built-in-examples/digital/BlinkWithoutDelay/"),
    ],
  },
  // 7: Flash & deep sleep
  {
    summary:
      "Persist configuration in Flash-backed EEPROM with EEPROM.commit(), and stretch battery life dramatically using deep sleep.",
    points: [
      "Call EEPROM.begin(size) once in setup() and EEPROM.commit() after writing so Flash actually updates.",
      "On real modern projects, Espressif also recommends the Preferences (NVS) key-value library.",
      "esp_sleep_enable_timer_wakeup() takes microseconds (1 second = 1,000,000 µs).",
      "During deep sleep, ESP32 turns off the CPU and Wi-Fi radio until the wake timer triggers a fresh boot.",
    ],
    syntax: `EEPROM.begin(64);
EEPROM.write(0, boots);
EEPROM.commit();
esp_sleep_enable_timer_wakeup(5000000);
esp_deep_sleep_start();`,
    watchOut: [
      "Forgetting EEPROM.commit() on ESP32 silently loses every write on reboot.",
      "Do not write to Flash/EEPROM rapidly inside an unthrottled loop() to avoid flash wear.",
    ],
    sources: [
      ESP_DOC("EEPROM Library", "api/eeprom.html"),
      ESP_DOC("Deep Sleep", "api/deepsleep.html"),
    ],
  },
  // 8: Wi-Fi & networking
  {
    practice: {
      title: "Recover a disconnected monitor",
      question: "A temperature monitor retries a failed connection inside a blocking loop. What happens to the local alarm while the network is down?",
      answer: "The application cannot sample the sensor inside that loop. Schedule sampling and retries independently using elapsed time. Try 250 ms for sampling and five seconds for reconnecting. Log sample timestamps during a simulated outage and verify the gaps remain near 250 ms.",
    },
    summary:
      "ESP32 connects to existing routers in Station (STA) mode or creates its own local configuration hotspot in SoftAP mode.",
    points: [
      "WIFI_STA connects to your router with WiFi.begin(ssid, password) until WiFi.status() == WL_CONNECTED.",
      "Read WiFi.localIP() for the assigned address and WiFi.RSSI() for signal strength (dBm).",
      "WIFI_AP starts a local hotspot with WiFi.softAP(name, pass), usually reachable at 192.168.4.1.",
      "Signal RSSI around -50 dBm is very strong; -80 dBm or lower is weak.",
    ],
    syntax: `WiFi.mode(WIFI_STA);
WiFi.begin("MyWiFi", "password");
// Local hotspot alternative:
WiFi.softAP("Codnivo-ESP32", "12345678");`,
    watchOut: [
      "Classic ESP32 supports 2.4 GHz Wi-Fi only (not 5 GHz networks).",
      "Never hardcode real Wi-Fi passwords in public repositories.",
    ],
    sources: [
      ESP_DOC("Wi-Fi API", "api/wifi.html"),
      guides["wifi"],
    ],
  },
  // 9: Capstone IoT dashboard
  {
    summary:
      "The Smart IoT Hub combines sensing (DHT22), user input (GPIO 15 button & GPIO 34 dial), local display (LCD + RGB), and Wi-Fi JSON telemetry.",
    points: [
      "Map ADC1 GPIO 34 (0–4095) into an adjustable temperature threshold limit.",
      "Switch operating modes cleanly using edge detection on the INPUT_PULLUP button.",
      "Reflect status simultaneously on the 16×2 I2C LCD (GPIO 21/22), RGB LED (25/26/27), and Serial JSON.",
      "Always check pin conflicts — keep I2C (21/22), ADC1 (34), and PWM LEDs on separate GPIOs.",
    ],
    syntax: `int limit = map(analogRead(34), 0, 4095, 18, 40);
if (temp >= limit) setRgb(255, 40, 40);`,
    watchOut: [
      "Verify every sensor shares a common GND with the ESP32.",
      "Keep 3.3V logic boundaries clear when mixing 5V LCD/ultrasonic parts on physical hardware.",
    ],
    sources: [
      ESP_DOC("ESP32 Arduino Core", ""),
      guides["esp32-devkit-c-v4"],
    ],
  },
  // 10: OLED, TFT LCD & NeoPixels
  {
    summary:
      "Use ESP32's native 3.3V I²C (GPIO 21/22) and VSPI (GPIO 23/18/5) buses to drive SSD1306 OLED, BME280, ILI9341 color TFT, WS2812B NeoPixels, and PIR relays.",
    points: [
      "GPIO 21 (SDA) and GPIO 22 (SCL) match 3.3V OLED and BME280 boards directly.",
      "VSPI defaults to MOSI=23, MISO=19, SCK=18, CS=5 with DC=16 and RST=17.",
      "Keep output loads like NeoPixels and relays on safe GPIOs (25, 26), never input-only 34–39.",
    ],
    syntax: `Adafruit_ILI9341 tft(5, 16, 17);
SPI.begin();
tft.begin();`,
    watchOut: [
      "Avoid strapping pins (GPIO 0, 2, 12, 15) when external hardware might hold them wrong at boot.",
    ],
    sources: [
      ESP_DOC("I2C API", "api/i2c.html"),
      ESP_DOC("SPI API", "api/spi.html"),
    ],
  },
  // 11: BLE, MQTT & FreeRTOS tasks
  {
    summary:
      "Publish compact BLE GATT environmental telemetry (0x181A), structured MQTT/HTTP JSON frames over Wi-Fi, and split workloads across Core 0 and Core 1 with FreeRTOS.",
    points: [
      "BLE peripherals advertise standard UUIDs (0x181A env, 0x2A6E temp, 0x2A6F humidity).",
      "MQTT topic trees like codnivo/esp32/telemetry keep packets tiny and dashboard-ready.",
      "ESP32 runs Wi-Fi/BLE stacks on Core 0 and Arduino setup()/loop() on Core 1 by default.",
    ],
    syntax: `// Core 1 runs loop(); use millis() or xTaskCreatePinnedToCore()
if (now - lastBeat >= 1000) { publishJson(); }`,
    watchOut: [
      "Protect shared variables between FreeRTOS cores with mutexes or queues.",
      "Never block Core 0 or disable the task watchdog with infinite busy loops.",
    ],
    sources: [
      ESP_DOC("BLE API", "api/ble.html"),
      ESP_DOC("Wi-Fi API", "api/wifi.html"),
    ],
  },
]);

const PICO_DOC = (label, path = "") => [
  "arduino-pico Docs · " + label,
  "https://arduino-pico.readthedocs.io/en/latest/" + path,
];
const RPI_DOC = (label, path = "microcontrollers/pico-series.html") => [
  "Raspberry Pi Docs · " + label,
  "https://www.raspberrypi.com/documentation/" + path,
];

export const picoModuleNotes = withExamples("pico", [
  // 0: Pico essentials
  {
    summary:
      "Raspberry Pi Pico runs the dual-core ARM Cortex-M0+ RP2040 chip (133 MHz) with 264 KB SRAM, 2 MB Flash, and 26 3.3V GPIO pins.",
    points: [
      "Use 3.3 V signals on the exposed GPIO pins GP0–GP22 and GP26–GP28.",
      "The standard non-W Pico wires its onboard green LED to GP25 (LED_BUILTIN).",
      "Inspect hardware anytime using rp2040.f_cpu() for the clock in Hz and rp2040.getFreeHeap() for free heap bytes.",
      "Hold the white BOOTSEL button while plugging in USB to upload firmware.",
    ],
    syntax: `Serial.begin(115200);
Serial.println(rp2040.f_cpu());
Serial.println(rp2040.getFreeHeap());`,
    watchOut: [
      "Keep 5 V off GPIO pins. Use a suitable voltage divider or level shifter.",
      "If you miss a startup message, open Serial Monitor and restart the sketch.",
    ],
    sources: [RPI_DOC("Pico Series"), guides["pi-pico"]],
  },
  // 1: GPIO & buttons
  {
    summary:
      "All 26 user Pico GPIOs handle 3.3V digital I/O, and INPUT_PULLUP lets you wire switches straight to GND with zero external resistors.",
    points: [
      "Place a 220–330 Ω resistor in series with external LEDs to stay within safe pin current.",
      "INPUT_PULLUP keeps an idle button HIGH and pulls it LOW when pressed.",
      "Detect the HIGH → LOW falling edge so a single click triggers once.",
      "Add a short ~30–40 ms delay to filter mechanical switch bounce.",
    ],
    syntax: `pinMode(16, INPUT_PULLUP);
pinMode(15, OUTPUT);
if (digitalRead(16) == LOW) digitalWrite(15, HIGH);`,
    watchOut: [
      "A bare button configured as plain INPUT floats randomly when unpressed.",
      "Avoid shorting GP pins directly to 3.3V or GND without a load or resistor.",
    ],
    sources: [
      PICO_DOC("Digital I/O", "digital.html"),
      guides["pushbutton"],
    ],
  },
  // 2: 12-bit ADC & temp
  {
    practice: {
      title: "Separate resolution from voltage",
      question: "Keep the dial on GP26 near its midpoint. Predict the change in the reading when you switch from 10 to 12 bits.",
      answer: "Expect about 512, then 2048. The number of possible codes grows from 1024 to 4096. The dial stayed still. Divide each reading by its own maximum code to compare fractions.",
      code: "analogReadResolution(10);\nSerial.println(analogRead(26));\nanalogReadResolution(12);\nSerial.println(analogRead(26));",
    },
    summary:
      "Pi Pico provides three external 12-bit ADC pins (GP26/A0, GP27/A1, GP28/A2) plus a built-in internal die thermometer on ADC4.",
    points: [
      "After analogReadResolution(12), analogRead(26) returns 0 (0V) through 4095 (3.3V).",
      "Convert raw reading to voltage with (raw / 4095.0) * 3.3.",
      "Call analogReadTemp() to read the RP2040 silicon temperature in °C with zero external parts.",
      "Ideal for dials, light dividers, thermistors, and battery monitors.",
    ],
    syntax: `analogReadResolution(12);
int raw = analogRead(26);
float chipC = analogReadTemp();`,
    watchOut: [
      "Do not confuse 3.3V (Pico) with 5V (Uno) when scaling voltage math.",
      "GP26–GP28 are the only user-exposed ADC pins on the board.",
    ],
    sources: [
      PICO_DOC("Analog I/O", "analog.html"),
      RPI_DOC("RP2040 Datasheet", "microcontrollers/rp2040.html"),
    ],
  },
  // 3: PWM & RGB mixing
  {
    summary:
      "Unlike Arduino Uno (only 6 PWM pins), RP2040 routes 8 hardware PWM slices to every single exposed GPIO pin!",
    points: [
      "Set PWM resolution with analogWriteRange(255) for crisp 8-bit dimming (0–255).",
      "Use analogWrite(pin, duty) on GP11, GP12, GP13 to mix custom RGB status colors.",
      "PWM switches pins rapidly so LEDs appear brighter or dimmer without changing voltage.",
      "Great for mood lighting, fan control, and status indicators.",
    ],
    syntax: `analogWriteRange(255);
analogWrite(15, 180); // ~70% brightness`,
    watchOut: [
      "If you change analogWriteRange(1023), remember 255 is only 25% brightness.",
      "Put a resistor on each R, G, and B leg of an RGB LED.",
    ],
    sources: [
      PICO_DOC("Analog PWM", "analog.html"),
      guides["rgb-led"],
    ],
  },
  // 4: I2C LCD & sound
  {
    summary:
      "Default I2C0 (Wire) on Raspberry Pi Pico uses GP4 (SDA) and GP5 (SCL), making 16×2 LCD screens and I2C sensors easy to attach.",
    points: [
      "Call Wire.setSDA(4); Wire.setSCL(5); before lcd.init() for crystal-clear pin assignment.",
      "Common LCD1602 I2C backpack address is 0x27 (or 0x3F).",
      "Overwrite padded strings instead of lcd.clear() inside loop() to stop flicker.",
      "tone(pin, freqHz, durationMs) plays crisp alert beeps on a passive piezo buzzer.",
    ],
    syntax: `Wire.setSDA(4); Wire.setSCL(5);
lcd.init(); lcd.backlight();
tone(18, 1000, 250);`,
    watchOut: [
      "Remember Pico I2C0 uses GP4/GP5 — not A4/A5 (Uno) or 21/22 (ESP32).",
      "Use a logic-level shifter if driving a 5V I2C device from Pico on real hardware.",
    ],
    sources: [
      PICO_DOC("Wire I2C", "wire.html"),
      guides["lcd1602"],
    ],
  },
  // 5: Sensors & servo
  {
    summary:
      "Read DHT22 digital climate telemetry, measure HC-SR04 echo distance, and map 12-bit dials straight to 0–180° servo motion.",
    points: [
      "Always check isnan(t) || isnan(h) before displaying DHT22 values.",
      "HC-SR04 distance (cm) = pulseIn(ECHO, HIGH, 30000) * 0.0343 / 2.",
      "Map Pico's 12-bit dial into degrees: map(analogRead(26), 0, 4095, 0, 180).",
      "Power servos from 5V/VBUS with shared GND on physical setups.",
    ],
    syntax: `unsigned long us = pulseIn(ECHO, HIGH, 30000);
if (us == 0) { Serial.println("No echo"); return; }
int cm = us * 0.0343 / 2;
int angle = map(analogRead(26), 0, 4095, 0, 180);`,
    watchOut: [
      "Use two equal 10 kΩ resistors to reduce the 5 V ECHO signal to about 2.5 V at GP6.",
      "Keep pulseIn() timeouts set so a missing echo never hangs loop().",
    ],
    sources: [
      guides["dht22"],
      guides["hc-sr04"],
      guides["servo"],
    ],
  },
  // 6: Timing & interrupts
  {
    summary:
      "millis() lets multiple timers run smoothly without delay(), and every user Pico GPIO supports edge-triggered hardware interrupts.",
    points: [
      "Always store millis() values in unsigned long and compare (now - last >= interval).",
      "Call attachInterrupt(digitalPinToInterrupt(pin), isr, FALLING) on any input GP pin.",
      "A volatile flag can signal a change, but it cannot make a multi-step counter update atomic. Protect shared updates.",
      "Keep ISRs fast and tiny — do Serial or LCD printing back in loop().",
    ],
    syntax: `volatile int clicks = 0;
void onClick() { clicks++; }
attachInterrupt(digitalPinToInterrupt(16), onClick, FALLING);`,
    watchOut: [
      "Never call delay() or heavy Serial prints inside an interrupt handler.",
      "Forgetting volatile lets compiler optimization hide ISR updates from loop().",
    ],
    sources: [PICO_DOC("Interrupts", "digital.html"), RPI_DOC("Pico Series")],
  },
  // 7: Flash & low-level
  {
    summary:
      "Emulate EEPROM in the Pico's 2 MB Flash chip using EEPROM.commit(), and unpack binary numbers straight onto LEDs using bitRead().",
    points: [
      "Call EEPROM.begin(size) once in setup() and EEPROM.commit() after writes.",
      "bitRead(value, i) extracts bit i (0 or 1) for LED bargraphs and register flags.",
      "4 LEDs represent binary values 0000 (0) through 1111 (15).",
      "Avoid writing EEPROM continuously inside a tight loop() to protect Flash endurance.",
    ],
    syntax: `EEPROM.begin(256);
EEPROM.write(0, count);
EEPROM.commit();
digitalWrite(10, bitRead(count, 0));`,
    watchOut: [
      "Skipping EEPROM.commit() discards every change when power turns off.",
      "Double-check bit index order (bit 0 is least-significant / rightmost).",
    ],
    sources: [
      PICO_DOC("EEPROM", "eeprom.html"),
      RPI_DOC("RP2040 Datasheet", "microcontrollers/rp2040.html"),
    ],
  },
  // 8: Serial & state machine
  {
    summary:
      "Use USB commands to control an LED. Then use one variable to track the current step of a model crossing.",
    points: [
      "Check Serial.available() > 0 before calling Serial.read().",
      "Store the current mode (GO, YELLOW or WALK) in one variable.",
      "Trigger transitions using button edges and millis() durations.",
      "Log state changes over Serial to make debugging effortless.",
    ],
    syntax: `if (Serial.available() > 0) {
  char cmd = Serial.read();
  if (cmd == '1') digitalWrite(25, HIGH);
}`,
    watchOut: [
      "Calling Serial.read() on an empty buffer returns -1.",
      "Ignore newline characters ('\\n') in command handlers.",
    ],
    sources: [PICO_DOC("USB Serial", "serial.html"), RPI_DOC("Pico Series")],
  },
  // 9: Capstone desk monitor
  {
    summary:
      "The Pico Smart Desk Monitor unites DHT22 room climate, RP2040 internal die temperature, 12-bit dial threshold, view button, RGB LED, and I2C LCD.",
    points: [
      "Toggle between Room view and RP2040 die temp view using edge detection on GP16.",
      "Scale GP26 (0–4095) into an adjustable °C alert threshold.",
      "Keep I2C (GP4/GP5), RGB (GP11–13), DHT22 (GP2), and ADC (GP26) on separate pins.",
      "Show live status clearly via both the 16×2 LCD and color-coded RGB LED.",
    ],
    syntax: `float die = analogReadTemp();
int limit = map(analogRead(26), 0, 4095, 18, 40);`,
    watchOut: [
      "Always verify shared GND across LCD, DHT22, button, and RGB LED.",
      "Overwrite padded LCD rows to avoid screen flicker.",
    ],
    sources: [PICO_DOC("Overview", ""), guides["pi-pico"]],
  },
  // 10: OLED, TFT LCD & NeoPixels
  {
    summary:
      "Connect SSD1306 OLED & BME280 on I2C0 (GP4/GP5), ILI9341 color TFT & MAX7219 on SPI0 (GP16–GP21), and WS2812B NeoPixels on GP15 — all natively at 3.3V.",
    points: [
      "I2C0 shares GP4 (SDA) and GP5 (SCL) cleanly between 0x3C OLED and 0x76 BME280.",
      "SPI0 routes SCK=GP18, MOSI=GP19, MISO=GP16, and CSn=GP17 for fast displays.",
      "WS2812B NeoPixels pair effortlessly with RP2040 timing on a single GPIO line.",
    ],
    syntax: `Adafruit_ILI9341 tft(17, 20, 21);
Adafruit_NeoPixel strip(8, 15);`,
    watchOut: [
      "All Pico GPIOs are 3.3V only — never feed 5V signals straight into MISO or RX.",
    ],
    sources: [PICO_DOC("Wire (I2C)", "wire.html"), PICO_DOC("SPI", "spi.html")],
  },
  // 11: RP2040 Multicore & PIO
  {
    practice: {
      title: "Predict the effect of a blocked task",
      question: "In the single-loop preview, count ticks for one second with a 100 ms delay in the same loop. On hardware, what changes if the delay moves to Core 1 and the counter stays on Core 0?",
      answer: "Expect about ten ticks per simulated second in the preview. Hardware Core 0 can continue while Core 1 waits. Two cores incrementing the same counter can both read 4 and write 5. Instead, give one core ownership of the count and send it events through a FIFO. Test what happens when the FIFO fills.",
      code: "unsigned long startAt = 0;\nint ticks = 0;\nvoid setup() { Serial.begin(115200); }\nvoid loop() {\n  ticks++;\n  delay(100);\n  if (millis() - startAt >= 1000) {\n    Serial.println(ticks);\n    ticks = 0;\n    startAt = millis();\n  }\n}",
    },
    summary:
      "Unlock RP2040's dual ARM Cortex-M0+ cores with setup1()/loop1() and explore the 8 deterministic Programmable I/O (PIO) state machines.",
    points: [
      "arduino-pico runs setup()/loop() on Core 0 and setup1()/loop1() on Core 1 automatically.",
      "RP2040 includes 2 PIO blocks × 4 state machines (8 total) with just 9 opcodes.",
      "PIO executes timed instructions independently of the CPU. FIFO stalls can still change the output timing.",
    ],
    syntax: `// Core 1 runs in parallel with Core 0 in arduino-pico
void setup1() { pinMode(25, OUTPUT); }
void loop1() { digitalWrite(25, !digitalRead(25)); delay(300); }`,
    watchOut: [
      "Use rp2040.fifo or mutex locks when sharing mutable data between Core 0 and Core 1.",
    ],
    sources: [PICO_DOC("Multicore", "multicore.html"), PICO_DOC("PIO", "pio.html")],
  },
]);

export const pythonModuleNotes = withExamples("python", [
  {
    summary: "Run your first script, store data in variables, cast types safely, read user input, and do math with Python.",
    points: [
      "print() displays text or values; wrap text in matching single or double quotes.",
      "Variables need no type keyword — Python infers str, int, float, or bool automatically.",
      "input() always returns a string (str); cast with int() or float() before arithmetic.",
      "f-strings (f'Hello {name}') inject variables and expressions cleanly into text.",
    ],
    watchOut: [
      "Forgetting to cast input() before adding turns '2' + '3' into '23' instead of 5.",
      "Booleans are capitalized: True and False (not true / false).",
    ],
    syntax: "name = input('Name: ')\nage = int(input('Age: '))\nprint(f'{name} is {age}')",
    sources: [
      ["Python Tutorial", "https://docs.python.org/3/tutorial/introduction.html"],
      ["Built-in Types", "https://docs.python.org/3/library/stdtypes.html"],
    ],
  },
  {
    summary: "Branch program logic with if/elif/else, combine tests with and/or/not, and write compact one-line ternaries.",
    points: [
      "Use == to compare values and = to assign variables.",
      "Consistent 4-space indentation defines which lines belong inside each branch.",
      "and requires both sides True; or requires at least one; not flips a boolean.",
      "Ternary expressions follow: value_if_true if condition else value_if_false.",
    ],
    watchOut: [
      "Checking broad conditions (like age >= 18) before stricter ones (age >= 100) shadows the stricter branch.",
      "Always guard division by zero before computing a / b.",
    ],
    syntax: "label = 'Even' if n % 2 == 0 else 'Odd'\nif a > 0 and b > 0:\n    print('Both positive')",
    sources: [
      ["Control Flow", "https://docs.python.org/3/tutorial/controlflow.html"],
      ["Boolean Ops", "https://docs.python.org/3/library/stdtypes.html#boolean-operations-and-or-not"],
    ],
  },
  {
    summary: "Inspect, slice, clean, and align strings using built-in methods and f-string format specifiers.",
    points: [
      "String methods like .upper(), .strip(), .find(), and .replace() return new strings without mutating the original.",
      "Slices use [start:stop:step] where stop is exclusive; [::-1] reverses any string.",
      "Format specifiers sit after a colon inside f-strings: :.2f, :,, :02, :>10, :^10.",
    ],
    watchOut: [
      ".find() returns -1 when missing (not False or None).",
      "Negative index -1 accesses the last character, not the first.",
    ],
    syntax: "card[-4:]              # last 4 chars\nprice = 1250.5\nf'${price:,.2f}'       # '$1,250.50'",
    sources: [
      ["String Methods", "https://docs.python.org/3/library/stdtypes.html#string-methods"],
      ["Format Mini-Language", "https://docs.python.org/3/library/string.html#formatspec"],
    ],
  },
  {
    summary: "Automate repetition with while, for, range(), nested loops, and clean countdown formatting.",
    points: [
      "Use while loops when retrying until valid input; use for loops for known counts or sequences.",
      "range(start, stop, step) generates numbers up to (but excluding) stop.",
      "break exits the loop immediately; continue skips straight to the next iteration.",
    ],
    watchOut: [
      "Forgetting to update the loop variable inside while creates an infinite loop.",
      "Pass end='' to print() inside nested loops so row items stay on one line.",
    ],
    syntax: "for s in range(5, 0, -1):\n    print(f'00:{s:02}')",
    sources: [
      ["for Statements", "https://docs.python.org/3/tutorial/controlflow.html#for-statements"],
      ["time Module", "https://docs.python.org/3/library/time.html"],
    ],
  },
  {
    summary: "Choose among lists, sets, tuples, 2D collections, and dictionaries to model structured data.",
    points: [
      "list [ ]: ordered, mutable, allows duplicates.",
      "set { }: unordered, unique items only, fast membership tests.",
      "tuple ( ): ordered, immutable — ideal for fixed questions or coordinates.",
      "dict {k: v}: key-value mapping; use .get(key, default) for safe lookups.",
    ],
    watchOut: [
      "Accessing dict[missing_key] raises KeyError; prefer dict.get(key).",
      "2D indexing is row first, then column: grid[row][col].",
    ],
    syntax: "menu = {'popcorn': 6.0, 'soda': 3.0}\nfor item, price in menu.items():\n    print(item, price)",
    sources: [
      ["Data Structures", "https://docs.python.org/3/tutorial/datastructures.html"],
      ["Dictionaries", "https://docs.python.org/3/tutorial/datastructures.html#dictionaries"],
    ],
  },
  {
    summary: "Generate pseudo-random numbers, shuffle decks, pick random moves, and build interactive terminal games.",
    points: [
      "random.randint(a, b) includes BOTH endpoints a and b.",
      "random.choice(seq) picks one element; random.shuffle(list) shuffles in place.",
      "random.seed(n) makes runs reproducible while debugging or testing.",
    ],
    watchOut: [
      "random.shuffle() modifies the list in place and returns None.",
      "Validate user guesses with .isdigit() before calling int().",
    ],
    syntax: "import random\nroll = random.randint(1, 6)\nmove = random.choice(('rock', 'paper', 'scissors'))",
    sources: [
      ["random Module", "https://docs.python.org/3/library/random.html"],
    ],
  },
  {
    summary: "Package reusable steps into functions with defaults, keyword arguments, *args, and **kwargs.",
    points: [
      "Functions return None unless they explicitly execute a return statement.",
      "Default parameters let callers omit common values; place them after required parameters.",
      "*args packs extra positional args into a tuple; **kwargs packs keyword args into a dict.",
    ],
    watchOut: [
      "Positional arguments must always appear before keyword arguments in a call.",
      "Avoid mutable default arguments like def f(items=[]); use None instead.",
    ],
    syntax: "def log(*items, sep=' | ', **meta):\n    print(sep.join(map(str, items)), meta)",
    sources: [
      ["Defining Functions", "https://docs.python.org/3/tutorial/controlflow.html#defining-functions"],
      ["Arbitrary Args", "https://docs.python.org/3/tutorial/controlflow.html#arbitrary-argument-lists"],
    ],
  },
  {
    summary: "Write idiomatic Python with iterables, membership tests, comprehensions, match-case, modules, and LEGB scope.",
    points: [
      "Use enumerate(seq) to access both index and item cleanly in loops.",
      "List comprehensions follow [expr for x in seq if cond].",
      "match-case (Python 3.10+) cleanly replaces long elif equality chains; case _: is the fallback.",
      "LEGB scope order: Local -> Enclosed -> Global -> Built-in.",
    ],
    watchOut: [
      "On dictionaries, `x in d` checks keys, not values.",
      "Wrap script entry points with if __name__ == '__main__': so importing won't auto-run code.",
    ],
    syntax: "passing = [g for g in grades if g >= 60]\nmatch status:\n    case 200: print('OK')\n    case _: print('Other')",
    sources: [
      ["List Comprehensions", "https://docs.python.org/3/tutorial/datastructures.html#list-comprehensions"],
      ["match Statements", "https://docs.python.org/3/tutorial/controlflow.html#match-statements"],
      ["Modules", "https://docs.python.org/3/tutorial/modules.html"],
    ],
  },
  {
    summary: "Combine functions, loops, dicts, sets, and random choices into full console mini-applications.",
    points: [
      "Split logic into clean helper functions (deposit, withdraw, spin_row, get_payout).",
      "Use .copy() before shuffling a master list so original indexes remain intact.",
      "Track unique guessed items with a set for instant O(1) duplicate detection.",
    ],
    watchOut: [
      "Do not use simple substitution ciphers for real-world security or passwords.",
      "Always validate balances and amounts before mutating account state.",
    ],
    syntax: "key = chars.copy()\nrandom.shuffle(key)",
    sources: [
      ["__main__ Environment", "https://docs.python.org/3/library/__main__.html"],
      ["Sets", "https://docs.python.org/3/tutorial/datastructures.html#sets"],
    ],
  },
  {
    summary: "Design reusable blueprints with classes, class variables, single/multiple inheritance, super(), and polymorphism.",
    points: [
      "__init__(self, ...) initializes each new object; self refers to that specific instance.",
      "Class variables live directly in the class body and are shared across all instances.",
      "super().__init__(...) delegates shared setup to the parent class.",
      "Duck typing cares about what methods an object has rather than its exact parent class.",
    ],
    watchOut: [
      "Forgetting self as the first parameter of an instance method causes TypeError.",
      "Keep multiple inheritance hierarchies shallow so method lookup stays predictable.",
    ],
    syntax: "class Circle(Shape):\n    def __init__(self, color, r):\n        super().__init__(color)\n        self.r = r",
    sources: [
      ["Classes Tutorial", "https://docs.python.org/3/tutorial/classes.html"],
      ["super()", "https://docs.python.org/3/library/functions.html#super"],
    ],
  },
  {
    summary: "Polish classes with @staticmethod, @classmethod, dunder magic methods, @property, and custom decorators.",
    points: [
      "@staticmethod takes neither self nor cls; @classmethod receives cls (the class).",
      "Dunder methods (__str__, __eq__, __lt__, __add__) connect objects to Python syntax.",
      "@property turns methods into validated attributes accessed without parentheses.",
      "Decorators wrap functions using a nested wrapper(*args, **kwargs) function.",
    ],
    watchOut: [
      "Store backing data as self._width (not self.width) inside @property getters/setters to avoid infinite recursion.",
      "Decorators must return the wrapper function itself — don't call wrapper() during definition.",
    ],
    syntax: "@property\ndef width(self):\n    return self._width\n@width.setter\ndef width(self, v):\n    if v > 0: self._width = v",
    sources: [
      ["Special Method Names", "https://docs.python.org/3/reference/datamodel.html#special-method-names"],
      ["property()", "https://docs.python.org/3/library/functions.html#property"],
    ],
  },
  {
    summary: "Handle unexpected errors safely with try/except/finally and read/write files via context managers.",
    points: [
      "Catch specific exception types (ZeroDivisionError, ValueError, FileNotFoundError) before general ones.",
      "Always open files with `with open(path, mode) as f:` so they close reliably.",
      "Use json.dump() / json.load() for structured data rather than hand-formatting strings.",
    ],
    watchOut: [
      "Mode 'w' overwrites an existing file completely; use 'a' to append.",
      "Avoid bare `except:` blocks that swallow bugs silently.",
    ],
    syntax: "try:\n    with open('output.txt', 'r') as f:\n        print(f.read())\nexcept FileNotFoundError:\n    print('Missing file')",
    sources: [
      ["Errors and Exceptions", "https://docs.python.org/3/tutorial/errors.html"],
      ["os.path", "https://docs.python.org/3/library/os.path.html"],
    ],
  },
  {
    summary: "Format dates with datetime, schedule checks cleanly, overlap I/O with threads, and parse JSON API responses.",
    points: [
      "datetime.now().strftime('%H:%M:%S') formats local timestamps cleanly.",
      "In threading.Thread(target=fn, args=(arg,)), single-item tuples require a trailing comma.",
      "Always check response.status_code == 200 before calling response.json().",
    ],
    watchOut: [
      "In the browser runner, requests.get() returns offline mock data for PokéAPI and Weather so CSP stays strict.",
      "Call .join() on worker threads when the main program depends on their completion.",
    ],
    syntax: "t = threading.Thread(target=work, args=('A',))\nt.start()\nt.join()",
    sources: [
      ["datetime Module", "https://docs.python.org/3/library/datetime.html"],
      ["threading Module", "https://docs.python.org/3/library/threading.html"],
      ["json Module", "https://docs.python.org/3/library/json.html"],
    ],
  },
  {
    summary: "Build native desktop interfaces in PyQt5 with widgets, layout managers, signals/slots, and Qt Style Sheets.",
    points: [
      "Every PyQt5 app creates one QApplication, displays a QMainWindow/QWidget, and runs exec_().",
      "Use QVBoxLayout, QHBoxLayout, and QGridLayout instead of fixed pixel positions.",
      "Connect signals to slots without parentheses: button.clicked.connect(self.on_click).",
      "Style widgets using CSS-like Qt Style Sheets via setStyleSheet().",
    ],
    watchOut: [
      "Writing connect(self.on_click()) calls the handler immediately instead of on click.",
      "Group radio buttons neatly so only one exclusive option is selected at a time.",
    ],
    syntax: "btn = QPushButton('Submit')\nbtn.clicked.connect(self.submit)\nbtn.setStyleSheet('background-color: #0047ff; color: white;')",
    sources: [
      ["Qt Widgets Overview", "https://doc.qt.io/qt-5/qtwidgets-index.html"],
      ["Qt Style Sheets", "https://doc.qt.io/qt-5/stylesheet.html"],
    ],
  },
  {
    summary: "Ship complete desktop capstone apps combining QTimer, live state updates, error handling, and JSON APIs.",
    points: [
      "Use QTimer instead of while True + time.sleep() so GUI windows remain responsive.",
      "Keep UI widgets synced to live state (elapsed QTime or parsed API weather data).",
      "Convert OpenWeatherMap Kelvin temperatures to Celsius with kelvin - 273.15.",
    ],
    watchOut: [
      "Never store real API keys in public client code or GitHub repositories.",
      "Always handle invalid city names or HTTP errors gracefully with a friendly status label.",
    ],
    syntax: "self.timer = QTimer()\nself.timer.timeout.connect(self.update_time)\nself.timer.start(1000)",
    sources: [
      ["QTimer Class", "https://doc.qt.io/qt-5/qtimer.html"],
      ["QTime Class", "https://doc.qt.io/qt-5/qtime.html"],
    ],
  },
]);

export const rpiModuleNotes = withExamples("rpi", [
  {
    practice: {
      title: "Find the program on the Pi desktop",
      question: "In the Pi sandbox, open Pi Screen and choose Terminal. Which command identifies your current directory? Which one lists the Python program?",
      answer: "pwd prints /home/pi/codnivo and ls lists main.py. Pi Screen handles a limited command list. Select Linux for a separate x86 Linux guest with Bash. On hardware, Raspberry Pi OS is based on Debian Linux. Python programs run in user space and request kernel services for operations such as reading a file.",
      code: "help\npwd\nls\nwhoami",
    },
    summary: "Understand Raspberry Pi 4 (BCM2711) as a full Linux SBC, compare BCM vs BOARD pin numbering, and blink LEDs safely at 3.3V.",
    points: [
      "Always prefer BCM pin numbers (e.g., GPIO 17 = physical pin 11) in gpiozero and CircuitPython.",
      "Raspberry Pi 4 GPIO pins operate strictly at 3.3V — never connect 5V directly.",
      "In RPi.GPIO, call GPIO.cleanup() on exit and never mix GPIO.BOARD with GPIO.BCM.",
    ],
    watchOut: [
      "Confusing physical header pin #11 with BCM GPIO 11 (SPI0 SCLK) breaks your wiring.",
      "Use sudo poweroff before pulling USB-C power on a real Raspberry Pi.",
    ],
    syntax: "from gpiozero import LED\nled = LED(17)\nled.on()",
    sources: [
      ["Raspberry Pi OS", "https://www.raspberrypi.com/documentation/computers/os.html"],
      ["Raspberry Pi GPIO", "https://www.raspberrypi.com/documentation/computers/raspberry-pi.html#gpio-and-the-40-pin-header"],
      ["GPIO Zero Docs", "https://gpiozero.readthedocs.io/en/stable/recipes.html"],
    ],
  },
  {
    summary: "Sequence multi-LED traffic lights cleanly with tuple lists and read tactile push buttons with internal pull-up resistors.",
    points: [
      "Store (LED, duration) tuples in a list to keep multi-phase timing readable.",
      "gpiozero.Button turns on the internal pull-up resistor so pressed buttons read LOW against GND.",
      "Use wait_for_press() / wait_for_release() instead of tight busy-wait polling.",
    ],
    watchOut: [
      "Floating input pins pick up electrical noise without a pull-up or pull-down resistor.",
    ],
    syntax: "button = Button(2)\nbutton.wait_for_press()\nled.on()",
    sources: [
      ["Button Recipes", "https://gpiozero.readthedocs.io/en/stable/recipes.html#button"],
    ],
  },
  {
    summary: "Modulate LED brightness smoothly with PWMLED (0.0–1.0) and animate 12-LED WS2812B NeoPixel rings over one data pin.",
    points: [
      "GPIO 12, 13, 18, and 19 provide hardware PWM on Raspberry Pi 4.",
      "WS2812B NeoPixels daisy-chain RGB color bytes over a single DIN wire.",
      "Use auto_write=False and call pixels.show() once per frame for smooth animations.",
    ],
    watchOut: [
      "Power long or bright NeoPixel rings from an external 5V supply sharing GND with the Pi.",
    ],
    syntax: "pixels = neopixel.NeoPixel(board.D18, 12, auto_write=False)\npixels.fill((0, 120, 255))\npixels.show()",
    sources: [
      ["PWMLED Recipes", "https://gpiozero.readthedocs.io/en/stable/recipes.html#led-with-variable-brightness"],
      ["NeoPixel Library", "https://docs.circuitpython.org/projects/neopixel/en/latest/"],
    ],
  },
  {
    practice: {
      title: "Identify a process and its parent",
      question: "Open Linux in the Pi simulator. At the Bash prompt run the command twice. Which ID usually changes?",
      answer: "Each child shell normally receives a fresh process ID. The parent ID stays the same if both commands start from the same interactive shell. In a Linux program, getpid() and getppid() return these identifiers. The single quotes keep the parent from expanding the variables first.",
      code: "bash -c 'echo \"child=$$ parent=$PPID\"'",
    },
    summary: "Draw live dashboards onto the simulated HDMI screen, pulse active piezo buzzers, and position SG90 servos via 50 Hz PWM.",
    points: [
      "Check led.is_lit to keep HDMI screen lamps synced cleanly with GPIO hardware.",
      "gpiozero.AngularServo maps pulse widths directly to readable degree angles (-90° to +90°).",
      "Separate servo 5V power from the Pi while tying both GNDs together.",
    ],
    watchOut: [
      "High servo current bursts on the Pi's own 5V pin can brown out or reboot Linux.",
    ],
    syntax: "motor = AngularServo(22)\nmotor.angle = 0  # center",
    sources: [
      ["Linux process IDs", "https://man7.org/linux/man-pages/man2/getpid.2.html"],
      ["Servo Recipes", "https://gpiozero.readthedocs.io/en/stable/recipes.html#servo"],
      ["Buzzer API", "https://gpiozero.readthedocs.io/en/stable/api_output.html#buzzer"],
    ],
  },
  {
    practice: {
      title: "Trace a failed file read through Linux",
      question: "In the Linux tab, run the script and predict both statuses. Which layer decides whether the second file exists?",
      answer: "Bash starts cat in user space. Opening the path asks the kernel to look up the file. The kernel reports a missing path for the second request, and cat reports failure to Bash. Expect 0 then a nonzero status. Create the missing file and repeat.",
      code: "printf '42\\n' > reading\ncat reading\necho \"$?\"\ncat missing-reading\necho \"$?\"",
    },
    summary: "Measure HC-SR04 ultrasonic range safely, detect infrared motion with PIR, and isolate loads through relays.",
    points: [
      "HC-SR04 ECHO outputs 5V — ALWAYS drop it to ~3.3V with a resistor divider before GPIO.",
      "HC-SR501 PIR modules output a 3.3V HIGH pulse on moving heat signatures.",
      "Relays electrically isolate low-voltage Pi logic from lamps, fans, or higher-current loads.",
    ],
    watchOut: [
      "Wiring 5V ECHO straight into a Pi GPIO permanently damages the BCM2711 input pin.",
    ],
    syntax: "pir = MotionSensor(4)\nrelay = OutputDevice(17)\nif pir.motion_detected: relay.on()",
    sources: [
      ["Distance Sensor", "https://gpiozero.readthedocs.io/en/stable/recipes.html#distance-sensor"],
      ["PIR Guide", "https://learn.adafruit.com/pir-passive-infrared-proximity-motion-sensor/overview"],
    ],
  },
  {
    summary: "Poll DHT22 climate data and share I²C bus 1 (GPIO 2/3) across BME280, BH1750 light lux, and MPU6050 IMU sensors.",
    points: [
      "Respect DHT22's 2-second minimum interval and catch RuntimeError checksum retries.",
      "I²C bus 1 pins: SDA = GPIO 2 (pin 3), SCL = GPIO 3 (pin 5).",
      "Default addresses: BME280 0x76, BH1750 0x23, MPU6050 0x68.",
    ],
    watchOut: [
      "No two chips on the same I²C bus may share the exact same 7-bit address.",
    ],
    syntax: "bus = board.I2C()\nsensor = basic.Adafruit_BME280_I2C(bus, address=0x76)",
    sources: [
      ["BME280 Library", "https://docs.circuitpython.org/projects/bme280/en/latest/"],
      ["MPU6050 Library", "https://docs.circuitpython.org/projects/mpu6050/en/latest/"],
    ],
  },
  {
    summary: "Render crisp pixel graphics on SSD1306 128×64 OLED (0x3C) and two-row status strings on LCD1602 (0x27) over I²C.",
    points: [
      "SSD1306 buffers drawing commands locally — always call oled.show() to update the screen.",
      "LCD1602 PCF8574 backpacks simplify parallel LCDs down to 2 I²C wires.",
      "Both displays share GPIO 2 and GPIO 3 cleanly alongside BME280 or MPU6050.",
    ],
    watchOut: [
      "Use a bidirectional 3.3V ↔ 5V I²C level shifter with 5V LCD1602 backpacks on real Pi hardware.",
    ],
    syntax: "oled = adafruit_ssd1306.SSD1306_I2C(128, 64, bus, addr=0x3C)\noled.text('Hi', 4, 4, 1)\noled.show()",
    sources: [
      ["SSD1306 OLED", "https://docs.circuitpython.org/projects/ssd1306/en/latest/"],
      ["I²C Bus Docs", "https://www.raspberrypi.com/documentation/computers/raspberry-pi.html#i2c"],
    ],
  },
  {
    summary: "Add 8 analog inputs via MCP3008 (CE0) and share SPI0 cleanly with a MAX7219 8×8 LED matrix (CE1).",
    points: [
      "Raspberry Pi 4 has NO built-in ADC — MCP3008 adds 10-bit (0–1023) analog sensing over SPI0.",
      "SPI0 pins: MOSI=GPIO10, MISO=GPIO9, SCLK=GPIO11, CE0=GPIO8, CE1=GPIO7.",
      "Separate CE0/CE1 lines select exactly one active SPI chip at a time.",
    ],
    watchOut: [
      "Power MCP3008 from 3.3V (not 5V) so MISO returns safe 3.3V logic to the Pi.",
    ],
    syntax: "adc = spidev.SpiDev(); adc.open(0, 0)\ndata = adc.xfer2([1, 0x80, 0])\nval = ((data[1] & 3) << 8) | data[2]",
    sources: [
      ["SPI Docs", "https://www.raspberrypi.com/documentation/computers/raspberry-pi.html#spi"],
      ["MCP3008 Guide", "https://gpiozero.readthedocs.io/en/stable/recipes.html#potentiometer"],
    ],
  },
  {
    summary: "Drive fast 16-bit RGB565 color dashboards on an ILI9341 320×240 TFT LCD over SPI0 with Pillow.",
    points: [
      "ILI9341 uses SPI0 plus DC (Data/Command) and RST control lines.",
      "RGB565 packs 5 red, 6 green, and 5 blue bits per pixel for fast SPI transfers.",
      "Draw frames off-screen with Pillow ImageDraw before calling tft.image(img).",
    ],
    watchOut: [
      "Keep jumper wires short to reduce signal ringing at high SPI clock speeds.",
    ],
    syntax: "tft = ili9341.ILI9341(board.SPI(), cs=ce0, dc=d25, rst=d24)\ntft.image(img)",
    sources: [
      ["ILI9341 Display", "https://docs.circuitpython.org/projects/rgb_display/en/latest/"],
    ],
  },
  {
    practice: {
      title: "Follow an application into a Yocto image",
      question: "Read this simplified Yocto Scarthgap (5.0) example targeting qemux86-64. A layer provides the recipe, but the image manifest lists only busybox and base-files. Why is /usr/bin/capture missing? This is a paper exercise. It does not build an image in the simulator.",
      answer: "After enabling the layer, BitBake can discover the recipe. The install task stages the tool into the package. An image must also select that package. Add the final line in the image configuration, rebuild and check the new manifest for capture and the filesystem for /usr/bin/capture. A real Pi image also needs the appropriate board support layer and machine configuration.",
      code: "# meta-lab/recipes-lab/capture/capture_1.0.bb\nSUMMARY = \"Capture a test reading\"\nLICENSE = \"CLOSED\"\ndo_install() {\n    install -d ${D}${bindir}\n    printf '#!/bin/sh\\necho 42\\n' > ${D}${bindir}/capture\n    chmod 0755 ${D}${bindir}/capture\n}\n# Manifest excerpt before the fix\n# busybox   x86_64\n# base-files   x86_64\n# In local.conf\nIMAGE_INSTALL:append = \" capture\"",
    },
    summary: "Capture CSI camera frames with Picamera2 and run offline OpenCV Canny edge detection, QR decoding, and HSV color tracking.",
    points: [
      "Picamera2 returns frames directly as NumPy arrays (height × width × channels).",
      "Convert BGR frames to grayscale before Canny edge detection for 3× lower memory/CPU.",
      "HSV color space keeps Hue tracking reliable across changing room brightness.",
    ],
    watchOut: [
      "Seat CSI ribbon cables only with Raspberry Pi power turned OFF.",
    ],
    syntax: "edges = cv2.Canny(cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY), 60, 130)",
    sources: [
      ["Yocto 5.0 recipes", "https://docs.yoctoproject.org/5.0/dev-manual/new-recipe.html"],
      ["Camera Software", "https://www.raspberrypi.com/documentation/computers/camera_software.html"],
      ["OpenCV Tutorials", "https://docs.opencv.org/4.x/da/d22/tutorial_py_canny.html"],
    ],
  },
  {
    summary: "Run quantized NanoDet (80-class objects) and YuNet (faces) ONNX models completely locally on Raspberry Pi frames.",
    points: [
      "On-device inference keeps video frames private with zero cloud uploads or API fees.",
      "Draw bounding boxes directly onto OpenCV frames and mirror them to the 320×240 TFT LCD.",
      "Use Virtual scene or Sample photo in the simulator when testing without a webcam.",
    ],
    watchOut: [
      "Release camera handles cleanly when exiting so hardware LEDs turn off.",
    ],
    syntax: "objects = ObjectDetector().detect(frame)\ndraw(frame, objects)",
    sources: [
      ["Camera Software", "https://www.raspberrypi.com/documentation/computers/camera_software.html"],
    ],
  },
  {
    practice: {
      title: "Find a pin conflict before integration",
      question: "A display and a sensor share GPIO2 and GPIO3 for I²C. A button also pulls GPIO2 low when pressed. Which connection should change?",
      answer: "Move the button to a free input such as BCM23 if it is unused, then update the Python pin number. Holding the data line low can prevent a transfer. Check I²C addresses separately from GPIO numbers.",
    },
    summary: "Plan pin budgets upfront to unite GPIO, I²C bus 1, SPI0, CSI camera, and multiple displays on one Raspberry Pi 4 workbench.",
    points: [
      "Map every BCM GPIO, SPI CE0/CE1 pin, and 7-bit I²C address before wiring.",
      "I²C (BME280 0x76, BH1750 0x23, SSD1306 0x3C) and SPI (MCP3008 CE0, MAX7219 CE1) coexist cleanly.",
      "Always respect 3.3V logic levels and external power budgets for servos and NeoPixel rings.",
    ],
    watchOut: [
      "Sharing one CS line or duplicate I²C address between two chips causes garbled data.",
    ],
    syntax: "# Budget: I2C(2,3) + SPI0(7-11) + LED(17) + BTN(23) + CSI Cam",
    sources: [
      ["Raspberry Pi Docs", "https://www.raspberrypi.com/documentation/computers/raspberry-pi.html"],
    ],
  },
]);

const GIT_SRC = [["Pro Git Book", "https://git-scm.com/book/en/v2"], ["Git Reference", "https://git-scm.com/docs"]];
export const gitModuleNotes = withExamples("git", [
  { summary: "Version control tracks file history safely; Git runs locally while GitHub hosts shared cloud repos.", points: ["Git records complete project snapshots inside .git/.", "Working Tree → Staging Area → Local Repo → Remote Repo.", "Verify local vs remote roles before pushing."], watchOut: ["Avoid naming copies final_v2_REAL.zip — commit instead."], syntax: "git --version", sources: GIT_SRC },
  { summary: "Install Git on Windows, macOS, or Linux, verify CLI commands, create starter files, and run git init.", points: ["git init initializes a hidden .git/ database.", "touch and ls manage local starter files cleanly."], watchOut: ["Never delete the hidden .git/ folder unless intentionally erasing history."], syntax: "git init\ngit status", sources: GIT_SRC },
  { summary: "Link existing repos to GitHub with remote add origin, or copy remote projects with git clone.", points: ["origin is the standard nickname for your primary remote.", "git clone downloads files, history, and remote links in one step."], watchOut: ["Leave a new GitHub repo empty when pushing an existing local repo."], syntax: "git remote add origin <url>\ngit clone <url>", sources: GIT_SRC },
  {
    practice: {
      title: "Review a firmware change before committing",
      question: "You stage sensor.c, then edit its threshold again. How do you check which version the next plain git commit will include?",
      answer: "git diff --cached shows the staged change relative to HEAD. git diff shows the later edit relative to the index. Stage the second edit only if you want it in the same commit.",
      code: "git status --short\ngit diff --cached -- sensor.c\ngit diff -- sensor.c",
    },
    summary: "Check edits with git status, choose files with add / add . / add -A, and unstage mistakes with git reset.", points: ["Run git status constantly before committing.", "git reset <file> unstages safely without deleting local work."], watchOut: ["Review untracked files so secrets like .env never get staged."], syntax: "git status\ngit add .\ngit reset <file>", sources: GIT_SRC },
  { summary: "A commit records a snapshot with an author and a message. Use the history to find when a file changed and decide how to undo the change.", points: ["Configure user.name and user.email globally once.", "git rm --cached untracks a file while keeping it on disk."], watchOut: ["Never run destructive reset --hard on shared commits."], syntax: "git commit -m \"message\"\ngit log --oneline", sources: GIT_SRC },
  { summary: "Develop safely on lightweight branches, switch with checkout/switch, merge back into main, and resolve conflicts calmly.", points: ["Branches are tiny pointers to commits.", "Choose the intended contents, remove conflict markers, test the result and stage the resolved file."], watchOut: ["Always check which branch you are on before running git merge."], syntax: "git switch -c feat\n# Make and commit your changes on feat.\ngit switch main\ngit merge feat", sources: GIT_SRC },
  { summary: "Inspect historical snapshots via detached HEAD and audit line-by-line changes with git diff.", points: ["git diff shows + additions and - removals before committing.", "Return to main after inspecting an older commit hash."], watchOut: ["Do not commit directly while on detached HEAD unless you branch first."], syntax: "git diff\ngit checkout <hash>", sources: GIT_SRC },
  { summary: "Fetch updates your view of remote history. Pull fetches and integrates changes according to your options or configuration, such as fast-forward only, merge or rebase.", points: ["Only committed changes upload via git push.", "Prefer fetch first when reviewing active team branches."], watchOut: ["Avoid force-pushing over teammates' commits on main."], syntax: "git fetch origin\ngit log --oneline HEAD..origin/main\n# On main, accept a fast-forward only.\ngit pull --ff-only origin main", sources: GIT_SRC },
  { summary: "Recover cleanly with restore, stash, non-destructive revert, linear rebase, and team Pull Requests.", points: ["git stash shelves unfinished work while you switch tasks.", "git revert safely undoes public commits without rewriting history."], watchOut: ["Never rebase commits already shared on public main."], syntax: "git stash\ngit revert HEAD\ngit rebase main", sources: GIT_SRC },
]);

const JAVA_SRC = [["Oracle Java 21 Docs", "https://docs.oracle.com/en/java/javase/21/"]];
export const javaModuleNotes = withExamples("java", [
  { summary: "Write Main.java, declare primitive/String variables, read Scanner input, perform arithmetic, and build Mad Libs & Shopping Cart.", points: ["Every Java program starts in public static void main(String[] args).", "Use int, double, boolean, char, and String explicitly."], watchOut: ["Always match your public class name to Main.java and end statements with semicolons."], syntax: 'System.out.println("Hello, Java!");', sources: JAVA_SRC },
  { summary: "Branch logic with if/else, generate random values, call Math helpers, format with printf, and calculate compound interest.", points: ["printf placeholders: %s (text), %d (int), %.2f (2-decimal double).", "Math.pow(a, b) computes exponents cleanly."], watchOut: ["Integer division drops decimals (5 / 2 == 2)."], syntax: 'System.out.printf("Total: %.2f\\n", amt);', sources: JAVA_SRC },
  { summary: "Refine branching with nested ifs, manipulate strings and substrings, and build weight/temperature converters.", points: ["Strings are immutable — methods return new String values.", "substring(start, end) excludes the end index."], watchOut: ["Compare Strings using .equals(), not ==."], syntax: "email.substring(0, 7).toUpperCase();", sources: JAVA_SRC },
  { summary: "Simplify choices with ternary ?: operators, enhanced switch arrows, calculators, and logical && / || / !.", points: ["Enhanced switch avoids accidental fall-through bugs.", "&& requires both true; || requires at least one true."], watchOut: ["Guard division by zero inside calculator branches."], syntax: 'String out = (n % 2 == 0) ? "Even" : "Odd";', sources: JAVA_SRC },
  { summary: "Repeat work safely with while, guessing loops, counted for loops, break/continue, and nested grids.", points: ["Use for when iteration count is known, while for open-ended conditions."], watchOut: ["Always update the loop counter to avoid infinite loops."], syntax: "for (int i = 1; i <= 5; i++) { System.out.println(i); }", sources: JAVA_SRC },
  { summary: "Extract reusable methods, overload parameter lists, manage local scope, and ship banking & dice roller apps.", points: ["Overloaded methods share one name with different parameter signatures."], watchOut: ["Variables declared inside a method stay scoped to that method."], syntax: "static double add(double a, double b) { return a + b; }", sources: JAVA_SRC },
  { summary: "Store sequences in 1D/2D arrays, accept varargs, search elements, and build quiz, RPS, and slot machine games.", points: ["Array indices run 0 to array.length - 1.", "Varargs (int... nums) accept flexible argument counts."], watchOut: ["Accessing index == length throws ArrayIndexOutOfBoundsException."], syntax: "int[] scores = {82, 91, 95};", sources: JAVA_SRC },
  { summary: "Model real entities with classes, constructors, overloading, object arrays, static members, inheritance, super, and toString.", points: ["Constructors initialize objects; super() invokes the parent constructor.", "Override toString() for readable debug output."], watchOut: ["Use static only for class-wide state shared across instances."], syntax: "class Dog extends Animal { @Override void speak() {} }", sources: JAVA_SRC },
  { summary: "Write flexible architectures via abstraction, interfaces, polymorphism, encapsulation getters/setters, aggregation, and composition.", points: ["Interfaces define capability contracts independent of inheritance.", "Composition models 'has-a' ownership cleanly."], watchOut: ["Keep fields private and expose validated getters/setters."], syntax: "interface Sensor { double read(); }", sources: JAVA_SRC },
  { summary: "Adopt wrapper classes, resizable ArrayLists, try/catch exception handling, file read/write, music player, and Hangman.", points: ["ArrayList<T> grows dynamically unlike fixed arrays.", "Close file streams cleanly with try-with-resources."], watchOut: ["Always catch specific exceptions instead of silencing everything."], syntax: "ArrayList<String> list = new ArrayList<>();", sources: JAVA_SRC },
  { summary: "Ship modern Java apps using LocalDate/Time, anonymous classes, TimerTask, generics, HashMaps, enums, and multithreading.", points: ["HashMap<K, V> delivers fast key-value lookups.", "Enums restrict choices to named compile-time constants."], watchOut: ["Synchronize shared mutable state across multiple threads."], syntax: "HashMap<String, Integer> map = new HashMap<>();", sources: JAVA_SRC },
]);

const STM_SRC = [["ST Nucleo-F401RE", "https://www.st.com/en/evaluation-tools/nucleo-f401re.html"], ["ST RM0368 Reference", "https://www.st.com/resource/en/reference_manual/rm0368-stm32f401xbc-and-stm32f401xde-advanced-armbased-32bit-mcus-stmicroelectronics.pdf"]];
export const stm32ModuleNotes = withExamples("stm32", [
  { summary: "Meet the Nucleo-F401RE (Cortex-M4 @ 84 MHz, onboard ST-LINK), set up STM32CubeMX/IDE, and blink LD2 (PA5).", points: ["Use 3.3 V logic in these labs. Check the pin and configured mode in the device datasheet before connecting external signals.", "ST-LINK/V2-1 handles flashing, debugging, and USB virtual COM port."], watchOut: ["Remember to enable GPIO port clocks before configuring pins in raw registers."], syntax: "HAL_GPIO_TogglePin(GPIOA, GPIO_PIN_5);\nHAL_Delay(500);", sources: STM_SRC },
  { summary: "Wire external LEDs (PA8/PA9) with resistors and debounce the active-LOW blue B1 button (PC13) plus PA10.", points: ["PC13 reads GPIO_PIN_RESET (LOW) when pressed.", "Use internal pull-ups for clean button edges."], watchOut: ["Always use 220–330 Ω resistors in series with external LEDs."], syntax: "if (HAL_GPIO_ReadPin(GPIOC, GPIO_PIN_13) == GPIO_PIN_RESET) {}", sources: STM_SRC },
  { summary: "Stream printf logs over USART2 (PA2 TX / PA3 RX) via ST-LINK VCP and handle serial LED commands.", points: ["USART2 routes straight over USB on Nucleo boards.", "Retarget __io_putchar to enable standard printf."], watchOut: ["Match terminal baud rate (115200 8N1) to CubeMX settings."], syntax: 'HAL_UART_Transmit(&huart2, (uint8_t*)"Hi\\r\\n", 4, 100);', sources: STM_SRC },
  {
    practice: {
      title: "Choose a threshold with hysteresis",
      question: "A fan switches on above 2000 ADC counts and off below 2000. Trace samples 1999, 2001, 1998, 2005. How would you stop the output chattering?",
      answer: "Use two thresholds and retain state between them. Start off, switch on above 2050 and off below 1950. All four samples leave the fan off. Append 2060, 2000, 1940 and check for on, on, off.",
    },
    summary: "Read 12-bit analog values (0–4095) from PA0 potentiometer and calibrate the internal die temperature sensor.", points: ["For a 3.3 V reference and a 12-bit sample, estimate volts with raw * 3.3f / 4095.0f.", "For the on-chip temperature sensor, use the calibration data and reference voltage specified for the exact MCU. Die temperature can differ from room temperature."], watchOut: ["Never apply more than 3.3V to PA0."], syntax: "uint32_t raw = HAL_ADC_GetValue(&hadc1);", sources: STM_SRC },
  { summary: "Configure hardware timer PSC, ARR, and CCR registers to fade LEDs and mix RGB colors on PB4, PC7, and PB0.", points: ["Duty cycle equals CCR / (ARR + 1).", "TIM3 can drive all three RGB channels simultaneously."], watchOut: ["Set timer clock frequency accurately in CubeMX Clock Configuration."], syntax: "__HAL_TIM_SET_COMPARE(&htim3, TIM_CHANNEL_1, duty);", sources: STM_SRC },
  { summary: "Print live sensor text on I2C1 LCD1602 (PB8 SCL, PB9 SDA) and play PWM tones on PB10 buzzer.", points: ["Common PCF8574 backpack addresses are 0x27 and 0x3F.", "Change ARR/PSC at 50% duty to shift pitch."], watchOut: ["Shift I2C logic levels if using a 5V LCD1602 backpack."], syntax: "HAL_I2C_Master_Transmit(&hi2c1, 0x27<<1, buf, 1, 100);", sources: STM_SRC },
  { summary: "Interface DHT22 (PB5), HC-SR04 ultrasonic (Trig PC0, Echo PC1), and 50 Hz servo PWM (PB6).", points: ["Use a microsecond timer for DHT22 pulses and Echo duration.", "Standard servos expect 1–2 ms pulses inside a 20 ms frame."], watchOut: ["CRITICAL: Always use a voltage divider on 5V HC-SR04 Echo before PC1."], syntax: "float cm = pulse_us / 58.0f;", sources: STM_SRC },
  {
    practice: {
      title: "Budget time for a DMA buffer",
      question: "An ADC writes 1,000 samples per second into a circular buffer of 16 samples. After the first half fills, how long can software take to copy that half before DMA starts reusing it?",
      answer: "Eight samples remain until wraparound, giving about 8 ms. Interrupt latency and other work consume part of this budget. A handler that waits 12 ms can lose data. This is a timing calculation. The preview fills the array without modeling those deadlines.",
    },
    summary: "Replace polling with EXTI/NVIC button callbacks and background ADC/UART DMA ring buffers.", points: ["Keep ISR callbacks ultra-short — set flags instead of calling HAL_Delay.", "DMA transfers samples to memory while the CPU can do other work. Both can compete for bus access."], watchOut: ["Never call blocking HAL_Delay() inside an interrupt handler."], syntax: "HAL_ADC_Start_DMA(&hadc1, dmaBuf, 8);", sources: STM_SRC },
  {
    practice: {
      title: "Detect a stalled sensor",
      question: "A timer interrupt feeds the watchdog every 100 ms even when sensor acquisition has stalled. Why does the monitor stay unresponsive?",
      answer: "The interrupt keeps reporting success. Feed only after all required tasks show progress during the monitoring interval. In a trace with samples at 0, 250 and 500 ms followed by silence, mark the first missed deadline and budget restart time. Real watchdog reset timing must be validated on hardware.",
    },
    summary: "Guard reliability with IWDG watchdog + WFI sleep mode, and store boot counters safely in Flash sectors.", points: ["Refresh the watchdog only after the required tasks have reported progress within the allowed interval.", "Erase target Flash sector before programming bits back from 1 → 0."], watchOut: ["Never erase the Flash sector holding your active running program."], syntax: "HAL_IWDG_Refresh(&hiwdg);", sources: STM_SRC },
  { summary: "Unite DHT22, potentiometer, PC13 button, RGB PWM, buzzer, I2C LCD, and USART2 in a clean capstone state machine.", points: ["Separate NORMAL, WARNING, and ALARM states cleanly.", "Check that sampling and control both made progress before refreshing the watchdog."], watchOut: ["Verify every peripheral shares a common ground before powering up."], syntax: "HAL_IWDG_Refresh(&hiwdg); // bottom of main state loop", sources: STM_SRC },
]);
