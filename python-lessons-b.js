// Lessons #41–#77 (ids 40–76) of Codnivo's Beginner-to-Advanced Python course.
const PY = (label, path) => [
  "Python Docs · " + label,
  "https://docs.python.org/3/" + path,
];
const QT = (label, path = "") => [
  "Qt/PyQt5 Docs · " + label,
  "https://doc.qt.io/qt-5/" + path,
];
const YT = (sec, label) => ({
  label,
  url: `https://www.youtube.com/watch?v=ix9cRaBkVe0&t=${sec}s`,
});

export const pythonLessonsB = [
  {
    id: 40,
    title: "if __name__ == '__main__':",
    heading: "Separate runnable scripts from importable modules",
    example: "Guard your main() entry point",
    detail: "When a file is run directly, Python sets __name__ to '__main__'.",
    plain: "If another file imports your module, you rarely want its test prints or menus running immediately. Putting startup logic inside `if __name__ == '__main__':` keeps modules clean and reusable.",
    keywords: {
      "__name__": "Built-in variable set to '__main__' when a script runs directly.",
    },
    code: `def greet(user):
    print(f"Welcome, {user}!")

def main():
    print("Running directly as:", __name__)
    greet("Codnivo learner")

if __name__ == "__main__":
    main()`,
    stdin: "",
    expected: "Running directly as: __main__\nWelcome, Codnivo learner!",
    exercise: "Add a helper add(a, b) function and call it inside main().",
    reference: PY("__main__ Top-level Environment", "library/__main__.html"),
    video: YT(18862, "05:14:22"),
    q: ["What is __name__ when a file is executed directly?", "'__main__'", "'module'", "'script'", "Python assigns '__main__' to the entry-point script."],
  },
  {
    id: 41,
    title: "Banking program",
    project: true,
    heading: "Build a menu-driven deposit & withdrawal app",
    example: "Organize balance logic into focused functions",
    detail: "Try sequence `2`, `150`, `3`, `40`, `1`, `4` in Stdin.",
    plain: "Splitting show_balance(), deposit(), and withdraw() into separate functions makes your code testable and easy to extend. Returning 0 on invalid amounts protects the balance from going negative.",
    keywords: {
      "menu loop": "A while True loop prompting actions until the user exits.",
    },
    code: `def deposit(amount):
    if amount <= 0:
        print("Invalid deposit.")
        return 0
    return amount

def withdraw(balance, amount):
    if amount > balance or amount <= 0:
        print("Insufficient funds or invalid amount.")
        return 0
    return amount

def main():
    balance = 0.0
    while True:
        choice = input("1:Balance 2:Deposit 3:Withdraw 4:Exit -> ")
        if choice == "1":
            print(f"Balance: \${balance:.2f}")
        elif choice == "2":
            balance += deposit(float(input("Deposit: ")))
        elif choice == "3":
            balance -= withdraw(balance, float(input("Withdraw: ")))
        elif choice == "4":
            print(f"Final balance: \${balance:.2f}")
            break

if __name__ == "__main__":
    main()`,
    stdin: "2\n150\n3\n40\n1\n4",
    expected: "Balance: $110.00\nFinal balance: $110.00",
    exercise: "Try withdrawing 200 after depositing 150 to verify overdraft protection.",
    reference: PY("Functions & Control Flow", "tutorial/controlflow.html"),
    video: YT(19414, "05:23:34"),
    q: ["Why guard `amount > balance` before subtracting?", "To prevent negative account balances", "To speed up printing", "Because floats can't be negative", "Validating inputs keeps program state accurate."],
  },
  {
    id: 42,
    title: "Slot machine",
    project: true,
    heading: "Simulate a weighted payout slot game",
    example: "Spin 3 reels and check matching symbols",
    detail: "Uses random.seed(4) here so results are repeatable while learning.",
    plain: "A slot machine ties together loops, lists, list comprehensions, random.choice(), input validation, and clean payout functions.",
    keywords: {
      "payout": "Reward multiplier returned when all three spun symbols match.",
    },
    code: `import random
random.seed(4)

SYMBOLS = ["🍒", "🍉", "🍋", "🔔", "⭐"]
PAYOUTS = {"🍒": 3, "🍉": 4, "🍋": 5, "🔔": 10, "⭐": 20}

def spin_row():
    return [random.choice(SYMBOLS) for _ in range(3)]

def get_payout(row, bet):
    if row[0] == row[1] == row[2]:
        return bet * PAYOUTS[row[0]]
    return 0

balance = 100
bet = int(input("Bet: "))
row = spin_row()
print(" | ".join(row))
win = get_payout(row, bet)
balance = balance - bet + win
print(f"Won: \${win} · New balance: \${balance}")`,
    stdin: "10",
    expected: "New balance:",
    exercise: "Remove random.seed(4) and spin 3 times inside a for loop.",
    reference: PY("random.choice()", "library/random.html#random.choice"),
    video: YT(20314, "05:38:34"),
    q: ["What checks whether all 3 reel symbols match?", "row[0] == row[1] == row[2]", "row.match()", "row == 3", "Python supports chained equality comparisons directly."],
  },
  {
    id: 43,
    title: "Encryption program",
    project: true,
    heading: "Encrypt & decrypt messages with a substitution cipher",
    example: "Shuffle a key alphabet to encode and decode",
    detail: "Never roll your own cipher for real secrets — this teaches string indexing and lists!",
    plain: "By building a shuffled copy of the character set, every letter swaps to a matching index in the key. Reversing the lookup restores the exact original message.",
    keywords: {
      "substitution cipher": "Replaces each character with another mapped character at the same index.",
      ".index()": "Finds the integer position of a character in a list.",
    },
    code: `import random, string
random.seed(12)

chars = list(" " + string.punctuation + string.digits + string.ascii_letters)
key = chars.copy()
random.shuffle(key)

plain = input("Message: ")
cipher = "".join(key[chars.index(ch)] for ch in plain)
decoded = "".join(chars[key.index(ch)] for ch in cipher)

print("Original: ", plain)
print("Encrypted:", cipher)
print("Decrypted:", decoded)`,
    stdin: "Hello Codnivo!",
    expected: "Decrypted: Hello Codnivo!",
    exercise: "Encrypt a short sentence containing numbers and punctuation.",
    reference: PY("string constants", "library/string.html#string-constants"),
    video: YT(21525, "05:58:45"),
    q: ["Why call chars.copy() before random.shuffle(key)?", "So chars keeps its original order", "copy() encrypts the list", "shuffle() only works on copies", "Without .copy(), both names would mutate the exact same list."],
  },
  {
    id: 44,
    title: "Hangman game",
    project: true,
    heading: "Guess a hidden word one letter at a time",
    example: "Track guessed letters, hints, and lives",
    detail: "Try letters separated by newlines in Stdin to solve the word 'python'.",
    plain: "Hangman brings sets, lists, loops, functions, and ASCII art together. Checking `guess in guessed_letters` prevents penalizing a player twice.",
    keywords: {
      "set": "Tracks unique guessed letters cleanly with instant membership checks.",
    },
    code: `answer = "python"
hint = ["_"] * len(answer)
wrong = 0
guessed = set()

while wrong < 6 and "_" in hint:
    guess = input("Letter: ").lower()
    if len(guess) != 1 or not guess.isalpha() or guess in guessed:
        continue
    guessed.add(guess)
    if guess in answer:
        for i, ch in enumerate(answer):
            if ch == guess:
                hint[i] = guess
    else:
        wrong += 1
    print(" ".join(hint), f"| wrong: {wrong}/6")

print("YOU WIN!" if "_" not in hint else f"Game over! Word was {answer}.")`,
    stdin: "p\ny\nt\nh\no\nn",
    expected: "YOU WIN!",
    exercise: "Import random and pick from a tuple of 5 programming words.",
    reference: PY("Sets", "tutorial/datastructures.html#sets"),
    video: YT(22046, "06:07:26"),
    q: ["Why use a set for guessed letters?", "Prevents duplicates and checks fast", "Keeps letters alphabetical", "Allows integer indexing", "Sets enforce uniqueness naturally."],
  },
  {
    id: 45,
    title: "Python object oriented programming",
    heading: "Create classes, attributes, and methods",
    example: "Model a Car blueprint with __init__",
    detail: "Classes bundle related data (attributes) and actions (methods) together.",
    plain: "Think of a class as a blueprint and each object created from it as a real house. Inside the class, `self` refers to the specific object being constructed or used.",
    keywords: {
      "class": "Blueprint defining attributes and methods for objects.",
      "__init__": "Constructor method called automatically when creating an object.",
      "self": "Reference to the current object instance.",
    },
    code: `class Car:
    def __init__(self, model, year, color):
        self.model = model
        self.year = year
        self.color = color

    def drive(self):
        print(f"Driving the {self.color} {self.year} {self.model}")

car1 = Car("Mustang", 2025, "red")
car2 = Car("Civic", 2024, "blue")
car1.drive()
car2.drive()`,
    stdin: "",
    expected: "Driving the red 2025 Mustang\nDriving the blue 2024 Civic",
    exercise: "Add a stop(self) method and call car1.stop().",
    reference: PY("Classes", "tutorial/classes.html"),
    video: YT(23552, "06:32:32"),
    q: ["Which special method runs automatically when creating an object?", "__init__", "__start__", "__newObj__", "__init__ initializes each fresh instance's attributes."],
  },
  {
    id: 46,
    title: "Class variables",
    heading: "Share data across every instance of a class",
    example: "Count how many Student objects are created",
    detail: "Instance attributes belong to one object; class variables belong to the class.",
    plain: "Define class variables right inside the class body, outside `__init__`. Incrementing `Student.num_students += 1` inside `__init__` tracks a live global count.",
    keywords: {
      "class variable": "Attribute shared by all instances of a class.",
    },
    code: `class Student:
    class_year = 2026
    num_students = 0

    def __init__(self, name):
        self.name = name
        Student.num_students += 1

s1 = Student("Aarav")
s2 = Student("Maya")
s3 = Student("Liam")
print(f"Class of {Student.class_year}: {Student.num_students} students")`,
    stdin: "",
    expected: "Class of 2026: 3 students",
    exercise: "Create a fourth Student and confirm num_students updates to 4.",
    reference: PY("Class and Instance Variables", "tutorial/classes.html#class-and-instance-variables"),
    video: YT(24290, "06:44:50"),
    q: ["Where are class variables shared?", "Across all instances of the class", "Only inside __init__", "Only on one object", "They live on the class itself so every instance sees the same value."],
  },
  {
    id: 47,
    title: "Inheritance",
    heading: "Reuse code with parent and child classes",
    example: "Derive Dog and Cat from Animal",
    detail: "Syntax: class Dog(Animal):",
    plain: "Inheritance lets child classes automatically gain all attributes and methods of a parent class, while still adding their own specialized behavior.",
    keywords: {
      "inheritance": "Creating a child class that extends a parent class.",
    },
    code: `class Animal:
    def __init__(self, name):
        self.name = name
        self.is_alive = True

    def eat(self):
        print(f"{self.name} is eating")

class Dog(Animal):
    def speak(self):
        print(f"{self.name} says WOOF!")

class Cat(Animal):
    def speak(self):
        print(f"{self.name} says MEOW!")

Dog("Rex").eat()
Cat("Luna").speak()`,
    stdin: "",
    expected: "Rex is eating\nLuna says MEOW!",
    exercise: "Create a Mouse(Animal) child class with speak().",
    reference: PY("Inheritance", "tutorial/classes.html#inheritance"),
    video: YT(24786, "06:53:06"),
    q: ["How does Dog inherit from Animal in Python?", "class Dog(Animal):", "class Dog extends Animal:", "class Dog : Animal:", "Parent classes go inside parentheses after the child class name."],
  },
  {
    id: 48,
    title: "Multiple inheritance",
    heading: "Combine behaviors from two or more parent classes",
    example: "Fish inherits from both Prey and Predator",
    detail: "Syntax: class Fish(Prey, Predator):",
    plain: "Python supports inheriting from multiple parents at once (and multi-level chains where C inherits from B which inherits from A). Keep hierarchies shallow so code stays clear.",
    keywords: {
      "multiple inheritance": "Listing two or more base classes separated by commas.",
    },
    code: `class Prey:
    def flee(self):
        print("Fleeing!")

class Predator:
    def hunt(self):
        print("Hunting!")

class Rabbit(Prey):
    pass

class Fish(Prey, Predator):
    pass

f = Fish()
f.flee()
f.hunt()`,
    stdin: "",
    expected: "Fleeing!\nHunting!",
    exercise: "Create Hawk(Predator) and call Hawk().hunt().",
    reference: PY("Multiple Inheritance", "tutorial/classes.html#multiple-inheritance"),
    video: YT(25202, "07:00:02"),
    q: ["Which syntax inherits from both A and B?", "class C(A, B):", "class C(A + B):", "class C extends A, B:", "Separate parent class names with commas."],
  },
  {
    id: 49,
    title: "super()",
    heading: "Call a parent class constructor or method cleanly",
    example: "Reuse Shape.__init__ in Circle and Square",
    detail: "super() avoids repeating shared initialization code across child classes.",
    plain: "Inside a child class, `super().__init__(...)` delegates common attributes (like color and is_filled) to the parent, letting the child focus only on what's unique (like radius).",
    keywords: {
      "super()": "Returns a proxy allowing calls to methods defined on a parent class.",
    },
    code: `class Shape:
    def __init__(self, color, is_filled):
        self.color = color
        self.is_filled = is_filled

    def describe(self):
        state = "filled" if self.is_filled else "hollow"
        print(f"A {state} {self.color} shape")

class Circle(Shape):
    def __init__(self, color, is_filled, radius):
        super().__init__(color, is_filled)
        self.radius = radius

    def describe(self):
        super().describe()
        print(f"Area: {3.14 * self.radius ** 2:.2f}")

Circle("blue", True, 5).describe()`,
    stdin: "",
    expected: "A filled blue shape\nArea: 78.50",
    exercise: "Create a Square(Shape) class accepting width.",
    reference: PY("super() Reference", "library/functions.html#super"),
    video: YT(25684, "07:08:04"),
    q: ["Why call super().__init__(...) inside a child class?", "To reuse the parent class's setup", "To skip creating the object", "To delete parent attributes", "super() delegates initialization cleanly so you don't duplicate code."],
  },
  {
    id: 50,
    title: "Polymorphism",
    heading: "One interface, many shapes",
    example: "Call .area() across mixed Circle and Square objects",
    detail: "Loops can process different types uniformly when they share a method name.",
    plain: "Polymorphism means 'many forms'. Because both Circle and Square inherit from Shape and implement area(), a single loop computes every shape's area without checking types.",
    keywords: {
      "polymorphism": "Treating objects of different classes through a shared method interface.",
    },
    code: `class Shape:
    def area(self):
        return 0

class Circle(Shape):
    def __init__(self, r):
        self.r = r
    def area(self):
        return 3.14 * self.r * self.r

class Square(Shape):
    def __init__(self, s):
        self.s = s
    def area(self):
        return self.s * self.s

shapes = [Circle(4), Square(5)]
for sh in shapes:
    print(f"Area: {sh.area():.2f}")`,
    stdin: "",
    expected: "Area: 50.24\nArea: 25.00",
    exercise: "Add a Triangle(Shape) subclass with base and height.",
    reference: PY("Polymorphism in Python", "tutorial/classes.html"),
    video: YT(26470, "07:21:10"),
    q: ["What is the key benefit of polymorphism?", "One loop handles multiple types sharing a method", "Variables become immutable", "Faster math imports", "Shared method names decouple callers from concrete subclasses."],
  },
  {
    id: 51,
    title: "Duck typing",
    heading: "If it walks like a duck and quacks like a duck…",
    example: "Treat unrelated Dog, Cat, and Car uniformly",
    detail: "Python checks whether an object HAS a method, not its class hierarchy.",
    plain: "With duck typing, unrelated classes don't need a shared parent. As long as each provides a `.speak()` method, the loop runs cleanly.",
    keywords: {
      "duck typing": "Focusing on an object's available methods/attributes instead of its class type.",
    },
    code: `class Dog:
    def speak(self):
        print("WOOF!")

class Cat:
    def speak(self):
        print("MEOW!")

class Car:
    def speak(self):
        print("HONK!")

for thing in [Dog(), Cat(), Car()]:
    thing.speak()`,
    stdin: "",
    expected: "WOOF!\nMEOW!\nHONK!",
    exercise: "Add a Robot class with a speak() method printing 'BEEP!'.",
    reference: PY("Duck Typing Glossary", "glossary.html#term-duck-typing"),
    video: YT(26955, "07:29:15"),
    q: ["What does duck typing care about?", "Whether the object supports the needed methods", "Its parent class name", "Its file name", "Behavior beats rigid class inheritance in Python."],
  },
  {
    id: 52,
    title: "Static methods",
    heading: "Add helper utilities inside a class with @staticmethod",
    example: "Check valid employee positions without creating an object",
    detail: "Static methods receive neither `self` nor `cls`.",
    plain: "Use `@staticmethod` for helper functions that logically belong to a class's topic, like validating a value, without needing any instance data.",
    keywords: {
      "@staticmethod": "Decorator defining a method bound to the class namespace without self/cls.",
    },
    code: `class Employee:
    @staticmethod
    def is_valid_position(position):
        valid = ["Manager", "Cashier", "Cook", "Janitor"]
        return position in valid

print("Manager valid?", Employee.is_valid_position("Manager"))
print("Pirate valid?", Employee.is_valid_position("Pirate"))`,
    stdin: "",
    expected: "Manager valid? True\nPirate valid? False",
    exercise: "Add 'Engineer' to the valid positions list and test it.",
    reference: PY("staticmethod()", "library/functions.html#staticmethod"),
    video: YT(27214, "07:33:34"),
    q: ["Does a @staticmethod take `self` as its first parameter?", "No", "Yes", "Only inside subclasses", "Static methods don't receive self or cls."],
  },
  {
    id: 53,
    title: "Class methods",
    heading: "Access class-level state using @classmethod and cls",
    example: "Compute average GPA across all Student instances",
    detail: "Class methods receive `cls` (the class itself) as their first argument.",
    plain: "Unlike static methods, `@classmethod` can read and modify class variables (like `cls.count` or `cls.total_gpa`) or act as alternate constructors.",
    keywords: {
      "@classmethod": "Decorator passing the class itself (cls) as the first parameter.",
    },
    code: `class Student:
    count = 0
    total_gpa = 0.0

    def __init__(self, name, gpa):
        self.name = name
        self.gpa = gpa
        Student.count += 1
        Student.total_gpa += gpa

    @classmethod
    def get_average_gpa(cls):
        return 0 if cls.count == 0 else cls.total_gpa / cls.count

Student("Spongebob", 3.2)
Student("Sandy", 4.0)
print(f"Average GPA: {Student.get_average_gpa():.2f}")`,
    stdin: "",
    expected: "Average GPA: 3.60",
    exercise: "Add a third student with GPA 3.6 and check the average.",
    reference: PY("classmethod()", "library/functions.html#classmethod"),
    video: YT(27571, "07:39:31"),
    q: ["What is the first parameter convention for a @classmethod?", "cls", "self", "this", "By convention, class methods receive `cls`."],
  },
  {
    id: 54,
    title: "Magic methods",
    heading: "Customize print(), ==, <, and + with dunder methods",
    example: "Make Book objects print nicely and compare pages",
    detail: "Dunder stands for 'double underscore' (like __str__, __eq__, __lt__).",
    plain: "Magic methods plug your custom classes into Python's built-in syntax — letting `print(book)` show a title instead of a memory address.",
    keywords: {
      "__str__": "Controls what print(obj) and str(obj) return.",
      "__eq__ / __lt__": "Controls how == and < compare two instances.",
    },
    code: `class Book:
    def __init__(self, title, pages):
        self.title = title
        self.pages = pages

    def __str__(self):
        return f"'{self.title}' ({self.pages} pages)"

    def __eq__(self, other):
        return self.title == other.title

    def __add__(self, other):
        return self.pages + other.pages

b1 = Book("The Hobbit", 310)
b2 = Book("Dune", 412)
print(b1)
print("Combined pages:", b1 + b2)`,
    stdin: "",
    expected: "'The Hobbit' (310 pages)\nCombined pages: 722",
    exercise: "Add a __lt__(self, other) method comparing self.pages < other.pages.",
    reference: PY("Special Method Names", "reference/datamodel.html#special-method-names"),
    video: YT(27976, "07:46:16"),
    q: ["Which magic method controls print(obj)?", "__str__", "__print__", "__show__", "Python calls __str__ to convert an object for human-readable output."],
  },
  {
    id: 55,
    title: "@property",
    heading: "Add clean getters and validated setters",
    example: "Protect width/height while reading rect.area cleanly",
    detail: "Users access rect.width like a normal attribute while your logic runs behind the scenes.",
    plain: "`@property` turns a method into a computed/managed attribute, and `@width.setter` validates new assignments before saving.",
    keywords: {
      "@property": "Exposes a method as a read attribute without parentheses.",
      "@x.setter": "Validates writes to a managed property.",
    },
    code: `class Rectangle:
    def __init__(self, width, height):
        self._width = width
        self._height = height

    @property
    def width(self):
        return f"{self._width:.1f} cm"

    @width.setter
    def width(self, value):
        if value > 0:
            self._width = value
        else:
            print("Width must be positive.")

r = Rectangle(3, 4)
print(r.width)
r.width = -5
r.width = 10
print(r.width)`,
    stdin: "",
    expected: "3.0 cm\nWidth must be positive.\n10.0 cm",
    exercise: "Add a @property called area returning self._width * self._height.",
    reference: PY("property()", "library/functions.html#property"),
    video: YT(28791, "07:59:51"),
    q: ["How do you read a @property method named width on object r?", "r.width", "r.width()", "r.get(width)", "Properties are accessed like regular attributes without parentheses."],
  },
  {
    id: 56,
    title: "Decorators",
    heading: "Wrap functions to extend behavior cleanly",
    example: "Add sprinkles and fudge around get_ice_cream()",
    detail: "Decorators accept a function and return a wrapped version of it.",
    plain: "Stacking `@add_sprinkles` above `def get_ice_cream():` automatically passes `get_ice_cream` into `add_sprinkles`, letting you add logging, timing, or auth without changing the original function.",
    keywords: {
      "decorator": "A function taking a function and returning an enhanced wrapper function.",
    },
    code: `def add_sprinkles(func):
    def wrapper(*args, **kwargs):
        print("*You add sprinkles*")
        func(*args, **kwargs)
    return wrapper

@add_sprinkles
def get_ice_cream(flavor):
    print(f"Here is your {flavor} ice cream!")

get_ice_cream("vanilla")`,
    stdin: "",
    expected: "*You add sprinkles*\nHere is your vanilla ice cream!",
    exercise: "Write a second @add_fudge decorator and stack it under @add_sprinkles.",
    reference: PY("Decorator Syntax", "glossary.html#term-decorator"),
    video: YT(29253, "08:07:33"),
    q: ["Why does wrapper() typically accept *args, **kwargs?", "To forward any arguments to the wrapped function", "To make it faster", "To disable errors", "Forwarding *args and **kwargs works for any function signature."],
  },
  {
    id: 57,
    title: "Exception handling",
    heading: "Catch runtime errors cleanly with try / except / finally",
    example: "Protect division against zero and bad text input",
    detail: "Test `0` or `abc` in Stdin to see each specific except block trigger.",
    plain: "Exceptions stop crashes when something unexpected happens (bad input, missing files, divide by zero). Always catch specific exception types before a broad fallback.",
    keywords: {
      "try / except": "Runs risky code and safely recovers when an error is raised.",
      "finally": "Runs no matter what — great for closing files or connections.",
    },
    code: `try:
    num = int(input("Enter a divisor: "))
    print(10 / num)
except ZeroDivisionError:
    print("You cannot divide by zero.")
except ValueError:
    print("Please enter a valid integer.")
finally:
    print("Cleanup complete.")`,
    stdin: "0",
    expected: "You cannot divide by zero.\nCleanup complete.",
    exercise: "Change Stdin to `hello` and then to `2` to test every path.",
    reference: PY("Errors and Exceptions", "tutorial/errors.html"),
    video: YT(29697, "08:14:57"),
    q: ["When does a finally block execute?", "Always, whether an error occurred or not", "Only when an error occurs", "Only when no error occurs", "finally is guaranteed to run for cleanup."],
  },
  {
    id: 58,
    title: "File detection",
    heading: "Check whether files and folders exist using os.path",
    example: "Inspect Codnivo's built-in virtual file system",
    detail: "Virtual files `stuff/test.txt` and `output.txt` are preloaded in your browser.",
    plain: "Before opening a file, checking `os.path.exists()`, `os.path.isfile()`, and `os.path.isdir()` lets your script give helpful messages instead of crashing.",
    keywords: {
      "os.path.exists()": "Returns True if a path exists on disk.",
      "os.path.isfile()": "Returns True only if the path is a file (not a folder).",
    },
    code: `import os

path = "stuff/test.txt"
if os.path.exists(path):
    print(f"Found: {path}")
    if os.path.isfile(path):
        print("That is a file.")
    elif os.path.isdir(path):
        print("That is a directory.")
else:
    print("Path does not exist.")`,
    stdin: "",
    expected: "Found: stuff/test.txt\nThat is a file.",
    exercise: "Test path = 'missing.txt' to see the else branch.",
    reference: PY("os.path module", "library/os.path.html"),
    video: YT(30046, "08:20:46"),
    q: ["Which function tells you whether a path is a regular file?", "os.path.isfile()", "os.path.name()", "os.exists()", "isfile() confirms the path exists and is a file rather than a folder."],
  },
  {
    id: 59,
    title: "Writing files",
    heading: "Save text, JSON, and CSV safely with `with open()`",
    example: "Write a note and structured JSON to virtual files",
    detail: "`with` automatically closes the file even if an exception occurs.",
    plain: "File modes control behavior: `'w'` overwrites, `'a'` appends, `'x'` fails if the file already exists, and `'r'` reads. Use `json.dump()` for structured data.",
    keywords: {
      "with open()": "Context manager that opens and reliably auto-closes a file.",
      "json.dump()": "Serializes a Python dict or list directly into JSON text.",
    },
    code: `import json

employee = {"name": "Spongebob", "age": 30, "job": "Cook"}
with open("employee.json", "w") as f:
    json.dump(employee, f, indent=2)

with open("employee.json", "r") as f:
    print(f.read())`,
    stdin: "",
    expected: '"name": "Spongebob"',
    exercise: "Write a list of 3 foods into 'menu.txt' line by line.",
    reference: PY("Reading and Writing Files", "tutorial/inputoutput.html#reading-and-writing-files"),
    video: YT(30467, "08:27:47"),
    q: ["Why prefer `with open(...)` over manually calling open()?", "It closes the file automatically", "It runs faster than RAM", "It encrypts the text", "The context manager guarantees cleanup even on errors."],
  },
  {
    id: 60,
    title: "Reading files",
    heading: "Load text files safely while catching missing paths",
    example: "Read virtual `output.txt` and handle FileNotFoundError",
    detail: "Preloaded file `output.txt` contains Pizza, Burger, and Salad.",
    plain: "Wrapping file reads in `try/except FileNotFoundError` prevents ugly tracebacks when a user mistypes a filename or deletes a file.",
    keywords: {
      "FileNotFoundError": "Exception raised when opening a missing path in read mode.",
    },
    code: `file_path = "output.txt"
try:
    with open(file_path, "r") as f:
        print(f.read())
except FileNotFoundError:
    print(f"'{file_path}' was not found.")`,
    stdin: "",
    expected: "Pizza\nBurger\nSalad",
    exercise: "Change file_path to 'notes.txt' to see the friendly error handler.",
    reference: PY("open() Built-in", "library/functions.html#open"),
    video: YT(31293, "08:41:33"),
    q: ["Which mode opens a file for reading only?", "'r'", "'w'", "'a'", "'r' is read mode (and the default for open())."],
  },
  {
    id: 61,
    title: "Dates & times",
    heading: "Work with dates, clocks, and strftime formats",
    example: "Format today's date and current clock time",
    detail: "Use datetime.datetime.now() and format codes like %H:%M:%S.",
    plain: "The `datetime` module handles calendars and timestamps cleanly. `.strftime()` turns a datetime object into any human-readable format string.",
    keywords: {
      "datetime.now()": "Returns the current local date and time.",
      ".strftime()": "Formats a date/time using codes like %Y, %m, %d, %H, %M, %S.",
    },
    code: `import datetime

today = datetime.date.today()
now = datetime.datetime.now()
print("Today:", today)
print("Formatted:", now.strftime("%H:%M:%S · %d-%m-%Y"))`,
    stdin: "",
    expected: "Today:",
    exercise: "Add %p to print AM or PM with 12-hour format %I.",
    reference: PY("datetime module", "library/datetime.html"),
    video: YT(31709, "08:48:29"),
    q: ["Which code formats the 4-digit year in strftime()?", "%Y", "%y", "%d", "%Y outputs e.g. 2026; lowercase %y outputs 26."],
  },
  {
    id: 62,
    title: "Alarm clock",
    project: true,
    heading: "Poll the clock until the target alarm time hits",
    example: "Simulated alarm loop ticking toward 07:30:00",
    detail: "Browser demo steps cleanly through sample seconds without freezing your tab.",
    plain: "An alarm clock compares formatted time strings inside a loop with `time.sleep(1)`. On a real laptop, you can also play a chime using `pygame.mixer`.",
    keywords: {
      "polling loop": "Repeatedly checking a condition at a regular time interval.",
    },
    code: `import time

target = input("Alarm (HH:MM:SS): ")
ticks = ["07:29:57", "07:29:58", "07:29:59", target]
for current in ticks:
    print("Clock:", current)
    if current == target:
        print("WAKE UP! Alarm ringing!")
        break
    time.sleep(1)`,
    stdin: "07:30:00",
    expected: "WAKE UP! Alarm ringing!",
    exercise: "Change the alarm time in Stdin to 06:45:00.",
    reference: PY("datetime & time", "library/datetime.html"),
    video: YT(32086, "08:54:46"),
    q: ["Why call time.sleep(1) inside a real alarm loop?", "To avoid burning 100% CPU checking constantly", "To reset the clock", "To encrypt the time", "Sleeping 1 second lets the loop check once per tick efficiently."],
  },
  {
    id: 63,
    title: "Multithreading",
    heading: "Run multiple I/O-bound tasks side by side",
    example: "Walk the dog, take out trash, and check mail",
    detail: "Real Python threads share memory and overlap waiting tasks like downloads or timers.",
    plain: "Use `threading.Thread(target=fn, args=(...,))`, call `.start()` on each thread, and `.join()` to wait until every chore finishes before printing the final message.",
    keywords: {
      "Thread": "An independent worker path sharing the same program memory.",
      ".join()": "Pauses the main program until that thread completes.",
    },
    code: `import threading, time

def walk_dog(name):
    time.sleep(1)
    print(f"Finished walking {name}")

def take_out_trash():
    time.sleep(1)
    print("Finished taking out trash")

def get_mail():
    time.sleep(1)
    print("Finished getting mail")

t1 = threading.Thread(target=walk_dog, args=("Scooby",))
t2 = threading.Thread(target=take_out_trash)
t3 = threading.Thread(target=get_mail)
t1.start(); t2.start(); t3.start()
t1.join(); t2.join(); t3.join()
print("All chores complete!")`,
    stdin: "",
    expected: "All chores complete!",
    exercise: "Notice the comma in args=('Scooby',) — add a second chore thread.",
    reference: PY("threading module", "library/threading.html"),
    video: YT(32703, "09:05:03"),
    q: ["Why write args=('Scooby',) with a trailing comma?", "So Python makes a 1-item tuple", "To repeat the string", "It's optional syntax", "Without the comma, Python treats ('Scooby') as a plain string."],
  },
  {
    id: 64,
    title: "Request API data",
    heading: "Fetch and parse JSON from a web API with requests",
    example: "Request Pokémon info (offline mock API in browser)",
    detail: "Runs with safe offline mock data (try pikachu, charizard, or eevee) so CSP stays strict.",
    plain: "Web APIs return JSON data over HTTP. After calling `requests.get(url)`, check `response.status_code == 200` before calling `response.json()` to work with a normal Python dictionary.",
    keywords: {
      "HTTP 200": "Standard status code meaning the request succeeded.",
      "response.json()": "Parses the JSON response text into Python dicts/lists.",
    },
    code: `import requests

def get_pokemon(name):
    url = f"https://pokeapi.co/api/v2/pokemon/{name.lower()}"
    response = requests.get(url)
    if response.status_code == 200:
        return response.json()
    print(f"Failed ({response.status_code})")
    return None

data = get_pokemon(input("Pokemon name: "))
if data:
    print("Name:  ", data["name"].capitalize())
    print("ID:    ", data["id"])
    print("Height:", data["height"])`,
    stdin: "pikachu",
    expected: "Name:   Pikachu\nID:     25",
    exercise: "Change Stdin to `charizard` or `eevee` and run again.",
    reference: PY("HTTP & JSON in Python", "library/json.html"),
    video: YT(33225, "09:13:45"),
    q: ["Which HTTP status code means OK / success?", "200", "404", "500", "200 means success, 404 means not found, 500 means server error."],
  },
  {
    id: 65,
    title: "PyQt5 GUI intro",
    heading: "Open your first desktop window with QMainWindow",
    example: "Create a titled PyQt5 window (live preview)",
    detail: "Click Run code to render an interactive macOS-style desktop preview right below!",
    plain: "PyQt5 turns Python scripts into native desktop windows. Every app starts with `QApplication`, creates a `QMainWindow` subclass, calls `.show()`, and starts the event loop with `exec_()`.",
    keywords: {
      "QApplication": "Manages the GUI event loop, clicks, and system styling.",
      "QMainWindow": "Standard top-level desktop application window.",
    },
    code: `import sys
from PyQt5.QtWidgets import QApplication, QMainWindow

class MainWindow(QMainWindow):
    def __init__(self):
        super().__init__()
        self.setWindowTitle("My First PyQt5 App")
        self.setGeometry(100, 100, 480, 280)

app = QApplication(sys.argv)
window = MainWindow()
window.show()
sys.exit(app.exec_())`,
    stdin: "",
    expected: "Preview rendered",
    exercise: "Change setWindowTitle to your own app name and re-run.",
    reference: QT("Qt Widgets Overview", "qtwidgets-index.html"),
    video: YT(33739, "09:22:19"),
    q: ["Which class starts and manages the PyQt5 event loop?", "QApplication", "QLabel", "QWidget", "Every PyQt5 GUI creates one QApplication before showing windows."],
  },
  {
    id: 66,
    title: "PyQt5 labels",
    heading: "Display styled text headings with QLabel",
    example: "Set font, alignment, and inline CSS on a QLabel",
    detail: "Notice how CSS styling inside `setStyleSheet()` looks just like web CSS.",
    plain: "`QLabel` displays static text (or images). Combine `QFont`, `setAlignment(Qt.AlignCenter)`, and `setStyleSheet()` to create crisp banners and readouts.",
    keywords: {
      "QLabel": "Display widget for text or images inside a window.",
      "Qt.AlignCenter": "Centers content both horizontally and vertically.",
    },
    code: `import sys
from PyQt5.QtWidgets import QApplication, QMainWindow, QLabel
from PyQt5.QtGui import QFont
from PyQt5.QtCore import Qt

class MainWindow(QMainWindow):
    def __init__(self):
        super().__init__()
        self.setWindowTitle("Styled Label Demo")
        label = QLabel("Hello, Codnivo!", self)
        label.setFont(QFont("Inter", 28))
        label.setStyleSheet("color: #0047ff; background-color: #eef4ff; font-weight: bold;")
        label.setAlignment(Qt.AlignCenter)
        self.setCentralWidget(label)

app = QApplication(sys.argv)
w = MainWindow()
w.show()`,
    stdin: "",
    expected: "Hello, Codnivo!",
    exercise: "Swap the text color to #059669 and change the greeting.",
    reference: QT("QLabel Class", "qlabel.html"),
    video: YT(34287, "09:31:27"),
    q: ["Which method centers a QLabel's text?", "setAlignment(Qt.AlignCenter)", "center()", "setPos('mid')", "setAlignment accepts Qt alignment flags."],
  },
  {
    id: 67,
    title: "PyQt5 images",
    heading: "Load graphics into a QLabel using QPixmap",
    example: "Attach a scaled image frame to your window",
    detail: "Real PyQt5 reads PNG/JPG files with `QPixmap('photo.png')`.",
    plain: "To display images in PyQt5, wrap the file path in `QPixmap` and attach it to a `QLabel` via `setPixmap()`. Calling `setScaledContents(True)` makes it resize neatly to fit.",
    keywords: {
      "QPixmap": "Off-screen image representation ready to display in Qt widgets.",
    },
    code: `import sys
from PyQt5.QtWidgets import QApplication, QMainWindow, QLabel
from PyQt5.QtGui import QPixmap

class MainWindow(QMainWindow):
    def __init__(self):
        super().__init__()
        self.setWindowTitle("PyQt5 Image Viewer")
        label = QLabel("Embedded Hardware Preview", self)
        pixmap = QPixmap("/course-arduino.jpg")
        label.setPixmap(pixmap)
        label.setScaledContents(True)
        self.setCentralWidget(label)

app = QApplication(sys.argv)
w = MainWindow()
w.show()`,
    stdin: "",
    expected: "Image Viewer",
    exercise: "Try `/course-esp32.jpg` or `/course-python.jpg` inside QPixmap().",
    reference: QT("QPixmap Class", "qpixmap.html"),
    video: YT(34823, "09:40:23"),
    q: ["Which class loads an image file to show in a QLabel?", "QPixmap", "QImageBox", "QCanvas", "Pass a QPixmap to label.setPixmap()."],
  },
  {
    id: 68,
    title: "PyQt5 layout managers",
    heading: "Arrange widgets neatly with QVBox, QHBox, and QGrid",
    example: "Stack colored panels cleanly with QVBoxLayout",
    detail: "Layouts automatically resize and space widgets on every screen size.",
    plain: "Instead of hardcoding pixel coordinates, place widgets inside `QVBoxLayout` (vertical), `QHBoxLayout` (horizontal), or `QGridLayout` (rows & columns).",
    keywords: {
      "QVBoxLayout": "Stacks child widgets vertically from top to bottom.",
      "QGridLayout": "Arranges widgets in a responsive row/column grid.",
    },
    code: `import sys
from PyQt5.QtWidgets import QApplication, QMainWindow, QWidget, QLabel, QVBoxLayout

class MainWindow(QMainWindow):
    def __init__(self):
        super().__init__()
        self.setWindowTitle("Layout Managers")
        central = QWidget()
        layout = QVBoxLayout()
        for text, color in [("Header · #1", "#2563eb"), ("Body · #2", "#0ea5e9"), ("Footer · #3", "#10b981")]:
            lbl = QLabel(text)
            lbl.setStyleSheet(f"background-color: {color}; color: white;")
            layout.addWidget(lbl)
        central.setLayout(layout)
        self.setCentralWidget(central)

app = QApplication(sys.argv)
w = MainWindow()
w.show()`,
    stdin: "",
    expected: "Layout Managers",
    exercise: "Switch QVBoxLayout to QHBoxLayout to line panels side by side.",
    reference: QT("Layout Management", "layout.html"),
    video: YT(35188, "09:46:28"),
    q: ["Which layout stacks widgets left-to-right?", "QHBoxLayout", "QVBoxLayout", "QStack", "H = horizontal row, V = vertical column."],
  },
  {
    id: 69,
    title: "PyQt5 buttons",
    heading: "React to clicks using signals and slots",
    example: "Connect a QPushButton to a click handler",
    detail: "Click the button in the interactive preview below!",
    plain: "PyQt5 uses **signals** (events like `clicked`) connected to **slots** (your Python methods). Wire them together with `button.clicked.connect(self.on_click)`.",
    keywords: {
      "QPushButton": "Clickable button widget that emits a clicked signal.",
      "signal / slot": "Qt's event pattern linking UI events to Python functions.",
    },
    code: `import sys
from PyQt5.QtWidgets import QApplication, QMainWindow, QWidget, QLabel, QPushButton, QVBoxLayout

class MainWindow(QMainWindow):
    def __init__(self):
        super().__init__()
        self.setWindowTitle("Button Signal Demo")
        central = QWidget()
        layout = QVBoxLayout()
        self.label = QLabel("Hello!")
        self.button = QPushButton("Click me!")
        self.button.clicked.connect(self.on_click)
        layout.addWidget(self.label)
        layout.addWidget(self.button)
        central.setLayout(layout)
        self.setCentralWidget(central)

    def on_click(self):
        self.label.setText("Goodbye!")

app = QApplication(sys.argv)
w = MainWindow()
w.show()`,
    stdin: "",
    expected: "Button Signal Demo",
    exercise: "Change the button text and re-run to update the preview.",
    reference: QT("QPushButton Class", "qpushbutton.html"),
    video: YT(35587, "09:53:07"),
    q: ["Which line connects a button click to on_click?", "button.clicked.connect(self.on_click)", "button.onClick(self.on_click())", "button.bind(on_click)", "Pass the method reference without parentheses to .connect()."],
  },
  {
    id: 70,
    title: "PyQt5 checkboxes",
    heading: "Toggle boolean options with QCheckBox",
    example: "Build a live preferences checkbox toggle",
    detail: "Try toggling the checkbox inside the desktop preview.",
    plain: "`QCheckBox` fires `stateChanged` whenever a user checks or unchecks it. Compare `state == Qt.Checked` to read its value cleanly.",
    keywords: {
      "QCheckBox": "Toggle widget representing an independent Yes/No option.",
    },
    code: `import sys
from PyQt5.QtWidgets import QApplication, QMainWindow, QCheckBox
from PyQt5.QtCore import Qt

class MainWindow(QMainWindow):
    def __init__(self):
        super().__init__()
        self.setWindowTitle("Checkbox App")
        self.cb = QCheckBox("Do you like Python?", self)
        self.cb.stateChanged.connect(self.toggled)
        self.setCentralWidget(self.cb)

    def toggled(self, state):
        print("Checked!" if state == Qt.Checked else "Unchecked")

app = QApplication(sys.argv)
w = MainWindow()
w.show()`,
    stdin: "",
    expected: "Checkbox App",
    exercise: "Change the checkbox label to 'Enable dark mode'.",
    reference: QT("QCheckBox Class", "qcheckbox.html"),
    video: YT(36012, "10:00:12"),
    q: ["Which signal fires when a QCheckBox is toggled?", "stateChanged", "textChanged", "pressedKey", "stateChanged passes the new check state to your slot."],
  },
  {
    id: 71,
    title: "PyQt5 radio buttons",
    heading: "Select one exclusive choice from a group",
    example: "Payment method picker using QRadioButton",
    detail: "Click Visa, Mastercard, or Gift Card inside the preview window.",
    plain: "Radio buttons grouped inside a layout (or separate `QButtonGroup`s) allow only one option to be active at a time.",
    keywords: {
      "QRadioButton": "Mutually exclusive choice button inside a group.",
    },
    code: `import sys
from PyQt5.QtWidgets import QApplication, QMainWindow, QWidget, QVBoxLayout, QRadioButton

class MainWindow(QMainWindow):
    def __init__(self):
        super().__init__()
        self.setWindowTitle("Payment Method")
        central = QWidget()
        layout = QVBoxLayout()
        for label in ["Visa", "Mastercard", "Gift Card"]:
            layout.addWidget(QRadioButton(label))
        central.setLayout(layout)
        self.setCentralWidget(central)

app = QApplication(sys.argv)
w = MainWindow()
w.show()`,
    stdin: "",
    expected: "Payment Method",
    exercise: "Add 'UPI' to the payment options list.",
    reference: QT("QRadioButton Class", "qradiobutton.html"),
    video: YT(36402, "10:06:42"),
    q: ["How do radio buttons differ from checkboxes?", "Only one radio button in a group can be selected", "Radio buttons cannot have text", "Checkboxes are exclusive", "Use radio buttons for single-choice menus and checkboxes for multi-select."],
  },
  {
    id: 72,
    title: "PyQt5 line edits",
    heading: "Read user text input in a GUI with QLineEdit",
    example: "Name entry box with Submit button",
    detail: "Type your name in the preview box and click Submit!",
    plain: "`QLineEdit` is a single-line text box. Add helpful gray hint text with `setPlaceholderText()`, and read what the user typed anytime via `.text()`.",
    keywords: {
      "QLineEdit": "Single-line text input widget for desktop apps.",
      ".text()": "Returns the current string inside the input field.",
    },
    code: `import sys
from PyQt5.QtWidgets import QApplication, QMainWindow, QWidget, QHBoxLayout, QLineEdit, QPushButton

class MainWindow(QMainWindow):
    def __init__(self):
        super().__init__()
        self.setWindowTitle("Text Entry")
        central = QWidget()
        layout = QHBoxLayout()
        self.box = QLineEdit()
        self.box.setPlaceholderText("Enter your name")
        self.btn = QPushButton("Submit")
        self.btn.clicked.connect(self.submit)
        layout.addWidget(self.box)
        layout.addWidget(self.btn)
        central.setLayout(layout)
        self.setCentralWidget(central)

    def submit(self):
        print(f"Hello {self.box.text()}")

app = QApplication(sys.argv)
w = MainWindow()
w.show()`,
    stdin: "",
    expected: "Text Entry",
    exercise: "Change the placeholder text to 'Search city...'.",
    reference: QT("QLineEdit Class", "qlineedit.html"),
    video: YT(36955, "10:15:55"),
    q: ["Which method reads what a user typed into QLineEdit?", ".text()", ".value()", ".read()", "QLineEdit exposes its string contents via .text()."],
  },
  {
    id: 73,
    title: "PyQt5 CSS styles",
    heading: "Theme your desktop UI with Qt Style Sheets",
    example: "Color buttons with CSS selectors and hover effects",
    detail: "Target individual widgets using `setObjectName('btn1')` and `#btn1`.",
    plain: "Qt Style Sheets (`QSS`) borrow CSS syntax — colors, padding, borders, rounded corners, and `:hover` states — so Python desktop apps look crisp and modern.",
    keywords: {
      "setStyleSheet()": "Applies CSS-like styling rules to a widget or entire window.",
      "setObjectName()": "Gives a widget an ID selector usable as #name in CSS.",
    },
    code: `import sys
from PyQt5.QtWidgets import QApplication, QMainWindow, QWidget, QHBoxLayout, QPushButton

class MainWindow(QMainWindow):
    def __init__(self):
        super().__init__()
        self.setWindowTitle("QSS Styled Buttons")
        central = QWidget()
        layout = QHBoxLayout()
        for name, color in [("Blue", "#0047ff"), ("Green", "#059669"), ("Amber", "#d97706")]:
            b = QPushButton(name)
            b.setStyleSheet(f"background-color: {color}; color: white; border-radius: 10px; padding: 10px;")
            layout.addWidget(b)
        central.setLayout(layout)
        self.setCentralWidget(central)

app = QApplication(sys.argv)
w = MainWindow()
w.show()`,
    stdin: "",
    expected: "QSS Styled Buttons",
    exercise: "Add a fourth button colored '#7c3aed' called 'Purple'.",
    reference: QT("Qt Style Sheets", "stylesheet.html"),
    video: YT(37315, "10:21:55"),
    q: ["Which selector targets a widget whose object name is 'btn1'?", "#btn1", ".btn1", "@btn1", "Just like CSS, `#id` matches a widget's objectName."],
  },
  {
    id: 74,
    title: "Digital clock program",
    project: true,
    guiMode: "clock",
    heading: "Build a live PyQt5 Digital Clock using QTimer",
    example: "Ticks every 1000 ms with QTime.currentTime()",
    detail: "Live interactive clock widget runs right inside the preview panel!",
    plain: "A `QTimer` emits a `timeout` signal every second without blocking your UI. Each tick reads `QTime.currentTime()`, formats `hh:mm:ss AP`, and updates the `QLabel`.",
    keywords: {
      "QTimer": "Non-blocking timer firing a timeout signal on a set interval.",
      "QTime.currentTime()": "Returns the current local clock time.",
    },
    code: `import sys
from PyQt5.QtWidgets import QApplication, QWidget, QLabel, QVBoxLayout
from PyQt5.QtCore import QTimer, QTime, Qt

class DigitalClock(QWidget):
    def __init__(self):
        super().__init__()
        self.setWindowTitle("Digital Clock")
        self.label = QLabel(QTime.currentTime().toString())
        self.label.setAlignment(Qt.AlignCenter)
        self.label.setStyleSheet("font-size: 42px; color: #22c55e; background-color: #0f172a;")
        layout = QVBoxLayout()
        layout.addWidget(self.label)
        self.setLayout(layout)
        self.timer = QTimer()
        self.timer.timeout.connect(self.update_time)
        self.timer.start(1000)

    def update_time(self):
        self.label.setText(QTime.currentTime().toString())

app = QApplication(sys.argv)
clock = DigitalClock()
clock.show()`,
    stdin: "",
    expected: "Digital Clock",
    exercise: "Customize the clock color from green (#22c55e) to cyan (#38bdf8).",
    reference: QT("QTimer Class", "qtimer.html"),
    video: YT(37968, "10:32:48"),
    q: ["Why use QTimer instead of a while True + sleep loop in a GUI?", "sleep() freezes the window so clicks stop working", "QTimer only works on Linux", "while loops can't read time", "GUIs stay responsive only when work returns quickly to the event loop."],
  },
  {
    id: 75,
    title: "Stopwatch program",
    project: true,
    guiMode: "stopwatch",
    heading: "Build a Start / Stop / Reset PyQt5 Stopwatch",
    example: "Tracks elapsed hours, minutes, seconds, and centiseconds",
    detail: "Use the live Start, Stop, and Reset buttons right inside the preview window!",
    plain: "Every 10 ms the stopwatch adds time to a `QTime(0, 0, 0, 0)` counter and refreshes the readout. Three `QPushButton`s cleanly control the timer state.",
    keywords: {
      "addMSecs(10)": "Advances a QTime object by 10 milliseconds.",
    },
    code: `import sys
from PyQt5.QtWidgets import QApplication, QWidget, QLabel, QPushButton, QVBoxLayout, QHBoxLayout
from PyQt5.QtCore import QTimer, QTime, Qt

class Stopwatch(QWidget):
    def __init__(self):
        super().__init__()
        self.setWindowTitle("Stopwatch")
        self.time = QTime(0, 0, 0, 0)
        self.display = QLabel("00:00:00.00")
        self.display.setAlignment(Qt.AlignCenter)
        layout = QVBoxLayout()
        layout.addWidget(self.display)
        row = QHBoxLayout()
        for label in ["Start", "Stop", "Reset"]:
            row.addWidget(QPushButton(label))
        layout.addLayout(row)
        self.setLayout(layout)

app = QApplication(sys.argv)
sw = Stopwatch()
sw.show()`,
    stdin: "",
    expected: "Stopwatch",
    exercise: "Click Start, wait 2 seconds, Stop, then Reset in the preview.",
    reference: QT("QTime Class", "qtime.html"),
    video: YT(38918, "10:48:38"),
    q: ["What happens when you call timer.stop() on a stopwatch?", "The display pauses while keeping elapsed time", "Elapsed time resets to 0", "The window closes", "Stopping pauses ticks; Reset zeroes the QTime counter."],
  },
  {
    id: 76,
    title: "Weather API app",
    project: true,
    guiMode: "weather",
    heading: "Capstone: Desktop Weather App combining PyQt5 + APIs",
    example: "Look up city temperatures & conditions (offline mock)",
    detail: "Type London, Tokyo, Hyderabad, Delhi, Bengaluru, or Paris in the preview window!",
    plain: "Your final capstone combines everything: OOP classes, PyQt5 layouts, QLineEdit input, QPushButton signals, QSS styling, error handling, and JSON API parsing.",
    keywords: {
      "capstone": "Final project combining UI, HTTP requests, JSON parsing, and error handling.",
    },
    code: `import sys, requests
from PyQt5.QtWidgets import QApplication, QWidget, QLabel, QLineEdit, QPushButton, QVBoxLayout

class WeatherApp(QWidget):
    def __init__(self):
        super().__init__()
        self.setWindowTitle("Weather API App")
        layout = QVBoxLayout()
        self.city = QLineEdit()
        self.city.setPlaceholderText("Enter city (London, Tokyo, Hyderabad...)")
        self.btn = QPushButton("Get Weather")
        self.temp = QLabel("31°C · ☀ Sunny")
        layout.addWidget(self.city)
        layout.addWidget(self.btn)
        layout.addWidget(self.temp)
        self.setLayout(layout)

app = QApplication(sys.argv)
w = WeatherApp()
w.show()

r = requests.get("https://api.openweathermap.org/data/2.5/weather?q=Hyderabad")
data = r.json()
temp_c = round(data["main"]["temp"] - 273.15, 1)
print(f"{data['name']}: {temp_c}°C ({data['weather'][0]['description']})")`,
    stdin: "",
    expected: "Hyderabad: 31.0°C",
    exercise: "Try changing q=Hyderabad to q=Tokyo and run again, or search cities in the live preview!",
    reference: QT("PyQt5 Capstone Reference", "qtwidgets-index.html"),
    video: YT(39965, "11:06:05"),
    q: ["How do you convert Kelvin returned by OpenWeatherMap to °C?", "kelvin - 273.15", "kelvin + 273.15", "kelvin * 9/5", "Subtract 273.15 from Kelvin to get degrees Celsius."],
  },
];
