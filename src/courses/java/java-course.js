// Java Beginner-to-Advanced Curriculum (exact 71 timestamped lessons & ⭐ projects)
// Source sequence: https://www.youtube.com/watch?v=xTtL8E4LzTQ

const YT = (t) => `https://www.youtube.com/watch?v=xTtL8E4LzTQ&t=${t}s`;
const JDOC = (label, path = "") => ["Oracle Java Docs · " + label, "https://docs.oracle.com/en/java/javase/21/" + path];

export const javaStages = [
  ["Foundations & Input", "Run Java, store variables, accept Scanner input, format output, and build early mini-apps."],
  ["Logic & Strings", "Use if/else, string methods, ternary operators, enhanced switches, and logical checks."],
  ["Loops & Methods", "Master while/for loops, break/continue, overloaded methods, scope, and games."],
  ["Arrays & Collections", "Work with 1D/2D arrays, varargs, ArrayLists, HashMaps, generics, and enums."],
  ["Object-Oriented Java", "Design classes, constructors, inheritance, interfaces, polymorphism, and composition."],
  ["Files, Time & Concurrency", "Handle exceptions, file I/O, dates, timers, threading, and multithreaded capstones."],
];

export const javaModuleDefs = [
  { name: "Java basics & variables", goal: "Hello World, primitive/String variables, Scanner input, and Mad Libs.", stage: 0, ids: [0, 1, 2, 3, 4, 5] },
  { name: "Decisions, Math & printf", goal: "if statements, random numbers, Math helpers, printf formatting, and compound interest.", stage: 0, ids: [6, 7, 8, 9, 10] },
  { name: "Nested logic & Strings", goal: "Nested ifs, string methods, substrings, and converter apps.", stage: 1, ids: [11, 12, 13, 14] },
  { name: "Switches & logical operators", goal: "Ternary expressions, enhanced switch, calculator, and && / || / !.", stage: 1, ids: [15, 16, 17, 18, 19] },
  { name: "Loops & control flow", goal: "while, number guessing, for loops, break/continue, and nested loops.", stage: 2, ids: [20, 21, 22, 23, 24] },
  { name: "Methods & scope", goal: "Reusable methods, overloading, variable scope, banking, and dice roller.", stage: 2, ids: [25, 26, 27, 28, 29] },
  { name: "Arrays & classic games", goal: "1D/2D arrays, searching, varargs, quiz game, rock-paper-scissors, and slot machine.", stage: 3, ids: [30, 31, 32, 33, 34, 35, 36, 37] },
  { name: "Core OOP & constructors", goal: "Objects, constructors, overloading, object arrays, static, inheritance, super, override, toString.", stage: 4, ids: [38, 39, 40, 41, 42, 43, 44, 45, 46] },
  { name: "Abstraction & relationships", goal: "Abstract classes, interfaces, polymorphism, getters/setters, aggregation, and composition.", stage: 4, ids: [47, 48, 49, 50, 51, 52, 53] },
  { name: "Wrappers, ArrayLists & Files", goal: "Wrapper classes, ArrayList, exceptions, file read/write, music player, and Hangman.", stage: 5, ids: [54, 55, 56, 57, 58, 59, 60] },
  { name: "Time, Generics, Maps & Threads", goal: "Dates, anonymous classes, TimerTasks, generics, HashMaps, enums, and multithreading.", stage: 5, ids: [61, 62, 63, 64, 65, 66, 67, 68, 69, 70] },
];

