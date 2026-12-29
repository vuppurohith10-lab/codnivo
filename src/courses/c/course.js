import { readInt, seatCount, calculator } from "./input.js";
import { notes } from "./notes.js";
const rows = `
#Getting Started
0|Introduction to C|What is C?|C is a programming language that lets you give instructions to a computer. It’s used to build operating systems, games, and everyday devices like washing machines and smart TVs.|A coffee machine display|Run the code and look for “Hello! Ready to brew?” in the output. The words between the double quotes are the message that printf() displays.|printf("Hello! Ready to brew?\\n");
41|Install VS Code|Choose an editor|Download VS Code for your operating system from the official link below. Install it and open a new window. VS Code edits your files. A separate compiler turns the C source into a program you can run.|Shop sign|Try changing the opening hours between the quotes in your editor. Keep the quotes and the final semicolon.|puts("Open from 9 to 5");
112|Create a project folder|Keep your files together|Create a folder named cafe in Documents. In VS Code choose File → Open Folder, select cafe and check that its name appears in the Explorer sidebar.|Menu board|Plan a menu program for your cafe folder. Each call to puts writes one line to the screen.|puts("Tea   Rs 20");~puts("Coffee   Rs 35");
149|Create main.c|Save a C source file|In the Explorer, select New File under cafe and enter main.c. Copy the complete example below into that file and save it. Check that the filename ends in .c, without a hidden .txt extension.|Order confirmation|Read the statements from top to bottom. The program confirms an order before showing its number.|puts("Order received");~puts("Order #12");
166|Add the C/C++ extension|Get suggestions as you type|Open Extensions, search for C/C++ and install the extension published by Microsoft. It provides code completion and diagnostics. Install the compiler separately in the next steps. If asked for a compiler path, you can select it after installation.|Price label|Type pri in the editor and look for printf. Here %d is a placeholder for a whole number.|printf("Tea: Rs %d\\n", 20);
251|Open the VS Code terminal|Check your working folder|Choose Terminal → New Terminal. In PowerShell, Bash or Zsh, run pwd to display your current folder, then ls to list its files. If main.c is missing, open the cafe folder in VS Code and start a new terminal.|Pickup counter|The terminal also shows program output. After setup you can run this example locally. For now, select Run code below and check for both lines.|puts("Counter 2");~puts("Collect order 12");
262|Check for GCC|Check Windows before installing|In PowerShell, run gcc --version. If you see a GCC version, you can go straight to Your first C program. If the command is missing, check whether you already have MSYS2 installed. An existing installation may only need its bin folder added to Path.|Build check|Run this in Codnivo to see the source filename. This example uses the browser compiler. Only the PowerShell check above tests your Windows installation.|printf("Built from %s\\n", __FILE__);
311|Install Clang on macOS|Check Apple’s command line tools|Open Terminal and run clang --version. If Clang is missing, run xcode-select --install and accept the installation prompt. When it finishes, open a new terminal and run clang --version again. Look for Apple Clang and a version number.|Kitchen timer label|The timer displays three minutes and five seconds. In %02d, the zero requests padding and the 2 sets a minimum width of two digits.|printf("%02d:%02d\\n", 3, 5);
346|Install GCC on Linux|Set up Ubuntu or Debian|Run gcc --version in the terminal. If GCC is missing, use the commands below on Ubuntu or Debian with administrator access. The build-essential package includes GCC and development headers. Other distributions use different package managers.|Daily report|The compiler supplies the build date. This date does not change each time the program runs.|printf("Report built %s\\n", __DATE__);
388|Install GCC with MSYS2|Use the UCRT64 environment|On x64 Windows, download MSYS2 from its official site and note the installation folder. Open MSYS2 UCRT64 from Start. Run the first command below. If asked to close the terminal, reopen UCRT64 and repeat the update before installing GCC. Check the version inside UCRT64.|Compiler receipt|The compiler supplies __VERSION__ as an extension. Run code here to see Codnivo’s Clang version. The terminal command above checks your local GCC installation.|puts(__VERSION__);
520|Add GCC to Windows Path|Make GCC available in PowerShell|Open Edit environment variables for your account. Select Path → Edit → New and add C:\\msys64\\ucrt64\\bin if you used the default folder. Adjust the base folder if necessary. Keep existing entries. Confirm with OK, fully restart VS Code and run the commands below in a new PowerShell terminal. Check that the first result points to your intended gcc.exe.|Folder label|C uses a backslash for special characters. A pair of backslashes prints one literal backslash in a Windows path.|puts("C:\\\\msys64\\\\ucrt64\\\\bin");
593|Your first C program|From source code to output|A compiler translates your source code and a linker combines it with the library code it needs. In this example, stdio.h declares printf. Execution starts in main. Each call to printf writes text, and return 0 tells the system the program finished successfully.|Bus ticket|Print a bus route and fare. Each \\n starts a new line. Run the example and compare the two lines with the expected output below.|printf("Route 7\\nFare: Rs 15\\n");
#Variables & Operators
904|Variables|Store a value|A variable names a place to store data. Declare a type before the name. An int holds whole numbers, while a double can hold a fractional value. Assignment replaces the stored value.|Seats remaining|Start with 30 seats and subtract two bookings. The right side is calculated before the result is stored.|int seats = 30;~seats = seats - 2;~printf("%d seats left\\n", seats);
2106|Format specifiers|Match the type|In printf, each conversion begins with %. Use %s for text, %d for an int and %.2f to show a floating point price with two decimal places. Supply values in that order.|Receipt line|Change the price and watch how the displayed amount rounds.|printf("%s x %d: Rs %.2f\\n", "Mango", 2, 45.5);
2655|Arithmetic operators|Calculate with numbers|Use +, -, * and / for arithmetic. Dividing two positive integers drops the fractional part. The % operator gives the remainder of integer division.|Packing eggs|Find how many six-egg boxes you can fill and how many eggs remain loose.|int eggs = 20;~printf("%d boxes, %d loose\\n", eggs / 6, eggs % 6);
3040|User input|Read a number|Read one complete line before calculating. fgets limits how much fits in memory. strtol converts decimal digits and leaves end at the first unread character. A valid count must stop at the newline. The editor supplies that newline for you.|Ticket desk|Try 3, then 3x, 0 and a very long number. Only 3 should print a fare. The vertical bars mean “or”. Any failed check stops the calculation.||3
4014|Shopping cart|Combine quantities and prices|A subtotal is quantity times unit price. Add subtotals to get the total. Store money in whole paise when you need exact integer arithmetic.|Grocery bill|Add three apples and two bread rolls, then convert paise to rupees for display.|int apples = 3 * 1250;~int rolls = 2 * 800;~printf("Rs %.2f\\n", (apples + rolls) / 100.0);
4538|Mad Libs game|Build a sentence|A char array stores text ending in a zero byte. Limit the width of each %s read to leave space for that final byte. Reading two words lets you fill two blanks.|Travel postcard|Enter two short words with a space between them. Check the delimiters so a long name cannot silently turn into two words.|char name[24], city[24];~if (scanf("%23s", name) != 1) return 1;~int sep = getchar();~if (sep != ' ') return 1;~if (scanf("%23s", city) != 1) return 1;~if (getchar() != '\\n') return 1;~printf("Hi %s from %s!\\n", name, city);|Mira Kochi
#Math & Calculations
5125|Math functions|Use the math library|Include math.h for functions such as sqrt for square roots and pow for powers. Some Linux builds need -lm at the end of the compile command.|Shortcut distance|A right triangle with sides 3 and 4 has a diagonal equal to the square root of the sum of their squares.|printf("%.1f km\\n", sqrt(3*3 + 4*4));
5440|Circle calculator|Translate a formula|A circle has area π times radius squared. Multiplying the radius by itself squares it. In C the caret operator performs bitwise XOR, so avoid it for powers.|Round tabletop|Use a radius in metres to calculate how much surface needs paint.|double r = 0.6;~printf("%.2f square metres\\n", 3.14159265 * r * r);
5804|Compound interest|Calculate repeated growth|For annual compounding multiply the starting balance by (1 + rate) raised to the number of years. Use a decimal rate, so five percent becomes 0.05.|Practice savings model|Model three yearly increases with pow and change the time period to compare results.|double balance = 1000 * pow(1.05, 3);~printf("Rs %.2f\\n", balance);
#Decisions & Logic
6268|If statements|Choose a path|An if block runs when its condition is nonzero. An optional else handles the other case. Use == to compare values and = to assign one.|Free delivery|Check whether an order reaches the minimum. Test the boundary by changing 510 to 500 and then 499.|int total = 510;~if (total >= 500) puts("Free delivery");~else puts("Delivery fee applies");
6925|Weight converter|Select a conversion|Use a character to represent a unit. A single character goes between single quotes. Compare the unit before deciding which conversion factor to apply.|Parcel weight|Convert kilograms to grams or grams to kilograms. Try changing k to g.|char unit = 'k';~double weight = 2;~if (unit == 'k') printf("%.1f g\\n", weight * 1000);~else if (unit == 'g') printf("%.3f kg\\n", weight / 1000);
7356|Temperature program|Check ranges|An else-if chain tests conditions in order. Only the first matching branch runs. Place thresholds carefully so each temperature belongs to a single category.|Greenhouse fan|Choose a fan setting for a temperature in degrees Celsius.|int temp = 28;~if (temp < 20) puts("Off");~else if (temp < 27) puts("Low");~else puts("High");
7827|Switch statements|Choose from fixed options|A switch compares an integer or character with constant case labels. Use break to leave the switch. A default label handles unknown choices.|Vending machine|Select a drink with a button number. Try an unavailable number.|int button = 2;~switch (button) {~    case 1: puts("Water"); break;~    case 2: puts("Juice"); break;~    default: puts("Choose 1 or 2");~}
8314|Nested if statements|Check a second condition|Put an if inside another block when a second question matters only after the first is answered. Use braces to make each else easy to match.|Cinema entry|Only check seat numbers for people who have tickets.|int ticket = 1, seat = 8;~if (ticket) {~    if (seat <= 5) puts("Front row");~    else puts("Back row");~} else puts("Buy a ticket");
8795|Calculator|Dispatch by operator|Read two finite numbers and an operation from one line. The helper moves the cursor past each number. This calculator bounds nonzero magnitudes to 0.000000001 through 1000000000 to keep the operations in range. Reject missing, extra or invalid text.|Split a dinner bill|Enter an expression like 450 / 3. Try a zero divisor to test the error path.||450 / 3
9263|Logical operators|Combine conditions|Logical AND (&&) requires both tests to pass. Logical OR (two vertical bars) needs at least one. OR skips the second test when the first succeeds. The ! operator reverses a truth value. AND skips its second test when the first fails.|Library checkout|Require an active card and fewer than five borrowed books.|int active = 1, books = 4;~if (active && books < 5) puts("Loan approved");~else puts("Check with librarian");
#Functions & Scope
9709|Functions|Reuse instructions|Define a named block outside main and call it whenever you need that task. A parameter receives a value from the caller. The void return type means the function returns no value.|Greeting customers|Pass a different name on each call without repeating the greeting logic.|greet("Asha");~greet("Sam");||void greet(const char *name) {~    printf("Welcome, %s!\\n", name);~}
10305|Return values|Send a result back|A return statement ends the current function. A function declared with int supplies an integer result, which the caller can store or use in another expression.|Parking charges|Calculate a flat charge per hour, then print the returned total.|int bill = fee(4);~printf("Rs %d\\n", bill);||int fee(int hours) {~    return 20 * hours;~}
10805|Variable scope|Know where a name works|A local variable is visible from its declaration to the end of its block. An inner block can declare another variable with the same name, temporarily hiding the outer one.|Temporary sale|Watch the regular price reappear when the sale block ends.|int price = 80;~{~    int price = 60;~    printf("Sale: %d\\n", price);~}~printf("Regular: %d\\n", price);
11126|Function prototypes|Declare before calling|A prototype tells the compiler a function’s name, return type and parameter types. End it with a semicolon. You can then put the full definition after main.|Delivery fee|Declare a distance calculation above main and implement it below.|printf("Fee: %d\\n", delivery(6));||int delivery(int km);|int delivery(int km) {~    return km * 5;~}
#Loops & Projects
11431|While loops|Repeat while true|A while loop checks its condition before each pass. Update the value being tested so the loop can stop. If the condition starts false the body never runs.|Lift indicator|Print each floor until the lift reaches floor three.|int floor = 0;~while (floor < 3) {~    floor++;~    printf("Floor %d\\n", floor);~}
12117|For loops|Count repetitions|A for loop groups the starting value, condition and update in one line. The update runs after each pass. The loop ends when the condition becomes false.|Ticket printer|Number five tickets starting from one.|for (int i = 1; i <= 5; i++)~    printf("Ticket %03d\\n", i);
12476|Break & continue|Control a loop|Use continue to skip the rest of one pass. Use break to leave the nearest enclosing loop immediately. In a for loop, continue still reaches the update step.|Delivery route|Skip a closed shop at stop two and finish the route before stop five.|for (int stop = 1; stop <= 8; stop++) {~    if (stop == 2) continue;~    if (stop == 5) break;~    printf("Visit %d\\n", stop);~}
12616|Nested loops|Repeat a pattern|Put a loop inside another to visit a grid. Each time the outer loop advances one row, the inner loop starts again at the first column.|Theatre seating|Print two rows with four labelled seats each.|for (int row = 1; row <= 2; row++) {~    for (int seat = 1; seat <= 4; seat++)~        printf("%d-%d ", row, seat);~    puts("");~}
13200|Random numbers|Generate a sequence|rand generates pseudorandom integers. Seed once with srand to choose a sequence. Taking a remainder gives a small range suitable for a casual game, though some values can occur slightly more often.|Roll a die|A remainder from zero to five becomes a die roll after adding one.|time_t now = time(NULL);~if (now == (time_t)-1) return 1;~srand((unsigned)now);~printf("Rolled %d\\n", 1 + rand() % 6);
13561|Number guessing game|Compare guesses|Keep a target unchanged while reading guesses. Stop when a guess matches or when input runs out. A fixed target makes each branch easy to test.|Guess the locker number|Enter several space-separated numbers. Look for a hint after each incorrect guess.|int guess, target = 7, status;~while ((status = read_int(&guess)) == 1) {~    if (guess == target) { puts("Correct!"); break; }~    puts(guess < target ? "Higher" : "Lower");~}~if (status < 0) return 1;|3 9 7
14010|Rock paper scissors|Model a cycle|Encode rock as 0, paper as 1 and scissors as 2. Add three to the difference before taking the remainder by three. A result of one means your move beats the computer.|Play a round|Enter 0, 1 or 2. The computer chooses a move and the program checks for a tie first.|int me;~if (read_int(&me) != 1) return 1;~if (me < 0) return 1;~if (me > 2) return 1;~time_t now = time(NULL);~if (now == (time_t)-1) return 1;~srand((unsigned)now);~int cpu = rand() % 3;~printf("Computer: %d\\n", cpu);~if (me == cpu) puts("Tie");~else if ((me - cpu + 3) % 3 == 1) puts("You win");~else puts("You lose");|1
14740|Banking program|Track a running balance|Store a balance outside the loop so it survives between transactions. Validate the next amount before updating the balance. Use whole units and keep the balance between 0 and 10,000.|Practice wallet|Positive entries add funds and negative entries spend them. Reject a withdrawal that exceeds the balance.|int balance = 100, amount, status;~while ((status = read_int(&amount)) == 1) {~    if (amount < -balance) puts("Insufficient funds");~    else if (amount <= 10000 - balance) balance += amount;~    else puts("Limit exceeded");~    printf("Balance: %d\\n", balance);~}~if (status < 0) return 1;|50 -20 -200
#Arrays & Strings
15671|Arrays|Store a list|An array stores elements of one type next to each other. Indexing starts at zero, so a three-element array has valid indexes 0, 1 and 2. Stay inside those bounds.|Step tracker|Add three daily counts by visiting each index once.|int steps[] = {3200, 4100, 5200};~int total = 0;~for (int i = 0; i < 3; i++) total += steps[i];~printf("%d steps\\n", total);
16337|Arrays and user input|Fill a list safely|Use a bounded loop to read each element. Pass the address of that element to read_int. Stop if a read fails so you never process an uninitialised value.|Daily readings|Enter three temperatures. Save them in order and retrieve the second reading.|int temp[3];~for (int i = 0; i < 3; i++) {~    if (read_int(&temp[i]) != 1) return 1;~}~printf("Day two: %d C\\n", temp[1]);|23 26 24
16676|2D arrays|Use rows and columns|A two-dimensional array is an array of arrays. The first index chooses the row and the second chooses the column. Each dimension starts at zero.|Parking map|A one means occupied. Check the second row and first space.|int lot[2][3] = {{1,0,1}, {0,1,1}};~puts(lot[1][0] ? "Taken" : "Free");
17163|Arrays of strings|Store several words|A two-dimensional char array can hold one string per row. Allow space in each row for the longest word in bytes plus its terminating zero byte.|Train stops|Each row has room for eleven characters and the terminator. Print the stops in order.|char stops[3][12] = {"Park", "Market", "Lake"};~for (int i = 0; i < 3; i++) puts(stops[i]);
17924|Quiz game|Pair questions and answers|Use the same index to connect a question in one array to its answer in another. A counter tracks correct responses. Stop if the player runs out of answers.|Quick maths quiz|Provide two answers in order. Change one to see the score drop.|char questions[2][12] = {"2 + 3?", "4 x 3?"};~int answers[] = {5, 12}, score = 0, n;~for (int i = 0; i < 2; i++) {~    puts(questions[i]);~    if (read_int(&n) != 1) return 1;~    if (n == answers[i]) score++;~}~printf("%d/2\\n", score);|5 12
#Custom Data Types
18830|Ternary operator|Choose a value|The conditional expression condition ? a : b evaluates only the chosen branch. It is handy for short choices where both alternatives are easy to read.|Store status|Use the current hour to select a label for the door.|int hour = 17;~puts(hour >= 9 && hour < 18 ? "Open" : "Closed");
19318|Type aliases|Name an existing type|typedef creates an alias for an existing type. A meaningful alias can make a unit easier to spot, though the compiler still treats it as the underlying type.|Measure a delivery|Name a distance in metres and convert it to kilometres for display.|typedef int Metres;~Metres trip = 3500;~printf("%.1f km\\n", trip / 1000.0);
19622|Enums|Name fixed choices|An enum gives names to integer constants. Without explicit values the first starts at zero and each following name increases by one. Named choices help explain comparisons.|Package tracking|Use a named delivery stage instead of remembering a number.|enum Stage { PACKED, SHIPPED, DELIVERED };~enum Stage order = SHIPPED;~if (order == SHIPPED) puts("On the way");
20154|Structs|Group related fields|A struct combines fields that may have different types. Define the layout once and create a variable of that type. A dot selects a field from a struct value.|Product card|Store a name and price together, then read both fields.|struct Item { char name[20]; int price; };~struct Item pen = {"Blue pen", 15};~printf("%s: Rs %d\\n", pen.name, pen.price);
20888|Arrays of structs|Work with records|An array of structs stores many records with the same layout. Choose a record by index before accessing its fields with a dot.|Inventory report|Print each product with the quantity remaining.|struct Stock { char name[12]; int qty; };~struct Stock shelf[] = {{"Pens",12}, {"Pads",5}};~for (int i = 0; i < 2; i++)~    printf("%s: %d\\n", shelf[i].name, shelf[i].qty);
#Pointers & Files
21288|Pointers|Refer to a value|A pointer holds an address. The & operator gets a variable’s address and * accesses the value at that address. Only dereference a pointer while it refers to a valid object.|Update shared stock|Use a pointer to reduce the original stock count after a sale.|int stock = 8;~int *count = &stock;~(*count)--;~printf("%d remaining\\n", stock);
21775|Writing files|Send data to a file|fopen with mode w creates a file or clears its existing contents. Check the returned pointer before writing with fprintf. Close the stream and check for errors. Browser files are temporary.|Order log|Write a record and report whether it was saved in the program’s virtual filesystem.|FILE *f = fopen("orders.txt", "w");~if (!f) { puts("Open failed"); return 1; }~int written = fprintf(f, "Order 42\\n");~int closed = fclose(f);~if (written >= 0 && closed == 0) puts("Order saved");~else { fputs("Write failed\\n", stderr); return 1; }
22130|Reading files|Read a line|Open an existing file with mode r. fgets reads up to the supplied size minus one and adds a terminating zero on success. Check the return value before printing the buffer.|Read a note|Create a sample note first so this lesson runs independently. Reopen it for reading and display the first line.|FILE *f = fopen("note.txt", "w");~if (!f) return 1;~int status = fputs("Collect at noon\\n", f);~int closed = fclose(f);~if (status == EOF) return 1;~if (closed != 0) return 1;~f = fopen("note.txt", "r");~if (!f) return 1;~char line[64];~int read_ok = fgets(line, sizeof line, f) != NULL;~if (fclose(f) != 0) return 1;~if (!read_ok) return 1;~if (printf("%s", line) < 0) return 1;
#Dynamic Memory & Clock
22514|malloc|Request storage|malloc requests a number of bytes and returns a pointer or NULL. Use sizeof to match the element type. Set each value before reading it and free the storage once you finish.|Reserve ticket numbers|Allocate space for two integers, fill both slots and release the memory.|int *ids = malloc(2 * sizeof *ids);~if (!ids) return 1;~ids[0] = 41; ids[1] = 42;~printf("%d and %d\\n", ids[0], ids[1]);~free(ids);
23086|calloc|Start with zeros|calloc accepts an element count and a size per element. It clears all allocated bytes, which initialises integer counters to zero. Check for failure before indexing.|Vote counter|Create three counters and record one vote for the second option.|int *votes = calloc(3, sizeof *votes);~if (!votes) return 1;~votes[1]++;~printf("%d %d %d\\n", votes[0], votes[1], votes[2]);~free(votes);
23493|realloc|Resize storage|realloc can move an allocation. Store its result in a temporary pointer so you retain the original if resizing fails. On success use the new pointer and initialise any extra elements.|Expand a guest list|Keep the first guest number while adding room for a second.|int *ids = malloc(sizeof *ids);~if (!ids) return 1;~ids[0] = 10;~int *more = realloc(ids, 2 * sizeof *ids);~if (!more) { free(ids); return 1; }~ids = more;~ids[1] = 11;~printf("%d, %d\\n", ids[0], ids[1]);~free(ids);
24203|Digital clock|Format a time|time returns the current calendar time. gmtime converts it into UTC fields. Use two digits for each field and separate them with colons. Running again refreshes the display.|Desk clock|Take a single clock reading so the browser program finishes. Compare the result with a UTC clock.|time_t now = time(NULL);~if (now == (time_t)-1) return 1;~struct tm *t = gmtime(&now);~if (!t) return 1;~printf("%02d:%02d:%02d UTC\\n", t->tm_hour, t->tm_min, t->tm_sec);
`;
export const modules = [],
  lessons = [];
