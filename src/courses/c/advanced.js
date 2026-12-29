import {readInt} from "./input.js";
import { expected } from "./outputs.js";
// Chapter positions from the supplied outline, in video order.
export const chapters =
  "01:04:48 01:15:37 01:21:39 01:26:01 01:28:30 01:30:11 01:31:57 01:34:23 01:35:53 01:36:46 01:38:03 01:42:26 01:44:23 01:46:19 01:49:50 01:51:08 01:52:25 01:54:33 01:55:34 01:57:36 01:58:24 02:00:30 02:02:29 02:09:42 02:25:07 02:29:19 02:32:05 02:34:24 02:40:44 02:45:44 02:49:53 02:55:51 03:06:31 03:12:07 03:17:21 03:28:03 03:37:39 03:39:39 03:44:42 03:45:34 03:51:11 03:56:04 04:01:03 04:01:30 04:02:55 04:08:25 04:14:31 04:16:32 04:19:49 04:27:24 04:38:09 04:43:38 04:49:13 04:52:45 04:55:49 05:04:13 05:05:00 05:07:50 05:09:52 05:12:02 05:13:15 05:16:48 05:19:46 05:23:09 05:28:19 05:34:43 05:44:49 05:48:46 05:52:21 05:58:24 06:04:05 06:07:34 06:12:00 06:15:31 06:23:36 06:33:02 06:40:48 06:45:10 06:48:07 06:51:25 06:57:04 07:05:43 08:06:01 08:13:31 08:18:23 08:23:45 08:35:10 08:44:03 08:52:19 09:00:15 09:12:12 09:20:45 09:30:49 09:41:00 09:58:08 10:01:27 10:08:45 10:15:22 10:22:15 10:31:00 10:45:20 11:05:30 11:15:10 11:56:25 12:09:46 13:26:33 14:35:57 14:37:26 14:56:30 15:16:06 15:40:54 15:48:06 15:58:24 16:37:33 17:05:36 18:08:28".split(
    " ",
  );
