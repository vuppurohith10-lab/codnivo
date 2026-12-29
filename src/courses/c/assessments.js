import { exerciseInt } from "./input.js";
// Modules keep stable assessment IDs so adding a course won't change old scores.
// Input and output are fixtures for local practice, never sent to a native compiler.
import { questions } from "./practice.js";
import { modules, lessons } from "./catalog.js";

function quiz(lesson, prompt, answer, b, c, why) {
  const options = [b, c];
  options.splice((lesson + prompt.length) % 3, 0, answer);
  return {
    question: prompt,
    answer,
    options,
    why,
    source: questions[lesson].source,
  };
}

const extra = [
  [
    0,
    11,
    quiz(
      0,
      "Where does this C program begin running?",
      "main",
      "printf",
      "stdio.h",
      "The system calls main. The instructions inside it run in order.",
    ),
    quiz(
      11,
      "Which symbol ends a call to printf in a statement?",
      "Semicolon",
      "Comma",
      "Question mark",
      "A semicolon tells C that this statement is complete.",
    ),
  ],
  [
    12,
    15,
    quiz(
      14,
      "How many full groups of 4 fit into 19?",
      "4",
      "3",
      "5",
      "Four groups use 16 items. The three left over cannot fill another group.",
    ),
    quiz(
      13,
      "Which placeholder prints a whole number of type int?",
      "%d",
      "%s",
      "%f",
      "The d in %d requests a signed decimal integer.",
    ),
  ],
  [
    18,
    19,
    quiz(
      20,
      "What is the value of pow(2, 3)?",
      "8",
      "6",
      "9",
      "Multiply three copies of 2 together to get 8.",
    ),
    quiz(
      18,
      "Which header declares sqrt?",
      "math.h",
      "stdio.h",
      "time.h",
      "The standard maths header declares sqrt and pow.",
    ),
  ],
  [
    23,
    27,
    quiz(
      21,
      "Which test includes age 18 and every older age?",
      "age >= 18",
      "age > 18",
      "age == 18",
      "The equals sign includes 18. The greater-than sign includes older ages.",
    ),
    quiz(
      24,
      "What handles an unmatched switch value?",
      "default",
      "continue",
      "return",
      "A default label catches values that match no case.",
    ),
  ],
  [
    29,
    30,
    quiz(
      28,
      "Which part of greet(name) supplies a value to the function?",
      "name",
      "greet",
      "The closing bracket",
      "Here name is the argument. It supplies the value that greet receives.",
    ),
    quiz(
      31,
      "Why put a prototype before main?",
      "To describe a function before its first call",
      "To run it twice",
      "To print its result",
      "The declaration lets the compiler check a call before it sees the full definition.",
    ),
  ],
  [
    32,
    35,
    quiz(
      34,
      "What leaves the nearest loop immediately?",
      "break",
      "continue",
      "else",
      "break ends the loop. continue only skips to the next pass.",
    ),
    quiz(
      33,
      "How many values run from 0 through 3 inclusive?",
      "4",
      "3",
      "2",
      "The four values are 0, 1, 2 and 3.",
    ),
  ],
  [
    41,
    42,
    quiz(
      40,
      "What is the last valid index of int days[7]?",
      "6",
      "7",
      "8",
      "Seven slots are numbered 0 through 6.",
    ),
    quiz(
      43,
      "How many bytes does the string Cat need with its final zero?",
      "4",
      "3",
      "2",
      "There are three basic letters and one byte that marks the end.",
    ),
  ],
  [
    46,
    49,
    quiz(
      47,
      "With no explicit values, what number does the first enum name get?",
      "0",
      "1",
      "−1",
      "C starts at zero and increases the value by one for each following name.",
    ),
    quiz(
      48,
      "What groups a name and a price in one record?",
      "struct",
      "break",
      "double",
      "A structure stores several named fields together, even if their types differ.",
    ),
  ],
  [
    50,
    52,
    quiz(
      50,
      "Which expression gives the address of n?",
      "&n",
      "*n",
      "n + 1",
      "The address operator & tells you where the variable is stored.",
    ),
    quiz(
      51,
      "What should you call when finished with a file stream?",
      "fclose",
      "free",
      "printf",
      "fclose finishes pending writes and closes the stream.",
    ),
  ],
  [
    53,
    55,
    quiz(
      54,
      "Which function allocates zero-filled storage?",
      "calloc",
      "malloc",
      "free",
      "calloc sets the allocated bytes to zero before use.",
    ),
    quiz(
      56,
      "What does %02d display for the value 7?",
      "07",
      "70",
      "7.0",
      "The width is two and a leading zero fills the empty position.",
    ),
  ],
  [
    60,
    68,
    quiz(
      64,
      "What values does a C loop starting at 0 print while i < 3 with i++?",
      "0, 1, 2",
      "0, 1, 2, 3",
      "1, 2, 3",
      "The test fails before the loop can print 3.",
    ),
    quiz(
      62,
      "Which function can read spaces and limit the size of the input line?",
      "fgets",
      "puts",
      "strlen",
      "fgets accepts a buffer size and can read a line containing spaces.",
    ),
  ],
  [
    75,
    87,
    quiz(
      76,
      "Does strlen include the final zero byte?",
      "No",
      "Yes",
      "Only for empty strings",
      "The zero marks where to stop counting.",
    ),
    quiz(
      84,
      "Which type can hold both the byte returned by getchar and EOF?",
      "int",
      "char *",
      "unsigned char",
      "getchar returns an int so it can also signal the end of input.",
    ),
  ],
  [
    95,
    106,
    quiz(
      96,
      "Which prefix marks a hexadecimal number?",
      "0x",
      "0d",
      "0h",
      "For example, 0x10 means sixteen in decimal.",
    ),
    quiz(
      111,
      "What is 2 + 3 * 4?",
      "14",
      "20",
      "24",
      "Multiplication groups first. Add 2 to 12.",
    ),
  ],
  [
    120,
    123,
    quiz(
      125,
      "How can you skip one bad reading without ending a loop?",
      "continue",
      "break",
      "return",
      "continue skips the remaining steps of this pass and lets the loop keep going.",
    ),
    quiz(
      115,
      "Which switch label matches a value of 4?",
      "case 4:",
      "if 4:",
      "default 4:",
      "The case label names the value where execution starts.",
    ),
  ],
  [
    133,
    137,
    quiz(
      130,
      "Which return type can hold 2.5?",
      "double",
      "int",
      "void",
      "A double can hold a fractional value. An int stores whole numbers.",
    ),
    quiz(
      135,
      "Where is a variable declared inside a block normally visible?",
      "From its declaration to the end of that block",
      "Everywhere in every file",
      "Only on the declaration line",
      "A local name goes out of scope when its block ends.",
    ),
  ],
  [
    141,
    145,
    quiz(
      142,
      "If p points to the first item, which expression reads the third?",
      "p[2]",
      "p[3]",
      "p[1]",
      "The first item has index zero, so the third has index two.",
    ),
    quiz(
      149,
      "Which name usually gives the count of command-line entries?",
      "argc",
      "argv",
      "main",
      "argc holds the count. argv holds the strings.",
    ),
  ],
  [
    155,
    159,
    quiz(
      151,
      "Which operator selects a field from a structure value?",
      "Dot",
      "Star",
      "Plus",
      "A dot connects a record to a member, as in box.width.",
    ),
    quiz(
      158,
      "What does typedef give an existing type?",
      "Another name",
      "An extra byte",
      "A starting value",
      "An alias makes a type easier to name. It leaves its size unchanged.",
    ),
  ],
  [
    164,
    166,
    quiz(
      163,
      "What does an iterator remember between calls?",
      "The current position",
      "The compiler version",
      "The file name",
      "The position tells the next call which item to return.",
    ),
    quiz(
      162,
      "Why check the balance inside a payment function?",
      "To apply the same rule to each payment",
      "To erase the balance",
      "To approve every payment",
      "Putting the rule in one place stops callers from accidentally skipping that check.",
    ),
  ],
  [
    170,
    172,
    quiz(
      171,
      "What do you compare when two different keys land in the same hash slot?",
      "The stored keys",
      "The table size only",
      "The number of spaces",
      "A matching slot narrows the search. The full key identifies the correct record.",
    ),
    quiz(
      168,
      "Why pass a length with an array pointer?",
      "To tell the function how many items to read",
      "To sort the array",
      "To create a new array",
      "A pointer to the first item does not include the number of elements.",
    ),
  ],
];