const lines = (s) => s.replaceAll("~", "\n");
for (const row of rows.trim().split("\n")) {
  if (row.startsWith("#")) {
    modules.push({ name: row.slice(1), items: [] });
    continue;
  }
  const [
    time,
    title,
    heading,
    body,
    example,
    detail,
    program,
    input = "",
    before = "",
    after = "",
  ] = row.split("|");
  const id = lessons.length;
  const includes = [
    "stdio",
    ...([5125, 5804].includes(+time) ? ["math"] : []),
    ...([13200, 14010].includes(+time)
      ? ["stdlib", "time"]
      : +time === 24203
        ? ["time"]
        : +time >= 22514
          ? ["stdlib"]
          : []),
  ]
    .map((h) => "#include <" + h + ".h>")
    .join("\n");
  const code = id === 15 ? seatCount : id === 26 ? calculator :
    includes +
    (program.includes("read_int(") ? "\n" + readInt : "") +
    "\n\n" +
    (before ? lines(before) + "\n\n" : "") +
    "int main(void) {\n    " +
    program.replaceAll("~", "\n    ") +
    "\n    return 0;\n}" +
    (after ? "\n\n" + lines(after) : "");
  const lesson = {
    ...notes[time],
    id,
    time,
    title,
    heading,
    body,
    example,
    detail: detail + (program.includes("read_int(") ? " Follow main first. read_int returns 1 for a complete in-range integer, 0 at clean end of input and −1 for bad input. Stop on an error." : ""),
    code,
    input,
    module: modules.length - 1,
  };
  modules.at(-1).items.push(lesson);
  lessons.push(lesson);
}