const material = String.raw`
#From Python to C
From Python to C|In Python you can write cups = 4. In C you also tell the compiler what kind of value cups holds. The word int means a whole number.|Café stock|int cups = 4;~printf("%d cups", cups);|Change the stock to 12 and print the new count.|int variable printf
Output|Python’s print normally ends a line for you. C gives you control over the line ending. Use puts for a line of text or printf to mix a message with a value.|Order display|puts("Order ready");~printf("Counter %d\n", 3);|Show a second counter on its own line.|puts printf newline
Input numbers|Convert one complete word of input with strtol. Check the end pointer to reject extra characters and errno for overflow. Store the result only if it fits an int.|Enter a table number|int table;~if (read_int(&table) == 1)~    printf("Table %d", table);~else { puts("Enter digits"); return 1; }|Enter a word instead of a number and explain the result.|read_int address int|12
String input|The %s conversion reads one word and stops at a space. Reserve one extra byte for the zero that ends a C string. A 16-byte array can hold 15 letters from the basic English alphabet and the final zero.|First name badge|char name[16];~if (scanf("%15s", name) != 1) return 1;~int c = getchar();~if (ferror(stdin)) return 1;~if (c != EOF && !isspace(c)) return 1;~printf("Hello %s", name);|Enter a first and last name and see which part appears.|scanf string terminator|Meera Rao
Line input|A street address can contain spaces. Read one character at a time until you find a newline or the input ends. Sending each character straight to the screen avoids storing the entire line.|Copy a delivery address|int c;~while ((c = getchar()) != EOF && c != '\n')~    if (putchar(c)==EOF) return 1;|Add a second address on a new line and predict what prints.|getchar EOF putchar|12 Rose Street
Safe line input|Give fgets the size of your array so it can leave room for the final zero. A short line can include a newline. A long line may arrive in parts, so check whether the first read reached the end of the line.|Check a short message|char msg[16];~if (fgets(msg, sizeof msg, stdin)) {~    if (strchr(msg, '\n')) printf("Message: %s", msg);~    else { puts("No newline yet"); return 1; }~} else return 1;|Type more than 15 characters and check the warning.|fgets sizeof buffer|Meet at six
Read a file|A file stream lets the program read saved text. Open the file, check that it opened, read the data and close it. Here we create a small file first so you can run the example in a fresh browser session.|Read a pickup note|FILE *f = fopen("pickup.txt", "w");~if (!f) return 1;~int wrote = fputs("Collect at 5", f);~if (fclose(f) != 0) return 1;~if (wrote == EOF) return 1;~f = fopen("pickup.txt", "r");~if (!f) return 1;~char line[32];~int ok = fgets(line, sizeof line, f) != NULL;~if (fclose(f) != 0) return 1;~if (!ok) return 1;~if (puts(line) == EOF) return 1;|Write a different collection time and read it back.|FILE fgets fclose
Counted loop|Python range(1, 4) gives 1, 2 and 3. In C you write the start, stopping test and update separately. The test runs before every pass.|Print three queue tickets|for (int i=1; i<4; i++)~    printf("Ticket %d\n", i);|Adjust the limit to print six tickets.|for counter condition
Maximum and minimum|Compare two prices and keep track of which is higher. Start with the first price as both the low and high value. Only one of them needs to change when the second price differs.|Compare two fares|int a=60, b=45;~int low=a, high=a;~if (b<low) low=b;~if (b>high) high=b;~printf("%d to %d", low, high);|Try two equal fares.|if comparison variable
Maximum and minimum V2|For a nonempty list, start with its first item. Check each remaining item once. Starting at zero instead can give a wrong maximum when all readings are negative.|Freezer readings|int t[]={-5,-2,-9,-4};~int lo=t[0], hi=t[0];~for (int i=1;i<4;i++) {~    if (t[i]<lo) lo=t[i];~    if (t[i]>hi) hi=t[i];~}~printf("%d to %d",lo,hi);|Move the lowest reading to the first slot.|array index for
Guessing game|A loop lets a player keep trying. Read a number, compare it with the target and give a hint. Exit the loop as soon as the guess is correct.|Find the right door|int n, status;~while ((status=read_int(&n))==1) {~    if (n==5) { puts("Found it"); break; }~    puts(n<5 ? "Higher" : "Lower");~}~if (status<0) return 1;|Put 5 first and check whether later guesses are read.|while break read_int|2 8 5
Functions and call by value|When you pass an integer to a C function, it receives its own copy. Changing the copy leaves the original alone. You can send the new value back with return.|Preview a discount|int price=80;~printf("Sale %d, original %d", sale(price),price);|Store the returned price in a new variable.|argument parameter return||int sale(int price) { return price-10; }
Python to C recap|A small program often has three jobs. Read input, work out a result and show it. C makes the type of each value explicit and asks you to check whether reading worked.|Price a group booking|int guests;~if (read_int(&guests)==1 && guests>0 && guests<=100)~    printf("Total Rs %d", guests*50);~else { puts("Invalid booking"); return 1; }|Reject bookings for more than 20 guests.|read_int condition printf|4
#K&R 1 · A tutorial introduction
Learning C with K&R|K&R refers to Brian W. Kernighan and Dennis M. Ritchie. Their tutorial builds understanding through small programs. Start by predicting one line of output, then change one instruction and run it again.|A shop’s opening message|puts("Open today");~puts("Welcome inside");|Swap the two lines and predict the first message.|main puts statement
Character arrays|A row of char values can store text. You can change individual letters in a writable array. A string needs a zero byte at the end so printing knows where to stop.|Change a shelf label|char tag[]="A12";~tag[0]='B';~puts(tag);|Change only the last digit.|char array terminator
String and character constants|Single quotes such as 'A' give a character constant of type int in C. Double quotes such as "A" give a string literal with an extra zero byte. Use %c for the character and %s for the string.|Print a platform code|printf("%c %s", 'A', "North");|Change the letter to B and the name to South.|char string printf
Character sets|A character set gives symbols a representation. C guarantees that the digits 0 to 9 have consecutive codes. Subtracting the code for zero turns a digit character into its numeric value.|Read a bus route digit|char digit='7';~int route=digit-'0';~printf("Next route %d",route+1);|Try the digit 3 and predict the next route.|char int conversion
ASCII|ASCII assigns numbers to letters and symbols. On this compiler the letter A has code 65. A C program can show the same value as a character or a number. Other character encodings can differ.|Check a keyboard code|printf("%c has code %d",'A','A');|Compare uppercase A with lowercase a.|ASCII char printf
Terminating a string|A zero byte marks the end of a C string. A printing function stops there even if the array contains more letters. The digit '0' is a visible character with a different value.|Shorten a sign|char sign[]="Gate East";~sign[4]='\0';~puts(sign);|Replace the zero byte with the digit '0' and compare.|terminator array index
String length|strlen counts bytes before the first zero byte. sizeof on a local array counts the space reserved for the entire array. With text such as accented letters, one visible character can take several bytes.|Check space on a name tag|char tag[16]="Nina";~printf("%zu used, %zu reserved",strlen(tag),sizeof tag);|Try a six-letter name.|strlen sizeof string
Reverse a string in C|Swap the first and last letters, then move both positions inward. Stop when they meet or cross. Leave the final zero in place. This version works with single-byte letters.|Reverse a route code|char s[]="ABCD";~size_t n=strlen(s);~for (size_t i=0;i<n/2;i++) {~    char t=s[i];~    s[i]=s[n-1-i];~    s[n-1-i]=t;~}~puts(s);|Try a code with five letters. What happens to the middle letter?|strlen index swap
The C Programming Language (1978)|Brian W. Kernighan and Dennis M. Ritchie published the first edition in 1978. It predates the first ANSI C standard. These examples use modern headers, explicit types and C17 compiler settings so you can run them today.|Make a library catalogue entry|const char *book="The C Programming Language";~printf("%s (%d)",book,1978);|Add the authors to the catalogue entry.|const string printf
1.1 Getting started|A hosted C program starts in main. The header stdio.h tells the compiler how to call standard input and output functions. A successful return from main lets the host know that the program finished normally.|Welcome a new student|printf("Welcome to C!\n");|Print your name on the following line.|main stdio.h return
1.2 Variables and arithmetic|Give each quantity a name and a unit. A decimal factor keeps the fractional part of the temperature calculation. The parentheses make the subtraction happen before the multiplication.|Convert Fahrenheit to Celsius|double f=77;~double c=(f-32)*5.0/9.0;~printf("%.1f C",c);|Try 32 and 212 as the starting temperatures.|double variable expression
1.3 The for statement|A table repeats one calculation for a series of inputs. Use a loop to choose the next input, then calculate the result inside the loop. Changing the update controls the spacing between rows.|Distance chart|for (int km=0;km<=6;km+=2)~    printf("%d km = %d m\n",km,km*1000);|Print every kilometre from 0 through 6.|for counter update
1.4 Symbolic constants|A meaningful name makes a fixed rule easier to spot. Before compilation, the preprocessor replaces each use of an object-like macro with its replacement tokens.|Calculate a standard delivery charge|printf("Two trips: %d",2*TRIP_FEE);|Set the fee to 25 and check the total.|#define macro preprocessor||#define TRIP_FEE 15
1.5 Useful small programs|A stream is a sequence of data. Read one character, decide what to do with it and repeat until the stream ends. A small change to this pattern produces a different tool.|Replace spaces on a label|int c;~while ((c=getchar())!=EOF)~    if (putchar(c==' ' ? '-' : c)==EOF) return 1;|Replace spaces with underscores instead.|stream getchar putchar|Blue Water Bottle
File copying|The same loop can copy data from standard input to standard output. Keep the result of getchar in an int so you can tell an input byte from the end marker. The editor supplies the input here.|Copy a note exactly|int c;~while ((c=getchar())!=EOF)~    if (putchar(c)==EOF) return 1;|Try a note with two lines and a blank line between them.|getchar EOF putchar|Leave at reception
Character counting|Count one for each byte read, including spaces and newlines. The browser adds a final newline to the input. A message with three basic letters therefore gives a count of four.|Measure a short message|size_t bytes=0;~while (getchar()!=EOF) bytes++;~printf("%zu bytes",bytes);|Add one space to the input and check the change.|size_t EOF counter|ABC
Line counting|A common way to count lines is to count newline characters. This counts completed lines. Text that ends without a newline can have one more visible line than this count.|Count shopping list lines|int c; size_t lines=0;~while ((c=getchar())!=EOF)~    if (c=='\n') lines++;~printf("%zu lines",lines);|Add a blank line between the items.|newline getchar counter|Milk~Bread
Word counting|Track whether the last character was part of a word. Count a new word only when a non-space character follows a gap. This treats several spaces as one separator.|Count words in a delivery note|int c, inside=0; size_t words=0;~while ((c=getchar())!=EOF) {~    if (isspace(c)) inside=0;~    else if (!inside) { words++; inside=1; }~}~printf("%zu words",words);|Add extra spaces before and between words.|isspace state counter|Meet  near gate
1.6 Arrays|A set of counters can share one name. Use each digit as the index of its own counter. Checking the character first keeps the index inside the array.|Count zeroes in a receipt number|int c; size_t counts[10]={0};~while ((c=getchar())!=EOF)~    if (c>='0' && c<='9') counts[c-'0']++;~printf("%zu zeroes",counts[0]);|Count the digit 2 instead.|array index counter|2026001
1.7 Functions|Give one calculation a name and reuse it. The caller supplies the inputs and the function returns a result. A small function is easier to check with a few known answers.|Price two orders|printf("%d and %d",cost(2,15),cost(3,20));|Add an order of four items at Rs 12 each.|function parameter return||int cost(int count,int price) { return count*price; }
1.8 Arguments and call by value|A function can update its local parameter. Passing an integer gives it a copy, so the name used by the caller keeps its original value. Compare both readings to see the difference.|Preview a stock increase|int stock=8;~preview(stock);~printf("Stock %d",stock);|Return the new count and save it in stock.|argument parameter scope||void preview(int n) { n++; printf("Preview %d\n",n); }
1.9 Character arrays|To keep a line for later, store it in a char array. A second array can keep a separate copy. Here both arrays have the same capacity, and we copy only the bytes read plus the ending zero.|Keep a spare copy of a label|char line[32], spare[32];~if (fgets(line,sizeof line,stdin)) {~    memcpy(spare,line,strlen(line)+1);~    line[0]='X';~    printf("%s",spare);~} else return 1;|Print both arrays and compare the first letters.|buffer strlen terminator|Parcel A
1.10 Scope and external variables|A variable declared outside functions has file scope from its declaration onward. Several functions can use it. Shared data makes it important to know which functions can change the value.|Count visitors at two doors|enter(); enter();~printf("Visitors %d",visitors);|Call enter a third time.|scope global function||int visitors=0;~void enter(void) { visitors++; }
1.11 Tutorial summary|Combine a loop, a condition and a counter to answer a question about text. Decide exactly which characters count before writing the loop. The example counts digits anywhere in a message.|Check an order code|int c; size_t digits=0;~while ((c=getchar())!=EOF)~    if (isdigit(c)) digits++;~printf("%zu digits",digits);|Count letters instead by switching to isalpha.|getchar condition counter|AB-421
#K&R 2 · Types and operators
Types, operators and expressions|A type describes the values a variable can hold. An operator acts on values. Combine them into an expression and you can calculate a result such as the total cost of a trip.|Calculate a taxi fare|int base=40, km=3;~int total=base+km*12;~printf("Rs %d",total);|Add a fixed waiting charge of Rs 10.|int operator expression
Integer division in C|Dividing two integers drops the fractional part toward zero. For negative numbers this differs from Python floor division. In C, dividing −7 by 3 gives −2. Python’s −7 // 3 gives −3.|Compare payment splits|printf("%d, %d, %.2f",7/3,-7/3,7.0/3);|Compare 8 divided by 3 using both types.|int double conversion
Number bases|The same quantity can be written with different sets of digits. In C17 a leading 0 indicates octal and 0x indicates hexadecimal. A decimal 16, octal 020 and hexadecimal 0x10 all have the same value.|Read three stock labels|printf("%d %d %d",16,020,0x10);|Write 17 in all three bases.|decimal octal hex
C, UNIX and byte addresses|C grew alongside Unix. You can inspect the space taken by an object in units called bytes. Adjacent char elements occupy consecutive bytes. The C standard defines sizeof(char) as 1.|Measure a ticket buffer|char ticket[8];~printf("%zu bytes",sizeof ticket);|Double the number of slots and check the size.|byte sizeof array
Characters, words and bits|A byte contains CHAR_BIT bits on your system. A machine word depends on the processor. Use the type’s measured size when you need its storage size instead of assuming a word always means 32 bits.|Measure integer storage|printf("%zu bits",sizeof(int)*CHAR_BIT);|Compare the storage for short and long.|bit byte sizeof
Chapter 2 overview|Choose a type that fits the question. Whole numbers work for counting bottles, while a fractional amount can describe the litres in each one. Multiplying an int by a double gives a double here.|Water for a trip|int bottles=3;~double litres=0.75;~printf("%.2f litres",bottles*litres);|Use four half-litre bottles.|int double conversion
2.1 Variable names|Names can contain letters, digits and underscores. Start with a letter, avoid reserved words and choose names that tell you the unit. Uppercase and lowercase letters make different names in C.|Calculate travel time|int travel_minutes=40, wait_minutes=5;~printf("%d minutes",travel_minutes+wait_minutes);|Add a variable for walking time.|identifier variable int
2.2 Data types and sizes|The size of int can differ between systems. The sizeof operator returns a value of type size_t, which you can print with %zu. Use limits.h when you need a type’s range.|Compare storage choices|printf("char %zu, int %zu, double %zu",sizeof(char),sizeof(int),sizeof(double));|Add the size of long long.|sizeof size_t byte
2.3 Constants|A literal is a value written directly in code. A const variable lets you name a value and prevents ordinary assignment to it after the initial value is set. The name tells readers what the number represents.|Calculate postage|const int stamp_price=5;~printf("%d",stamp_price*6);|Change the starting price and recalculate.|const literal int
2.4 Declarations|A declaration introduces a name and its type. An initial value gives the variable a known starting point. Reading an ordinary uninitialized local integer can produce undefined behaviour.|Start a cash drawer|int balance=0;~balance+=75;~printf("%d",balance);|Start with a float of Rs 20.|declaration initialization variable
2.5 Arithmetic operators|Use integer division to count complete groups and the remainder to count what is left. The divisor must be nonzero. These two operations let you split one time value into minutes and seconds.|Display a race time|int seconds=185;~printf("%d:%02d",seconds/60,seconds%60);|Try exactly 120 seconds.|operator int remainder
2.6 Relational and logical operators|A comparison in C gives 1 for true and 0 for false. Use logical AND to require two checks. The second check runs only if the first succeeds.|Check a delivery window|int hour=14;~int open=hour>=9 && hour<17;~puts(open ? "Accept" : "Closed");|Check the boundary at 17.|comparison condition AND
2.7 Type conversions|Converting one input to double before dividing keeps the fractional part. Converting the result after integer division cannot recover what was dropped. The position of the cast changes the answer.|Average customer ratings|int points=17, votes=4;~printf("%.2f versus %.2f",(double)points/votes,(double)(points/votes));|Try a total of 19 points.|cast conversion double
2.8 Increment and decrement|Both forms of ++ add one. The prefix form gives the new value and the postfix form gives the old value. Use separate statements so the order is clear. The -- operator subtracts one in the same way.|Issue queue numbers|int next=10;~int first=next++;~int second=++next;~printf("%d then %d",first,second);|Use postfix both times for consecutive numbers.|prefix postfix update
2.9 Bitwise logical operators|An unsigned integer can hold several on or off settings. A bit mask selects one position. Bitwise AND keeps only the bits set in both values, so a zero result means that option is off.|Check the reading light|unsigned lights=5u, reading=4u;~puts((lights & reading) ? "On" : "Off");|Change the mask to 2u and check that light.|bit mask unsigned
2.10 Assignment expressions|An assignment changes a stored value and also has a value of its own. A compound assignment such as += combines adding and saving. Separate steps often make a calculation easier to follow.|Update a wallet|int balance=50;~balance+=30;~balance-=12;~printf("%d",balance);|Spend another 8 units.|assignment update expression
2.11 Conditional expressions|Use a question mark and a colon when you need one of two values. The test comes first. C evaluates only the selected choice, so the other expression does no work.|Choose the ticket price|int age=11;~int price=age<12 ? 40 : 80;~printf("Rs %d",price);|Test ages 11 and 12.|condition ternary expression
2.12 Precedence and evaluation order|Precedence determines how operators group. It does not set the order in which function arguments run. Use parentheses to show grouping and separate statements when one action must happen before another.|Compare two discount rules|int price=60, fee=5;~printf("%d versus %d",price+fee*2,(price+fee)*2);|Explain which version doubles the price.|precedence operator expression
#K&R 3 · Control flow
Control flow|A program normally runs instructions in order. A decision can skip some steps, and a loop can repeat them. Follow the running total after each item to see both ideas working together.|Total paid orders|int bills[]={40,0,60};~int total=0;~for(int i=0;i<3;i++)~    if(bills[i]>0) total+=bills[i];~printf("%d",total);|Add a fourth bill and update the loop limit.|for if condition
Semicolons in C|A semicolon ends an expression statement. A semicolon on its own is an empty statement. Putting one directly after an if condition can make a following block run regardless of the condition.|Print a stock warning|int stock=0;~if (stock==0) {~    puts("Refill");~}~puts("Check complete");|Set stock to 5 and predict which line remains.|statement block if
else if and elseif|In C, else and if are two separate words. An else branch can contain another if statement. This lets you check a second possibility when the first one fails. Python spells the combined branch elif.|Choose a parcel size|int grams=600;~if (grams<250) puts("Small");~else if (grams<1000) puts("Medium");~else puts("Large");|Try a parcel of exactly 1,000 grams.|else if condition
Switch statement|A switch chooses a starting point by comparing an integer value with fixed labels. Use break to leave after one choice. The default label is useful for an unknown selection.|Choose a lift floor|int button=2;~switch(button) {~    case 1: puts("Lobby"); break;~    case 2: puts("Cafe"); break;~    default: puts("Unknown floor");~}|Add a third floor for the library.|switch case break
Using the comma|The comma operator evaluates its left expression first, then its right expression. A for loop can use it to update two positions together. Commas that separate function arguments have a different role.|Pair seats from both ends|for(int a=1,b=6;a<b;a++,b--)~    printf("%d with %d\n",a,b);|Try seven seats and identify the unpaired seat.|comma for update
Readability and brevity|A short expression can hide the reason for a decision. Give each test a clear name and combine the results in a final check. A reader can now see which rule changed when the result changes.|Check a student discount|int age=19, has_card=1;~int eligible_age=age<25;~int discount=eligible_age && has_card;~puts(discount ? "Discount" : "Full price");|Add a named condition for a weekday.|identifier condition AND
3.1 Statements and blocks|Braces let several statements act as one unit. Place all the work for a successful sale inside the same block so the receipt prints only when stock is available.|Confirm a sale|int stock=3;~if(stock>0) {~    stock--;~    puts("Sold");~}~printf("%d left",stock);|Try a starting stock of zero.|block statement if
3.2 If and else|Use if and else when exactly one of two paths should run. The program checks a condition once. Braces make it easy to see what belongs to each path.|Check a bus pass|int valid=1;~if(valid) { puts("Board"); }~else { puts("Renew pass"); }|Set valid to zero.|if else block
3.3 Else-if chains|Check a series of conditions in order. The first match wins. When a high score also meets a lower threshold, test the higher threshold first so it gets the correct label.|Award a badge|int score=92;~if(score>=90) puts("Gold");~else if(score>=75) puts("Silver");~else puts("Keep practising");|Try 75, 89 and 90.|condition comparison else
3.4 Grouped switch cases|Two case labels can share one action. Place the labels together and use a single break after the shared code. This is useful when different inputs mean the same thing.|Accept either letter case|char reply='Y';~switch(reply) {~    case 'y': case 'Y': puts("Confirmed"); break;~    default: puts("Pending");~}|Accept both N and n as a cancellation.|case switch break
3.5 While and for loops|Both loop forms can visit the same sequence. A while loop keeps its update inside the body. A for loop can keep the start, test and update together. Check that both stop at the same point.|Count bags two ways|int i=0;~while(i<3) i++;~int j;~for(j=0;j<3;j++) { printf("Bag %d\n",j+1); }~printf("Counts %d and %d",i,j);|Change both limits to 5.|while for counter
3.6 Do-while loops|A do-while loop runs its body before the first test. Use it when one pass must happen even for a starting value of zero. The final while condition ends with a semicolon.|Count digits on a ticket|int n=0, digits=0;~do {~    digits++;~    n/=10;~} while(n>0);~printf("Digits: %d",digits);|Test ticket 305 and then 7.|do while condition
3.7 Break|Stop looking once you find the first match. A break leaves the nearest loop or switch. Save the position before leaving so you can use it after the search.|Find a free locker|int used[]={1,0,0}, free_slot=-1;~for(int i=0;i<3;i++) {~    if(!used[i]) { free_slot=i; break; }~}~printf("Index %d",free_slot);|Fill every locker and interpret the result.|break index for
3.8 Continue|A continue skips the remaining work in the current pass. In a for loop the update still runs. This lets you ignore invalid readings without stopping the entire calculation.|Skip missing readings|int samples[]={12,-1,8}, sum=0;~for(int i=0;i<3;i++) {~    if(samples[i]<0) continue;~    sum+=samples[i];~}~printf("Total %d",sum);|Replace the missing value with 6.|continue for condition
3.9 Goto and labels|A goto transfers control to a label in the same function. One use is reaching a shared finish step from several checks. Simple decisions are usually easier to follow with if and else.|Finish a booking check|int seats=0;~if(seats==0) goto finish;~puts("Booked");~finish:~puts("Check ended");|Rewrite this example using an if block and no jump.|goto label function
#K&R 4 · Program structure
Functions and program structure|Divide a job into small tasks with clear inputs and results. Let main coordinate the work. You can then change how one task works without changing every place that calls it.|Price and print an order|receipt(total(3));|Change the price per item in one place.|function return main||int total(int n) { return 20*n; }~void receipt(int amount) { printf("Total %d",amount); }
The basic function|A function definition gives the return type, name, inputs and body. In C17, writing void in the parameter list explicitly states that the function takes no arguments.|Ring the service bell|bell();~bell();|Call the function three times.|void function parameter||void bell(void) { puts("Ding"); }
Building a simple program|Write a prototype before main when the full function appears later. The compiler can check the call against that declaration. Build all definitions together so the linker can find each function.|Calculate a delivery fee|printf("Rs %d",delivery(3));|Add a fixed charge to the distance fee.|prototype function return||int delivery(int km);|int delivery(int km) { return km*8; }
Returning non-integer values|Choose a return type that can hold the result. A double lets the caller keep the fractional part. Make sure the calculation itself also uses floating-point arithmetic.|Share a lunch bill|printf("%.2f",half(75));|Split the bill three ways and rename the function.|double return parameter||double half(int total) { return total/2.0; }
External variables|An extern declaration can tell a function about a variable defined elsewhere. A single definition provides the storage. This example puts both in one file so you can see how they fit together.|Read the service charge|printf("Charge %d",service());|Move the definition before the function and remove the extern line.|extern global declaration||extern int fee;~int service(void) { return fee; }~int fee=12;
Scope rules|A name is available only where its declaration applies. Two different functions can each declare a local variable called count. Updating one does not change the other.|Compare two counters|int count=9;~desk();~printf("Main %d",count);|Rename only the local count in desk.|scope variable function||void desk(void) { int count=2; printf("Desk %d\n",count); }
Static variables|A static local variable keeps its value after a function returns. Its name stays local to that function. This makes it useful for remembering how many calls have happened.|Number customer visits|visit(); visit(); visit();|Remove static and compare the three numbers.|static scope initialization||void visit(void) {~    static int n=0;~    printf("Visit %d\n",++n);~}
Register variables|In C17, register is a hint about a local variable. The compiler can ignore the hint. You cannot use the address operator on a register variable. Modern compilers normally choose storage without this keyword.|Count a short sprint|register int laps=3;~while(laps>0) { printf("%d ",laps); laps--; }|Remove register and compare the visible output.|register int address
Block structure|Use a small block to keep a temporary value close to where it is needed. The total remains available after the block, while the temporary discount name goes out of scope.|Apply a weekend offer|int total=90;~{~    int discount=10;~    total-=discount;~}~printf("%d",total);|Move the block into an if statement.|block scope variable
Initialization|Set a starting value when you declare a variable. In an array initializer with fewer values than slots, the remaining integer elements start at zero. This gives a predictable result before any updates.|Open three checkouts|int sales[3]={7};~printf("%d %d %d",sales[0],sales[1],sales[2]);|Initialize the first two slots.|initialization array int
Recursion|A recursive function calls itself with a smaller problem. A stopping rule returns a result without another call. Here the total for four rows is four plus the total for three rows, down to zero.|Count seats in a triangle|printf("%d seats",seats(4));|Draw five rows and check their total.|recursion base return||int seats(int rows) {~    if(rows<=0) return 0;~    return rows+seats(rows-1);~}
The C preprocessor|Before the compiler checks the program, the preprocessor handles directives such as #include and #define. Use parentheses around macro arguments. Avoid passing expressions with side effects to macros that repeat their arguments.|Convert hours to minutes|printf("%d minutes",MINUTES(1+2));|Test four hours and compare with 240.|preprocessor #define macro||#define MINUTES(h) ((h)*60)
#K&R 5 · Pointers and arrays
Pointers and arrays|An array keeps its elements together. A pointer can refer to one of those elements. In many expressions the array name gives a pointer to its first element, so you can start there and visit the next item.|Read the first parcel weight|int weights[]={4,7,9};~int *p=weights;~printf("%d kg",*p);|Use p[1] to read the second weight.|pointer array dereference
Pointers and addresses|An address tells you where an object lives. Put & before a variable to take its address. Put * before a valid pointer to use the value there. Changing it through the pointer changes the original variable.|Update a room number|int room=101;~int *p=&room;~*p=205;~printf("Room %d",room);|Increase the room number by one through p.|address pointer dereference
Pointers and function arguments|C passes the pointer itself by value. The copy still points at the same object. A function can therefore change the caller’s value by following that pointer.|Mark one ticket sold|int tickets=8;~sell(&tickets);~printf("%d left",tickets);|Call sell twice and check the remaining tickets.|pointer argument address||void sell(int *n) { if(*n>0) (*n)--; }
Pointers and array indexing|For an array of prices, prices[2] and *(prices+2) name the same element. The offset counts elements of the pointed-to type. Make sure the chosen index exists before reading it.|Compare two ways to read a price|int prices[]={10,15,25};~printf("%d and %d",prices[2],*(prices+2));|Read the middle price both ways.|index pointer array
Address arithmetic|Moving a pointer by one takes it to the next element of its type. A pointer just past the last element can mark where to stop. You must never read through that end pointer.|Total the daily sales|int sales[]={7,8,9}, total=0;~for(int *p=sales;p<sales+3;p++) total+=*p;~printf("%d sold",total);|Start at the second item instead.|pointer array dereference
Character pointers and functions|A pointer to const char lets a function read a message without writing through that pointer. Walk through the bytes until the zero at the end. This example counts just the lowercase letter a.|Count letters in a fruit name|printf("%d",count_a("banana"));|Try the word papaya.|const pointer terminator||int count_a(const char *s) {~    int n=0;~    while(*s) { if(*s=='a') n++; s++; }~    return n;~}
Pointer arrays and double pointers|Each item in an array of pointers can point to a different string. A pointer to the first pointer has two levels. Follow it once to reach a name and twice to reach that name’s first character.|Inspect a guest list|const char *names[]={"Ravi","Mia"};~const char **p=names;~printf("%s starts with %c",*p,**p);|Move p to the second slot before printing.|pointer array dereference
Multidimensional arrays|A two-dimensional array stores rows, with a fixed number of elements in each row. The first index chooses the row. The second chooses an item inside it. Both start at zero.|Read the second day’s evening sales|int sales[2][3]={{2,4,6},{9,8,7}};~printf("%d",sales[1][2]);|Print the morning value from each day.|array row index
Initializing pointer arrays|You can prepare a list of text labels at the point of declaration. Each pointer starts at one string literal. The pointers can be rearranged, but the program must leave the literal text unchanged.|Make a menu|const char *menu[]={"Tea","Coffee","Juice"};~for(int i=0;i<3;i++) puts(menu[i]);|Change the first pointer to point at "Water".|initialization pointer literal
Pointer arrays versus 2D arrays|A rectangular array sets aside the same space for each row. An array of pointers stores addresses and each can point to a different length of text. These layouts need different parameter types when passed to functions.|Compare station labels|char fixed[2][8]={"A","Park"};~const char *names[]={"A","Central Station"};~printf("Row space %zu, long name %zu",sizeof fixed[0],strlen(names[1]));|Compare sizeof fixed with sizeof names on this compiler.|sizeof row pointer
Command-line arguments|A program can receive words when it starts. argc counts the entries and argv holds their strings. When present, entry zero represents the program name. This browser example supplies sample arguments to a helper so you can edit them directly.|Read a parcel destination|char *args[]={"ship","Goa",NULL};~show(2,args);|Change the destination, then call show with a count of 1.|argc argv pointer||void show(int argc,char **argv) {~    if(argc>1) puts(argv[1]);~    else puts("No destination");~}
Pointers to functions|A function pointer stores a reference to a function with a matching signature. You can choose which calculation to run without changing the line that calls it.|Choose a shipping rate|int (*rate)(int)=express;~printf("Rs %d",rate(3));|Select regular instead of express.|callback pointer function||int regular(int kg) { return 5*kg; }~int express(int kg) { return 9*kg; }
#K&R 6 · Structures
Structures|A structure holds related fields under one name. The fields can have different types. A product, for example, needs both text for a name and a number for a price.|Describe a notebook|struct Product { const char *name; int price; };~struct Product item={"Notebook",60};~printf("%s Rs %d",item.name,item.price);|Add a quantity field and print it.|struct member int
Structure basics|A named initializer lets you specify which value belongs to each field. The dot operator accesses a field in a structure value. You can update one field while leaving the others unchanged.|Move a map pin|struct Point { int x,y; };~struct Point pin={.y=3,.x=1};~pin.x+=2;~printf("(%d,%d)",pin.x,pin.y);|Move the pin down by one unit.|struct initialization member
Structures and functions|Passing a structure by value gives the function a copy of its fields. It can calculate a result without changing the original record. Here a parcel’s dimensions travel together.|Calculate a box volume|struct Box b={2,3,4};~printf("%d cubic cm",volume(b));|Double the height and check the change.|struct parameter return||struct Box { int length,width,height; };~int volume(struct Box b) { return b.length*b.width*b.height; }
Arrays of structures|A list of records keeps related fields together. Choose a record by its index, then use a dot to read the field. This avoids keeping the labels and values in separate lists.|Find low stock|struct Item { const char *name; int qty; };~struct Item items[]={{"Soap",2},{"Rice",8}};~for(int i=0;i<2;i++)~    if(items[i].qty<5) puts(items[i].name);|Make both items low in stock.|array struct index
Pointers to structures|When a pointer refers to a structure, use the arrow operator to select a member. The expression p->qty means the same thing as (*p).qty. A change through the pointer reaches the original record.|Restock a shelf|struct Stock { int qty; };~struct Stock shelf={5};~struct Stock *p=&shelf;~p->qty+=7;~printf("%d",shelf.qty);|Rewrite the update using a dot and parentheses.|pointer member arrow
Self-referential structures|A node can include a pointer to another node of its own type. Follow these links to visit a list. A null pointer signals the end. Keep every node alive while the list uses it.|Follow two train stops|struct Stop { const char *name; struct Stop *next; };~struct Stop end={"Lake",NULL};~struct Stop start={"Park",&end};~for(struct Stop *s=&start;s;s=s->next) puts(s->name);|Add a new first stop linked to Park.|node pointer NULL
Table lookup|Store pairs of keys and values in a table. A simple lookup checks entries one by one until it finds a match. strcmp returns zero when two strings contain the same text.|Look up a city code|struct Entry { const char *key,*city; };~struct Entry t[]={{"BLR","Bengaluru"},{"DEL","Delhi"}};~const char *result="Unknown";~for(int i=0;i<2;i++)~    if(strcmp(t[i].key,"DEL")==0) result=t[i].city;~puts(result);|Look up a code missing from the table.|key value strcmp
Typedef|A type alias gives an existing type a shorter or more meaningful name. It does not create a distinct type. A structure alias is useful when several variables share the same layout.|Print a bus ticket|typedef struct { int seat, fare; } Ticket;~Ticket trip={14,30};~printf("Seat %d, Rs %d",trip.seat,trip.fare);|Create another Ticket for the next seat.|typedef struct member
Unions|A union’s members share storage. Use a separate tag to remember which member you last stored. Read the matching member so the program knows how to interpret the data.|Display a sensor reading|union Reading { int count; double temp; };~enum Kind { COUNT,TEMP } kind=TEMP;~union Reading r={.temp=21.5};~if(kind==TEMP) printf("%.1f C",r.temp);~else printf("%d",r.count);|Store a count and change the tag to COUNT.|union enum member
#Objects and data structures
Object-oriented programming|An object combines state with actions. C has no built-in class syntax, but you can group the state in a structure and pass its address to functions that act on it. Each instance keeps its own state.|Operate two counters|Counter a={0},b={0};~increment(&a);~printf("A %d, B %d",a.value,b.value);|Increment b twice.|object state pointer||typedef struct { int value; } Counter;~void increment(Counter *c) { c->value++; }
C and C++ history|Dennis Ritchie developed C alongside Unix at Bell Labs. Bjarne Stroustrup later developed C++ from work on C with Classes. C++ added class features. This C example shows how a function receives a record explicitly.|Compute the area of a tile|struct Tile t={4,5};~printf("Area %d",area(t));|Add another tile and compare the two areas.|struct function argument||struct Tile { int w,h; };~int area(struct Tile t) { return t.w*t.h; }
Encapsulation and abstraction|An interface describes what callers can do. Keep the rules for a change in one function so callers do not repeat them. This example centralizes a check. A separate C module can also hide the structure definition from callers.|Prevent an overdraft|Wallet w={50};~pay(&w,30); pay(&w,40);~printf("Balance %d",w.balance);|Try a negative payment and explain why the balance stays unchanged.|interface state pointer||typedef struct { int balance; } Wallet;~void pay(Wallet *w,int n) {~    if(n>0 && n<=w->balance) w->balance-=n;~}
Iterators in C|An iterator keeps track of where you are in a collection. A next function can return one item and advance the position. The caller checks the return value to know when to stop.|Hand out numbered tickets|int tickets[]={11,12,13};~Iter it={tickets,3,0};~int n;~while(next(&it,&n)) printf("%d ",n);|Start at position 1 and check the first result.|iterator state pointer||typedef struct { const int *data; int size,pos; } Iter;~int next(Iter *it,int *out) {~    if(it->pos>=it->size) return 0;~    *out=it->data[it->pos++];~    return 1;~}
Tree maps and hash maps|A search tree uses comparisons to choose a branch. A hash table uses a function to pick a starting slot. A balanced tree can visit keys in sorted order. Two different keys can share a hash slot, so the table still needs a way to tell them apart.|Compare routes for parcel IDs|int keys[]={12,17};~for(int i=0;i<2;i++)~    printf("%d: %s of 15, slot %d\n",keys[i],keys[i]<15?"left":"right",keys[i]%5);|Find a third positive key that lands in the same slot.|tree hash collision
Implementing hash maps|Here a positive integer key selects a slot using the remainder. If a different key already occupies it, try the next slot and wrap around at the end. Limit the search to the table size so a full table cannot cause an endless loop.|Store two orders with the same starting slot|Entry table[5]={0};~Entry *a=find(table,2);~if(!a) return 1;~*a=(Entry){2,"Tea"};~Entry *b=find(table,7);~if(!b) return 1;~*b=(Entry){7,"Coffee"};~Entry *hit=find(table,7);~if(hit && hit->value) puts(hit->value);|Look up key 2, then add a third order with key 12.|hash collision key||typedef struct { unsigned key; const char *value; } Entry;~Entry *find(Entry *t,unsigned key) {~    for(unsigned i=0;i<5;i++) {~        Entry *e=&t[(key%5+i)%5];~        if(!e->value) return e;~        if(e->key==key) return e;~    }~    return NULL;~}
Tree maps and recursion|In a binary search tree, smaller keys go to the left and larger keys to the right. Each recursive call searches a smaller subtree. Reaching a missing child ends an unsuccessful search. This example builds a tiny map from three records.|Find a room by number|Node a={1,"Office",NULL,NULL}, b={3,"Lab",NULL,NULL};~Node root={2,"Cafe",&a,&b};~puts(lookup(&root,3));|Look for room 4 and trace the missing child.|tree node recursion||typedef struct Node {~    int key; const char *value; struct Node *left,*right;~} Node;~const char *lookup(Node *n,int k) {~    if(!n) return "Missing";~    if(k==n->key) return n->value;~    return lookup(k<n->key?n->left:n->right,k);~}
Data structures recap|Choose a structure by asking how the program will use its data. Arrays give direct access by position. Linked lists follow links. Maps retrieve values by key. Here the same name is found first by position and then by searching for a key.|Find a passenger|struct Rider { int id; const char *name; };~struct Rider r[]={{41,"Ali"},{63,"Tara"}};~puts(r[1].name);~for(int i=0;i<2;i++)~    if(r[i].id==63) puts(r[i].name);|Reverse the records. Which lookup still finds Tara?|array index key
#Epilogue
Epilogue|A useful way to review a program is to name its inputs, stored data and output. Decide who owns each object and how long it stays alive. Here main owns an array and lends the data to a function for one calculation.|Total a week’s first three orders|int orders[]={15,20,10};~printf("Total %d",sum(orders,3));|Add a fourth order and pass the correct length.|array pointer function||int sum(const int *a,int n) {~    int total=0;~    for(int i=0;i<n;i++) total+=a[i];~    return total;~}
Interview with Guido van Rossum|Look at the two messages inside the condition. Changing the value of ready controls whether both messages appear. Python uses indentation to group statements. In C, braces show the group and indentation helps the reader see it.|Read a grouped decision|int ready=1;~if(ready) {~    puts("Door open");~    puts("Welcome");~}|Move the welcome line outside the block and test ready set to zero.|block if statement
Python lists and C linked lists|CPython implements a list using a resizable array of object references. Indexing can reach a position directly. A linked list in C follows one link at a time. Both examples below reach the third stop by different routes.|Visit the third stop|struct Link { int stop; struct Link *next; };~struct Link c={30,NULL}, b={20,&c}, a={10,&b};~int stops[]={10,20,30};~printf("%d and %d",stops[2],a.next->next->stop);|Read the second stop both ways.|array node index
Python dictionaries and C hash maps|A Python dictionary handles storage and key lookup for you. A C hash map needs explicit rules for choosing a slot and matching keys. Here each slot points to a chain so two positive IDs can share a slot without losing either record.|Look up a locker owner|struct Entry { int id; const char *name; struct Entry *next; };~struct Entry a={1,"Anu",NULL}, b={4,"Jay",&a};~struct Entry *slots[3]={NULL,&b,NULL};~int id=1;~struct Entry *p=slots[id%3];~while(p && p->id!=id) p=p->next;~puts(p?p->name:"Missing");|Try IDs 4 and 7 and trace each link.|hash collision node
Python dictionaries from 3.6 to 3.7+|CPython 3.6 kept dictionary insertion order as an implementation detail. Python 3.7 made it a language guarantee. Updating an existing key leaves its position unchanged. This C array models that visible order without implementing a full dictionary.|Update a café order in place|struct Pair { const char *key; int qty; };~struct Pair orders[]={{"Tea",1},{"Cake",2}};~orders[0].qty=3;~for(int i=0;i<2;i++)~    printf("%s %d\n",orders[i].key,orders[i].qty);|Update Cake and check whether the display order changes.|key value insertion
`;
const glossary = {
  const: "Prevents changes through a const-qualified name or pointer target.",
  "#define": "Gives the preprocessor a replacement rule.",
  AND: "The && operator requires both tests to pass.",
  ASCII: "A character encoding that assigns numbers to 128 symbols.",
  EOF: "A special result indicating the end of input or a read error.",
  FILE: "A library type that holds the state of a stream.",
  NULL: "A constant used for a pointer that refers to no object.",
  address: "The location of an object in memory.",
  argc: "The number of command-line entries.",
  argv: "The list of command-line strings.",
  argument: "A value supplied when calling a function.",
  array: "A sequence of elements of the same type stored together.",
  arrow: "The -> operator accesses a member through a pointer.",
  assignment: "Storing a value in a variable or another writable location.",
  base: "The stopping case that ends a sequence of recursive calls.",
  bit: "A single 0 or 1.",
  block: "A group of statements inside braces.",
  break: "Leaves the nearest loop or switch.",
  buffer: "An area of memory for holding data temporarily.",
  byte: "The amount of space taken by one char.",
  callback: "A function you supply for other code to call.",
  case: "A label for a particular value in a switch.",
  cast: "An explicit request to convert a value to a type.",
  char: "A C type that holds one byte.",
  collision: "Two different keys lead to the same starting slot.",
  comma:
    "The comma operator runs two expressions in order and gives the second result.",
  comparison: "A test of how two values relate to each other.",
  condition: "A test that selects a path or controls a loop.",
  continue: "Skips the remaining work in the current loop pass.",
  conversion: "Changing how a value is represented by using another type.",
  counter: "A variable that tracks how many times something happens.",
  decimal: "Base ten, using digits 0 through 9.",
  declaration: "Introduces a name and describes its type.",
  dereference: "Use * to access the object a pointer refers to.",
  do: "Starts a loop that checks its condition after the body.",
  double: "A floating-point type for numbers such as 2.5.",
  else: "Chooses the other path when an if condition fails.",
  enum: "A type with named integer constants.",
  expression: "A combination of values and operations that C evaluates.",
  extern: "Declares a name that can be defined elsewhere.",
  fclose: "Closes a file stream and reports success or failure.",
  fgets: "Reads text into a buffer with a size limit.",
  for: "A loop with a place for a start, test and update.",
  function: "A named piece of code that performs a task.",
  getchar: "Reads the next byte from standard input or returns EOF.",
  global: "A common name for a variable declared outside functions.",
  goto: "Jumps to a named label in the same function.",
  hash: "A value computed from a key to help choose a storage slot.",
  hex: "Base sixteen, using digits 0 to 9 and letters A to F.",
  identifier: "A name used for something in a program.",
  if: "Runs a statement when its condition is true.",
  index: "An element’s position, starting at zero in C arrays.",
  initialization: "Giving an object its starting value.",
  insertion: "Adding a new key and its value to a collection.",
  int: "A type for whole numbers within a limited range.",
  interface: "The operations that other code can use.",
  isspace: "Tests for whitespace such as a space, tab or newline.",
  iterator: "A way to visit items one at a time.",
  key: "A name or number used to look up a value.",
  label: "A named position to which control can jump.",
  literal: "A value written directly in the source code.",
  macro: "A name that the preprocessor replaces before compilation.",
  main: "The starting function of a hosted C program.",
  mask: "A bit pattern used to select particular bits.",
  member: "One named field in a structure or union.",
  newline: "The character written as \\n that starts the next line.",
  node: "A record holding data and links to other records.",
  object: "An instance that holds its own data.",
  octal: "Base eight, using digits 0 through 7.",
  operator: "A symbol that tells C to perform an operation.",
  parameter: "A named input in a function definition.",
  pointer: "A value that can refer to an object or a function.",
  postfix: "An operator after its operand, as in n++.",
  precedence: "The rules for grouping operators in an expression.",
  prefix: "An operator before its operand, as in ++n.",
  preprocessor: "Handles directives and expands macros before compilation.",
  printf: "Writes formatted output.",
  prototype: "A declaration specifying a function’s inputs and return type.",
  putchar: "Writes a single character to standard output.",
  puts: "Writes a string followed by a newline.",
  recursion:
    "Solving a problem by calling the same function on a smaller case.",
  register: "A C17 storage hint for a local variable or parameter.",
  remainder: "The part left after integer division, found with %.",
  return: "Ends a function and can send back a value.",
  row: "A group of elements selected by the first index of a 2D array.",
  read_int: "Reads one complete integer token. Returns 1 on success, 0 on clean end of input and −1 on error.",
  scanf: "Reads values from standard input using a format string.",
  scope: "The region of code where a name can be used.",
  size_t: "An unsigned integer type used to represent sizes.",
  sizeof: "Reports the storage size of a type or object in bytes.",
  state: "The data a program remembers between actions.",
  statement: "An instruction or group of instructions in C.",
  static: "Here it keeps local storage alive across calls.",
  "stdio.h": "The standard header for input and output.",
  strcmp: "Compares two strings and returns zero if they are equal.",
  stream: "A sequence of data read or written over time.",
  string: "A sequence of characters ending with a zero byte.",
  strlen: "Counts the bytes before a string’s ending zero.",
  struct: "Defines a record with named fields.",
  swap: "Exchanging two values, often using a temporary variable.",
  switch: "Chooses a branch based on an integer value.",
  terminator: "The zero byte at the end of a C string.",
  ternary: "The three-part choice written as test ? yes : no.",
  tree: "A structure where nodes can lead to child nodes.",
  typedef: "Gives an existing type a new name.",
  union: "A type whose members share storage.",
  unsigned: "An integer type with zero and positive values only.",
  update: "A step that changes a stored value.",
  value: "The information associated with a key.",
  variable: "A named place to store a value.",
  void: "As a return type, indicates that no value is sent back.",
  while: "Repeats a statement as long as its test succeeds.",
};
export const advancedModules = [],
  advanced = [];