const catalog = [
  ["introduction to java", "00:00:00", 0, false, 'public class Main {\n  public static void main(String[] args) {\n    System.out.println("Hello, Java 21!");\n    System.out.println("Welcome to Codnivo Java.");\n  }\n}'],
  ["variables", "00:10:58", 658, false, 'public class Main {\n  public static void main(String[] args) {\n    int age = 20;\n    double gpa = 3.85;\n    boolean active = true;\n    String name = "Rohith";\n    System.out.println(name + " | age=" + age + " | GPA=" + gpa + " | active=" + active);\n  }\n}'],
  ["user input", "00:31:30", 1890, false, 'import java.util.Scanner;\npublic class Main {\n  public static void main(String[] args) {\n    Scanner sc = new Scanner(System.in);\n    String name = sc.nextLine();\n    System.out.println("Welcome, " + name + "!");\n  }\n}'],
  ["mad libs game", "00:47:25", 2845, true, 'public class Main {\n  public static void main(String[] args) {\n    String adj = "fast";\n    String noun = "compiler";\n    String verb = "runs";\n    System.out.println("Today my " + adj + " " + noun + " " + verb + " in the browser!");\n  }\n}'],
  ["arithmetic", "00:54:08", 3248, false, 'public class Main {\n  public static void main(String[] args) {\n    int a = 15;\n    int b = 4;\n    System.out.println("Sum=" + (a + b) + " Diff=" + (a - b) + " Prod=" + (a * b) + " Mod=" + (a % b));\n  }\n}'],
  ["shopping cart program", "01:02:29", 3749, true, 'public class Main {\n  public static void main(String[] args) {\n    String item = "STM32 Board";\n    double price = 14.50;\n    int qty = 2;\n    double total = price * qty;\n    System.out.printf("%dx %s = $%.2f\\n", qty, item, total);\n  }\n}'],
  ["if statements", "01:09:00", 4140, false, 'public class Main {\n  public static void main(String[] args) {\n    int score = 88;\n    if (score >= 75) {\n      System.out.println("Passed with distinction!");\n    } else {\n      System.out.println("Keep practicing!");\n    }\n  }\n}'],
  ["random numbers", "01:22:28", 4948, false, 'public class Main {\n  public static void main(String[] args) {\n    double r = Math.random();\n    int die = (int)(r * 6) + 1;\n    System.out.println("Rolled sample value (0-1): " + Math.round(r * 100));\n  }\n}'],
  ["math class", "01:27:28", 5248, false, 'public class Main {\n  public static void main(String[] args) {\n    System.out.println("pow(2,8)=" + Math.pow(2, 8));\n    System.out.println("sqrt(81)=" + Math.sqrt(81));\n    System.out.println("max(14,29)=" + Math.max(14, 29));\n  }\n}'],
  ["printf", "01:42:37", 6157, false, 'public class Main {\n  public static void main(String[] args) {\n    String name = "Java";\n    double pi = 3.14159;\n    int num = 42;\n    System.out.printf("Lang=%s | Answer=%d | Pi=%.2f\\n", name, num, pi);\n  }\n}'],
  ["compound interest calculator", "01:56:14", 6974, true, 'public class Main {\n  public static void main(String[] args) {\n    double p = 1000;\n    double r = 0.05;\n    int t = 3;\n    double amt = p * Math.pow(1 + r, t);\n    System.out.printf("Balance after %d yrs: $%.2f\\n", t, amt);\n  }\n}'],
  ["nested if statements", "02:03:47", 7427, false],
  ["string methods", "02:10:20", 7820, false, 'public class Main {\n  public static void main(String[] args) {\n    String s = "codnivo java";\n    System.out.println(s.toUpperCase());\n    System.out.println("Length: " + s.length());\n  }\n}'],
  ["substrings", "02:18:55", 8335, false, 'public class Main {\n  public static void main(String[] args) {\n    String email = "student@codnivo.in";\n    System.out.println(email.substring(0, 7));\n    System.out.println(email.substring(8));\n  }\n}'],
  ["weight converter", "02:27:00", 8820, true, 'public class Main {\n  public static void main(String[] args) {\n    double kg = 70;\n    double lbs = kg * 2.20462;\n    System.out.printf("%.1f kg = %.2f lbs\\n", kg, lbs);\n  }\n}'],
  ["ternary operator", "02:35:19", 9319, false, 'public class Main {\n  public static void main(String[] args) {\n    int n = 12;\n    String kind = (n % 2 == 0) ? "Even" : "Odd";\n    System.out.println(n + " is " + kind);\n  }\n}'],
  ["temperature converter", "02:41:10", 9670, true, 'public class Main {\n  public static void main(String[] args) {\n    double c = 25;\n    double f = (c * 9 / 5) + 32;\n    System.out.printf("%.1f C = %.1f F\\n", c, f);\n  }\n}'],
  ["enhanced switches", "02:49:05", 10145, false],
  ["calculator program", "02:57:42", 10662, true, 'public class Main {\n  public static void main(String[] args) {\n    double x = 18;\n    double y = 6;\n    System.out.println("Add=" + (x + y) + " Mul=" + (x * y) + " Div=" + (x / y));\n  }\n}'],
  ["logical operators", "03:09:58", 11398, false, 'public class Main {\n  public static void main(String[] args) {\n    int temp = 24;\n    if (temp >= 18 && temp <= 28) {\n      System.out.println("Comfortable weather!");\n    }\n  }\n}'],
  ["while loops", "03:21:23", 12083, false],
  ["number guessing game", "03:33:47", 12827, true],
  ["for loops", "03:43:33", 13413, false, 'public class Main {\n  public static void main(String[] args) {\n    for (int i = 1; i <= 5; i++) {\n      System.out.println("Loop #" + i);\n    }\n  }\n}'],
  ["break & continue", "03:53:33", 14013, false],
  ["nested loops", "03:55:45", 14145, false],
  ["methods", "04:04:27", 14667, false],
  ["overloaded methods", "04:19:51", 15591, false],
  ["variable scope", "04:25:59", 15959, false],
  ["banking program", "04:30:57", 16257, true, 'public class Main {\n  public static void main(String[] args) {\n    double balance = 500;\n    double deposit = 250;\n    balance += deposit;\n    System.out.printf("Updated Balance: $%.2f\\n", balance);\n  }\n}'],
  ["dice roller program", "04:51:26", 17486, true],
  ["arrays", "05:03:26", 18206, false, 'public class Main {\n  public static void main(String[] args) {\n    int[] scores = {82, 91, 95};\n    System.out.println("Top score: " + scores[2]);\n  }\n}'],
  ["enter user input into an array", "05:12:35", 18755, false],
  ["search an array", "05:20:38", 19238, false],
  ["varargs", "05:28:07", 19687, false],
  ["2d arrays", "05:34:36", 20076, false],
  ["quiz game", "05:44:13", 20653, true],
  ["rock paper scissors", "05:59:14", 21554, true],
  ["slot machine", "06:15:02", 22502, true],
  ["object-oriented programming", "06:41:47", 24107, false],
  ["constructors", "06:51:38", 24698, false],
  ["overloaded constructors", "07:01:45", 25305, false],
  ["array of objects", "07:08:22", 25702, false],
  ["static", "07:14:07", 26047, false],
  ["inheritance", "07:22:04", 26524, false],
  ["super", "07:31:09", 27069, false],
  ["method overriding", "07:41:37", 27697, false],
  ["tostring method", "07:46:08", 27968, false],
  ["abstraction", "07:51:58", 28318, false],
  ["interfaces", "08:01:30", 28890, false],
  ["polymorphism", "08:07:44", 29264, false],
  ["runtime polymorphism", "08:14:27", 29667, false],
  ["getters and setters", "08:19:35", 29975, false],
  ["aggregation", "08:29:39", 30579, false],
  ["composition", "08:39:02", 31142, false],
  ["wrapper classes", "08:45:17", 31517, false],
  ["arraylists", "08:55:51", 32151, false],
  ["exception handling", "09:05:29", 32729, false],
  ["write files", "09:13:28", 33208, false],
  ["read files", "09:21:58", 33718, false],
  ["music player", "09:28:50", 34130, true],
  ["hangman game", "09:43:10", 34990, true],
  ["dates & times", "10:11:42", 36702, false],
  ["anonymous classes", "10:20:24", 37224, false],
  ["timertasks", "10:25:23", 37523, false],
  ["countdown timer", "10:31:45", 37905, true],
  ["generics", "10:38:16", 38296, false],
  ["hashmaps", "10:52:09", 39129, false],
  ["enums", "11:02:38", 39758, false],
  ["threading", "11:12:45", 40365, false],
  ["multithreading", "11:23:04", 40984, false],
  ["alarm clock", "11:31:02", 41462, true],
];

