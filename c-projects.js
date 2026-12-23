// Additional classic C17 lessons (IDs 178-183) appended so existing bookmarks,
// drafts and submitted assessments remain unchanged.
const ref = (label, path) => [
  "cppreference · " + label,
  "https://en.cppreference.com/c/" + path,
];

const rows = [
  [
    "Comments & escape sequences",
    "Format a clean receipt note",
    "Escape sequences",
    "Comments explain why your code exists and are ignored by the compiler. Use // for a single-line note and /* ... */ for a multi-line note. Inside double quotes, escape sequences like \\n, \\t, \\\" and \\\\ print special characters such as new lines, tabs, quotes and backslashes.",
    {
      "// comment": "Ignored by the compiler until the end of the line.",
      "/* ... */": "Multi-line comment block ignored by the compiler.",
      "\\n and \\t": "Start a new line or jump to the next tab stop.",
    },
    `#include <stdio.h>
/* Print a formatted cafe receipt header. */
int main(void) {
    // Use \\t for columns and \\" for literal double quotes.
    printf("Item\\t\\tQty\\n");
    printf("\\"Espresso\\"\\t2\\n");
    printf("Folder: C:\\\\cafe\\n");
    return 0;
}`,
    'Item\t\tQty\n"Espresso"\t2\nFolder: C:\\cafe',
    "Add a second menu item line using \\t so the quantity lines up.",
    [
      "Which escape sequence prints a literal double quote inside a string?",
      '\\"',
      "\\n",
      "\\\\",
      'A backslash tells C that the next quote is printed text rather than the end of the string.',
    ],
    ref("escape sequences", "language/escape"),
  ],
  [
    "Augmented assignment operators",
    "Track a running wallet balance",
    "+=, -=, *=, /=, %=",
    "Instead of repeating a variable on both sides like total = total + 50, C gives you augmented assignment shortcuts: +=, -=, *=, /= and %=. They update the variable in place and make running totals, discounts and counters much shorter and clearer.",
    {
      "+=": "Adds the right side to the variable and stores the result.",
      "-=": "Subtracts the right side from the variable in place.",
      "%=": "Replaces the variable with the remainder after division.",
    },
    `#include <stdio.h>
int main(void) {
    int balance = 100;
    balance += 50; // deposit
    balance -= 30; // coffee
    balance *= 2;  // cashback double day
    balance %= 100; // keep only the last two digits
    printf("Remainder: %d\\n", balance);
    return 0;
}`,
    "Remainder: 40",
    "Change *= 2 to /= 2 and predict the remainder before running.",
    [
      "If x is 10, what is x after x *= 3; x -= 4;?",
      "26",
      "30",
      "18",
      "10 * 3 gives 30, and subtracting 4 leaves 26.",
    ],
    ref("assignment operators", "language/operator_assignment"),
  ],
  [
    "Hypotenuse & circle calculator",
    "Measure a circular rug and a ramp",
    "sqrt and PI",
    "The math.h library lets C compute square roots and powers accurately with double values. To find a circle's circumference use 2 * PI * r, and to find a right triangle's hypotenuse use sqrt(a * a + b * b). Remember to link with -lm when compiling with GCC on Linux.",
    {
      "sqrt(x)": "Returns the nonnegative square root of x as a double.",
      "const double": "Stores a named constant like PI that cannot be modified.",
      "%.2f": "Displays a floating-point number with two decimal places.",
    },
    `#include <stdio.h>
#include <math.h>
int main(void) {
    const double PI = 3.14159265;
    double radius = 5.0;
    double a = 3.0, b = 4.0;
    double circumference = 2.0 * PI * radius;
    double hypotenuse = sqrt(a * a + b * b);
    printf("Circumference: %.2f\\n", circumference);
    printf("Hypotenuse: %.2f\\n", hypotenuse);
    return 0;
}`,
    "Circumference: 31.42\nHypotenuse: 5.00",
    "Try sides 6.0 and 8.0 and verify the hypotenuse prints 10.00.",
    [
      "Which formula gives the circumference of a circle with radius r?",
      "2 * PI * r",
      "PI * r * r",
      "sqrt(r + r)",
      "PI * r * r calculates area; multiplying the diameter (2 * r) by PI gives the circumference.",
    ],
    ref("sqrt", "numeric/math/sqrt"),
  ],
  [
    "String functions",
    "Combine and compare text labels",
    "string.h",
    "Strings in C are null-terminated char arrays, so you cannot join or compare them with + or ==. Include string.h for strlen (length), strcpy (copy), strcat (append) and strcmp (compare, returning 0 when equal). Always ensure the destination buffer is large enough.",
    {
      strlen: "Counts characters before the ending '\\0' terminator.",
      strcat: "Appends one string onto the end of another buffer.",
      strcmp: "Returns 0 when two strings contain the exact same text.",
    },
    `#include <stdio.h>
#include <string.h>
int main(void) {
    char label[24] = "Unit-";
    strcat(label, "A1");
    printf("%s (len %zu)\\n", label, strlen(label));
    if (strcmp(label, "Unit-A1") == 0)
        puts("Match");
    return 0;
}`,
    "Unit-A1 (len 7)\nMatch",
    "Change \"A1\" to \"B2\" and check what strcmp returns instead of 0.",
    [
      "What does strcmp(\"cat\", \"cat\") return?",
      "0",
      "1",
      "3",
      "A return value of 0 means both strings are identical character for character.",
    ],
    ref("string library", "string/byte"),
  ],
  [
    "Swap & sort an array",
    "Bubble sort scores from lowest to highest",
    "swap and bubble sort",
    "To swap two values in C, save the first in a temporary variable so you do not overwrite it. Bubble sort repeats passes across an array, swapping neighboring values that are out of order until the largest values settle at the end.",
    {
      temp: "Holds one value safely while two positions trade places.",
      "bubble sort": "Repeatedly compares and swaps adjacent array elements.",
      "n - 1 - i": "Skips the sorted tail already placed on earlier passes.",
    },
    `#include <stdio.h>
int main(void) {
    int scores[] = {42, 15, 38, 9, 27};
    int n = 5;
    for (int i = 0; i < n - 1; i++) {
        for (int j = 0; j < n - 1 - i; j++) {
            if (scores[j] > scores[j + 1]) {
                int tmp = scores[j];
                scores[j] = scores[j + 1];
                scores[j + 1] = tmp;
            }
        }
    }
    for (int i = 0; i < n; i++)
        printf("%d ", scores[i]);
    return 0;
}`,
    "9 15 27 38 42",
    "Change > to < in the comparison to sort from highest to lowest.",
    [
      "Why do we need a temporary variable when swapping a and b?",
      "To avoid overwriting a before copying it to b",
      "To convert int to double",
      "To stop the loop early",
      "Writing a = b directly destroys the old value of a unless you save it first.",
    ],
    ref("arrays", "language/array"),
  ],
  [
    "Tic Tac Toe game",
    "Check rows, columns and diagonals on a 3x3 board",
    "2D board logic",
    "A Tic Tac Toe board is naturally a 3x3 char array. A winner function checks all three rows, all three columns and both diagonals for three matching non-space symbols. Splitting board display and win checking into helper functions keeps game code readable.",
    {
      "board[3][3]": "2D character array representing rows and columns.",
      "winner()": "Checks rows, columns and diagonals and returns 'X', 'O' or ' '.",
      diagonal: "Cells (0,0)-(1,1)-(2,2) and (0,2)-(1,1)-(2,0).",
    },
    `#include <stdio.h>
char winner(char b[3][3]) {
    for (int i = 0; i < 3; i++) {
        if (b[i][0] != ' ' && b[i][0] == b[i][1] && b[i][1] == b[i][2])
            return b[i][0];
        if (b[0][i] != ' ' && b[0][i] == b[1][i] && b[1][i] == b[2][i])
            return b[0][i];
    }
    if (b[0][0] != ' ' && b[0][0] == b[1][1] && b[1][1] == b[2][2])
        return b[0][0];
    if (b[0][2] != ' ' && b[0][2] == b[1][1] && b[1][1] == b[2][0])
        return b[0][2];
    return ' ';
}
int main(void) {
    char board[3][3] = {
        {'X', 'O', ' '},
        {' ', 'X', 'O'},
        {' ', ' ', 'X'}
    };
    for (int r = 0; r < 3; r++)
        printf("%c | %c | %c\\n", board[r][0], board[r][1], board[r][2]);
    char w = winner(board);
    if (w != ' ') printf("Winner: %c\\n", w);
    else puts("Draw or in progress");
    return 0;
}`,
    "X | O |  \n  | X | O\n  |   | X\nWinner: X",
    "Change the diagonal to O or remove one X to verify both outcomes.",
    [
      "Why does winner() check b[i][0] != ' ' before comparing equality?",
      "So three empty spaces do not count as a win",
      "Because spaces cannot be stored in char",
      "To skip the middle column",
      "Without checking for an empty cell, an unplayed row of spaces would match itself.",
    ],
    ref("multidimensional arrays", "language/array"),
  ],
];

export const cProjects = rows.map(
  (
    [title, example, heading, plain, keywords, code, expected, exercise, q, r],
    i,
  ) => ({
    id: 178 + i,
    title,
    heading,
    example,
    plain,
    body: "",
    keywords,
    code,
    expected,
    input: "",
    exercise,
    detail: exercise,
    reference: r,
    q,
  }),
);
