// New IDs are appended so existing bookmarks, grades and drafts still resolve.
const manual = (fn) => [
  "Linux manual · " + fn,
  "https://man7.org/linux/man-pages/man3/" + fn + ".3.html",
];
const data = [
  [
    "Validate a number",
    "Reject a damaged order number",
    "strtol",
    "Imagine an order form that expects a quantity from 1 to 99. Reading just the first two digits of 12x would accept a mistake. strtol tells you where it stopped. Reject an empty conversion, leftover text, overflow and values outside the allowed range.",
    {
      strtol: "Reads a long integer from text.",
      end: "Points to the first character that was not converted.",
      ERANGE: "Means the result was outside the range of the type.",
    },
    `#include <stdlib.h>
#include <errno.h>
int main(void) {
    char text[] = "12x", *end;
    errno = 0;
    long n = strtol(text, &end, 10);
    if (end == text || *end != '\\0' || errno == ERANGE || n < 1 || n > 99)
        puts("Check quantity");
    else
        printf("%ld items", n);
    return 0;
}`,
    "Check quantity",
    "Try 12, 0 and 100. Which one should the shop accept?",
    [
      "Where does conversion stop in 12x?",
      "At x",
      "At 1",
      "After x",
      "The letter x is not a decimal digit. The end pointer lets us detect it.",
    ],
  ],
  [
    "Size a text buffer",
    "Print a locker label",
    "snprintf",
    "A locker label needs space for the text and a final zero byte. snprintf limits how much is written. Its return value tells us how many characters we needed, excluding that final byte. Check for a negative result first, then check whether the label fits.",
    {
      buffer: "An array reserved for the resulting text.",
      sizeof: "Counts the available bytes in this array.",
      truncation: "Part of the text was cut off to stay within the limit.",
    },
    `int main(void) {
    char label[7];
    int n = snprintf(label, sizeof label, "ID-%d", 245);
    if (n < 0) puts("Format error");
    else if ((size_t)n >= sizeof label) puts("Label too long");
    else puts(label);
    return 0;
}`,
    "ID-245",
    "Try a shorter ID and compare the number of bytes needed.",
    [
      "How many bytes hold ID-245 as a C string?",
      "7",
      "6",
      "5",
      "Six visible characters need one more byte for the terminator.",
    ],
  ],
  [
    "Search a sorted list",
    "Find an item by product ID",
    "bsearch",
    "When a list is sorted, a comparison can rule out half of the remaining entries. The standard bsearch function needs the key, the array, its length, the size of one entry and a comparison function. It returns a pointer to a match or NULL. Check the pointer before using it.",
    {
      key: "The product number we want to find.",
      comparator:
        "Returns a negative number, zero or a positive number to describe order.",
      NULL: "Here this means no product matched the key.",
    },
    `#include <stdlib.h>
int compare(const void *a, const void *b) {
    int x = *(const int *)a, y = *(const int *)b;
    return (x > y) - (x < y);
}
int main(void) {
    int ids[] = {12, 24, 38, 49, 57}, key = 38;
    int *item = bsearch(&key, ids, 5, sizeof ids[0], compare);
    if (item) printf("Found %d", *item);
    else puts("Not found");
    return 0;
}`,
    "Found 38",
    "Try key 42 and check the missing-item path.",
    [
      "What must match the array’s sort order?",
      "The comparison function",
      "The number of keys",
      "The output format",
      "The comparison tells the search which side can still contain the key.",
    ],
  ],
  [
    "Test the boundaries",
    "Check a delivery fee",
    "assert",
    "A discount starts at Rs 500. Test the exact amount and the numbers on either side. An assertion checks something the developer expects to be true. It can disappear when NDEBUG is defined, so keep user input checks and state changes outside assertions.",
    {
      assert: "Stops a debug build if a condition is false.",
      boundary: "A value where the program changes its decision.",
      regression: "An old problem that appeared again after a change.",
    },
    `#include <assert.h>
int fee(int total) { return total >= 500 ? 0 : 40; }
int main(void) {
    assert(fee(499) == 40);
    assert(fee(500) == 0);
    assert(fee(501) == 0);
    printf("Delivery at 500 costs %d", fee(500));
    return 0;
}`,
    "Delivery at 500 costs 0",
    "Change the threshold to 600 and update the three test cases.",
    [
      "Which value catches a mistaken > instead of >= at 500?",
      "500",
      "499",
      "501",
      "Both versions agree above and below the boundary. They disagree exactly at 500.",
    ],
  ],
  [
    "Capstone · Inventory manager",
    "Process sales without losing stock",
    "assert",
    "Build a small inventory tool. Keep each product’s ID and stock together. Put the rules in a function that checks the whole order before changing any quantity. A failed sale must leave stock untouched. Try selling everything, selling one extra and requesting a negative amount.",
    {
      invariant: "A rule that must stay true after every sale.",
      transaction:
        "A change that either finishes completely or leaves the old state intact.",
      test: "A known example with an expected result.",
    },
    `#include <assert.h>
typedef struct { int id, stock; } Product;
int sell(Product *p, int qty) {
    if (!p || qty <= 0 || qty > p->stock) return 0;
    p->stock -= qty;
    return 1;
}
int main(void) {
    Product tea = {12, 8};
    int sold = sell(&tea, 3);
    if (!sold) return 1;
    int extra = sell(&tea, 6);
    if (extra) return 1;
    assert(tea.stock == 5);
    printf("Item %d has %d left", tea.id, tea.stock);
    return 0;
}`,
    "Item 12 has 5 left",
    "Add another product. Find it by ID and verify that selling it does not change the tea stock.",
    [
      "What happens when a sale exceeds stock?",
      "Stock stays unchanged",
      "Stock becomes zero",
      "Stock becomes negative",
      "The guard returns before subtracting the invalid quantity.",
    ],
  ],
];
export const capstone = data.map(
  ([title, example, fn, plain, keywords, code, expected, exercise, q], i) => ({
    id: 173 + i,
    title,
    heading: example,
    example,
    plain,
    body: "",
    keywords,
    code: "#include <stdio.h>\n" + code,
    expected,
    input: "",
    exercise,
    detail: exercise,
    reference: manual(fn),
    q,
  }),
);
