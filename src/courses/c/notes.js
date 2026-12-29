// Match each explanation to the original video timestamp in seconds.
export const notes = {
  0: {
    plain:
      "Imagine a coffee machine that greets you when you switch it on. You write the message once in C. Each time the program runs, the computer follows the same instructions and shows that message. Change just the words inside the quotes to give the machine a new greeting.",
    keywords: {
      Program: "A set of instructions a computer follows.",
      Compiler:
        "A tool that translates C code into a form the computer can run.",
      main: "The function where this program starts.",
      printf: "A function that displays text or values.",
    },
  },
  41: {
    plain:
      "You can write a program in much the same way you write a note. The editor helps you spot names and symbols by showing them in different colours. Saving a file keeps your changes. To see what the program does, you also need to build and run it.",
    keywords: {
      Editor: "An app where you write and change code.",
      "Source code": "The instructions you write in a programming language.",
      Save: "Store your latest changes in a file.",
    },
  },
  112: {
    plain:
      "Think of the cafe folder as a place for everything related to one app. You can keep the menu code and a list of prices together. When you start another app, give it its own folder so that files with the same name stay separate.",
    keywords: {
      Folder: "A place to keep related files.",
      Project: "The files you use to make one program or app.",
      Explorer: "The panel in VS Code that lists your folders and files.",
    },
  },
  149: {
    plain:
      "The file name and the starting point have different jobs. You could call the file orders.c and the program would still start in main. For this course, keep the name main.c so the commands in later steps work as written.",
    keywords: {
      "main.c": "The file that holds the example program.",
      ".c": "The ending that identifies a C source file.",
      main: "The function that runs when this program starts.",
    },
  },
  166: {
    plain:
      "Start typing printf in main.c. VS Code may suggest the rest of the name and show what information the function takes. A red underline means the editor found a possible problem. Move the pointer over it to read the message.",
    keywords: {
      Extension: "An add-on that gives the editor more features.",
      IntelliSense: "Code suggestions and hints as you type.",
      Diagnostic: "A message that points out a possible mistake.",
    },
  },
  251: {
    plain:
      "The terminal works in one folder at a time. If you ask it to build main.c, it looks for that name in the current folder. Checking the folder first can save you from a “file not found” error.",
    keywords: {
      Terminal: "A window for typing commands and reading the results.",
      pwd: "Shows the folder you are working in.",
      ls: "Lists the files and folders there.",
    },
  },
  262: {
    plain:
      "A version number means PowerShell found a copy of GCC. A message saying the command is unknown can have two causes. GCC may be missing, or Windows may need help finding the folder where it is installed.",
    keywords: {
      GCC: "A collection of compilers that includes a C compiler.",
      PowerShell: "A place to enter commands on Windows.",
      "--version": "An option that asks a tool to show its version.",
    },
  },
  311: {
    plain:
      "The Mac terminal sends your commands to tools installed on your Mac. Once Clang is ready, you can use it to build a file such as main.c. Running the example on this page only checks the compiler inside your browser.",
    keywords: {
      Clang: "The compiler used for C in this Mac setup.",
      "Command Line Tools":
        "Apple’s collection of tools for building software.",
      "xcode-select": "A Mac command that can start the tools installer.",
    },
  },
  346: {
    plain:
      "The first command refreshes the list of software available for your system. The second installs the tools you need. If the terminal asks for a password, it may show no characters while you type. This is normal.",
    keywords: {
      sudo: "Runs a command with administrator permissions if allowed.",
      apt: "A tool for installing software on Ubuntu and Debian.",
      "build-essential": "A package that brings in GCC and other build tools.",
    },
  },
  388: {
    plain:
      "MSYS2 includes several terminals. Choose the one labelled UCRT64 so the compiler you install matches the folder you add to Windows Path later. After the update, install the GCC package and check that it shows a version.",
    keywords: {
      MSYS2: "A set of software tools and terminals for Windows.",
      UCRT64: "The MSYS2 environment used here for 64-bit Windows on x64.",
      pacman: "The command MSYS2 uses to download and update packages.",
    },
  },
  520: {
    plain:
      "When you type gcc, Windows searches a list of folders for the program. Add the folder containing gcc.exe to that list. If you see several results for where.exe gcc, check which copy comes first before you start building.",
    keywords: {
      Path: "The list of folders Windows searches for commands.",
      bin: "A common folder name for programs you can run.",
      "where.exe": "A Windows command that shows matching file locations.",
    },
  },
  593: {
    plain:
      "Follow the program from the first opening brace to the closing brace. The first instruction prints the route and the fare on separate lines. The next instruction ends the program. Changing the text inside the quotes changes what the passenger sees.",
    keywords: {
      "#include": "Brings in information from a header file.",
      "stdio.h": "The standard header that tells C how to call printf.",
      "\\n": "Starts a new line in this message.",
      "return 0": "Ends main and reports success.",
    },
  },
  904: {
    plain:
      "Think of seats as a number on a booking screen. It starts at 30. When two people book, the program reads 30, subtracts 2 and saves 28 under the same name. The next booking will start from 28.",
    keywords: {
      Variable: "A name for a value stored in memory.",
      int: "A type for whole numbers such as 30 or −2.",
      double: "A type that can hold numbers with a fractional part.",
      "=": "Stores the value on the right in the location on the left.",
    },
  },
  2106: {
    plain:
      "A receipt has spaces for an item name, a quantity and a price. The format string tells printf how to fill those spaces. Read the placeholders from left to right and match each one with the next value after the format string.",
    keywords: {
      "%s": "Prints a string, such as Mango.",
      "%d": "Prints a signed integer, such as 2.",
      "%.2f": "Prints a number with two digits after the decimal point.",
    },
  },
  2655: {
    plain:
      "If you pack 20 eggs in boxes of 6, you can fill 3 boxes and have 2 eggs left. In C, 20 / 6 gives 3 because both numbers are integers. To get a result with a fractional part, use 20.0 / 6.",
    keywords: {
      Operator: "A symbol that tells C what calculation to perform.",
      "*": "Multiplies two numbers.",
      "/": "Divides one number by another.",
      "%": "Gives the remainder after integer division.",
    },
  },
  3040: {
    plain:
      "Type 3 into Program input before you run the code. The program tries to read one whole number. If it succeeds, it checks the allowed range and works out the cost. A word like three fails the number check, so the program asks for a valid count.",
    keywords: {
      Input: "Data you give a program.",
      strtol: "Converts decimal text here and tells us where it stopped.",
      errno: "Clear this before conversion. ERANGE signals overflow or underflow.",
      end: "Points at the first character left after the number.",
    },
  },
  4014: {
    plain:
      "Work out the total for each item first. Three apples at 1,250 paise each cost 3,750 paise. Two rolls add 1,600 paise. Together that makes 5,350 paise. Dividing by 100.0 displays the bill as Rs 53.50.",
    keywords: {
      Quantity: "How many items you buy.",
      "Unit price": "The cost of one item.",
      Subtotal: "The cost of one group of items.",
      "100.0":
        "A decimal value that keeps the fractional part in this division.",
    },
  },
  4538: {
    plain:
      "The first word fills the name and the second fills the city. If you enter Mira Kochi, both words fit. A city like New Delhi contains a space, so this example reads only New as the city. Reading a whole line would let you keep both words.",
    keywords: {
      char: "A type used here to store one byte of text.",
      String: "A sequence of characters followed by a zero byte.",
      "%23s": "Reads up to 23 non-space characters into a char array.",
      "\\0": "The zero byte that marks the end of a C string.",
    },
  },
  5125: {
    plain:
      "Imagine walking 3 km east and 4 km north. A straight path back forms the long side of a right triangle. Square each distance, add 9 and 16, then take the square root of 25. The shortcut is 5 km.",
    keywords: {
      "math.h": "The header for standard maths functions.",
      sqrt: "Finds the square root of a number.",
      pow: "Raises a number to a power.",
      Argument: "A value passed to a function, such as 25 in sqrt(25).",
    },
  },
  5440: {
    plain:
      "Measure from the middle of the table to its edge. That distance is the radius. Multiply it by itself, then by about 3.14159. If you double the radius, both copies of the radius double, so the area becomes four times as large.",
    keywords: {
      Radius: "The distance from the centre to the edge of a circle.",
      π: "A constant close to 3.14159.",
      Area: "The amount of surface inside a shape.",
      "r * r": "The radius multiplied by itself.",
    },
  },
  5804: {
    plain:
      "Start with 1,000 points and add 5% each year. After one year you have 1,050. In the second year, the 5% applies to all 1,050 points. The program uses pow to repeat this growth for three years in one calculation.",
    keywords: {
      Principal: "The amount you start with.",
      Rate: "The fraction added each period, such as 0.05 for 5%.",
      Compounding: "Applying growth to the original amount and earlier gains.",
      "pow(1.05, 3)": "Multiplies 1.05 by itself three times.",
    },
  },
  6268: {
    plain:
      "A shop offers free delivery for bills of Rs 500 or more. With a bill of exactly Rs 500, the test succeeds because the rule includes equality. With Rs 499, the test fails and the program takes the other path.",
    keywords: {
      Condition: "A question the program tests.",
      if: "Runs a block when the condition is true.",
      else: "Runs the other block when the condition is false.",
      ">=": "Means greater than or equal to.",
    },
  },
  6925: {
    plain:
      "A number alone cannot tell you the weight of a parcel. You also need its unit. The program reads the unit first. For kilograms it multiplies by 1,000. For grams it divides by 1,000. So 2 kg and 2,000 g describe the same weight.",
    keywords: {
      char: "Stores the unit letter in this example.",
      "'k'": "The character this program uses for kilograms.",
      "==": "Checks whether two values are equal.",
      "else if": "Tests another condition when the previous one failed.",
    },
  },
  7356: {
    plain:
      "Start with the lowest temperature range. If the room is below 20 degrees, the fan stays off. Otherwise you already know the room is at least 20 degrees. The next test only needs to ask whether it is below 27. At 27, the fan runs on high.",
    keywords: {
      Threshold: "A value where the result changes.",
      "<": "Checks whether one value is smaller than another.",
      "else if": "Checks the next range when an earlier test fails.",
      else: "Handles all temperatures left over.",
    },
  },
  7827: {
    plain:
      "Imagine pressing button 2 on a drinks machine. The program jumps to the case for 2, prints Juice and stops the switch at break. Without that break, it would continue into the code below, even if the next label has a different value.",
    keywords: {
      switch: "Selects a starting point based on one value.",
      case: "A label for a particular choice.",
      break: "Leaves the switch here.",
      default: "Handles a choice with no matching case.",
    },
  },
  8314: {
    plain:
      "At the cinema, the first question is whether the visitor has a ticket. Only a ticket holder needs directions to a seat. Keeping the seat check inside the ticket check prevents the program from giving directions to someone without a ticket.",
    keywords: {
      "Outer if": "The first decision, which controls entry to the block.",
      "Inner if": "A second decision inside the first block.",
      "{ }": "Braces that group instructions together.",
    },
  },
  8795: {
    plain:
      "For 450 / 3, the program reads 450, then the slash, then 3. The slash selects the division case. The program checks that the second number is not zero before it divides. It prints 150.00 for each person.",
    keywords: {
      strtod: "Converts text to a floating point value.",
      isfinite: "Rejects infinity and invalid numeric values such as NaN.",
      switch: "Chooses the calculation using the operator.",
      "!=": "Checks that two values are different.",
    },
  },
  9263: {
    plain:
      "A library member can borrow a book only when their card is active and they have fewer than five books. Either test can stop the loan. If the card is inactive, checking the number of books cannot change the answer.",
    keywords: {
      "&&": "AND requires both conditions to be true.",
      "||": "Two vertical bars mean at least one condition must be true.",
      "!": "NOT changes true to false and false to true.",
      "Short circuit": "Skipping a test when the answer is already known.",
    },
  },
  9709: {
    plain:
      "Think of a greeting that stays the same except for the customer’s name. Write the greeting once and call it for Asha and Sam. If you want a new greeting tomorrow, change the words in one place and both customers will see the change.",
    keywords: {
      Function: "A named group of instructions that does a job.",
      Parameter: "A name in the function that receives a value.",
      Argument: 'The actual value you pass in, such as "Asha".',
      void: "Here it means the function sends no value back.",
    },
  },
  10305: {
    plain:
      "A parking desk needs the price for four hours. The main function asks fee to work it out. The fee function multiplies 4 by 20 and sends 80 back. The caller can now print that amount or use it in another calculation.",
    keywords: {
      Caller: "The part of a program that asks a function to run.",
      "Return type": "The kind of value a function sends back.",
      return: "Ends the function and can send a result to its caller.",
      bill: "The variable that stores the result here.",
    },
  },
  10805: {
    plain:
      "The shop has a regular price of 80. Inside the sale block, a second variable named price holds 60. The inner name hides the outer one. When the block ends, the program can see the original 80 again because it never changed that value.",
    keywords: {
      Scope: "The part of a program where you can use a name.",
      "Local variable": "A variable declared inside a function or block.",
      Shadowing: "An inner name temporarily hides an outer name.",
    },
  },
  11126: {
    plain:
      "Imagine a delivery service that takes a distance and gives you a fee. You can ask for a price once you know what to send and what comes back. A prototype gives the compiler that information before it reaches the calculation.",
    keywords: {
      Prototype:
        "A declaration that tells C the function’s inputs and return type.",
      Definition: "The full function, including the instructions it runs.",
      "Function call": "A request to run a function, such as delivery(6).",
    },
  },
  11431: {
    plain:
      "The lift starts at floor 0. It checks whether it is below 3 before moving. Each trip through the loop adds one floor and shows the new number. When the lift reaches 3, the next check fails and the loop stops.",
    keywords: {
      while: "Repeats a block while its condition stays true.",
      Iteration: "One trip through the loop.",
      "floor++": "Adds one to the floor number.",
      "Infinite loop": "A loop that never reaches a stopping point.",
    },
  },
  12117: {
    plain:
      "A printer needs five numbered tickets. Start the counter at 1, print a ticket and add 1. After ticket 5, the counter becomes 6. The test now fails, so the printer stops before it makes an extra ticket.",
    keywords: {
      for: "A loop that groups the start, test and update together.",
      "int i = 1": "Creates the counter and gives it a starting value.",
      "i <= 5": "Allows the loop to run through ticket 5.",
      "i++": "Adds one after each pass.",
    },
  },
  12476: {
    plain:
      "A driver plans eight stops. Shop 2 is closed, so the driver skips it and carries on. At stop 5 the route ends before the delivery happens. The program prints only stops 1, 3 and 4. Look at where the print instruction appears in the loop.",
    keywords: {
      continue: "Skips the rest of this pass and moves to the next loop step.",
      break: "Leaves the loop completely.",
      "Loop body": "The instructions that repeat inside a loop.",
    },
  },
  12616: {
    plain:
      "To label seats, finish one row before moving to the next. The first row gets seats 1 through 4. When row 2 starts, the seat number goes back to 1. Two rows of four seats give eight labels in total.",
    keywords: {
      "Nested loop": "A loop placed inside another loop.",
      "Outer loop": "The loop that selects the row here.",
      "Inner loop": "The loop that visits each seat in that row.",
      'puts("")': "Prints a newline so the next row starts on a fresh line.",
    },
  },
  13200: {
    plain:
      "A die has six possible results. Dividing a non-negative integer by 6 leaves a remainder from 0 to 5. Add 1 to get a number from 1 to 6. Two runs can give the same result, especially if they start with the same seed.",
    keywords: {
      rand: "Produces the next number in a sequence.",
      Seed: "The starting value used to choose a sequence.",
      srand: "Sets the seed for rand.",
      "% 6": "Keeps the remainder after division by six.",
    },
  },
  13561: {
    plain:
      "Try the guesses 3, 9 and 7. The program compares each guess with the same target. It says Higher for 3 and Lower for 9. When it reads 7, it prints Correct! and stops, even if you entered more guesses.",
    keywords: {
      Target: "The number the player is trying to find.",
      guess: "The variable that holds the current answer.",
      while: "Keeps reading while another whole number is available.",
      break: "Ends the game as soon as the guess is correct.",
    },
  },
  14010: {
    plain:
      "Suppose you choose rock (0) and the computer chooses scissors (2). The expression gives 0 − 2 + 3, which is 1. The remainder after dividing 1 by 3 is still 1, so you win. Equal choices always give a tie.",
    keywords: {
      Encoding: "Using a number to stand for a choice.",
      cpu: "The variable that stores the computer’s move.",
      "% 3": "Reduces a non-negative number to 0, 1 or 2.",
      Tie: "Both players chose the same move.",
    },
  },
  14740: {
    plain:
      "Start with 100 units. Adding 50 raises the balance to 150. Spending 20 leaves 130. A request to spend 200 then fails. The program keeps the previous balance, so the next transaction still starts at 130.",
    keywords: {
      Balance: "The amount available right now.",
      Transaction: "One request to add or spend money.",
      "+=": "Adds a value to the current amount and stores the result.",
      Validation: "Checking a request before changing the balance.",
    },
  },
  15671: {
    plain:
      "Think of three daily step counts in a row. The first count is at position 0, the second at 1 and the third at 2. Start the total at zero and add each count once. The three days add up to 12,500 steps.",
    keywords: {
      Array: "A fixed number of items of the same type stored together.",
      Element: "One item in an array.",
      Index: "The position number of an item, starting at zero.",
      "steps[i]": "The step count at the position held in i.",
    },
  },
  16337: {
    plain:
      "Enter 23, 26 and 24 as three readings separated by spaces. The loop saves each number in a different slot. Day two uses slot 1, so the program prints 26. If any reading is missing, the program stops before printing a result.",
    keywords: {
      "temp[3]": "In this declaration, it reserves space for three readings.",
      "&temp[i]": "The address of the slot that read_int should fill.",
      "i < 3": "Keeps the counter within the three available slots.",
      "return 1": "Ends this program early to report an error.",
    },
  },
  16676: {
    plain:
      "Picture a car park with two rows of three spaces. To find a space, choose the row first and then the position in that row. The first space in the second row is lot[1][0]. Its value is 0, so it is free.",
    keywords: {
      "2D array": "An array whose elements are themselves arrays.",
      Row: "The group selected by the first index.",
      Column: "The position selected by the second index.",
      "lot[1][0]": "The first item in the second row.",
    },
  },
  17163: {
    plain:
      "A train route needs several names in a fixed order. Each row stores one name, and the loop prints one row at a time. The row for Park uses four bytes for the letters and one more to mark the end. Other names can use more of the available space.",
    keywords: {
      char: "A type used here for the bytes of a name.",
      "stops[3][12]": "Space for three names with 12 bytes per row.",
      "Null terminator": "A zero byte that tells C where the text ends.",
      puts: "Prints one string and starts a new line.",
    },
  },
  17924: {
    plain:
      "The first question and its answer both use index 0. The next pair both use index 1. If you move a question, move its answer too. Otherwise the program may mark a correct answer as wrong.",
    keywords: {
      Index: "The shared position linking a question to its answer.",
      "answers[i]": "The expected answer for the current question.",
      "score++": "Adds one point to the score.",
    },
  },
  18830: {
    plain:
      "A door sign needs one word. The shop opens at 9 and closes at 18. At 17 both time checks pass, so the sign says Open. At 18 the second check fails, so the sign says Closed.",
    keywords: {
      Condition: "The test written before the question mark.",
      "?": "Starts the choice made when the test is true.",
      ":": "Separates the true choice from the false choice.",
      "&&": "Requires both time checks to pass.",
    },
  },
  19318: {
    plain:
      "Imagine seeing a distance written as 3500. Is it metres or kilometres? Calling the type Metres helps the reader understand the unit. The program still needs to divide by 1000.0 to show the distance as 3.5 kilometres.",
    keywords: {
      typedef: "Gives an existing type another name.",
      Alias: "A second name for the same type.",
      Metres: "The name this example gives to int.",
      Conversion: "A calculation that changes the unit of a measurement here.",
    },
  },
  19622: {
    plain:
      "A delivery moves from packed to shipped to delivered. The program can compare the order with SHIPPED directly. Someone reading that test can tell what it checks without looking up what a number such as 1 means.",
    keywords: {
      enum: "Defines a set of named integer values.",
      Stage: "The tag that names this group of order states.",
      SHIPPED: "One named value in the group.",
      order: "The variable storing the current stage.",
    },
  },
  20154: {
    plain:
      "A shop needs a name and a price for each product. Put both pieces of information in one record. You can then ask for the name or price of a specific item without keeping separate lists in the same order.",
    keywords: {
      struct: "Defines a record that groups related values.",
      Member: "One named part of a record, such as price.",
      "struct Item": "The record type used for each product.",
      "pen.price": "Selects the price stored in the pen record.",
    },
  },
  20888: {
    plain:
      "Imagine a shelf with a label for each product. First choose a label by its position, then read the name or quantity on it. The first record says Pens and 12. The second says Pads and 5. A loop can visit both in order.",
    keywords: {
      shelf: "The array that stores the stock records.",
      "shelf[i]": "The complete record at the current position.",
      ".qty": "Selects the quantity from a record.",
      ".name": "Selects the product name from a record.",
    },
  },
  21288: {
    plain:
      "Think of stock as a box containing 8 and count as a note telling you where the box is. Following the note lets you change the number in the original box. After one sale, reading stock gives 7. There is still only one stock count.",
    keywords: {
      Pointer: "A variable that can store a memory address.",
      "&stock": "Finds the address of the stock variable.",
      "*count": "Accesses the value at the address stored in count.",
      "(*count)--":
        "Subtracts one from the stored value while keeping the pointer in place.",
    },
  },
  21775: {
    plain:
      "Imagine saving each order in a shop log. Open the file, write the order and close the file. A write can appear to work before all the data reaches the file. That is why this program checks the result of closing the file as well.",
    keywords: {
      "FILE *": "A pointer used to work with an open file stream.",
      '"w"': "Opens a file for writing and clears any old contents.",
      fprintf: "Writes formatted text to a stream.",
      fclose: "Finishes pending writes and closes the stream.",
    },
  },
  22130: {
    plain:
      "This example writes a note first so you can run it on its own. It then opens the note again and copies text into a small space in memory. If a line is longer than that space, another read is needed to get the rest.",
    keywords: {
      '"r"': "Opens an existing file for reading.",
      Buffer: "A temporary space that holds the text you read.",
      fgets:
        "Reads text up to a newline, the size limit or the end of the file.",
      ferror: "Checks whether a stream reported an error.",
    },
  },
  22514: {
    plain:
      "Suppose you only learn the number of tickets after someone places an order. You can request space at that point. Here you ask for two integers, check that the request worked and write 41 and 42 into the slots. Give the space back after printing them.",
    keywords: {
      malloc: "Requests a block of memory without setting its initial values.",
      "sizeof *ids": "Gives the number of bytes needed for one ticket number.",
      NULL: "The pointer value returned if this request fails.",
      free: "Releases memory that the program requested earlier.",
    },
  },
  23086: {
    plain:
      "Before anyone votes, every candidate should have zero votes. Use calloc to prepare three integer counters. The second counter has index 1. Adding one vote there changes the counts from 0, 0, 0 to 0, 1, 0.",
    keywords: {
      calloc: "Requests space for several items and sets all bytes to zero.",
      "sizeof *votes": "The size of one vote counter in bytes.",
      "votes[1]++": "Adds one vote to the second option.",
      free: "Releases the counters when counting is finished.",
    },
  },
  23493: {
    plain:
      "Start with space for one guest number. When another guest arrives, ask for room for two. The old number stays in the first slot if the request succeeds. The new slot needs a value before you read it. If the request fails, the old list is still available.",
    keywords: {
      realloc: "Changes the size of an existing memory block.",
      more: "A temporary pointer that holds the result of the request.",
      NULL: "For this nonzero size, it means the request failed.",
      "ids = more": "Keeps the address of the resized block after success.",
    },
  },
  24203: {
    plain:
      "A clock display needs separate numbers for hours, minutes and seconds. Read the time once, then split it into those parts. A reading of 9 hours, 4 minutes and 7 seconds appears as 09:04:07 UTC. Run the program again to see a fresh reading.",
    keywords: {
      time: "Reads the current calendar time.",
      gmtime: "Splits a time value into date and time fields in UTC.",
      UTC: "A common time standard used around the world.",
      "%02d":
        "Prints an integer with at least two digits, adding a leading zero when needed.",
    },
  },
};