const exercises = [
  "Change the greeting to “Your coffee is ready!” and run it again. Keep the message inside the quotation marks.",
  "Change the hours to 8 to 6, then add a second puts call for Sunday hours.",
  "Add a third drink on its own line. Which instruction controls where it appears?",
  "Reverse the two statements. Predict the first line before running.",
  "Change 20 to 35. Keep the %d in place and check which part of the line changes.",
  "Add a third instruction that tells the customer to bring their receipt.",
  "Add a second line using __LINE__ with %d to display the line number.",
  "Set the minutes to 9 and seconds to 45. Remove the zero in %02d and compare.",
  "Print __TIME__ alongside __DATE__ to see when the program was built.",
  "Add a label before the compiler version using a second puts call.",
  "Print the path to a folder called Projects on the D drive.",
  "Add a destination after the fare. Use a new line so all three details are easy to read.",
  "Change the capacity to 45 and subtract three bookings twice. You should have 39 seats left.",
  "Show three digits after the decimal point. Try a price of 45.6789.",
  "Pack 31 eggs into boxes of 12. Check that the full boxes and leftovers add up to 31.",
  "Try 0, 100 and 101 as separate inputs. Explain why only one is accepted.",
  "Add four bananas at 500 paise each. The new total should be Rs 73.50.",
  "Read one more word for an activity and include it in the postcard.",
  "Change the sides to 5 and 12. Verify that the shortcut is 13 km.",
  "Double the radius. Does the amount of paint double or quadruple?",
  "Set the growth rate to zero and predict the final balance.",
  "Change the rule so exactly Rs 500 no longer qualifies. Test 500 and 501.",
  "Add an else branch for unknown units. Test it with x.",
  "Try 19, 20, 26 and 27. Record where the fan changes speed.",
  "Add a third button for tea. Make sure it prints only one message.",
  "Try a seat in the front row, then remove the ticket. Does the seat number still matter?",
  "Test each of the four operations. Add a message when the input is incomplete.",
  "Set active to zero and books to one. Explain why the loan is refused.",
  "Add a third customer without editing the function body.",
  "Add a fixed entry charge of Rs 10 to the fee. Four hours should now cost Rs 90.",
  "Remove int from the inner declaration so it updates the outer price. Compare both lines.",
  "Change the delivery rate to 7 per kilometre. Keep the prototype unchanged.",
  "Start at floor 5 and count down to 1. Remember to change both the condition and the update.",
  "Print tickets 101 through 105, including both ends.",
  "Move the closed shop to stop three. Change break to continue and compare.",
  "Print three rows of six seats. Count the number of times the inner loop runs.",
  "Simulate a 10-sided die. Check the smallest and largest possible values by reading the expression.",
  "Give the correct guess first, followed by two wrong guesses. Check when the loop stops.",
  "Replace the computer move with a fixed value of 2. Test all three possible player moves.",
  "Withdraw exactly the balance and then try to spend one more unit.",
  "Add a fourth day with 6000 steps and adjust the loop bound. The total should be 18,500.",
  "Print all three readings in reverse order using another loop.",
  "Find the third space in the first row. Change its value and test again.",
  "Add a fourth stop called Central and update the array size and loop.",
  "Add a third question and answer. Update the loop, both arrays and the score display.",
  "Test 8, 9, 17 and 18 to find the opening and closing boundaries.",
  "Add a second distance of 750 metres and print the combined distance in kilometres.",
  "Set the order to DELIVERED and add a matching message.",
  "Create a second item with a different name and price. Print both prices added together.",
  "Add a total counter to the loop. Verify that the shelf contains 17 items.",
  "Print stock before and after changing *count. Check that both expressions refer to the same value.",
  "Write a second order before closing the file. Check both write results.",
  "Write two lines in the setup and replace the single read with a while loop around fgets.",
  "Reserve a third ticket, assign it 43 and print all three before calling free.",
  "Give two votes to the first option and one more to the second. Check the totals.",
  "Expand to three slots and assign the extra number before printing it.",
  "Show just hours and minutes. Run it again after a minute to see the display change.",
];
if (exercises.length !== lessons.length) throw Error("Missing exercise");
lessons.forEach((lesson, i) => (lesson.exercise = exercises[i]));

