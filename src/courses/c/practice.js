import {systems} from "./systems.js";
import {capstone} from "./capstone.js";
import {cProjects} from "./c-projects.js";
// Original questions keyed by permanent lesson IDs. Each row has a reference,
// a question, the correct answer, two alternatives and a short explanation.
const rows = String.raw`
0 io/fprintf|Which function displays the coffee machine’s message?|printf|scanf|main|main starts the program. The call to printf displays the message.
1 vscode|Which tool lets you write and edit main.c?|VS Code|GCC|Clang|VS Code is an editor. GCC and Clang compile the file.
2 folder|Which VS Code panel shows the files in your cafe folder?|Explorer|Output|Problems|Explorer lists the folders and files in your project.
3 vscode|Which file name tells the compiler this is C source code?|main.c|main.txt|main.exe|The .c ending identifies a C source file.
4 vscode|What does the Microsoft C/C++ extension help you do as you type?|Complete code|Install Windows|Run a web server|The extension provides code suggestions and helps you spot mistakes.
5 terminal|Where do you type a command such as gcc --version in VS Code?|Terminal|Explorer|Search|The terminal runs commands through your shell.
6 windows|Which command checks whether PowerShell can find GCC?|gcc --version|clang --version|code --version|Each command checks a different tool. The first word selects the tool.
7 mac|Which compiler does the macOS setup guide use?|Clang|MSVC|GCC from MSYS2|The Apple command line tools include Clang.
8 ubuntu|Which Ubuntu package brings in GCC and other build tools?|build-essential|python3|git|Installing build-essential pulls in the compiler and tools such as make.
9 msys|Which MSYS2 terminal does this Windows guide use?|UCRT64|CLANG64|MSYS|Use UCRT64 to match the GCC package and bin folder in this guide.
10 windows|What should you add to Path after installing GCC?|The folder containing gcc.exe|The main.c file|The name of your project|Windows searches the folders on Path when you type a command.
11 escape|What does \n do in the bus ticket message?|Starts a new line|Adds a tab|Ends the program|The newline moves the fare to the line below the route.
12 operator_assignment|If seats starts at 10, what is its value after seats = seats - 2?|8|10|12|C subtracts 2 from 10 and stores 8 back in seats.
13 io/fprintf|Which format prints 45.5 as 45.50?|%.2f|%.1f|%d|The 2 in %.2f asks for two digits after the decimal point.
14 operator_arithmetic|You pack 14 eggs into boxes of 6. How many eggs are left over?|2|6|8|Two full boxes hold 12 eggs. The remainder 14 % 6 is 2.
15 string/byte/strtol|Which input passes the whole-line quantity check?|3|3x|101|The parser must stop exactly at the newline and find a number from 1 to 100.
16 operator_arithmetic|One apple costs 1,250 paise. How much do two apples cost in rupees?|Rs 25|Rs 12.50|Rs 250|Two cost 2,500 paise. Divide by 100 to get rupees.
17 io/fscanf|Why does the example use %23s for a 24-byte array?|To leave room for the final zero|To require exactly 23 letters|To read 23 words|Each string needs one extra byte for its ending zero.
18 numeric/math/sqrt|What is the result of sqrt(81)?|9|8|18|The square root is 9 because 9 times 9 is 81.
19 operator_arithmetic|If you double a circle’s radius, what happens to its area?|It becomes four times as large|It doubles|It stays the same|The formula multiplies the radius by itself. Doubling both factors gives 2 × 2.
20 numeric/math/pow|In pow(1.05, 3), how many times is the growth factor used?|3|5|105|The exponent 3 means 1.05 multiplied by itself three times in total.
21 if|The rule is total >= 500. Does a Rs 500 order get free delivery?|Yes|No|Only if total is 501|The equals sign includes the boundary value of 500.
22 if|Which unit letter selects the kilograms-to-grams calculation?|'k'|'g'|'m'|The first branch checks for 'k' and multiplies the weight by 1,000.
23 if|Which fan setting does the program choose at 27 degrees?|High|Low|Off|The first two checks require a temperature below 20 or below 27. Both fail at 27.
24 switch|What does the vending machine show if you press button 3?|Choose 1 or 2|Water|Juice|Only 1 and 2 have a matching case. The default handles other buttons.
25 if|What does the cinema program say if ticket is 0 and seat is 2?|Buy a ticket|Front row|Back row|The seat check runs only when the visitor has a ticket.
26 switch|Which symbol should you enter to split 450 equally among 3 people?|/|*|+|The slash selects division. The calculator checks that the divisor is not zero.
27 operator_logical|An active member already has 5 books. Can they borrow another under the example’s rule?|No|Yes|Only if they borrow two|Both checks must pass. Five is not less than five.
28 functions|Which call greets a customer named Ravi?|greet("Ravi")|greet("Sam")|puts("Ravi")|The greet function adds the welcome message to the name you pass in.
29 return|If parking costs Rs 20 per hour, what does fee(3) return?|60|23|20|The function sends back 20 multiplied by the number of hours.
30 scope|What is the regular price after the inner sale block ends?|80|60|0|The inner price is a separate variable. The outer price stays at 80.
31 functions|What does the prototype int delivery(int km) tell you about the result?|It returns an integer|It returns text|It returns nothing|The first int describes the return type. The second describes the input.
32 while|If floor starts at 3, how many times does while (floor < 3) run?|0|1|3|A while loop checks its condition before the first pass.
33 for|A loop starts at 1 and prints through 5. How many tickets does it print?|5|4|6|The loop includes both the first and the last number.
34 continue|Which keyword skips stop 2 but keeps the route going?|continue|break|return|continue skips the rest of this pass. The next stop can still run.
35 for|How many labels do 3 rows of 4 seats need?|12|7|4|The inner loop prints four seats for each of the three rows.
36 numeric/random/rand|What is the highest possible result of 1 + rand() % 6?|6|5|7|The remainder ranges from 0 to 5. Adding 1 shifts it to 1 through 6.
37 break|What happens when the first guess is 7 in the example?|The game stops|It asks for a higher number|It reads every remaining guess|Seven matches the target, so break ends the guessing loop.
38 if|What happens when the player and computer choose the same move?|Tie|Player wins|Computer wins|The program checks for equal moves before deciding a winner.
39 operator_assignment|Your balance is 100. You spend 30. What is the new balance?|70|130|30|The amount is −30, so adding it reduces the balance to 70.
40 array|Which expression reads the first day’s step count?|steps[0]|steps[1]|steps[3]|Array positions start at zero. The three valid positions here are 0, 1 and 2.
41 array|If you enter 20 24 28, which temperature is stored in temp[1]?|24|20|28|Index 1 holds the second number entered.
42 array|Which expression selects the first space in the second row?|lot[1][0]|lot[0][1]|lot[1][1]|The first index selects the row. The second selects the space in that row.
43 array|Which stop does stops[2] select in the train example?|Lake|Park|Market|Index 2 selects the third name.
44 operator_incdec|You answer one of two questions correctly. What score is printed?|1/2|0/2|2/2|Each correct answer adds one point to the score.
45 operator_other|The shop closes at 18. What does the sign show at exactly 18?|Closed|Open|18|The test hour < 18 is false, so the second choice is used.
46 typedef|Which type does Metres stand for in the example?|int|double|char|typedef gives int another name. It does not change the stored value.
47 enum|In the example, which number does SHIPPED represent?|1|0|2|PACKED starts at 0, so the next name SHIPPED has value 1.
48 struct|Which expression reads the pen’s price?|pen.price|pen.name|price.pen|The dot picks a field from the record on its left.
49 struct|Which expression gives the number of pads in stock?|shelf[1].qty|shelf[0].qty|shelf[1].name|Pads are the second record, and qty holds the amount.
50 pointer|Stock starts at 8. What does stock hold after (*count)--?|7|8|9|The pointer refers to stock, so subtracting one changes the original value.
51 io/fopen|What happens to old text when an existing file opens successfully in mode "w"?|It is cleared|New text is added at the end|It becomes read-only|Write mode starts with an empty file. Append mode keeps the old contents.
52 io/fgets|Which function reads a line into the note buffer?|fgets|fputs|fclose|fgets reads text up to a newline, the size limit or the end of the file.
53 memory/malloc|What should you check before writing to memory returned by malloc?|The pointer is not NULL|The first value is zero|The pointer equals 1|A failed request returns NULL. Never use that pointer to access an item.
54 memory/calloc|What are the three integer vote counts just after calloc succeeds?|0, 0, 0|1, 1, 1|0, 1, 2|calloc clears the allocated bytes, so all three integer counters begin at zero.
55 memory/realloc|Why does the example save the result of realloc in more first?|To keep the old pointer if resizing fails|To sort the list|To set the new slot to zero|For this nonzero request, a failed resize leaves the old block available.
56 chrono/gmtime|Which time does gmtime give the clock example?|UTC|The computer’s local time|Time since the program started|gmtime converts the time into calendar fields expressed in UTC.
57 cs1|Which declaration gives cups the whole number 4?|int cups = 4|int cups = 5|char cups[] = "4"|int stores a whole number. The quoted 4 in a character array is text.
58 io/puts|Which function adds a newline after the text it prints?|puts|printf|getchar|puts adds a newline automatically. With printf, you supply it yourself.
59 string/byte/strtol|What does the table program show if you type five instead of 5?|Enter digits|Table 5|Table 0|A decimal conversion needs digits. The word five does not match it.
60 io/fscanf|If you type Meera Rao, which name does the first %15s read?|Meera|Rao|Meera Rao|The conversion stops at the space after Meera.
61 io/fgetc|Why does the address example stop after the first line?|It checks for a newline|It stops at the first space|It stops after two digits|The loop tests for both a newline and the end of input. A space passes both tests.
62 io/fgets|With a 16-byte buffer, how many bytes of input can fgets store at most?|15|16|17|One byte must stay available for the zero at the end of the string.
63 io/fopen|Which mode opens the existing pickup note for reading?|"r"|"w"|"a"|Read mode lets you read the saved note without clearing it.
64 for|Which numbers does the loop print when i starts at 1 and runs while i < 4?|1, 2, 3|1, 2, 3, 4|0, 1, 2|The test fails as soon as i reaches 4.
65 if|If both fares are 45, what range will the program show?|45 to 45|0 to 45|45 to 60|Neither fare is lower or higher than the other, so both limits stay at 45.
66 cs3|What is the highest reading in −5, −2, −9 and −4?|−2|−9|0|The highest reading is the largest number in the list. Zero is not a reading.
67 break|If the guesses are 5, 2 and 8, how many does the game check?|1|2|3|The first guess matches 5, so break ends the loop immediately.
68 functions|The sale function subtracts 10 from its copy of 80. What is the original price afterward?|80|70|90|The function receives a copy. Its calculation leaves the original price alone.
69 operator_logical|If a guest enters 0, what does the booking program print?|Invalid booking|Total Rs 0|Total Rs 50|Reading zero works, but the second check requires more than zero guests.
70 statements|If you swap the two puts calls, which message prints first?|Welcome inside|Open today|Both at the same time|The program carries out these statements from top to bottom.
71 array|In the label A12, which position holds the last digit 2?|Index 2|Index 1|Index 3|The positions are 0 for A, 1 for 1 and 2 for 2.
72 character_constant|Which one is a single character constant in C?|'A'|"A"|A|Single quotes mark a character constant. Double quotes create a string.
73 character_constant|What number does '7' - '0' give in C?|7|0|70|The digit codes are consecutive. The code for 7 is seven positions after 0.
74 cs2|In ASCII, which number represents uppercase A?|65|97|48|Uppercase A has code 65. Lowercase a has code 97.
75 escape|What does the sign show after the program puts a zero byte at index 4 of Gate East?|Gate|Gate East|East|String output stops at the first zero byte, just after the four letters in Gate.
76 string/byte/strlen|What does strlen return for "Nina"?|4|5|16|The four letters count. The final zero and unused space do not.
77 array|If you reverse ABCDE, which letter stays in the middle?|C|A|E|The outer pairs swap places. The centre letter stays where it is.
78 history|Which two authors does K&R stand for?|Kernighan and Ritchie|Ritchie and Stroustrup|Kernighan and van Rossum|Brian Kernighan and Dennis Ritchie wrote The C Programming Language.
79 main_function|Which function runs first in this C example?|main|printf|puts|The program starts in main, which then calls printf.
80 operator_arithmetic|What Celsius temperature does the formula give for 32°F?|0°C|32°C|100°C|The first step subtracts 32 from 32, leaving zero.
81 for|If the loop starts at 0 and adds 2 each time, what comes after 4?|6|5|8|The update adds two kilometres to the previous value.
82 preprocessor/replace|If TRIP_FEE is 25, how much do two trips cost?|50|25|75|The preprocessor replaces TRIP_FEE with 25, so the calculation is 2 × 25.
83 operator_other|What happens to the space in Blue Bag in the label example?|It becomes a hyphen|It becomes a comma|It stays a space|The conditional expression selects a hyphen when the character is a space.
84 io/fgetc|What happens to a blank line when you copy text with the example?|It stays blank|It disappears|It ends the program|The loop copies newline characters just like other input characters.
85 io/fgetc|With the editor’s final newline, how many bytes does the program count for AB?|3|2|1|The two letters take two bytes and the newline takes one more.
86 escape|How many newline characters are in "Milk\nBread\n"?|2|1|0|Each \n represents one newline character.
87 string/byte/isspace|How many words does the example count in Red   bus, with three spaces between them?|2|3|4|The program counts the start of each word. Extra spaces do not start new words.
88 array|For the receipt 2026001, what value is stored in counts[2]?|2|3|1|The digit 2 appears twice. Its counter goes up once for each occurrence.
89 functions|What does cost(4, 12) return?|48|16|412|The function multiplies four items by the price of 12 each.
90 functions|When preview adds 1 to its copy of stock, which number does main still print?|8|9|1|Only the local copy changed. The stock in main is still 8.
91 cs4|If line starts as Parcel A and you change line[0] to X, which letter starts the spare copy?|P|X|A|The spare array has its own copy of the bytes, so its first letter stays P.
92 scope|Starting at zero, how many visitors are recorded after three calls to enter()?|3|1|0|Each call updates the same variable outside the function.
93 cs1|How many digits are in the code AB-421?|3|5|6|The program counts 4, 2 and 1. Letters and the hyphen do not count.
94 operator_precedence|With a base fare of 40 and 3 km at 12 each, what is the total?|76|516|55|Multiplication comes first. Add the distance charge of 36 to the base fare of 40.
95 operator_arithmetic|In C17, what is the result of -7 / 3 when both values are integers?|−2|−3|−2.33|Integer division in C drops the fractional part toward zero.
96 integer_constant|What is the decimal value of 0x10?|16|10|8|The 0x prefix means hexadecimal. One group of sixteen and zero units gives 16.
97 sizeof|How many C bytes does char ticket[8] take?|8|7|9|There are eight elements, and each char takes one C byte.
98 sizeof|Which expression gives the number of bits used to store an int on this system?|sizeof(int) * CHAR_BIT|sizeof(int) + 1|CHAR_BIT / 2|sizeof counts bytes. Multiply by the number of bits in each byte.
99 conversion|Four bottles each hold 0.5 litres. How many litres are there in total?|2.0|4.5|0.5|The whole number 4 is converted for the multiplication, giving 4 × 0.5.
100 identifiers|Which name can you use for a C variable?|travel_minutes|travel minutes|2minutes|An underscore is allowed. A variable name cannot contain a space or start with a digit.
101 sizeof|Which operator tells you how many bytes a double occupies?|sizeof|strlen|printf|sizeof measures storage. strlen measures the length of a string.
102 const|Which word makes stamp_price read-only after you set its starting value?|const|int|return|A variable declared const cannot be assigned a new value through that name.
103 initialization|If the drawer starts at 20 and you add 75, what is the balance?|95|75|55|The initial value is 20. Adding 75 brings it to 95.
104 operator_arithmetic|What time does the example display for 125 seconds?|2:05|1:25|2:50|Two full minutes use 120 seconds. The remaining five seconds print as 05.
105 operator_logical|The delivery window is hour >= 9 && hour < 17. Is 17 allowed?|No|Yes|Only on weekdays|Both checks must pass. At 17 the second check fails.
106 conversion|Which C expression gives 4.25 when dividing 17 by 4?|(double)17 / 4|17 / 4|(double)(17 / 4)|Converting before division preserves the fraction. Converting afterward is too late.
107 operator_incdec|If next is 10, what value does first receive in first = next++?|10|11|9|Postfix ++ gives the old value to first, then increases next.
108 operator_arithmetic|What does the bitwise expression 5u & 4u give?|4|5|1|In binary, 101 and 100 share only the bit worth 4.
109 operator_assignment|Your wallet starts at 50. You add 30 and spend 12. What remains?|68|92|38|After adding 30 the balance is 80. Subtracting 12 leaves 68.
110 operator_other|The ticket rule is age < 12 ? 40 : 80. What does a 12-year-old pay?|80|40|12|Twelve is not below twelve, so C chooses the value after the colon.
111 operator_precedence|Which expression doubles both the price and the fee?|(price + fee) * 2|price + fee * 2|price * 2 + fee|The parentheses group the sum before multiplication.
112 if|The bills are 40, 0 and 60. How many pass the test bills[i] > 0?|2|3|1|Only 40 and 60 are greater than zero.
113 statements|If stock is 5, which line still prints in the stock warning example?|Check complete|Refill|Neither line|Check complete is outside the if block, so it always runs.
114 if|Which size does the example choose for a parcel weighing exactly 1,000 grams?|Large|Medium|Small|Medium requires a weight below 1,000 grams. Exactly 1,000 takes the last branch.
115 switch|Which place does lift button 1 select?|Lobby|Cafe|Unknown floor|The switch jumps to case 1, which prints Lobby.
116 operator_other|After pairing seats 1 and 6, which two seats come next?|2 and 5|2 and 6|1 and 5|The loop increases the first number and decreases the second.
117 operator_logical|A customer is 19 and has no student card. Do they get the discount?|No|Yes|Only if they are 19|The age check passes, but the card check fails. Both are required.
118 statements|If the starting stock is zero, does the program print Sold?|No|Yes, once|Yes, twice|Both the sale and the stock update are inside the block that requires stock above zero.
119 if|What does the bus program print if valid is 0?|Renew pass|Board|Both messages|Zero makes the condition false, so the else branch runs.
120 if|Which badge does a score of 89 earn in the example?|Silver|Gold|No badge|It falls short of 90 but reaches the Silver threshold of 75.
121 switch|Which two replies print Confirmed in the example?|y and Y|n and N|Y and N|The two case labels share the same action.
122 for|If both loops start at 0 and stop at 5, how many times does each run?|5|6|4|Each loop visits 0, 1, 2, 3 and 4 before stopping.
123 do|How many times does the digit-counting loop run when n starts at 0?|Once|Never|Twice|A do-while loop runs its body before checking the condition.
124 break|The locker list is 1, 0, 0. Which index is the first free locker?|1|2|0|The first zero is at index 1. The break stops the search there.
125 continue|What total does the program get from 12, −1 and 8 when it skips negative readings?|20|19|21|continue skips −1, leaving 12 and 8 to add.
126 goto|With zero seats, which message appears after the jump to finish?|Check ended|Booked|Both messages|The jump goes past the booking message to the finish label.
127 functions|At 20 per item, what number does total(3) pass to receipt?|60|23|20|The total function multiplies 3 by 20 and returns that result.
128 functions|How many times does Ding print if you call bell() three times?|3|1|0|Each call runs the function body once.
129 functions|What lets main call delivery before its full definition appears?|A function prototype|A loop|A print statement|The prototype tells the compiler the input and return types before the call.
130 conversion|What does half(75) return when the function divides by 2.0?|37.5|37|38|Using 2.0 keeps the fractional part of the result.
131 storage_duration|What does extern int fee tell the compiler here?|The variable fee is defined elsewhere|The fee is always zero|The fee cannot change|This declaration introduces the name. The definition below it supplies the value.
132 scope|The desk function has its own count of 2. What count does main print?|9|2|11|The two local variables have separate storage even though their names match.
133 storage_duration|What visit number appears on the third call to visit()?|3|1|0|The static counter keeps its value between calls.
134 storage_duration|In C17, must a compiler put a register variable in a CPU register?|No|Yes|Only inside loops|The compiler may ignore the storage hint.
135 scope|Which name can you still use after the inner discount block ends?|total|discount|Both names|The outer block declares total. The inner block limits where you can use discount.
136 array_initialization|For int sales[3] = {7}, what is sales[1]?|0|7|1|The first value is 7. C fills the remaining integer elements with zero.
137 cs3|What stops the seats function from calling itself again?|rows <= 0|rows == 4|rows > 0|At zero or below, the function returns immediately. This is the base case.
138 preprocessor/replace|How many minutes does MINUTES(1 + 2) calculate?|180|121|60|The macro groups 1 + 2 first, then multiplies 3 by 60.
139 pointer|If p points to the first weight in 4, 7, 9, what is *p?|4|7|9|Following p reads the first weight.
140 pointer|If p points to room and you set *p = 205, what is room now?|205|101|0|Writing through p changes the original room variable.
141 pointer|You start with 8 tickets and call sell(&tickets) twice. How many remain?|6|7|8|Each call uses the same address and subtracts one from the original count.
142 array|Which expression reads the same item as prices[2]?|*(prices + 2)|*prices + 2|prices[1]|Adding 2 to the pointer moves it to the third item. The star reads that item.
143 cs4|If p points to the first item of an int array, where does p + 1 point in this example?|The second item|The first item|The last item|Adding one moves by one whole element of the pointed-to type.
144 pointer|How many lowercase a letters does count_a find in papaya?|3|2|4|Read it as pa-pa-ya. Each pair ends in a.
145 pointer|The first name is Ravi. What character does **p read in the example?|R|M|i|The first star gets the name pointer. The second gets its first character.
146 array|Which expression selects the third reading on the second day?|sales[1][2]|sales[2][1]|sales[0][2]|The first index selects day two and the second selects the third reading.
147 array_initialization|Which menu item does menu[1] point to in the example?|Coffee|Tea|Juice|Index 1 is the second pointer in the menu.
148 sizeof|How many bytes are in one row of char fixed[2][8]?|8|2|16|Each row contains eight char elements. The full array has two rows.
149 main_function|In the sample arguments ship and Goa, which entry holds the destination?|argv[1]|argv[0]|argc|The first entry represents the program name. The next one holds Goa.
150 pointer|If rate points to regular, how much does rate(3) charge?|15|27|9|The regular function charges 5 per kilogram, so 3 kg costs 15.
151 struct|Which field stores the notebook’s cost?|price|name|Product|The price field holds the number. The name field holds the product label.
152 struct_initialization|The pin starts at x = 1. What is x after pin.x += 2?|3|1|2|The update adds 2 to the original x value. It leaves y alone.
153 struct|A box measures 2 × 3 × 4 cm. What volume does the function return?|24 cubic cm|9 cubic cm|12 cubic cm|The function multiplies all three dimensions of the box.
154 struct|The low-stock rule is fewer than 5 items. Which product has low stock?|Soap with 2|Rice with 8|Both products|Only the quantity for Soap is below 5.
155 struct|Which expression means the same as p->qty?|(*p).qty|p.qty|qty.p|Follow the pointer with * first, then select the qty field.
156 cs5|What value marks the end of the train’s linked list?|NULL|The first stop|The word Lake|The final node has no next stop, so its next pointer is NULL.
157 string/byte/strcmp|What does strcmp return when both city codes are "DEL"?|0|1|3|A result of zero means the strings match.
158 typedef|What does the name Ticket represent in this example?|A type for a ticket record|One passenger’s name|The fare alone|typedef gives the structure a name you can use to declare more tickets.
159 union|If the sensor tag is TEMP, which member should you read?|r.temp|r.count|r.kind|The tag tells you which member was stored. The two members share space.
160 struct|Counters a and b start at zero. After increment(&a), what is b.value?|0|1|2|The two structures hold separate values. Only a was changed.
161 functions|What does area(t) return for a tile of width 4 and height 5?|20|9|45|The function multiplies the width and height from the tile record.
162 if|A wallet has 20 left. What happens if you try to pay 40?|The balance stays 20|The balance becomes −20|The balance becomes 0|The payment function checks that the amount fits the available balance before subtracting it.
163 array|If the iterator starts at index 1 in 11, 12, 13, which ticket comes first?|12|11|13|The iterator reads the current slot before moving forward. Index 1 is the second slot.
164 cs5|Keys 12 and 17 both go to slot 2. What is this called?|A collision|A loop|A conversion|A collision happens when different keys land in the same starting slot.
165 cs5|Key 2 occupies slot 2. Where does the example put key 7 next?|Slot 3|Slot 2|Slot 1|Both keys start at slot 2. The search moves forward to the next free slot.
166 cs5|The root key is 2. Which branch does the example search for key 3?|Right|Left|Neither|Larger keys go to the right in this search tree.
167 cs5|If you reverse the rider records, which search still finds Tara?|Search for ID 63|Always read index 1|Always read the last item|Tara keeps the same ID even when her position changes.
168 functions|What number does sum return for the orders 15, 20 and 10?|45|35|30|The function visits three items and adds all three amounts.
169 statements|If ready is 0, how many messages inside the if block appear?|0|1|2|The braces group both messages. A false test skips the entire block.
170 cs5|In the C linked list, how many next links take you from the first stop to the third?|2|1|3|One link reaches the second stop. Another reaches the third.
171 cs5|Why can locker IDs 1 and 4 share one slot in this example?|The slot points to a chain of entries|The second entry deletes the first|Both owners have the same ID|Each entry can point to another entry. The lookup follows the links and checks each ID.
172 dict|Tea was added before Cake. If you only change Tea’s quantity, which key comes first in Python 3.7+?|Tea|Cake|The order is random|Updating an existing key keeps its original position in a Python dictionary.
`;
const vscode = "https://code.visualstudio.com/docs/";
const sources = {
  vscode: ["VS Code · C/C++", vscode + "languages/cpp"],
  folder: ["VS Code · Getting started", vscode + "getstarted/getting-started"],
  terminal: ["VS Code · Terminal", vscode + "terminal/basics"],
  windows: ["VS Code · GCC on Windows", vscode + "cpp/config-mingw"],
  mac: ["VS Code · Clang on macOS", vscode + "cpp/config-clang-mac"],
  ubuntu: [
    "Ubuntu · build-essential",
    "https://packages.ubuntu.com/noble/build-essential",
  ],
  msys: ["MSYS2 · Installation", "https://www.msys2.org/"],
  history: [
    "Bell Labs · History of C",
    "https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.html",
  ],
  dict: [
    "Python · Dictionaries",
    "https://docs.python.org/3/library/stdtypes.html#dict",
  ],
};
function reference(key) {
  if (sources[key]) return sources[key];
  if (/^cs[1-5]$/.test(key))
    return [
      "Harvard CS50 · Week " + key[2],
      "https://cs50.harvard.edu/x/2026/notes/" + key[2] + "/",
    ];
  const path = key.includes("/") ? key : "language/" + key;
  return [
    "cppreference · " + key.split("/").at(-1).replaceAll("_", " "),
    "https://en.cppreference.com/c/" + path,
  ];
}
export const questions = rows
  .trim()
  .split("\n")
  .map((row, index) => {
    const [header, question, answer, b, c, why] = row.split("|");
    const [id, key] = header.split(" ");
    if (+id !== index) throw Error("Unexpected practice ID " + id);
    // Keep the same order during retries without always putting the answer first.
    const options = [b, c];
    const slot = [1, 2, 0, 1, 0, 2, 2, 1, 0, 0, 2, 1, 2, 0, 1, 1, 2, 0][
      index % 18
    ];
    options.splice(slot, 0, answer);
    return { question, answer, options, why, source: reference(key) };
  });

for (const {id,q:[question,answer,a,b,why],reference:source} of [...capstone, ...cProjects, ...systems]){
 const options=[a,b];options.splice(id%3,0,answer);
 questions.push({question,answer,options,why,source});
}