// Each exercise supplies an editable program. The marked gap is replaced only
// when rendering the worked solution or testing the reference implementation.
function task(
  title,
  prompt,
  setup,
  fill,
  why,
  cases,
  before = "",
  start = 'int x;~if (read_int(&x) != 1) return 1;',
) {
  const lines = (s) => s.replaceAll("~", "\n");
  const main = [start, setup]
    .filter(Boolean)
    .join("~")
    .replaceAll("~", "\n    ");
  const numeric = main.includes("read_int(");
  const template =
    "#include <stdio.h>\n#include <stdlib.h>\n\n" +
    (main.includes("isspace(") ? "#include <ctype.h>\n" : "") +
    (numeric ? "// Exercise inputs are limited to -1000 through 1000 on this 32-bit int target.\nstatic int read_int(int *out);\n\n" : "") +
    (before ? lines(before) + "\n\n" : "") +
    "int main(void) {\n    " +
    main +
    "\n    return fflush(stdout) == EOF || ferror(stdout);\n}" +
    (numeric ? "\n\n" + exerciseInt : "");
  const code = template.replace("@", "/* Write your code here */");
  const solution = template.replace("@", fill.replaceAll("~", "\n    "));
  const tests = cases.map(([input, output]) => ({
    input: String(input),
    output: String(output),
  }));
  return { title, prompt, why, code, solution, tests, input: tests[0].input };
}
const pair = 'int x,y;~if (read_int(&x)!=1 || read_int(&y)!=1) return 1;';
const triple = 'int a[3];~for (int i=0; i<3; ++i) if (read_int(&a[i])!=1) return 1;';
const word = 'char s[32];~if (scanf("%31s",s)!=1) return 1;~int sep = getchar();~if (ferror(stdin) || (sep != EOF && !isspace(sep))) return 1;';
const tasks = [
  [
    task(
      "Print a ticket",
      "The starter reads a ticket number into x. Print Ticket, a space and the number.",
      "@",
      'printf("Ticket %d",x);',
      "The text stays the same. The %d placeholder prints the number stored in x.",
      [
        [1, "Ticket 1"],
        [12, "Ticket 12"],
        [50, "Ticket 50"],
      ],
    ),
    task(
      "Two-line receipt",
      "Print Fare on the first line and the amount x on the next line.",
      "@",
      'printf("Fare\\n%d",x);',
      "The newline moves the number to the line below Fare.",
      [
        [10, "Fare\n10"],
        [35, "Fare\n35"],
        [0, "Fare\n0"],
      ],
    ),
  ],
  [
    task(
      "Bus tickets",
      "Each ticket costs Rs 15. Print only the total for x tickets.",
      "@",
      'printf("%d",x*15);',
      "Multiply the number of tickets by 15 to get the whole bill.",
      [
        [3, 45],
        [0, 0],
        [8, 120],
      ],
    ),
    task(
      "Loose eggs",
      "Pack x eggs into boxes of six. Print the number left over.",
      "@",
      'printf("%d",x%6);',
      "The remainder after division by 6 counts the loose eggs.",
      [
        [14, 2],
        [12, 0],
        [5, 5],
      ],
    ),
  ],
  [
    task(
      "Square tiles",
      "A square has side x. Print its area as a whole number.",
      "@",
      'printf("%d",x*x);',
      "A square has equal sides. Multiply the side by itself.",
      [
        [4, 16],
        [1, 1],
        [12, 144],
      ],
    ),
    task(
      "Circular mats",
      "Use 3.14159 for pi. Print the area of a circle of radius x with two decimal places.",
      "@",
      'printf("%.2f",3.14159*x*x);',
      "Multiply pi by the radius twice. The .2 in %.2f keeps two decimal places.",
      [
        [2, "12.57"],
        [1, "3.14"],
        [5, "78.54"],
      ],
    ),
  ],
  [
    task(
      "Free delivery",
      "Print Free for a bill of 500 or more. Otherwise print Paid.",
      "@",
      'if(x>=500) puts("Free");~else puts("Paid");',
      "The equals sign includes a bill of exactly 500.",
      [
        [500, "Free"],
        [499, "Paid"],
        [800, "Free"],
      ],
    ),
    task(
      "Open hours",
      "Print Open from hour 9 up to but excluding 18. Otherwise print Closed.",
      "@",
      'puts(x>=9 && x<18 ? "Open" : "Closed");',
      "Both time checks must pass. The shop opens at 9 and closes at 18.",
      [
        [9, "Open"],
        [8, "Closed"],
        [18, "Closed"],
      ],
    ),
  ],
  [
    task(
      "Parking fee",
      "Complete the body of fee. Return 20 for each hour plus a fixed fee of 5.",
      'printf("%d",fee(x));',
      "return hours*20+5;",
      "The function calculates the charge and sends it back to main with return.",
      [
        [2, 45],
        [0, 5],
        [4, 85],
      ],
      "int fee(int hours) {~    @~}",
    ),
    task(
      "Double a batch",
      "Complete twice so it returns double the input. The caller prints the original first.",
      'printf("%d %d",x,twice(x));',
      "return n*2;",
      "The function gets a copy of x. Doubling the copy leaves x unchanged.",
      [
        [3, "3 6"],
        [0, "0 0"],
        [7, "7 14"],
      ],
      "int twice(int n) {~    @~}",
    ),
  ],
  [
    task(
      "Count up",
      "Use a loop to print 1 through x in order, separated by spaces.",
      "@",
      'for(int i=1;i<=x;i++) printf("%d ",i);',
      "Start at 1 and keep going while the counter is at most x.",
      [
        [3, "1 2 3"],
        [1, "1"],
        [5, "1 2 3 4 5"],
      ],
    ),
    task(
      "Add daily savings",
      "Use a loop to add all numbers from 1 to x. Print the sum.",
      'int sum=0;~@~printf("%d",sum);',
      "for(int i=1;i<=x;i++) sum+=i;",
      "Each pass adds the next number to the same total. Zero days means zero savings.",
      [
        [4, 10],
        [0, 0],
        [8, 36],
      ],
    ),
  ],
  [
    task(
      "Second reading",
      "Three readings are stored in a. Print the middle reading.",
      "@",
      'printf("%d",a[1]);',
      "The indices are 0, 1 and 2. The middle value is at index 1.",
      [
        ["2 7 4", 7],
        ["5 0 9", 0],
        ["7 -2 1", -2],
      ],
      "",
      triple,
    ),
    task(
      "Name length",
      "Count the letters in a single English word using a loop. Print the count.",
      'int n=0;~@~printf("%d",n);',
      "while(s[n]!='\\0') n++;",
      "Move through the array until you find the ending zero. Do not count that zero.",
      [
        ["tea", 3],
        ["A", 1],
        ["banana", 6],
      ],
      "",
      word,
    ),
  ],
  [
    task(
      "Order total",
      "A record stores the price and quantity. Use its fields to print the total.",
      "struct Order o={x,y};~@",
      'printf("%d",o.price*o.qty);',
      "A dot selects each field. Multiply the unit price by the quantity.",
      [
        ["5 4", 20],
        ["10 0", 0],
        ["12 3", 36],
      ],
      "struct Order { int price,qty; };",
      pair,
    ),
    task(
      "Delivery stage",
      "The input is 0, 1 or 2. Print Yes only for DELIVERED. Print No for other stages.",
      "enum Stage stage=x;~@",
      'puts(stage==DELIVERED ? "Yes" : "No");',
      "The first name has value 0. DELIVERED comes third, so its value is 2.",
      [
        [2, "Yes"],
        [0, "No"],
        [1, "No"],
      ],
      "enum Stage { PACKED, SHIPPED, DELIVERED };",
    ),
  ],
  [
    task(
      "Update stock",
      "Use pointer p to add five items to the original stock.",
      'int *p=&x;~@~printf("%d",x);',
      "*p+=5;",
      "The star follows the pointer back to x. Adding five there updates the original stock.",
      [
        [3, 8],
        [0, 5],
        [24, 29],
      ],
    ),
    task(
      "Save a receipt",
      "Write x to the open file using fprintf. The starter reopens it and prints the saved number.",
      'FILE *f=fopen("bill.txt","w");~if(!f) return 1;~@~if(fclose(f)!=0) return 1;~f=fopen("bill.txt","r");~if(!f) return 1;~int bill;~int ok=fscanf(f,"%d",&bill)==1;~if(fclose(f)!=0 || !ok) return 1;~printf("%d",bill);',
      'if (fprintf(f,"%d",x)<0) { fclose(f); return 1; }',
      "fprintf sends the number to the file. Closing the stream finishes the write before reading.",
      [
        [65, 65],
        [2, 2],
        [0, 0],
      ],
    ),
  ],
  [
    task(
      "Store two scores",
      "The starter reserves two integers. Store x and y in the two slots before it prints the sum.",
      'int *p=calloc(2,sizeof *p);~if(!p) return 1;~@~printf("%d",p[0]+p[1]);~free(p);',
      "p[0]=x;~p[1]=y;",
      "The two slots have indices 0 and 1. After printing their sum, free returns the memory.",
      [
        ["4 9", 13],
        ["2 0", 2],
        ["7 8", 15],
      ],
      "",
      pair,
    ),
    task(
      "Clock display",
      "Convert x seconds into minutes and seconds. Use two digits for each and a colon between them.",
      "@",
      'printf("%02d:%02d",x/60,x%60);',
      "Division counts full minutes. The remainder counts the seconds. %02d adds a leading zero when needed.",
      [
        [65, "01:05"],
        [0, "00:00"],
        [754, "12:34"],
      ],
    ),
  ],
  [
    task(
      "Personal greeting",
      "Read the supplied first name from s and print Hello followed by a space and the name.",
      "@",
      'printf("Hello %s",s);',
      "The %s placeholder prints the whole word stored in s.",
      [
        ["Mia", "Hello Mia"],
        ["Raj", "Hello Raj"],
        ["Anu", "Hello Anu"],
      ],
      "",
      word,
    ),
    task(
      "Lower fare",
      "Read the two prices x and y. Print the lower one. If they match, print either one.",
      "@",
      'printf("%d",x<y ? x : y);',
      "Compare the prices and choose the smaller. When they match, both choices give the same price.",
      [
        ["3 8", 3],
        ["9 2", 2],
        ["4 4", 4],
      ],
      "",
      pair,
    ),
  ],
  [
    task(
      "Count digits",
      "Count the digits in the single word s. Print only the count.",
      'int count=0;~@~printf("%d",count);',
      "for(int i=0;s[i];i++) {~        if(s[i]>='0' && s[i]<='9') count++;~    }",
      "Visit each character once. Count only the characters between 0 and 9.",
      [
        ["B2A7", 2],
        ["abc", 0],
        ["2026", 4],
      ],
      "",
      word,
    ),
    task(
      "Reverse a label",
      "Print the letters of s in reverse order. The starter finds the end for you.",
      "int n=0;~while(s[n]) n++;~@",
      "while(n>0) putchar(s[--n]);",
      "The first letter to print is at n minus one. Move backward until you print position zero.",
      [
        ["ABC", "CBA"],
        ["Z", "Z"],
        ["Cab", "baC"],
      ],
      "",
      word,
    ),
  ],
  [
    task(
      "Average two scores",
      "Print the average of x and y with one digit after the decimal point.",
      "@",
      'printf("%.1f",(x+y)/2.0);',
      "Dividing by 2.0 keeps the half point when the total is odd.",
      [
        ["1 2", "1.5"],
        ["6 8", "7.0"],
        ["-3 2", "-0.5"],
      ],
      "",
      pair,
    ),
    task(
      "Check the lowest bit",
      "Use bitwise AND to print 1 for an odd nonnegative x and 0 for an even x.",
      "@",
      'printf("%d",x & 1);',
      "The mask 1 keeps only the lowest bit. It is set for odd numbers.",
      [
        [3, 1],
        [0, 0],
        [14, 0],
      ],
    ),
  ],
  [
    task(
      "Parcel sizes",
      "Print S for weights below 250, M from 250 to 999, and L from 1000 upwards.",
      "@",
      'if(x<250) puts("S");~else if(x<1000) puts("M");~else puts("L");',
      "The second check only runs for weights of at least 250. The last branch covers 1000 and above.",
      [
        [249, "S"],
        [250, "M"],
        [1000, "L"],
      ],
    ),
    task(
      "Digit counter",
      "Use a do-while loop to count the digits of a nonnegative integer x.",
      'int digits=0;~@~printf("%d",digits);',
      "do { digits++; x/=10; } while(x>0);",
      "Each division drops one digit. The first pass always happens, so zero also has one digit.",
      [
        [0, 1],
        [80, 2],
        [312, 3],
      ],
    ),
  ],
  [
    task(
      "Count down recursively",
      "Complete sum so it returns 1 + 2 + … + n. Return 0 when n is zero.",
      'if (x < 0 || x > 100) return 1;~printf("%d",sum(x));',
      "if(n<=0) return 0;~return n+sum(n-1);",
      "Return zero to stop the calls. Otherwise add n to the result for the smaller number.",
      [
        [3, 6],
        [0, 0],
        [7, 28],
      ],
      "int sum(int n) {~    @~}",
    ),
    task(
      "Remember the last ticket",
      "Complete next so it adds one to the same counter each time. The loop prints the final ticket.",
      'int last=0;~for(int i=0;i<x;i++) last=next();~printf("%d",last);',
      "static int count=0;~return ++count;",
      "A static counter starts at zero once and remembers each update between calls.",
      [
        [2, 2],
        [1, 1],
        [6, 6],
      ],
      "int next(void) {~    @~}",
    ),
  ],
  [
    task(
      "Swap two numbers",
      "Complete swap using the two pointers so main prints the values in reverse order.",
      'swap(&x,&y);~printf("%d %d",x,y);',
      "int tmp=*a;~*a=*b;~*b=tmp;",
      "Save the first value before replacing it. Write the saved value through the second pointer.",
      [
        ["3 8", "8 3"],
        ["1 1", "1 1"],
        ["0 -2", "-2 0"],
      ],
      "void swap(int *a,int *b) {~    @~}",
      pair,
    ),
    task(
      "Last reading",
      "Use the pointer p to print the last of three readings.",
      "int *p=a;~@",
      'printf("%d",*(p+2));',
      "The first item is at p. Move two positions and follow the pointer to read the third.",
      [
        ["1 2 3", 3],
        ["4 2 7", 7],
        ["9 1 -1", -1],
      ],
      "",
      triple,
    ),
  ],
  [
    task(
      "Rectangle area",
      "Complete area using the width and height of a Tile.",
      'Tile t={x,y};~printf("%d",area(t));',
      "return t.width*t.height;",
      "Use the dot to read both fields from the same tile. Their product gives its area.",
      [
        ["2 3", 6],
        ["4 4", 16],
        ["5 0", 0],
      ],
      "typedef struct { int width,height; } Tile;~int area(Tile t) {~    @~}",
      pair,
    ),
    task(
      "Restock an item",
      "Use pointer p to add the delivery y to the item’s existing quantity.",
      'struct Item item={x};~struct Item *p=&item;~@~printf("%d",item.qty);',
      "p->qty+=y;",
      "The arrow selects qty through p. Adding y changes the original record.",
      [
        ["7 4", 11],
        ["0 2", 2],
        ["8 0", 8],
      ],
      "struct Item { int qty; };",
      pair,
    ),
  ],
  [
    task(
      "Choose a hash slot",
      "For a nonnegative key x, print its starting slot in a five-slot table using the remainder.",
      "@",
      'printf("%d",x%5);',
      "A remainder after division by 5 lies between 0 and 4. Keys 2 and 7 share slot 2.",
      [
        [2, 2],
        [7, 2],
        [15, 0],
      ],
    ),
    task(
      "Find a tree entry",
      "Complete lookup. Return the value for key k or −1 if it is missing.",
      'Node left={1,10,NULL,NULL}, right={3,30,NULL,NULL};~Node root={2,20,&left,&right};~printf("%d",lookup(&root,x));',
      "if(!p) return -1;~if(k==p->key) return p->value;~return lookup(k<p->key?p->left:p->right,k);",
      "A missing node ends the search. A matching node gives the value. Otherwise follow the left or right branch.",
      [
        [1, 10],
        [3, 30],
        [5, -1],
      ],
      "typedef struct Node {~    int key,value;~    struct Node *left,*right;~} Node;~int lookup(Node *p,int k) {~    @~}",
    ),
  ],
  [
    task(
      "Walk the list",
      "Use the next links to add all values in the three nodes. Print their total.",
      'Node c={a[2],NULL}, b={a[1],&c}, first={a[0],&b};~int sum=0;~@~printf("%d",sum);',
      "for(Node *p=&first;p;p=p->next) sum+=p->value;",
      "Start at the first node. Add its value and follow next until you reach NULL.",
      [
        ["1 2 3", 6],
        ["7 0 0", 7],
        ["-3 6 1", 4],
      ],
      "typedef struct Node { int value; struct Node *next; } Node;",
      triple,
    ),
    task(
      "Update an order",
      "Change the Tea quantity to x without moving either entry. Print the orders in their original order using the supplied loop.",
      'struct Pair orders[]={{"Tea",1},{"Cake",2}};~@~for(int i=0;i<2;i++) printf("%s %d\\n",orders[i].key,orders[i].qty);',
      "orders[0].qty=x;",
      "Only the quantity changes. Tea remains the first record and Cake keeps its original quantity.",
      [
        [4, "Tea 4\nCake 2"],
        [0, "Tea 0\nCake 2"],
        [9, "Tea 9\nCake 2"],
      ],
      "struct Pair { const char *key; int qty; };",
    ),
  ],
];
extra.push([
  173,
  174,
  quiz(
    175,
    "Why sort the inventory before using bsearch?",
    "Each comparison can rule out one side",
    "It removes missing IDs",
    "It checks quantities",
    "An ordered array lets the search discard the side that cannot contain the key.",
  ),
  quiz(
    177,
    "A shop has 4 items and someone orders 5. What stock remains after rejection?",
    "4",
    "0",
    "−1",
    "Check the amount before changing stock. A rejected order leaves all four items in place.",
  ),
]);
tasks.push([
  task(
    "Test a shipping rule",
    "Complete fee. Return 0 for orders of Rs 500 or more and 40 for smaller orders. Test both sides of the threshold.",
    'printf("%d",fee(x));',
    "return total >= 500 ? 0 : 40;",
    "Use >= so an order of exactly 500 also gets free delivery.",
    [
      [499, 40],
      [500, 0],
      [501, 0],
    ],
    "int fee(int total) {~    @~}",
  ),
  task(
    "Protect the stock count",
    "Complete sell. Reduce the stock only for a positive quantity that is available. Print the remaining stock using the supplied code.",
    'Product tea={x};~sell(&tea,y);~printf("%d",tea.stock);',
    "if (qty > 0 && qty <= p->stock) p->stock -= qty;",
    "Validate both limits before subtracting. Rejected orders leave the original stock unchanged.",
    [
      ["8 3", 5],
      ["5 6", 5],
      ["4 -1", 4],
    ],
    "typedef struct { int stock; } Product;~void sell(Product *p, int qty) {~    @~}",
    pair,
  ),
]);
extra.push([
  178,
  181,
  quiz(
    180,
    "Which GCC flag links math.h functions like sqrt on Linux?",
    "-lm",
    "-lc",
    "-Wall",
    "The -lm flag links the standard math library.",
  ),
  quiz(
    182,
    "In bubble sort, which elements are compared on each inner step?",
    "Adjacent elements",
    "Only the first and last",
    "Every odd index",
    "Bubble sort compares neighboring entries and swaps them if they are out of order.",
  ),
]);
tasks.push([
  task(
    "Sort three numbers",
    "Sort the three values in a[0], a[1] and a[2] in ascending order and print them separated by spaces.",
    'for (int i = 0; i < 2; i++) for (int j = 0; j < 2 - i; j++) { @ }~printf("%d %d %d", a[0], a[1], a[2]);',
    "if (a[j] > a[j + 1]) { int t = a[j]; a[j] = a[j + 1]; a[j + 1] = t; }",
    "Compare neighboring slots and swap them using a temporary variable when the left value is larger.",
    [
      ["9 2 5", "2 5 9"],
      ["3 3 1", "1 3 3"],
      ["-1 8 0", "-1 0 8"],
    ],
    "",
    triple,
  ),
  task(
    "Check a winning row",
    "Complete rowWin. Return 'X' or 'O' if any of the 3 rows has three matching player symbols ('_' means empty), else return 'N'.",
    'char b[3][3] = { {s[0],s[1],s[2]}, {s[3],s[4],s[5]}, {s[6],s[7],s[8]} };~printf("%c", rowWin(b));',
    "for (int i = 0; i < 3; i++) if ((b[i][0] == 'X' || b[i][0] == 'O') && b[i][0] == b[i][1] && b[i][1] == b[i][2]) return b[i][0];~return 'N';",
    "Check each row and verify the first cell is 'X' or 'O' so three empty '_' cells never count as a win.",
    [
      ["___XXX___", "X"],
      ["XO_OOO_X_", "O"],
      ["XOXOXOOXO", "N"],
    ],
    "char rowWin(char b[3][3]) {~    @~}",
    word,
  ),
]);
export const assessments = {};
// These keys identify the existing submissions independently of syllabus order.
const keys = [
  11, 17, 20, 27, 31, 39, 44, 49, 52, 56, 69, 93, 111, 126, 138, 150, 159, 167,
  172, 177, 183,
];
keys.forEach((id, i) => {
  const module = modules.find((m) => m.key === id);
  const [a, b, ...more] = extra[i];
  assessments[id] = {
    id,
    name: module.name,
    quiz: [
      ...[a, b].map((n) => ({ ...questions[n], example: lessons[n].code })),
      ...more,
    ],
    tasks: tasks[i].map((t, j) => ({ ...t, id: "task-" + id + "-" + j })),
  };
});
export function score(id, record = {}) {
  const { quiz } = assessments[id];
  const correct = quiz.filter(
    (q, i) => q.options[record.answers?.[i]] === q.answer,
  ).length;
  const coding = (record.passed?.[0] ?? 0) + (record.passed?.[1] ?? 0);
  return {
    correct,
    coding,
    total: correct + coding,
    complete: !!record.answers && coding === 6,
  };
}
export function validGrades(grades) {
  return (
    grades &&
    typeof grades === "object" &&
    !Array.isArray(grades) &&
    Object.entries(grades).every(
      ([id, r]) =>
        Object.hasOwn(assessments, id) &&
        r &&
        typeof r === "object" &&
        !Array.isArray(r) &&
        Object.keys(r).every((k) => k === "answers" || k === "passed") &&
        (!Object.hasOwn(r, "answers") ||
          (Array.isArray(r.answers) &&
            r.answers.length === 4 &&
            r.answers.every((n) => [0, 1, 2].includes(n)))) &&
        (!Object.hasOwn(r, "passed") ||
          (Array.isArray(r.passed) &&
            r.passed.length === 2 &&
            r.passed.every((n) => [0, 1, 2, 3].includes(n)))),
    )
  );
}
export const matches = (a, b) =>
  a.trim().replaceAll("\r", "") === b.trim().replaceAll("\r", "");
