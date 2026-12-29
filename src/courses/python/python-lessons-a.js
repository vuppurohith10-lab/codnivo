// Lessons #1–#40 (ids 0–39) of Codnivo's Beginner-to-Advanced Python course.
const PY = (label, path) => [
  "Python Docs · " + label,
  "https://docs.python.org/3/" + path,
];
const YT = (sec, label) => ({
  label,
  url: `https://www.youtube.com/watch?v=ix9cRaBkVe0&t=${sec}s`,
});

export const pythonLessonsA = [
  {
    id: 0,
    title: "Python tutorial for beginners",
    heading: "Write and run your very first Python program",
    example: "Print a friendly welcome message",
    detail: "Press Run code to see Python execute line by line in your browser — no installation required.",
    plain: "Python is a clean, readable programming language used for web apps, automation, data science, AI, and talking to hardware like Raspberry Pi. Every line runs from top to bottom, and print() shows text on the screen.",
    keywords: {
      "print()": "Built-in function that displays text or values in the output console.",
      "# comment": "Notes for humans ignored by Python when running your program.",
      string: "Text wrapped inside matching single or double quotes.",
    },
    code: `# My first Python program
print("I like pizza!")
print("Welcome to Codnivo Python!")
print("Python runs cleanly in your browser.")`,
    stdin: "",
    expected: "I like pizza!\nWelcome to Codnivo Python!\nPython runs cleanly in your browser.",
    exercise: "Add a fourth print() line that displays your favorite food or hobby.",
    reference: PY("Tutorial Introduction", "tutorial/introduction.html"),
    video: YT(0, "00:00:00"),
    q: ["Which built-in function displays text in the console?", "print()", "echo()", "show()", "print() writes its arguments to standard output."],
  },
  {
    id: 1,
    title: "Variables",
    heading: "Store strings, integers, floats, and booleans",
    example: "Declare and print the four basic Python types",
    detail: "Variables are labeled containers for values. Python automatically knows each value's type.",
    plain: "You create a variable simply by assigning a value with =. Strings hold text, integers hold whole numbers, floats hold decimals, and booleans hold True or False. Prefixing a string with f lets you insert variables inside { }.",
    keywords: {
      variable: "A named container that stores a value in memory.",
      "f-string": "A formatted string starting with f that evaluates {expression} inside quotes.",
      bool: "A logical type with only two values: True or False.",
    },
    code: `first_name = "Rohith"
age = 21
gpa = 3.85
is_student = True

print(f"Hello, {first_name}!")
print(f"Age: {age} | GPA: {gpa}")
if is_student:
    print("Status: Active learner")`,
    stdin: "",
    expected: "Hello, Rohith!\nAge: 21 | GPA: 3.85\nStatus: Active learner",
    exercise: "Create a variable called course = 'Python' and print it inside an f-string.",
    reference: PY("Built-in Types", "library/stdtypes.html"),
    video: YT(349, "00:05:49"),
    q: ["Which value is a valid Python boolean?", "True", "true", "YES", "Python booleans must be capitalized: True or False."],
  },
  {
    id: 2,
    title: "Type casting",
    heading: "Convert values between str, int, float, and bool",
    example: "Inspect and cast types cleanly",
    detail: "Type casting converts a value from one data type to another before doing math or comparisons.",
    plain: "User input always arrives as text (str). To add numbers or divide decimals, convert them using int(), float(), str(), or bool(). Check any value's current type with type().",
    keywords: {
      "int()": "Converts a whole-number string or float (truncating decimals) into an integer.",
      "float()": "Converts an integer or numeric string into a decimal number.",
      "type()": "Returns the data type class of any value.",
    },
    code: `name = "Codnivo"
age = 21
gpa = 3.8

print(type(name))
gpa_int = int(gpa)
age_float = float(age)
print(f"int(gpa) = {gpa_int}")
print(f"float(age) = {age_float}")
print(f"bool(name) = {bool(name)}, bool('') = {bool('')}")`,
    stdin: "",
    expected: "<class 'str'>\nint(gpa) = 3\nfloat(age) = 21.0\nbool(name) = True, bool('') = False",
    exercise: "Cast the string '42' to an int, add 8, and print the result.",
    reference: PY("Built-in Functions", "library/functions.html"),
    video: YT(965, "00:16:05"),
    q: ["What does int(3.9) evaluate to in Python?", "3", "4", "3.9", "int() truncates toward zero — it drops the decimal part."],
  },
  {
    id: 3,
    title: "User input",
    heading: "Accept input() and turn text into numbers",
    example: "Calculate a shopping item total from stdin",
    detail: "Edit the Stdin box below to try your own item, price, and quantity.",
    plain: "input(prompt) pauses the program and returns whatever the user types as a string. Convert the text in a try block. An except clause handles invalid or missing values. The else block runs only after successful conversion. Check the allowed range before multiplication. This is a rounding exercise. Real billing needs exact minor units or Decimal.",
    keywords: {
      "input()": "Reads one line of text from the user as a str.",
      "stdin": "Standard input stream fed into input() calls.",
    },
    code: `try:
    item = input("Item: ").strip()
    price = float(input("Price: "))
    qty = int(input("Quantity: "))
except ValueError:
    print("Enter a numeric price and a whole quantity.")
except EOFError:
    print("Provide an item, price and quantity.")
else:
    if item and 0 <= price <= 100000 and 1 <= qty <= 1000:
        total = price * qty
        print(f"You bought {qty} x {item}")
        print(f"Total: \${total:.2f}")
    else:
        print("Check the item, price and quantity.")`,
    stdin: "Notebook\n4.50\n3",
    expected: "Total: $13.50",
    exercise: "Change the Stdin box to test buying 5 Pens at 1.25 each.",
    reference: PY("input() Reference", "library/functions.html#input"),
    video: YT(1275, "00:21:15"),
    q: ["What data type does input() always return?", "str", "int", "auto-detected", "input() always returns a string (str), even when digits are typed."],
  },
  {
    id: 4,
    title: "Madlibs game",
    project: true,
    heading: "Build a silly fill-in-the-blank story generator",
    example: "Create a custom story from 4 user words",
    detail: "First mini-project! Provide an adjective, noun, another adjective, and verb in Stdin.",
    plain: "Madlibs combines input() and f-strings into a fun word game. Because every blank is stored in a variable, swapping the inputs instantly generates a brand-new story.",
    keywords: {
      "placeholder": "A {variable} spot inside an f-string replaced when printed.",
    },
    code: `adj1 = input("Adjective: ")
noun1 = input("Noun: ")
adj2 = input("Second adjective: ")
verb1 = input("Verb (-ing): ")

print(f"Today I visited a {adj1} science lab.")
print(f"On the table I saw a {noun1}.")
print(f"It was {adj2} and {verb1}!")`,
    stdin: "tiny\nrobot\nbright\nblinking",
    expected: "On the table I saw a robot.",
    exercise: "Add a fifth input for a place name and weave it into the story.",
    reference: PY("Formatted String Literals", "tutorial/inputoutput.html#tut-f-strings"),
    video: YT(1962, "00:32:42"),
    q: ["Which prefix turns quotes into an f-string?", "f", "s", "fmt", "Prefixing a quote with f or F enables {expression} interpolation."],
  },
  {
    id: 5,
    title: "Arithmetic & math",
    heading: "Operators, rounding, and the math module",
    example: "Compute circle circumference and hypotenuse",
    detail: "Python supports +, -, *, /, // (floor divide), % (remainder), ** (power), plus import math.",
    plain: "Augmented assignment like x += 1 updates a variable in place. Built-in helpers round(), abs(), pow(), min(), and max() handle everyday math, while import math unlocks pi, sqrt(), ceil(), and floor().",
    keywords: {
      "//": "Floor division: divides and rounds down to a whole number.",
      "%": "Modulo operator: returns the remainder after division.",
      "math.sqrt()": "Returns the square root of a non-negative number.",
    },
    code: `import math

friends = 10
friends += 2
print("Friends:", friends)
print("Remainder of 10 % 3:", 10 % 3)

radius = 5.0
circumference = 2 * math.pi * radius
print(f"Circumference: {round(circumference, 2)} cm")

a, b = 3, 4
c = math.sqrt(pow(a, 2) + pow(b, 2))
print(f"Hypotenuse: {c}")`,
    stdin: "",
    expected: "Friends: 12\nRemainder of 10 % 3: 1\nCircumference: 31.42 cm\nHypotenuse: 5.0",
    exercise: "Compute and print the area of a circle using math.pi * radius ** 2.",
    reference: PY("math module", "library/math.html"),
    video: YT(2275, "00:37:55"),
    q: ["What does 17 // 5 return in Python?", "3", "3.4", "2", "// is floor division, discarding the fractional remainder."],
  },
  {
    id: 6,
    title: "If statements",
    heading: "Make decisions with if, elif, and else",
    example: "Check voting/signup age rules",
    detail: "Indentation (4 spaces) defines which lines run when a condition is True.",
    plain: "An if statement runs its indented block only when a condition evaluates to True. Add elif for extra checks in order and else as the fallback when nothing matched.",
    keywords: {
      "elif": "Short for 'else if' — checked only when previous conditions were False.",
      "==": "Comparison operator testing equality (single = assigns a variable).",
    },
    code: `age = int(input("Enter age: "))

if age >= 100:
    print("You are a century wise!")
elif age >= 18:
    print("You are signed up.")
elif age < 0:
    print("Age cannot be negative.")
else:
    print("You must be 18+ to sign up.")`,
    stdin: "20",
    expected: "You are signed up.",
    exercise: "Add a special elif message when age == 18.",
    reference: PY("if Statements", "tutorial/controlflow.html#if-statements"),
    video: YT(3106, "00:51:46"),
    q: ["Which operator checks whether two values are equal?", "==", "=", "===", "Use == to compare values; = assigns a value to a variable."],
  },
  {
    id: 7,
    title: "Calculator program",
    project: true,
    heading: "Build a 4-operation CLI calculator",
    example: "Pick +, -, *, or / with two numbers",
    detail: "Test different operators and watch division-by-zero protection in action.",
    plain: "Combining float(input()) with an if/elif/else chain turns your console into a working calculator. Always guard division against zero before computing num1 / num2.",
    keywords: {
      "guard clause": "An extra check (like num2 == 0) that prevents a crash.",
    },
    code: `try:
    op = input("Operator (+ - * /): ")
    num1 = float(input("First number: "))
    num2 = float(input("Second number: "))
except ValueError:
    print("Enter two numbers.")
except EOFError:
    print("Missing operator or operand.")
else:
    if not (abs(num1) <= 1000000000 and abs(num2) <= 1000000000):
        print("Enter finite numbers within the range.")
    elif op == "+":
        print(f"Result: {round(num1 + num2, 3)}")
    elif op == "-":
        print(f"Result: {round(num1 - num2, 3)}")
    elif op == "*":
        print(f"Result: {round(num1 * num2, 3)}")
    elif op == "/":
        print("Cannot divide by zero" if num2 == 0 else f"Result: {round(num1 / num2, 3)}")
    else:
        print(f"'{op}' is not a valid operator.")`,
    stdin: "*\n7.5\n4",
    expected: "Result: 30.0",
    exercise: "Add support for the exponent operator **.",
    reference: PY("Control Flow", "tutorial/controlflow.html"),
    video: YT(3606, "01:00:06"),
    q: ["Which operator handles multiplication in Python?", "*", "x", "×", "Python uses * for multiplication and ** for powers."],
  },
  {
    id: 8,
    title: "Weight conversion program",
    project: true,
    heading: "Convert kilograms to pounds and back",
    example: "Unit converter using 2.205 factor",
    detail: "Change unit in Stdin between K and L to test both directions.",
    plain: "Real-world utility scripts normalize text (like .upper()) and use clear rounding for readable units. Using if/elif/else cleanly handles invalid unit codes.",
    keywords: {
      "2.205": "Approximate number of pounds in 1 kilogram.",
      ".upper()": "Converts text to uppercase so 'k' and 'K' both match.",
    },
    code: `weight = float(input("Weight: "))
unit = input("Unit (K or L): ").upper()

if unit == "K":
    weight = weight * 2.205
    print(f"Weight: {round(weight, 2)} lbs")
elif unit == "L":
    weight = weight / 2.205
    print(f"Weight: {round(weight, 2)} kg")
else:
    print(f"{unit} is not valid.")`,
    stdin: "70\nk",
    expected: "Weight: 154.35 lbs",
    exercise: "Try Stdin `154` and `L` to convert back to kilograms.",
    reference: PY("String Methods", "library/stdtypes.html#string-methods"),
    video: YT(3959, "01:05:59"),
    q: ["Why call .upper() on the unit input?", "So 'k' and 'K' are handled the same way", "To round the number", "To cast text to float", "Normalizing case avoids needing separate checks for lowercase and uppercase."],
  },
  {
    id: 9,
    title: "Temperature conversion program",
    project: true,
    heading: "Convert Celsius and Fahrenheit temperatures",
    example: "Accurate °C ↔ °F formula",
    detail: "Notice how parentheses guarantee multiplication and division happen in the right order.",
    plain: "To convert °C to °F, use (C * 9 / 5) + 32. To convert °F to °C, subtract 32 first: (F - 32) * 5 / 9.",
    keywords: {
      "precedence": "Order in which Python evaluates operators; parentheses run first.",
    },
    code: `unit = input("Unit (C or F): ").upper()
temp = float(input("Temperature: "))

if unit == "C":
    f = round((temp * 9) / 5 + 32, 1)
    print(f"{temp}°C = {f}°F")
elif unit == "F":
    c = round((temp - 32) * 5 / 9, 1)
    print(f"{temp}°F = {c}°C")
else:
    print(f"{unit} is not a valid unit.")`,
    stdin: "C\n100",
    expected: "100.0°C = 212.0°F",
    exercise: "Test boiling point (212 F) and freezing point (0 C).",
    reference: PY("Expressions", "reference/expressions.html#operator-precedence"),
    video: YT(4199, "01:09:59"),
    q: ["What is 0°C in Fahrenheit?", "32°F", "0°F", "100°F", "(0 * 9) / 5 + 32 = 32."],
  },
  {
    id: 10,
    title: "Logical operators",
    heading: "Combine checks using and, or, and not",
    example: "Decide whether an outdoor event can proceed",
    detail: "Logical operators join multiple boolean tests inside one condition.",
    plain: "and requires BOTH sides to be True, or requires AT LEAST ONE side to be True, and not flips True to False (and vice versa).",
    keywords: {
      and: "True only when every joined condition is True.",
      or: "True when at least one joined condition is True.",
      not: "Inverts a boolean value.",
    },
    code: `temp = 24
is_raining = False

if temp > 35 or temp < 0 or is_raining:
    print("Outdoor event canceled.")
elif temp >= 20 and not is_raining:
    print("Perfect sunny weather!")
else:
    print("Bring a light jacket.")`,
    stdin: "",
    expected: "Perfect sunny weather!",
    exercise: "Flip is_raining to True and re-run to verify the branch changes.",
    reference: PY("Boolean Operations", "library/stdtypes.html#boolean-operations-and-or-not"),
    video: YT(4438, "01:13:58"),
    q: ["When does (A and B) evaluate to True?", "Only when both A and B are True", "When either A or B is True", "When both are False", "and requires all operands to be truthy."],
  },
  {
    id: 11,
    title: "Conditional expressions",
    heading: "Write compact one-line if-else shortcuts",
    example: "Ternary expressions for status labels",
    detail: "Pattern: value_if_true if condition else value_if_false.",
    plain: "A conditional expression (often called a ternary operator) chooses between two values inside a single line — ideal for simple labels like 'Even'/'Odd' or 'Admin'/'Guest'.",
    keywords: {
      "ternary": "Inline expression picking one of two results based on a condition.",
    },
    code: `num = 7
age = 20
user_role = "admin"

print("Positive" if num > 0 else "Zero or negative")
print("EVEN" if num % 2 == 0 else "ODD")
status = "Adult" if age >= 18 else "Minor"
access = "Full access" if user_role == "admin" else "Limited"
print(f"{status} · {access}")`,
    stdin: "",
    expected: "Positive\nODD\nAdult · Full access",
    exercise: "Write a ternary assigning weather = 'Hot' if temp > 30 else 'Mild'.",
    reference: PY("Conditional Expressions", "reference/expressions.html#conditional-expressions"),
    video: YT(4888, "01:21:28"),
    q: ["Which syntax is a valid Python ternary expression?", "'Yes' if ok else 'No'", "ok ? 'Yes' : 'No'", "if ok 'Yes' else 'No'", "Python places the true value before `if` and the false value after `else`."],
  },
  {
    id: 12,
    title: "String methods",
    heading: "Inspect, search, clean, and transform text",
    example: "Validate a username using built-in methods",
    detail: "Try spaces, digits, or 15 characters in Stdin to trigger each rule.",
    plain: "Strings come with dozens of handy methods: .find(), .upper(), .lower(), .isdigit(), .isalpha(), .count(), and .replace(). Strings are immutable, so methods return a new string.",
    keywords: {
      ".find()": "Returns the first index of a substring, or -1 if missing.",
      ".isalpha()": "Returns True if all characters are letters (no spaces or digits).",
      ".replace()": "Returns a copy with matching text swapped out.",
    },
    code: `username = input("Username: ")

if len(username) > 12:
    print("Max 12 characters allowed.")
elif username.find(" ") != -1:
    print("Username cannot contain spaces.")
elif not username.isalpha():
    print("Username must contain only letters.")
else:
    print(f"Welcome, {username.capitalize()}!")`,
    stdin: "codnivo",
    expected: "Welcome, Codnivo!",
    exercise: "Print username.upper() and username.replace('o', '0').",
    reference: PY("String Methods", "library/stdtypes.html#string-methods"),
    video: YT(5223, "01:27:03"),
    q: ["What does 'hello'.find('z') return?", "-1", "0", "False", ".find() returns -1 when a substring is not found."],
  },
  {
    id: 13,
    title: "String indexing",
    heading: "Access characters and slices with [start:end:step]",
    example: "Mask a card number and reverse text",
    detail: "Indexes start at 0; negative indexes count backwards from the end.",
    plain: "Slicing pulls out substrings cleanly without modifying the original text. Leaving start or end blank means 'from the beginning' or 'to the end', and [::-1] reverses any string.",
    keywords: {
      "slice": "Extracting a range via [start:end:step] where end is exclusive.",
      "[::-1]": "Step of -1 walks backwards to reverse a sequence.",
    },
    code: `card = "1234-5678-9012-3456"

print("First char:", card[0])
print("First 4:", card[:4])
print("Last 4:", card[-4:])
print(f"Masked: XXXX-XXXX-XXXX-{card[-4:]}")
print("Every 2nd:", card[::2])
print("Reversed:", card[::-1])`,
    stdin: "",
    expected: "Masked: XXXX-XXXX-XXXX-3456",
    exercise: "Slice out only the middle group '5678' using card[5:9].",
    reference: PY("Sequence Indexing", "tutorial/introduction.html#text"),
    video: YT(5948, "01:39:08"),
    q: ["What does 'Python'[-1] return?", "'n'", "'P'", "'o'", "Index -1 always grabs the last character of a sequence."],
  },
  {
    id: 14,
    title: "Format specifiers",
    heading: "Align columns, commas, and decimals in f-strings",
    example: "Pretty-print prices cleanly",
    detail: "Place a colon `:` after a variable name inside `{ }` to format it.",
    plain: "Format flags control output polish: :.2f rounds to 2 decimals, :, adds thousand separators, :>10 right-aligns in 10 columns, :^10 centers, and :+ shows explicit plus/minus signs.",
    keywords: {
      ":.2f": "Displays a floating-point number with exactly 2 decimal places.",
      ":,": "Inserts commas between thousands (e.g., 1,250.00).",
    },
    code: `price1 = 3.14159
price2 = -9870.65
price3 = 12000.345

print(f"Price 1: \${price1:.2f}")
print(f"Price 2: \${price2:+,.2f}")
print(f"Price 3: \${price3:>12,.2f}")
print(f"Centered: {'HI':^10}")`,
    stdin: "",
    expected: "Price 1: $3.14\nPrice 2: $-9,870.65",
    exercise: "Format 0.875 as a percentage using {0.875:.1%}.",
    reference: PY("Format Specification Mini-Language", "library/string.html#formatspec"),
    video: YT(6395, "01:46:35"),
    q: ["Which specifier displays 1500.5 as '1,500.50'?", ":,.2f", ":2f", ":+d", "Comma adds thousands grouping and .2f fixes two decimal places."],
  },
  {
    id: 15,
    title: "While loops",
    heading: "Repeat code while a condition remains True",
    example: "Keep validating until age is non-negative",
    detail: "While loops shine when you don't know upfront how many retries you need.",
    plain: "Always make sure something inside the loop updates the condition — otherwise it becomes an infinite loop. Here, each line of Stdin simulates the user retrying.",
    keywords: {
      "while": "Repeats its indented block as long as the condition stays True.",
      "break": "Immediately exits the enclosing loop.",
    },
    code: `age = int(input("Enter your age: "))

while age < 0:
    print("Age cannot be negative. Try again.")
    age = int(input("Enter your age: "))

print(f"Thanks! You are {age} years old.")`,
    stdin: "-3\n-1\n22",
    expected: "Thanks! You are 22 years old.",
    exercise: "Change the prompt to also reject ages above 120.",
    reference: PY("while Statement", "reference/compound_stmts.html#while"),
    video: YT(6715, "01:51:55"),
    q: ["What causes an infinite while loop?", "The condition never becomes False", "Using elif inside the loop", "Printing an f-string", "If no variable in the condition changes, the loop runs forever."],
  },
  {
    id: 16,
    title: "Compound interest calculator",
    project: true,
    heading: "Validate inputs and compute compound growth",
    example: "Use A = P × (1 + r/100)^t",
    detail: "Rejects non-positive values via while loops before calculating total balance.",
    plain: "Compound interest earns interest on both the original principal and earlier interest. Input-validation loops ensure your financial formula never receives impossible numbers.",
    keywords: {
      "principal": "Starting money invested before interest.",
      "pow(base, exp)": "Raises base to exp (same as base ** exp).",
    },
    code: `principal = float(input("Principal: "))
while principal <= 0:
    principal = float(input("Must be > 0. Principal: "))

rate = float(input("Annual rate (%): "))
while rate <= 0:
    rate = float(input("Must be > 0. Rate: "))

years = int(input("Years: "))
while years <= 0:
    years = int(input("Must be > 0. Years: "))

total = principal * pow((1 + rate / 100), years)
print(f"Balance after {years} years: \${total:,.2f}")`,
    stdin: "1000\n5\n10",
    expected: "Balance after 10 years: $1,628.89",
    exercise: "Test \$5,000 at 7% for 20 years.",
    reference: PY("Compound Interest & pow()", "library/functions.html#pow"),
    video: YT(7133, "01:58:53"),
    q: ["What is the Python operator for exponentiation?", "**", "^", "^^", "In Python ^ is bitwise XOR; use ** or pow() for powers."],
  },
  {
    id: 17,
    title: "For loops",
    heading: "Count ranges and iterate over sequences",
    example: "Loop forwards, backwards, and skip values",
    detail: "for loops run a known number of times over range(), strings, lists, and more.",
    plain: "range(start, stop, step) stops BEFORE the stop number. Use continue to skip the current turn and break to stop the loop completely.",
    keywords: {
      "range()": "Generates a sequence of numbers up to (not including) stop.",
      "continue": "Skips the rest of the current iteration and moves to the next.",
    },
    code: `for x in range(1, 6):
    if x == 3:
        continue
    print("Count:", x)

for x in reversed(range(1, 4)):
    print("Rocket in", x)
print("Liftoff!")`,
    stdin: "",
    expected: "Count: 1\nCount: 2\nCount: 4\nCount: 5",
    exercise: "Print all even numbers from 2 to 10 using range(2, 11, 2).",
    reference: PY("for Statements", "tutorial/controlflow.html#for-statements"),
    video: YT(7588, "02:06:28"),
    q: ["Which numbers does range(1, 4) produce?", "1, 2, 3", "1, 2, 3, 4", "0, 1, 2, 3", "The stop value in range() is always exclusive."],
  },
  {
    id: 18,
    title: "Countdown timer program",
    project: true,
    heading: "Build a formatted HH:MM:SS digital countdown",
    example: "Count down using div/mod and :02d padding",
    detail: "time.sleep(1) is fast-simulated in the browser so you see every tick immediately.",
    plain: "Divide total seconds with % 60 and int(x / 60) % 60 to split any duration into hours, minutes, and seconds. The :02 specifier pads single digits with a leading zero.",
    keywords: {
      ":02": "Formats an integer to at least 2 digits padded with 0.",
      "time.sleep()": "Pauses execution for a given number of seconds.",
    },
    code: `import time

my_time = int(input("Seconds: "))
for x in range(my_time, 0, -1):
    seconds = x % 60
    minutes = int(x / 60) % 60
    hours = int(x / 3600)
    print(f"{hours:02}:{minutes:02}:{seconds:02}")
    time.sleep(1)

print("TIME'S UP!")`,
    stdin: "5",
    expected: "00:00:05\n00:00:04\n00:00:03\n00:00:02\n00:00:01\nTIME'S UP!",
    exercise: "Change Stdin to 65 to see 00:01:05 format properly.",
    reference: PY("time module", "library/time.html"),
    video: YT(7893, "02:11:33"),
    q: ["What does f'{5:02}' produce?", "'05'", "'50'", "' 5'", "02 pads the number to width 2 using leading zeros."],
  },
  {
    id: 19,
    title: "Nested loops",
    heading: "Put one loop inside another to draw grids",
    example: "Draw a custom character rectangle",
    detail: "For every outer row, the inner loop prints every column across.",
    plain: "Nested loops power grids, tables, game boards, and 2D image pixels. Pass end='' to print() to stay on the same row, then call an empty print() to drop to the next line.",
    keywords: {
      "end=''": "Replaces print()'s default newline so items stay on the same line.",
    },
    code: `rows = int(input("Rows: "))
cols = int(input("Cols: "))
symbol = input("Symbol: ")

for _ in range(rows):
    for _ in range(cols):
        print(symbol, end=" ")
    print()`,
    stdin: "3\n5\n*",
    expected: "* * * * * \n* * * * * \n* * * * * ",
    exercise: "Modify the inner loop range to rows - r to draw a triangle.",
    reference: PY("Nested Control Flow", "tutorial/controlflow.html"),
    video: YT(8248, "02:17:28"),
    q: ["How many times does an inner loop of 4 run inside an outer loop of 3?", "12", "7", "4", "Total iterations multiply: 3 × 4 = 12."],
  },
  {
    id: 20,
    title: "Lists, sets, and tuples",
    heading: "Compare Python's three core collections",
    example: "Ordered mutable, unordered unique, and ordered immutable",
    detail: "Choose the right container based on order, duplicates, and editability.",
    plain: "Lists [ ] are ordered and changeable (duplicates allowed). Sets { } are unordered and forbid duplicates. Tuples ( ) are ordered, faster, and unchangeable once created.",
    keywords: {
      list: "Ordered, mutable collection allowing duplicate values.",
      set: "Collection that automatically ignores duplicate items.",
      tuple: "Ordered, immutable collection (cannot append or overwrite).",
    },
    code: `fruits = ["apple", "banana", "orange", "apple"]
fruits.append("coconut")
print("List:", fruits)

unique = {"apple", "banana", "apple", "mango"}
print("Unique count:", len(unique))

coords = (10, 20)
print("Tuple coords:", coords[0], coords[1])`,
    stdin: "",
    expected: "List: ['apple', 'banana', 'orange', 'apple', 'coconut']",
    exercise: "Remove 'banana' from fruits using fruits.remove('banana').",
    reference: PY("Data Structures", "tutorial/datastructures.html"),
    video: YT(8583, "02:23:03"),
    q: ["Which collection forbids duplicate values?", "set", "list", "tuple", "Sets store unique elements only."],
  },
  {
    id: 21,
    title: "Shopping cart program",
    project: true,
    heading: "Track items and prices using parallel lists",
    example: "Add foods until user enters 'q'",
    detail: "Builds a receipt and sums total cost dynamically.",
    plain: "Loops plus .append() let a program collect as many items as the user enters. When 'q' arrives, break exits the loop and another loop totals the prices.",
    keywords: {
      ".append()": "Adds one new element to the end of a list.",
    },
    code: `foods = []
prices = []
total = 0.0

while True:
    food = input("Food (q to quit): ")
    if food.lower() == "q":
        break
    price = float(input("Price: "))
    foods.append(food)
    prices.append(price)

print("----- YOUR CART -----")
for i in range(len(foods)):
    print(f"{foods[i]:<10} \${prices[i]:.2f}")
    total += prices[i]
print(f"Total:     \${total:.2f}")`,
    stdin: "Pizza\n8.50\nDrink\n2.25\nCookie\n1.75\nq",
    expected: "Total:     $12.50",
    exercise: "Add a 5% tax line after printing the subtotal.",
    reference: PY("More on Lists", "tutorial/datastructures.html#more-on-lists"),
    video: YT(9488, "02:38:08"),
    q: ["Which method adds an item to the end of a Python list?", ".append()", ".push()", ".insertEnd()", "Lists use .append(value) to add to the end."],
  },
  {
    id: 22,
    title: "2D collections",
    heading: "Store grids and phone keypads as lists of tuples",
    example: "Print a classic 3×4 phone dial pad",
    detail: "Index row first, then column: grid[row][col].",
    plain: "Nesting lists or tuples creates tables, spreadsheets, menus, and game boards. Nested for loops read every row and column effortlessly.",
    keywords: {
      "2D collection": "A list or tuple whose elements are themselves lists or tuples.",
    },
    code: `num_pad = (
    (1, 2, 3),
    (4, 5, 6),
    (7, 8, 9),
    ("*", 0, "#"),
)

for row in num_pad:
    for key in row:
        print(key, end=" ")
    print()

print("Center key:", num_pad[1][1])`,
    stdin: "",
    expected: "1 2 3 \n4 5 6 \n7 8 9 \n* 0 # \nCenter key: 5",
    exercise: "Print the '#' key using num_pad[3][2].",
    reference: PY("Nested List Examples", "tutorial/datastructures.html"),
    video: YT(9921, "02:45:21"),
    q: ["In num_pad above, what is num_pad[0][2]?", "3", "2", "7", "Row 0 is (1, 2, 3) and column 2 (third element) is 3."],
  },
  {
    id: 23,
    title: "Quiz game",
    project: true,
    heading: "Score a multi-question quiz with tuples",
    example: "Track answers and print final percentage",
    detail: "Provide A/B/C guesses separated by new lines in Stdin.",
    plain: "Parallel tuples store immutable questions, choices, and correct answers. Tracking guesses in a list lets you display a full score summary at the end.",
    keywords: {
      "tuple": "Ideal for fixed quiz questions and answer keys that should not change.",
    },
    code: `questions = (
    "1. Which keyword defines a function?",
    "2. Which collection is immutable?",
    "3. What does len('cat') return?",
)
options = (
    ("A. func", "B. def", "C. fn"),
    ("A. list", "B. set", "C. tuple"),
    ("A. 2", "B. 3", "C. 4"),
)
answers = ("B", "C", "B")
score = 0

for i in range(len(questions)):
    print(questions[i])
    for opt in options[i]:
        print("  ", opt)
    guess = input("Guess: ").upper()
    if guess == answers[i]:
        score += 1
        print("CORRECT!")
    else:
        print(f"Incorrect. Answer: {answers[i]}")

print(f"Final score: {score}/{len(questions)} ({int(score / len(questions) * 100)}%)")`,
    stdin: "B\nC\nB",
    expected: "Final score: 3/3 (100%)",
    exercise: "Add a fourth Python question and update options/answers.",
    reference: PY("Tuples and Sequences", "tutorial/datastructures.html#tuples-and-sequences"),
    video: YT(10439, "02:53:59"),
    q: ["Why store quiz questions in a tuple instead of a list?", "They shouldn't change during the game", "Tuples sort automatically", "Lists can't store strings", "Tuples express fixed read-only sequences."],
  },
  {
    id: 24,
    title: "Dictionaries",
    heading: "Map keys to values for instant lookups",
    example: "Manage a country-capital directory",
    detail: "Use .get(key) to avoid KeyError when checking unknown keys.",
    plain: "A dictionary stores {key: value} pairs. Lookups by key are fast and readable. Iterate over pairs using .items(), keys using .keys(), or values using .values().",
    keywords: {
      "dict": "Key-value mapping enclosed in curly braces {key: value}.",
      ".get()": "Looks up a key safely, returning None (or a default) if absent.",
    },
    code: `capitals = {
    "India": "New Delhi",
    "Japan": "Tokyo",
    "France": "Paris",
}
capitals.update({"Germany": "Berlin"})
print("Japan:", capitals.get("Japan"))
print("Missing:", capitals.get("Mars", "Unknown"))

for country, city in capitals.items():
    print(f"{country}: {city}")`,
    stdin: "",
    expected: "Japan: Tokyo\nMissing: Unknown",
    exercise: "Add 'Italy': 'Rome' and print capitals.keys().",
    reference: PY("Dictionaries", "tutorial/datastructures.html#dictionaries"),
    video: YT(11007, "03:03:27"),
    q: ["Which method safely looks up a dictionary key without crashing?", ".get()", ".fetch()", ".has()", ".get(key, default) returns default instead of raising KeyError."],
  },
  {
    id: 25,
    title: "Concession stand program",
    project: true,
    heading: "Price cinema orders using a dictionary menu",
    example: "Total orders while ignoring unavailable items",
    detail: "Enter snacks line by line in Stdin, finishing with `q`.",
    plain: "Storing a price menu in a dict makes adding items or updating prices a one-line change. Checking `if menu.get(food) is not None` safely skips typos.",
    keywords: {
      "menu.get(item)": "Returns the price if the item is on the menu, otherwise None.",
    },
    code: `menu = {
    "popcorn": 6.00,
    "nachos": 4.50,
    "soda": 3.00,
    "pretzel": 3.50,
}
cart = []
total = 0.0

print("------ MENU ------")
for item, price in menu.items():
    print(f"{item:<10}: \${price:.2f}")

while True:
    choice = input("Item (q to quit): ").lower()
    if choice == "q":
        break
    elif menu.get(choice) is not None:
        cart.append(choice)
        total += menu[choice]

print("Order:", ", ".join(cart))
print(f"Total: \${total:.2f}")`,
    stdin: "popcorn\nsoda\nq",
    expected: "Total: $9.00",
    exercise: "Add 'candy': 2.50 to menu and include it in Stdin.",
    reference: PY("dict.items()", "library/stdtypes.html#dict.items"),
    video: YT(11493, "03:11:33"),
    q: ["What does menu.items() yield during a for loop?", "(key, value) pairs", "Only keys", "Only prices", ".items() lets you unpack both key and value cleanly."],
  },
  {
    id: 26,
    title: "Random numbers",
    heading: "Roll dice, pick choices, and shuffle lists",
    example: "Use Python's built-in random module",
    detail: "Every run generates fresh pseudo-random results.",
    plain: "random.randint(a, b) picks a whole number including both endpoints. random.choice() selects one item from a list, and random.shuffle() mixes a list in place.",
    keywords: {
      "randint(a, b)": "Returns a random integer between a and b inclusive.",
      "choice(seq)": "Picks one random element from a sequence.",
    },
    code: `import random

roll = random.randint(1, 6)
options = ("rock", "paper", "scissors")
cards = ["A", "K", "Q", "J"]
random.shuffle(cards)

print("Die roll:", roll)
print("Random move:", random.choice(options))
print("Shuffled cards:", cards)`,
    stdin: "",
    expected: "Die roll: (1–6)",
    exercise: "Generate a random number between 1 and 100.",
    reference: PY("random module", "library/random.html"),
    video: YT(11982, "03:19:42"),
    q: ["Can random.randint(1, 6) return 6?", "Yes, both endpoints are included", "No, 6 is excluded", "Only on floats", "randint(a, b) is inclusive on both ends."],
  },
  {
    id: 27,
    title: "Number guessing game",
    project: true,
    heading: "Guide players higher or lower until they match",
    example: "Validate numeric input and count guesses",
    detail: "Try several guesses separated by newlines in Stdin.",
    plain: "Notice how random.seed(7) keeps this sample reproducible during testing — delete that line for a fresh secret number every run!",
    keywords: {
      ".isdigit()": "Returns True only if the string contains digits 0–9.",
    },
    code: `import random
random.seed(7)

answer = random.randint(1, 10)
guesses = 0

while True:
    raw = input("Guess (1-10): ")
    if not raw.isdigit():
        print("Enter a valid number.")
        continue
    guess = int(raw)
    guesses += 1
    if guess < answer:
        print("Too low!")
    elif guess > answer:
        print("Too high!")
    else:
        print(f"Correct! {answer} found in {guesses} tries.")
        break`,
    stdin: "3\n7\n5\n6\n4\n2\n8\n9\n10\n1",
    expected: "found in",
    exercise: "Expand the range to 1–100 and give yourself 7 tries.",
    reference: PY("random.randint", "library/random.html#random.randint"),
    video: YT(12256, "03:24:16"),
    q: ["What does continue do when input isn't digits?", "Jumps back to the top of the loop", "Stops the program", "Crashes with ValueError", "continue skips the rest of the current loop turn."],
  },
  {
    id: 28,
    title: "Rock, paper, scissors game",
    project: true,
    heading: "Play classic Rock-Paper-Scissors vs Python",
    example: "Compare player move against random computer choice",
    detail: "Uses logical conditions to decide ties, wins, and losses.",
    plain: "Notice how clean tuple membership (`player not in options`) prevents invalid entries before scoring the round.",
    keywords: {
      "in": "Checks if a value exists inside a collection.",
    },
    code: `import random

options = ("rock", "paper", "scissors")
player = input("Move (rock/paper/scissors): ").lower()
computer = random.choice(options)

if player not in options:
    print("Invalid move.")
else:
    print(f"You: {player} | CPU: {computer}")
    if player == computer:
        print("It's a tie!")
    elif (player == "rock" and computer == "scissors") or (player == "paper" and computer == "rock") or (player == "scissors" and computer == "paper"):
        print("You win!")
    else:
        print("You lose!")`,
    stdin: "rock",
    expected: "You: rock | CPU:",
    exercise: "Wrap the game in a while loop to play best of 3.",
    reference: PY("random.choice", "library/random.html#random.choice"),
    video: YT(12757, "03:32:37"),
    q: ["Which check cleanly verifies player typed a legal move?", "player in options", "player == options", "options.has(player)", "The `in` operator tests membership in any tuple, list, set, or string."],
  },
  {
    id: 29,
    title: "Dice roller program",
    project: true,
    heading: "Roll multiple ASCII-art dice and sum them",
    example: "Map face values 1–6 to visual dice art",
    detail: "Change the number of dice in Stdin to roll 1–6 dice.",
    plain: "Combining a dict of multi-line ASCII strings with random.randint(1, 6) lets you print crisp visual dice right in the terminal.",
    keywords: {
      "dictionary lookup": "Using a roll number (1–6) as a key to fetch ASCII art.",
    },
    code: `import random

faces = {
    1: "[ . ]",
    2: "[:  ]",
    3: "[:.]",
    4: "[:: ]",
    5: "[::.]",
    6: "[:::]",
}
count = int(input("How many dice? "))
rolls = [random.randint(1, 6) for _ in range(count)]

for r in rolls:
    print(f"{faces[r]}  ({r})")
print(f"Total rolled: {sum(rolls)}")`,
    stdin: "3",
    expected: "Total rolled:",
    exercise: "Print the average roll using sum(rolls) / len(rolls).",
    reference: PY("sum()", "library/functions.html#sum"),
    video: YT(13326, "03:42:06"),
    q: ["What does sum([2, 5, 3]) return?", "10", "3", "253", "sum() adds every numeric item in an iterable."],
  },
  {
    id: 30,
    title: "Functions",
    heading: "Bundle reusable steps with def and return",
    example: "Write a clean invoice greeting and math helper",
    detail: "Define once, call anywhere with fresh arguments.",
    plain: "Functions break large programs into small, named blocks. Use parameters to accept inputs and return to send a result back to the caller.",
    keywords: {
      "def": "Keyword that defines a new function.",
      "return": "Ends the function and passes a value back to the caller.",
    },
    code: `def display_invoice(username, amount, due_date):
    print(f"Hello {username}!")
    print(f"Amount due: \${amount:.2f} by {due_date}")

def add(a, b):
    return a + b

display_invoice("Rohith", 42.5, "01/05")
print("Sum:", add(12, 18))`,
    stdin: "",
    expected: "Hello Rohith!\nAmount due: $42.50 by 01/05\nSum: 30",
    exercise: "Add a multiply(a, b) function and print multiply(6, 7).",
    reference: PY("Defining Functions", "tutorial/controlflow.html#defining-functions"),
    video: YT(13932, "03:52:12"),
    q: ["What does a function return if it has no return statement?", "None", "0", "False", "Python implicitly returns None when a function ends without returning."],
  },
  {
    id: 31,
    title: "Default arguments",
    heading: "Give parameters sensible fallback values",
    example: "Calculate net price with optional discount & tax",
    detail: "Callers can omit parameters that already have defaults.",
    plain: "Default arguments make functions flexible while keeping calls short. Required parameters must always come before defaulted parameters.",
    keywords: {
      "default argument": "A parameter value used automatically when the caller omits it.",
    },
    code: `def net_price(list_price, discount=0, tax=0.05):
    return list_price * (1 - discount) * (1 + tax)

print(f"Standard: \${net_price(500):.2f}")
print(f"10% off:  \${net_price(500, 0.1):.2f}")
print(f"No tax:   \${net_price(500, 0.1, 0):.2f}")`,
    stdin: "",
    expected: "Standard: $525.00\n10% off:  $472.50\nNo tax:   $450.00",
    exercise: "Add a default greeting='Hello' parameter to a greet(name, greeting='Hello') function.",
    reference: PY("Default Argument Values", "tutorial/controlflow.html#default-argument-values"),
    video: YT(14570, "04:02:50"),
    q: ["Where must parameters with default values appear?", "After required parameters", "Before required parameters", "Only first", "Positional parameters without defaults must precede ones with defaults."],
  },
  {
    id: 32,
    title: "Keyword arguments",
    heading: "Pass arguments by name for readability",
    example: "Format a greeting independent of argument order",
    detail: "Named arguments make long function calls self-documenting.",
    plain: "Passing arguments as name=value lets you pass them in any order and clearly shows what each value means. Positional arguments must come before keyword arguments.",
    keywords: {
      "keyword argument": "An argument explicitly labeled with its parameter name at call time.",
    },
    code: `def hello(greeting, title, first, last):
    print(f"{greeting} {title} {first} {last}")

hello("Hi", last="Vuppu", title="Mr.", first="Rohith")
print("1", "2", "3", sep="-")`,
    stdin: "",
    expected: "Hi Mr. Rohith Vuppu\n1-2-3",
    exercise: "Call hello() with greeting='Welcome' and your own name.",
    reference: PY("Keyword Arguments", "tutorial/controlflow.html#keyword-arguments"),
    video: YT(14936, "04:08:56"),
    q: ["What rule applies when mixing positional and keyword arguments?", "Positional arguments must come first", "Keyword arguments must come first", "Order never matters", "Python raises a SyntaxError if a positional argument follows a keyword argument."],
  },
  {
    id: 33,
    title: "*args & **kwargs",
    heading: "Accept any number of positional or named arguments",
    example: "Print a flexible shipping label",
    detail: "*args packs extra positional args into a tuple; **kwargs packs named args into a dict.",
    plain: "When you don't know how many arguments a user will supply, *args collects extras into a tuple and **kwargs collects keyword pairs into a dictionary.",
    keywords: {
      "*args": "Packs extra positional arguments into a tuple.",
      "**kwargs": "Packs extra keyword=value arguments into a dictionary.",
    },
    code: `def add_all(*args):
    return sum(args)

def shipping_label(*args, **kwargs):
    print(" ".join(args))
    for k, v in kwargs.items():
        print(f"  {k}: {v}")

print("Total:", add_all(1, 2, 3, 4, 5))
shipping_label("Dr.", "Ada", "Lovelace", city="London", zip="SW1")`,
    stdin: "",
    expected: "Total: 15\nDr. Ada Lovelace",
    exercise: "Add country='UK' to the shipping_label call.",
    reference: PY("Arbitrary Argument Lists", "tutorial/controlflow.html#arbitrary-argument-lists"),
    video: YT(15340, "04:15:40"),
    q: ["What type is kwargs inside def f(**kwargs)?", "dict", "tuple", "list", "**kwargs collects named arguments into a dictionary."],
  },
  {
    id: 34,
    title: "Iterables",
    heading: "Loop over anything Python can step through",
    example: "Iterate lists, tuples, strings, and dicts",
    detail: "An iterable returns its elements one at a time inside a for loop.",
    plain: "Lists, tuples, sets, strings, dictionaries, and range() are all iterables. Use reversed() to walk backwards or enumerate() to get both index and value.",
    keywords: {
      "iterable": "Any object that can be looped over with a for loop.",
      "enumerate()": "Pairs each item with its index number (0, 1, 2...).",
    },
    code: `fruits = ("apple", "orange", "banana")
for i, fruit in enumerate(fruits, start=1):
    print(f"{i}. {fruit}")

for ch in "CODNIVO":
    print(ch, end=" ")
print()`,
    stdin: "",
    expected: "1. apple\n2. orange\n3. banana\nC O D N I V O ",
    exercise: "Loop over reversed(fruits) and print them backwards.",
    reference: PY("Iterators & Iterables", "glossary.html#term-iterable"),
    video: YT(16233, "04:30:33"),
    q: ["Which built-in gives both the index and item while looping?", "enumerate()", "zip()", "range()", "enumerate(seq) yields (index, value) tuples."],
  },
  {
    id: 35,
    title: "Membership operators",
    heading: "Test presence cleanly with in and not in",
    example: "Check emails and student grades",
    detail: "in and not in work on strings, lists, tuples, sets, and dictionary keys.",
    plain: "Membership tests replace messy manual search loops with readable English: `if '@' in email and '.' in email:`.",
    keywords: {
      "in": "True if the left value is found in the right container.",
      "not in": "True if the left value is absent from the right container.",
    },
    code: `grades = {"Sandy": "A", "Squidward": "B", "Patrick": "C"}
student = input("Student name: ")

if student in grades:
    print(f"{student}'s grade is {grades[student]}.")
else:
    print(f"{student} was not found.")

email = "vuppurohith10@gmail.com"
print("Valid email shape:", "@" in email and "." in email)`,
    stdin: "Sandy",
    expected: "Sandy's grade is A.\nValid email shape: True",
    exercise: "Test a name not in the dictionary to hit the else branch.",
    reference: PY("Membership Test Operations", "reference/expressions.html#membership-test-operations"),
    video: YT(16624, "04:37:04"),
    q: ["What does 'a' in {'a': 1, 'b': 2} check?", "Dictionary keys", "Dictionary values", "Only index 0", "On dicts, `in` checks keys."],
  },
  {
    id: 36,
    title: "List comprehensions",
    heading: "Build transformed and filtered lists in one line",
    example: "Square numbers and filter passing grades",
    detail: "Syntax: [expression for item in iterable if condition].",
    plain: "List comprehensions make Python code shorter, faster, and easier to read than writing an empty list plus a for-append loop.",
    keywords: {
      "comprehension": "Compact expression that builds a new list, set, or dict from an iterable.",
    },
    code: `doubles = [x * 2 for x in range(1, 6)]
squares = [x * x for x in range(1, 6)]
grades = [85, 42, 79, 90, 56, 61]
passing = [g for g in grades if g >= 60]

print("Doubles:", doubles)
print("Squares:", squares)
print("Passing:", passing)`,
    stdin: "",
    expected: "Doubles: [2, 4, 6, 8, 10]\nSquares: [1, 4, 9, 16, 25]\nPassing: [85, 79, 90, 61]",
    exercise: "Write a comprehension for even numbers from 1 to 10.",
    reference: PY("List Comprehensions", "tutorial/datastructures.html#list-comprehensions"),
    video: YT(17156, "04:45:56"),
    q: ["What does [x for x in range(5) if x % 2 == 0] produce?", "[0, 2, 4]", "[1, 3]", "[0, 1, 2, 3, 4]", "It keeps only even numbers below 5."],
  },
  {
    id: 37,
    title: "Match-case statements",
    heading: "Replace long elif chains cleanly (Python 3.10+)",
    example: "Classify weekdays vs weekends using pattern matching",
    detail: "Use | for multiple patterns in one case and _ as the default fallback.",
    plain: "match-case works like a supercharged switch statement. It compares one value against readable cases from top to bottom.",
    keywords: {
      "match / case": "Structural pattern matching added in Python 3.10.",
      "_": "Wildcard catch-all matching any remaining value.",
    },
    code: `def is_weekend(day):
    match day:
        case "Saturday" | "Sunday":
            return True
        case "Monday" | "Tuesday" | "Wednesday" | "Thursday" | "Friday":
            return False
        case _:
            return False

for d in ["Monday", "Saturday", "Sunday"]:
    print(f"{d} -> weekend? {is_weekend(d)}")`,
    stdin: "",
    expected: "Monday -> weekend? False\nSaturday -> weekend? True\nSunday -> weekend? True",
    exercise: "Add a match-case function mapping HTTP codes 200, 404, 500 to labels.",
    reference: PY("match Statements", "tutorial/controlflow.html#match-statements"),
    video: YT(17777, "04:56:17"),
    q: ["Which symbol acts as the default catch-all case?", "_", "*", "default", "In Python match-case, `case _:` catches unmatched values."],
  },
  {
    id: 38,
    title: "Modules",
    heading: "Organize code into reusable imported files",
    example: "Import math and a sample `example` helper module",
    detail: "Any .py file can be imported with `import name` or `from name import item`.",
    plain: "Modules split huge apps into focused files. You can also rename an import with `as` (for example, `import math as m`) to keep calls concise.",
    keywords: {
      "import": "Loads another module's functions and constants into your file.",
      "as": "Assigns a shorter alias to an imported module.",
    },
    code: `import math as m
import example

print("math.pi:", round(m.pi, 4))
print("example.square(5):", example.square(5))
print("example.cube(3):", example.cube(3))
print("area(4):", round(example.area(4), 2))`,
    stdin: "",
    expected: "example.square(5): 25\nexample.cube(3): 27",
    exercise: "Use `from example import circumference` and print circumference(10).",
    reference: PY("Modules", "tutorial/modules.html"),
    video: YT(18133, "05:02:13"),
    q: ["How do you import only pi from math?", "from math import pi", "import pi from math", "include math.pi", "Use `from module import name` for specific symbols."],
  },
  {
    id: 39,
    title: "Scope resolution",
    heading: "Understand LEGB: Local → Enclosed → Global → Built-in",
    example: "Watch inner variables shadow outer ones safely",
    detail: "Python looks up variable names from the innermost scope outward.",
    plain: "Every variable lives in a scope. Local variables exist inside a function, Enclosed variables live in an outer wrapper function, Global lives at the top of the file, and Built-in holds names like len and print.",
    keywords: {
      "LEGB": "Lookup order: Local, Enclosed, Global, Built-in.",
    },
    code: `x = "global"

def outer():
    x = "enclosed"
    def inner():
        x = "local"
        print("Inside inner:", x)
    inner()
    print("Inside outer:", x)

outer()
print("Top level:", x)`,
    stdin: "",
    expected: "Inside inner: local\nInside outer: enclosed\nTop level: global",
    exercise: "Comment out `x = 'local'` inside inner() and watch LEGB pick 'enclosed'.",
    reference: PY("Scopes and Namespaces", "tutorial/classes.html#python-scopes-and-namespaces"),
    video: YT(18531, "05:08:51"),
    q: ["What does the 'E' stand for in LEGB?", "Enclosed", "External", "Executed", "Enclosed refers to an outer function's scope surrounding a nested function."],
  },
];