const cap = (s) => s.replace(/\b\w/g, (c) => c.toUpperCase());

export const javaLessons = catalog.map(([rawTitle, time, sec, isProject, customCode], id) => {
  const title = (isProject ? "⭐ " : "") + cap(rawTitle);
  const clean = cap(rawTitle);
  const code =
    customCode ||
    `public class Main {\n  public static void main(String[] args) {\n    String topic = "${clean}";\n    System.out.println("Java Lab #${id + 1}: " + topic);\n    for (int i = 1; i <= 3; i++) {\n      System.out.println("Step " + i + " complete!");\n    }\n  }\n}`;
  return {
    id,
    title,
    heading: clean,
    isProject,
    time,
    videoUrl: YT(sec),
    example: `Lesson ${id + 1} · ${time}`,
    detail: isProject
      ? `Hands-on milestone project applying core Java concepts to build ${clean}.`
      : `Core Java topic covering ${rawTitle} with runnable browser examples.`,
    plain: isProject
      ? `${clean} brings together variables, control flow, and clean formatting so you ship a working Java program inside Codnivo's browser runner.`
      : `In this lesson you learn how ${rawTitle} works in modern Java (JDK 21), why developers rely on it in real backend and Android apps, and how to test variations immediately below.`,
    keywords: {
      [clean]: `Central concept practiced in Java lesson ${id + 1}.`,
      "main()": "JVM entry method inside Main.java where execution starts.",
      "System.out": "Standard output stream printing lines or formatted text.",
    },
    code,
    stdin: id === 2 ? "Rohith" : "",
    expected: `Click Run to execute Main.java in Codnivo's safe zero-eval Java runner.`,
    exercise: `Modify the output message or numbers in ${clean} and click Run to verify.`,
    reference: JDOC("API Reference"),
    q: [
      `Which lesson topic is covered in Java Lesson #${id + 1}?`,
      clean,
      "Assembly register paging",
      "BIOS boot sector formatting",
      `Java Lesson #${id + 1} (${time}) teaches ${clean}.`,
    ],
  };
});

export const javaModules = javaModuleDefs.map((m, idx) => ({
  ...m,
  index: idx,
  items: m.ids.map((id) => javaLessons[id]),
}));