const refs = {
  python: ["Python documentation", "https://docs.python.org/3/faq/design.html"],
  history: [
    "C history · Bell Labs",
    "https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.html",
  ],
  cpp: [
    "C++ history · Bjarne Stroustrup",
    "https://www.stroustrup.com/bs_faq.html",
  ],
  data: ["Open Data Structures", "https://opendatastructures.org/ods-cpp/"],
  order: ["Python 3.7 changes", "https://docs.python.org/3/whatsnew/3.7.html"],
  lang: ["C language reference", "https://en.cppreference.com/c/language"],
  io: ["C input and output", "https://en.cppreference.com/c/io"],
  ptr: ["C pointers", "https://en.cppreference.com/c/language/pointer"],
};
for (const row of material.trim().split("\n")) {
  if (row.startsWith("#")) {
    advancedModules.push({ name: row.slice(1), items: [] });
    continue;
  }
  const [
    title,
    plain,
    example,
    program,
    exercise,
    terms,
    input = "",
    before = "",
    after = "",
  ] = row.split("|");
  const index = advanced.length,
    module = advancedModules.length - 1,
    stamp = chapters[index];
  const time = stamp.split(":").reduce((n, x) => n * 60 + Number(x), 0);
  const lines = (s) => s.replaceAll("~", "\n");
  const headers = ["stdio"];
  if (/strchr|strlen|strcmp|memcpy/.test(program)) headers.push("string");
  if (/isspace|isdigit/.test(program)) headers.push("ctype");
  if (program.includes("CHAR_BIT")) headers.push("limits");
  const code =
    headers.map((h) => "#include <" + h + ".h>").join("\n") +
    "\n\n" +
    (program.includes("read_int(") ? readInt + "\n\n" : "") +
    (before ? lines(before) + "\n\n" : "") +
    "int main(void) {\n    " +
    program.replaceAll("~", "\n    ") +
    (program.includes("getchar()") ? "\n    if (ferror(stdin)) return 1;" : "") +
    "\n    return 0;\n}" +
    (after ? "\n\n" + lines(after) : "");
  const keywords = Object.fromEntries(
    terms.split(" ").map((k) => [k, glossary[k]]),
  );
  const ref =
    stamp === "18:08:28"
      ? "order"
      : stamp === "12:09:46"
        ? "cpp"
        : /UNIX|1978/.test(title)
          ? "history"
          : module === 8
            ? "python"
            : module === 7
              ? "data"
              : module === 5
                ? "ptr"
                : /scanf|getchar|fgets/.test(program)
                  ? "io"
                  : "lang";
  const lesson = {
    expected: expected[stamp],
    id: 57 + index,
    module,
    title,
    stamp,
    time,
    example,
    plain,
    exercise,
    code,
    input: lines(input),
    keywords,
    reference: refs[ref],
    body: "",
    heading: "How it works",
    detail: input
      ? "Edit the sample input below the code, then run the program."
      : "Predict the result, then run the program to check your answer.",
  };
  advancedModules[module].items.push(lesson);
  advanced.push(lesson);
}
if (advanced.length !== chapters.length) throw Error("Check chapter list");
