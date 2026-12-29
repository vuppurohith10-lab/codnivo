// Render the complete helper in the learner's self-contained C file.
// Consume whole tokens, rejecting overlong input instead of splitting a prefix.
function reader(decimal, exercise = false) {
  return String.raw`#include <ctype.h>
#include <errno.h>
${decimal ? "#include <math.h>" : "#include <limits.h>"}
#include <stdlib.h>

// 1 = valid, 0 = clean end, -1 = bad token or stream error
static int ${decimal ? "read_number(double" : "read_int(int"} *out) {
    int c;
    do { c = getchar(); } while (isspace(c));
    if (c == EOF) return ferror(stdin) ? -1 : 0;

    char text[32];
    size_t n = 0;
    do {
        if (c == 0 || n == sizeof text - 1) return -1;
        text[n++] = (char)c;
        c = getchar();
    } while (c != EOF && !isspace(c));
    if (ferror(stdin)) return -1;
    text[n] = '\0';

    char *end;
    errno = 0;
    ${
      decimal
        ? `double value = strtod(text, &end);
    if (end == text || *end || errno == ERANGE || !isfinite(value))
        return -1;
    if (fabs(value) > 1e9 || (value != 0 && fabs(value) < 1e-9))
        return -1;
    *out = value;`
        : `long value = strtol(text, &end, 10);
    if (end == text || *end || errno == ERANGE ||
        value < ${exercise ? "-1000" : "INT_MIN"} || value > ${exercise ? "1000" : "INT_MAX"}) return -1;
    *out = (int)value;`
    }
    return 1;
}`;
}
export const readInt = reader(false);
export const readNumber = reader(true);
export const exerciseInt = reader(false, true);

export const seatCount = String.raw`#include <stdio.h>
#include <stdlib.h>
#include <errno.h>
#include <string.h>

int main(void) {
    char line[32], *end;
    if (!fgets(line, sizeof line, stdin) || !strchr(line, '\n')) {
        fputs("Supply one short line with a newline.\n", stderr);
        return EXIT_FAILURE;
    }
    errno = 0;
    long count = strtol(line, &end, 10);
    if (end == line || *end != '\n' || errno == ERANGE ||
        count < 1 || count > 100) {
        fputs("Enter 1 to 100\n", stderr);
        return EXIT_FAILURE;
    }
    if (printf("Rs %ld\n", count * 50) < 0 || fflush(stdout) == EOF)
        return EXIT_FAILURE;
    return EXIT_SUCCESS;
}`;

export const calculator = String.raw`#include <stdio.h>
#include <stdlib.h>
#include <errno.h>
#include <string.h>
#include <math.h>

static int number(char **cursor, double *out) {
    char *end;
    errno = 0;
    double x = strtod(*cursor, &end);
    if (end == *cursor || errno == ERANGE || !isfinite(x)) return 0;
    if (fabs(x) > 1e9 || (x != 0 && fabs(x) < 1e-9)) return 0;
    *cursor = end;
    *out = x;
    return 1;
}
int main(void) {
    char line[128], *p = line;
    double a, b, result;
    if (!fgets(line, sizeof line, stdin) || !strchr(line, '\n') ||
        !number(&p, &a)) return EXIT_FAILURE;
    p += strspn(p, " \t");
    char op = *p++;
    if (op == '\n' || !number(&p, &b) || *p != '\n') return EXIT_FAILURE;
    switch (op) {
        case '+': result = a + b; break;
        case '-': result = a - b; break;
        case '*': result = a * b; break;
        case '/':
            if (b == 0) {
                fputs("Cannot divide by zero\n", stderr);
                return EXIT_FAILURE;
            }
            result = a / b;
            break;
        default: return EXIT_FAILURE;
    }
    if (printf("%.2f\n", result) < 0 || fflush(stdout) == EOF)
        return EXIT_FAILURE;
    return EXIT_SUCCESS;
}`;

// Expected behavior of the unedited lesson. Never replace a learner's code.
export const inputTrials = {
  15: [
    ["Minimum", "1", "One ticket costs Rs 50."],
    ["Maximum", "100", "One hundred tickets cost Rs 5000."],
    ["Trailing text", "3x", "Reject the entire token. The x is left over."],
    [
      "Too long",
      "9".repeat(40),
      "Reject the incomplete line before conversion.",
    ],
    ["Empty", "", "A blank line has no digits. Report failure."],
  ],
  17: [
    ["Two words", "Mira Kochi", "The greeting contains both words."],
    [
      "Missing city",
      "Mira",
      "The second word is required. Stop before printing.",
    ],
    [
      "Long name",
      "X".repeat(24) + " Kochi",
      "The name exceeds the allowed 23 bytes. Reject the record.",
    ],
  ],
  26: [
    ["Quotient", "450 / 3", "Each share is 150.00."],
    [
      "Zero divisor",
      "5 / 0",
      "Report the invalid divisor and exit unsuccessfully.",
    ],
    [
      "Nonfinite",
      "nan + 2",
      "Reject the first operand before evaluating the operation.",
    ],
    ["Extra text", "1 + 2x", "The second operand must end at the newline."],
  ],
  39: [
    [
      "Empty wallet",
      "-100 -1",
      "Accept the first withdrawal. Reject the second and keep the balance at zero.",
    ],
    [
      "Limit",
      "9900 1",
      "The first deposit reaches 10000. Reject the next unit.",
    ],
    ["Bad amount", "12x", "The balance must not change on a malformed amount."],
  ],
  41: [
    ["Three readings", "-2 0 7", "The second reading is zero."],
    ["Missing value", "3 4", "Fail before using the incomplete array."],
    [
      "Overflow",
      "4 999999999999999999999 2",
      "Reject the out-of-range value before storing it.",
    ],
  ],
  69: [
    ["Valid", "4", "Four guests cost Rs 200."],
    ["Zero", "0", "Reject a booking for zero guests."],
    ["Bad suffix", "4abc", "Do not price a numeric prefix."],
  ],
};
