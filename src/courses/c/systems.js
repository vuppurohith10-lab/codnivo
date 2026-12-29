// Append stable IDs. Placement in the teaching sequence lives in catalog.js.
const cpp = "https://en.cppreference.com/w/c/";
const gcc = "https://gcc.gnu.org/onlinedocs/gcc/";
const rows = [
  [
    "Error paths and exit status",
    "Report a failed operation",
    "A function can fail even when the program compiles. puts returns EOF on failure. A stream may also buffer a successful write until it is flushed. Check both results before reporting success. An error message goes to stderr so a tool reading stdout never treats it as data.",
    "Start with the normal path. Then follow the return value from a failed write to the process exit status. A diagnostic is best effort because the error stream can fail too.",
    {
      EOF: "A negative integer sentinel for end of input or an I/O failure.",
      fflush: "Sends buffered output to its destination and reports failure.",
      EXIT_FAILURE: "A portable unsuccessful termination status.",
    },
    `#include <stdlib.h>
int main(void) {
    if (puts("Ready") == EOF || fflush(stdout) == EOF) {
        fputs("Could not deliver report\\n", stderr);
        return EXIT_FAILURE;
    }
    return EXIT_SUCCESS;
}`,
    "Ready",
    "Replace the condition temporarily with 1. Which stream gets the diagnostic and which status reaches the caller?",
    [
      "Why check fflush after puts succeeds?",
      "Buffered output can still fail",
      "It clears input",
      "It rewinds the file",
      "A buffered write may only reach the destination during a flush.",
    ],
    cpp + "io/fflush",
  ],
  [
    "Signed and unsigned conversions",
    "Compare a count with a limit",
    "An int and an unsigned int have the same conversion rank. Mixing them in a comparison converts the int to unsigned. A negative value then becomes a large positive value. Test the lower bound first and convert only after proving that the value is nonnegative.",
    "With a count of −1, short-circuit evaluation skips the cast. With a count of 3, the second test checks the upper bound. This rule also matters when an API returns a signed error and a length uses size_t.",
    {
      rank: "Ordering used in the usual arithmetic conversions.",
      unsigned: "An integer type whose values start at zero.",
      cast: "An explicit conversion that may change the value.",
    },
    `int main(void) {
    int count = -1;
    unsigned limit = 4;
    if (count >= 0 && (unsigned)count <= limit)
        puts("In range");
    else
        puts("Out of range");
    return 0;
}`,
    "Out of range",
    "Test −1, 0, 4 and 5. Explain why casting first would hide the original sign.",
    [
      "What must you check before converting a signed count to unsigned?",
      "Whether it is negative",
      "The terminal width",
      "The pointer address",
      "An unsigned conversion cannot preserve the sign of a negative count.",
    ],
    cpp + "language/conversion",
  ],
  [
    "Object lifetime and ownership",
    "Keep the result alive",
    "Scope controls where a name is visible. Lifetime controls when its object exists. An automatic local array dies on return, even if a pointer to it escaped. Let the caller own storage and lend it to a function for the duration of one call.",
    "Here the caller owns four bytes. The function checks capacity before copying three letters and their terminating zero. A pointer parameter does not carry its array length.",
    {
      lifetime: "The interval in which an object exists.",
      capacity: "Number of bytes available in this buffer.",
      borrow: "Use of caller-owned storage without freeing or retaining it.",
    },
    `#include <string.h>
static int label(char *out, size_t capacity) {
    const char text[] = "Ada";
    if (!out || capacity < sizeof text) return 0;
    memcpy(out, text, sizeof text);
    return 1;
}
int main(void) {
    char name[4];
    if (!label(name, sizeof name)) return 1;
    puts(name);
    return 0;
}`,
    "Ada",
    "Set the capacity to 3. Verify that the function refuses the copy without changing the destination.",
    [
      "When does the local text array cease to exist?",
      "When label returns",
      "At the end of main",
      "When out is freed",
      "An automatic object lives until execution leaves its enclosing block.",
    ],
    cpp + "language/lifetime",
  ],
  [
    "Macros and single evaluation",
    "Square a counter safely",
    "A function-like macro substitutes tokens. Parentheses fix precedence but cannot stop repeated evaluation. A macro that multiplies its argument by itself would substitute a counter increment twice, causing unsequenced changes and undefined behavior. Use a typed function for computation.",
    "The preprocessor selects the default count. The function receives a value, so the increment happens just once. Unsigned multiplication wraps modulo one more than the type maximum. Choose a wider or checked calculation when wrap is unacceptable.",
    {
      "#ifndef": "Includes a block only if the macro is undefined.",
      inline: "Allows an inline definition without promising call elimination.",
      static: "Here the helper has internal linkage.",
    },
    `#ifndef START
#define START 3u
#endif
static inline unsigned square(unsigned n) { return n * n; }
int main(void) {
    unsigned i = START;
    unsigned result = square(i++);
    printf("%u %u\\n", result, i);
    return 0;
}`,
    "9 4",
    "On a local build pass -DSTART=5u. Predict the pair before compiling.",
    [
      "How many times is i++ evaluated in this function call?",
      "Once",
      "Twice",
      "Never",
      "The parameter stores the value of a single argument evaluation.",
    ],
    cpp + "preprocessor/replace",
  ],
  [
    "Linker flags and translation units",
    "Connect a declaration to a definition",
    "A header declares a shared interface. Each source file that includes it forms a translation unit after preprocessing. Compilation checks types and produces object files. Linking resolves references to definitions. Keep one external definition and include the same guarded header in both files.",
    "The browser compiles one file. Locally, put the declaration in fare.h with an include guard. Put the definition in fare.c and main in main.c, including the header in each and stdio.h in main.c. Run cc -std=c17 -Wall -c main.c fare.c then cc main.o fare.o -o trip. Removing fare.o leaves an unresolved symbol. On GNU systems that require libm, place -lm after the objects using it.",
    {
      extern: "Declares a function with external linkage here.",
      "-c": "Stops before the linker runs.",
      "-l": "Asks the linker to search a named library.",
    },
    `extern unsigned fare(unsigned trips);
int main(void) {
    printf("%u\\n", fare(3));
    return 0;
}
unsigned fare(unsigned trips) { return trips * 10u; }`,
    "30",
    "Remove the definition but keep the declaration. Identify whether compilation or linking first fails.",
    [
      "Which step resolves the call to fare across object files?",
      "Linking",
      "Preprocessing",
      "Formatting",
      "The linker uses symbol definitions from the supplied objects and libraries.",
    ],
    gcc + "Link-Options.html",
  ],
  [
    "Struct APIs and value semantics",
    "Return a result with a status",
    "A struct can bundle related arguments or carry both a result and a status. Passing by value copies the fields. Passing a pointer lets the function access the caller’s object. Copying a pointer field copies the address only, so ownership must still be documented.",
    "This function accepts a batch by value. A failed division returns a zero status. Zero itself is a valid quotient, so the caller cannot infer success from the numeric field.",
    {
      typedef: "Defines a name for a type.",
      status: "A separate field that describes success or failure.",
      const: "Prevents modification through a qualified lvalue.",
    },
    `typedef struct { unsigned total, count; } Batch;
typedef struct { int ok; unsigned value; } Result;
static Result average(Batch b) {
    if (!b.count) return (Result){0, 0};
    return (Result){1, b.total / b.count};
}
int main(void) {
    const Batch b = {10, 2};
    Result r = average(b);
    if (!r.ok) return 1;
    printf("%u\\n", r.value);
    return 0;
}`,
    "5",
    "Compare {0, 2} with {0, 0}. Both have a zero result field. Which is successful?",
    [
      "Which field distinguishes a valid zero from failure?",
      "ok",
      "total",
      "value",
      "A separate status preserves the full result domain.",
    ],
    cpp + "language/struct",
  ],
  [
    "Variadic functions and promotions",
    "Read a counted argument list",
    "The ellipsis allows additional arguments but supplies no runtime type or count information. The caller must honor the contract. A float becomes double and many narrow integers become int. Reading a missing argument or using the wrong promoted type can cause undefined behavior.",
    "The named count initializes the traversal. Each va_arg reads one double. End every initialized list with va_end and use va_copy for an independent traversal. Prefer a typed array when the inputs are homogeneous.",
    {
      va_list: "State for traversing the variable argument list.",
      va_start: "Initializes the traversal after the last named parameter.",
      va_arg: "Retrieves the next argument using its promoted type.",
      va_end: "Finishes an initialized traversal.",
    },
    `#include <stdarg.h>
static double total(int count, ...) {
    va_list args;
    va_start(args, count);
    double sum = 0;
    for (int i = 0; i < count; ++i)
        sum += va_arg(args, double);
    va_end(args);
    return sum;
}
int main(void) {
    printf("%.1f\\n", total(2, 1.5f, 2.0));
    return 0;
}`,
    "3.5",
    "Add a third double and update the count. Rewrite the interface with an array and its length.",
    [
      "Which type retrieves the promoted 1.5f argument?",
      "double",
      "float",
      "int",
      "Default argument promotions convert float to double for a variadic argument.",
    ],
    cpp + "variadic/va_arg",
  ],
  [
    "Object patterns and callback ABIs",
    "Pair behavior with state",
    "A C object pattern can pair a state pointer with a typed function pointer. This lets one interface call different implementations. The caller must preserve the state lifetime, pass the correct concrete type and use a compatible function signature.",
    "An ABI specifies how calls cross binary boundaries, including registers, stack layout and struct returns. On x86-64 the Microsoft and System V conventions can differ. A cast cannot bridge them. Use matching compiler declarations and a wrapper compiled for the target. This portable example uses the default ABI.",
    {
      ABI: "Application binary interface between compiled components.",
      callback: "A function called through a supplied function pointer.",
      context: "State passed back to the callback for this object.",
    },
    `typedef struct { void *state; void (*tick)(void *); } Device;
static void increment(void *state) {
    unsigned *count = state;
    ++*count;
}
int main(void) {
    unsigned count = 0;
    Device d = {&count, increment};
    d.tick(d.state);
    printf("%u\\n", count);
    return 0;
}`,
    "1",
    "Create a second counter and device. Tick the first device twice and verify that the other count stays zero.",
    [
      "What must match when invoking a callback?",
      "Its compatible type and calling convention",
      "Its variable name",
      "Its source filename",
      "Both sides need the same argument types and binary calling rules.",
    ],
    gcc + "x86-Function-Attributes.html",
  ],
  [
    "Padding, packing and bit-fields",
    "Encode a small status word",
    "Compilers can insert padding to align members. A packing directive is compiler-specific and can leave fields unaligned. Bit-field order and allocation units depend on the implementation. Writing a raw struct to a wire format exposes those choices and can expose padding bytes.",
    "Use the bit-fields only as local values. Define a separate external format with the alarm in bit 0 and the mode in bits 1 to 3. For multi-byte fields also choose a byte order. Use sizeof and offsetof on ordinary fields to inspect layout locally.",
    {
      padding: "Unused space between members or at the end of a struct.",
      alignment: "Address requirement of an object type.",
      mask: "A pattern selecting the bits to keep.",
    },
    `struct Status { unsigned alarm : 1; unsigned mode : 3; };
int main(void) {
    struct Status s = {1, 3};
    unsigned word = (s.alarm & 1u) | ((s.mode & 7u) << 1);
    printf("%u\\n", word);
    return 0;
}`,
    "7",
    "Decode mode using a shift and a mask. Test modes 0 and 7 with each alarm value.",
    [
      "Which step determines the wire layout?",
      "Explicit masks and shifts",
      "Field declaration order alone",
      "Removing padding alone",
      "The expression assigns each bit independently of the struct representation.",
    ],
    gcc + "Structure-Layout-Pragmas.html",
  ],
  [
    "Strict aliasing and type punning",
    "Inspect an object representation",
    "An object generally cannot be accessed through an unrelated lvalue type. Casting a pointer does not fix aliasing or alignment. Character types may examine representation bytes. memcpy can copy them without an incompatible dereference. Arbitrary bytes may still be invalid for a chosen destination type.",
    "Copy an unsigned value to a byte array and back into the same type. The byte order may vary, but the round trip preserves the value. This technique alone does not define a portable file format or guarantee that a float uses IEEE encoding.",
    {
      aliasing: "Different expressions accessing the same stored object.",
      memcpy: "Copies a specified byte count between nonoverlapping regions.",
      representation: "Bytes used to store an object value.",
    },
    `#include <string.h>
int main(void) {
    unsigned original = 513, restored;
    unsigned char bytes[sizeof original];
    memcpy(bytes, &original, sizeof bytes);
    memcpy(&restored, bytes, sizeof restored);
    printf("%u\\n", restored);
    return 0;
}`,
    "513",
    "Print each byte as an unsigned integer. Which parts of the output could vary between compilers?",
    [
      "Which array can inspect representation bytes?",
      "unsigned char[]",
      "An unrelated struct array",
      "A float array cast over the original",
      "Character types have special permission to inspect object representations.",
    ],
    cpp + "language/object",
  ],
  [
    "Flexible array members",
    "Allocate a variable-sized packet",
    "A flexible array is a final member whose length comes from the allocation. sizeof the struct does not include a payload. Check addition and multiplication before allocating, track the count separately and access only initialized elements within that count.",
    "Reserve the header before dividing the remaining byte budget by the element size. The length guard prevents wrapping to a too-small allocation. A struct assignment alone does not copy the flexible payload.",
    {
      SIZE_MAX: "Largest value representable by size_t.",
      payload: "Elements following the fixed members.",
      free: "Releases storage once its owner is finished.",
    },
    `#include <stdlib.h>
#include <stdint.h>
struct Packet { size_t count; unsigned data[]; };
static struct Packet *make(size_t n) {
    struct Packet *p;
    if (n > (SIZE_MAX - sizeof *p) / sizeof p->data[0])
        return NULL;
    p = malloc(sizeof *p + n * sizeof p->data[0]);
    if (p) p->count = n;
    return p;
}
int main(void) {
    struct Packet *p = make(2);
    if (!p) return 1;
    for (size_t i = 0; i < p->count; ++i) p->data[i] = 7;
    printf("%u\\n", p->data[1]);
    free(p);
    return 0;
}`,
    "7",
    "Guard the final read with count > 1 and try lengths 0 and 1. Why does sizeof alone give no payload length?",
    [
      "When must the size check happen?",
      "Before arithmetic can wrap",
      "After writing the payload",
      "Only after malloc fails",
      "Overflow can request too little storage even when allocation succeeds.",
    ],
    cpp + "language/struct",
  ],
  [
    "The C memory model and atomics",
    "Separate a counter from a publication signal",
    "Two threads accessing the same memory location without synchronization can cause a data race when at least one access writes and they are not both atomic. Such a race has undefined behavior. volatile alone provides no thread synchronization.",
    "This single-thread demonstration performs an indivisible update. Relaxed order is appropriate for an independent counter. To publish other data, a release store paired with an acquire load that reads from it can establish visibility. Check target support for C atomics and threading before using them.",
    {
      atomic: "An operation indivisible with respect to other atomic accesses.",
      relaxed: "An ordering that does not publish other objects.",
      synchronization: "Rules that order accesses between threads.",
    },
    `#include <stdatomic.h>
int main(void) {
    atomic_uint events = ATOMIC_VAR_INIT(4u);
    unsigned prior = atomic_fetch_add_explicit(
        &events, 1u, memory_order_relaxed);
    printf("%u %u\\n", prior, atomic_load(&events));
    return 0;
}`,
    "4 5",
    "Perform a second increment. Predict both prior values. Explain why the counter cannot by itself publish an unrelated array.",
    [
      "What does relaxed fetch-add guarantee here?",
      "An indivisible counter update",
      "Visibility of all unrelated data",
      "Thread creation",
      "Atomicity of one counter is distinct from synchronization of other objects.",
    ],
    cpp + "atomic/memory_order",
  ],
];
export const systems = rows.map(
  (
    [title, example, plain, detail, keywords, code, expected, exercise, q, url],
    i,
  ) => ({
    id: 184 + i,
    title,
    example,
    heading: example,
    plain,
    detail,
    keywords,
    code: "#include <stdio.h>\n" + code,
    expected,
    input: "",
    exercise,
    q,
    body: "",
    reference: [
      (url.startsWith(gcc) ? "GCC" : "cppreference") + " · " + title,
      url,
    ],
  }),
);