// Stable video-order IDs remain the storage keys for progress and bookmarks.
const common = [1, 2, 3, 4, 5];
export const setups = {
  Browser: [],
  Windows: [...common, 6, 9, 10],
  macOS: [...common, 7],
  Linux: [...common, 8],
};
export const core = lessons.filter((l) => l.id === 0 || l.id >= 11);
export function routeFor(id, preference) {
  const chosen = Object.hasOwn(setups, preference) ? preference : "Browser";
  if (id === 0 || id > 10 || setups[chosen].includes(id)) return chosen;
  return Object.keys(setups).find((key) => setups[key].includes(id));
}
export function sequence(platform) {
  return [0, ...setups[platform], ...core.slice(1).map((l) => l.id)];
}
export function label(id) {
  const index = core.indexOf(lessons[id]);
  return index < 0
    ? "Setup guide"
    : "Lesson " + String(index + 1).padStart(2, "0");
}
export const commands = {
  5: "pwd\nls",
  6: "gcc --version",
  7: "clang --version",
  8: "sudo apt update\nsudo apt install build-essential\ngcc --version",
  9: "pacman -Syu\npacman -S mingw-w64-ucrt-x86_64-gcc\ngcc --version",
  10: "where.exe gcc\ngcc --version",
};
export const builds = {
  Windows: "gcc -std=c17 -Wall main.c -o cafe.exe\n.\\cafe.exe",
  macOS: "clang -std=c17 -Wall main.c -o cafe\n./cafe",
  Linux: "gcc -std=c17 -Wall main.c -o cafe\n./cafe",
};
const vscode = "https://code.visualstudio.com/";
const reference = "https://en.cppreference.com/c/";
const sections = {
  1: ["Download VS Code", vscode + "download"],
  2: ["VS Code workspaces", vscode + "docs/getstarted/getting-started"],
  3: ["VS Code files", vscode + "docs/getstarted/getting-started"],
  4: ["Microsoft C/C++ extension", vscode + "docs/languages/cpp"],
  5: ["VS Code terminal", vscode + "docs/terminal/basics"],
  6: ["Windows compiler setup", vscode + "docs/cpp/config-mingw"],
  7: ["Clang on macOS", vscode + "docs/cpp/config-clang-mac"],
  8: [
    "Ubuntu GCC guide",
    "https://documentation.ubuntu.com/ubuntu-for-developers/howto/gcc-setup/",
  ],
  9: ["Download MSYS2", "https://www.msys2.org/"],
  10: ["Microsoft Path instructions", vscode + "docs/cpp/config-mingw"],
  11: [
    "GCC compiler options",
    "https://gcc.gnu.org/onlinedocs/gcc/Overall-Options.html",
  ],
};
export function source(id) {
  if (sections[id]) return sections[id];
  if ([13, 15, 17, 41, 44, 51, 52].includes(id))
    return ["C input and output", reference + "io"];
  if ([18, 19, 20].includes(id))
    return ["C math functions", reference + "numeric/math"];
  if ([36, 37, 38].includes(id))
    return ["C random numbers", reference + "numeric/random"];
  if (id === 56) return ["C date and time", reference + "chrono"];
  if (id >= 53) return ["C memory management", reference + "memory"];
  return ["C language reference", reference + "language"];
}
