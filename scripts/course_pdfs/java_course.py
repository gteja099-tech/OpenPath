"""50 unique handwritten-style classroom notebook pages for Java Programming."""


def get_pages():
    p = []

    def add(ch, ch_title, title, concept, formula, analogy, code, output, important, practice, diagram=None, example_title="Java Worked Example"):
        p.append({
            "chapter": ch,
            "chapter_title": ch_title,
            "title": title,
            "concept": concept,
            "formula": formula,
            "analogy": analogy,
            "diagram": diagram,
            "example_title": example_title,
            "code": code,
            "output": output,
            "important": important,
            "practice": practice,
        })

    # Chapter 1 (Pages 1-5)
    add(1, "Java Foundations & Data Types", "Introduction to Java & Platform Independence",
        "Java is a strongly typed, object-oriented language designed by James Gosling (1995) around 'Write Once, Run Anywhere' (WORA). Source compiles to platform-neutral bytecode executed safely inside the JVM.",
        "Java = Strong Static Typing + Bytecode + Automatic Garbage Collection",
        "Writing sheet music once that any orchestra (Windows, macOS, Linux JVM) can read and perform identically.",
        "public class Welcome {\n    public static void main(String[] args) {\n        System.out.println(\"Welcome to OpenPath Java 17+\");\n    }\n}",
        "Welcome to OpenPath Java 17+",
        "A public class name MUST match its filename (Welcome.java) exactly—including capitalization.",
        "Interview Q: Why is Java not 100% pure OOP? Ans: It includes 8 primitive types (int, double, boolean, etc.) for performance.",
        diagram={"type": "flow", "caption": "Java WORA Pipeline", "nodes": ["Main.java", "javac compiler", "Main.class Bytecode", "JVM"]})

    add(1, "Java Foundations & Data Types", "JDK, JRE and JVM Architecture",
        "JVM (Java Virtual Machine) executes bytecode and manages heap garbage collection. JRE (Runtime Environment) packages JVM + standard libraries. JDK (Development Kit) adds javac, jar, and debugger tools.",
        "JDK = JRE + Compiler/Tools  |  JRE = JVM + Core Class Libraries",
        "JVM is the car engine, JRE is the drivable car, and JDK is the full workshop needed to build new cars.",
        "public class EnvInfo {\n    public static void main(String[] args) {\n        System.out.println(\"Java spec: \" + System.getProperty(\"java.specification.version\"));\n    }\n}",
        "Java spec: 17",
        "Developers install the JDK; end users only needing to run compiled apps technically need the JRE/JVM.",
        "Interview Q: Is the JVM platform-independent? Ans: No—bytecode is platform-independent, while each OS has its own native JVM binary.")

    add(1, "Java Foundations & Data Types", "Compilation and Bytecode Execution",
        "Compiling runs 'javac Hello.java' checking syntax and types strictly at compile time before generating Hello.class bytecode. Running 'java Hello' invokes ClassLoader, Bytecode Verifier, JIT compiler, and Execution Engine.",
        "Compile: javac App.java -> App.class   |   Run: java App",
        "Translating a recipe carefully before entering the kitchen (javac), then executing step-by-step via an expert chef (JIT + JVM).",
        "// Compile once, execute anywhere:\n// $ javac Hello.java\n// $ java Hello\npublic class Hello {\n    public static void main(String[] args) { System.out.println(17 + 8); }\n}",
        "25",
        "Since Java 11, single-file programs can also run quickly via 'java Hello.java', though Maven/Spring projects always compile class files.",
        "Practice: Explain what happens inside the JVM ClassLoader and Bytecode Verifier.")

    add(1, "Java Foundations & Data Types", "Anatomy of Your First Java Program",
        "Every standalone Java application starts execution at 'public static void main(String[] args)'. 'public' grants JVM access, 'static' allows calling without creating an object, and 'void' means no return value.",
        "public static void main(String[] args) { System.out.println(...); }",
        "main() is the front entrance door marked for the JVM to knock on first.",
        "public class FirstApp {\n    public static void main(String[] args) {\n        System.out.print(\"Open\");\n        System.out.println(\"Path\");\n    }\n}",
        "OpenPath",
        "Missing semicolon ';', mismatched braces '{}', or misspelling 'main' stops compilation immediately.",
        "Exercise: Print three lines using both System.out.println() and '\\n' escape sequences.")

    add(1, "Java Foundations & Data Types", "Variables & Primitive Data Types",
        "Java separates 8 fixed-size primitive types (byte, short, int, long, float, double, char, boolean) from reference types (String, arrays, objects). Primitives store raw values directly in stack memory.",
        "int (4B) | long (8B, L) | double (8B) | char (2B Unicode) | boolean (true/false)",
        "Labeled fixed-size lockers (int always takes 32 bits) beside pointers to larger warehouse shelves (objects on heap).",
        "int chapters = 10;\nlong views = 1_500_000L;\ndouble rating = 4.9;\nchar grade = 'A';\nboolean active = true;\nSystem.out.println(chapters + \" | \" + rating + \" | \" + grade + \" | \" + active);",
        "10 | 4.9 | A | true",
        "Integer literals default to int and decimal literals default to double—add 'L' for long and 'f' for float (3.14f).",
        "Q: Default size of char in Java? Ans: 2 bytes (16-bit UTF-16) unlike C/C++'s 1-byte char.")

    # Chapter 2 (Pages 6-10)
    add(2, "Operators, Scanner, Decisions & Casting", "Arithmetic, Relational, Logical & Ternary Operators",
        "Java provides arithmetic (+ - * / %), relational (== != < > <= >=), short-circuit logical (&& || !), and ternary (cond ? a : b). Integer division 7 / 2 truncates the fractional remainder to 3.",
        "7 / 2 == 3 (int)  |  7.0 / 2 == 3.5 (double)  |  (score >= 50) ? \"Pass\" : \"Retry\"",
        "Short-circuit && skips testing the right-hand check immediately if the left check is already false (preventing NullPointerException).",
        "String text = null;\nboolean safe = (text != null && text.length() > 3);\nint maxVal = (12 > 9) ? 12 : 9;\nSystem.out.println(\"Safe: \" + safe + \", Max: \" + maxVal + \", Div: \" + (7 / 2));",
        "Safe: false, Max: 12, Div: 3",
        "Never use '==' to compare String content—compare references only; always use .equals() for String equality!",
        "Practice: Evaluate 'int x = 5; System.out.println(x++ + ++x);' carefully (5 + 7 = 12).")

    add(2, "Operators, Scanner, Decisions & Casting", "Reading Input Safely with Scanner",
        "java.util.Scanner reads typed input from System.in (nextInt, nextDouble, next, nextLine). Always close or wrap resources cleanly and guard newline leftovers between nextInt() and nextLine().",
        "Scanner sc = new Scanner(System.in); int n = sc.nextInt();",
        "A ticket-counter clerk reading age first as a number, then reading full name as a complete text line.",
        "import java.util.Scanner;\n// Reading from simulated string stream:\nScanner sc = new Scanner(\"21\\nAnanya Rao\");\nint age = Integer.parseInt(sc.nextLine());\nString name = sc.nextLine();\nSystem.out.println(name + \" -> \" + age);",
        "Ananya Rao -> 21",
        "Calling nextLine() directly after nextInt() reads the leftover '\\n' empty string! Prefer nextLine() + Integer.parseInt() or add an extra sc.nextLine().",
        "Practice: Write a Scanner snippet reading title, pages (int), and lowBandwidth (boolean).")

    add(2, "Operators, Scanner, Decisions & Casting", "Conditional Statements (if, else if, else)",
        "Decision statements execute conditional blocks based on boolean expressions (boolean type required; Java does NOT treat 1 or 0 as true/false).",
        "if (cond) { ... } else if (cond2) { ... } else { ... }",
        "Airport security gates accepting only explicit boolean pass/fail credentials—never numeric codes.",
        "int minutes = 42;\nif (minutes >= 60) System.out.println(\"Deep session\");\nelse if (minutes >= 25) System.out.println(\"Focused block\");\nelse System.out.println(\"Quick review\");",
        "Focused block",
        "Writing 'if (x = 5)' is caught at compile time for ints, EXCEPT when x is boolean—always use '=='.",
        "Q: Does 'if (true) System.out.println(\"Hi\");' compile? Ans: Yes, single-statement braces are optional, though braces are safer.")

    add(2, "Operators, Scanner, Decisions & Casting", "Switch Statements & Modern Arrow Syntax",
        "switch selects one branch among discrete constant values (int, String, enum). Traditional switch falls through unless 'break;' ends each case; Java 14+ arrow switch avoids accidental fall-through.",
        "switch (day) { case \"MON\" -> 1; default -> 0; }",
        "Pressing a numbered elevator floor button instead of asking 'Are we going to floor 1? Else floor 2?' repeatedly.",
        "String role = \"REVIEWER\";\nString home = switch (role) {\n    case \"LEARNER\" -> \"/dashboard/learner\";\n    case \"REVIEWER\" -> \"/reviewer/queue\";\n    default -> \"/login\";\n};\nSystem.out.println(home);",
        "/reviewer/queue",
        "Classic 'case X:' without break; drops straight into the next case automatically—a classic subtle bug.",
        "Exercise: Rewrite a 4-branch grade letter check using Java's switch expression.")

    add(2, "Operators, Scanner, Decisions & Casting", "Type Casting: Widening vs Narrowing",
        "Widening casting promotes smaller numeric types automatically (int -> long -> double) with zero data loss. Narrowing requires an explicit cast operator (int) d and may truncate decimals or overflow.",
        "Widening (auto): double d = 42;  |  Narrowing (explicit): int i = (int) 9.87; // 9",
        "Pouring a small teacup into a bucket fits safely (widening); forcing a bucket into a teacup spills overflow (narrowing).",
        "int score = 95;\ndouble precise = score;        // automatic widening\ndouble pct = 89.75;\nint roundedDown = (int) pct;   // explicit narrowing drops .75\nSystem.out.println(precise + \" | \" + roundedDown);",
        "95.0 | 89",
        "(int) 89.99 gives 89, NOT 90! Use Math.round() when rounding to nearest integer.",
        "Interview Q: What is the result of byte b = (byte) 130;? Ans: -126 due to 8-bit two's complement wraparound.")

    # Chapter 3 (Pages 11-15)
    add(3, "Java Loops & Pattern Logic", "The for Loop & Initialization-Check-Update",
        "A for loop combines initialization, loop condition, and increment/decrement in one header, ideal when the iteration count is known or indexing over an array.",
        "for (int i = 0; i < n; i++) { ... }",
        "A track runner counting laps 1 to 10 on a scoreboard after every completed lap.",
        "int sum = 0;\nfor (int i = 1; i <= 5; i++) {\n    sum += i * i;\n}\nSystem.out.println(\"Sum of squares 1..5 = \" + sum);",
        "Sum of squares 1..5 = 55",
        "Do not put a semicolon immediately after for(...) { } -> 'for(...);' executes an empty body n times silently!",
        "Practice: Print all even numbers between 2 and 20 using a single for loop.")

    add(3, "Java Loops & Pattern Logic", "The while Loop & Sentinel Processing",
        "while tests the guard condition BEFORE running the loop body, meaning it executes 0 or more times depending on initial input.",
        "while (condition) { process(); update(); }",
        "Checking if your water bottle isn't empty before each sip—if empty initially, zero sips happen.",
        "int n = 1024, steps = 0;\nwhile (n > 1) {\n    n /= 2;\n    steps++;\n}\nSystem.out.println(\"Halvings until 1: \" + steps);",
        "Halvings until 1: 10",
        "Notice halving n from 1024 down to 1 runs log2(1024) = 10 iterations—the foundation of Binary Search O(log n)!",
        "Exercise: Compute GCD of two numbers using Euclid's while loop (while b != 0).")

    add(3, "Java Loops & Pattern Logic", "The do-while Loop (Post-Test Execution)",
        "do-while executes the body FIRST and checks the condition AFTERWARD, guaranteeing at least one execution—useful for menus and user prompts.",
        "do { work(); } while (condition);  // note trailing semicolon!",
        "Testing a sample spoonful first, then asking whether another spoon is needed.",
        "int tries = 0;\ndo {\n    tries++;\n    System.out.println(\"Attempt #\" + tries);\n} while (tries < 2);",
        "Attempt #1\nAttempt #2",
        "Remember the required semicolon after while(cond);—forgetting it produces a syntax error.",
        "Interview Q: Key behavioral difference between while and do-while? Ans: while runs 0+ times; do-while runs at least 1 time.")

    add(3, "Java Loops & Pattern Logic", "Nested Loops & Labeled break/continue",
        "Nested loops iterate over 2D grids, pairs, or multiplication tables. Java supports labeled 'break outer;' to exit multi-level nested loops cleanly when a target is found.",
        "outer: for (...) { for (...) { if (found) break outer; } }",
        "Scanning aisle by aisle and shelf by shelf in a library, then stepping out immediately when the book turns up.",
        "outer:\nfor (int r = 1; r <= 3; r++) {\n    for (int c = 1; c <= 3; c++) {\n        if (r * c == 4) { System.out.println(\"Found 4 at \" + r + \",\" + c); break outer; }\n    }\n}",
        "Found 4 at 2,2",
        "Avoid overusing labels; extracting a helper method and returning early is usually cleaner in production Java.",
        "Practice: Print a 3x3 multiplication table using nested for loops.")

    add(3, "Java Loops & Pattern Logic", "Java Pattern Programs (Triangles & Matrices)",
        "Nested loops control row count in the outer loop and column formatting (spaces/numbers/stars) inside inner loops.",
        "for row i=1..n: inner spaces loop + inner symbol loop + println()",
        "Building staircase steps cleanly from row 1 down to row n.",
        "int n = 4;\nfor (int i = 1; i <= n; i++) {\n    for (int j = 1; j <= i; j++) System.out.print(j + \" \");\n    System.out.println();\n}",
        "1 \n1 2 \n1 2 3 \n1 2 3 4 ",
        "Use StringBuilder inside loops rather than repeatedly concatenating Strings when building huge pattern lines.",
        "Exercise: Print Floyd's triangle (1 / 2 3 / 4 5 6) for n = 4.")

    # Chapter 4 (Pages 16-20)
    add(4, "Arrays & Strings Mastery", "One-Dimensional Arrays & Contiguous Memory",
        "An array in Java is a fixed-size object holding elements of the same type at contiguous indexed slots (0 .. arr.length - 1). Note 'length' is a final field on arrays, NOT a method.",
        "int[] marks = {85, 92, 78, 88};   |   marks[1] == 92   |   marks.length == 4",
        "A row of numbered post-office boxes where box #1 is reached immediately without walking past other boxes.",
        "int[] marks = {85, 92, 78, 88};\nint sum = 0;\nfor (int m : marks) sum += m;\nSystem.out.println(\"Avg: \" + (sum / (double) marks.length));",
        "Avg: 85.75",
        "Accessing index < 0 or >= marks.length throws ArrayIndexOutOfBoundsException at runtime.",
        "Interview Q: Default values in 'new int[5]' and 'new String[5]'? Ans: 0 and null respectively.",
        diagram={"type": "flow", "caption": "Array Memory Layout", "nodes": ["marks[0]=85", "marks[1]=92", "marks[2]=78", "marks[3]=88"]})

    add(4, "Arrays & Strings Mastery", "Multidimensional & Jagged Arrays",
        "A 2D array 'int[][] grid' is actually an array of references to 1D row arrays—allowing either rectangular matrices or jagged rows with varying lengths.",
        "int[][] mat = new int[2][3];  |  mat.length (rows), mat[0].length (cols)",
        "A spreadsheet where each row pointer locates its own column cells.",
        "int[][] mat = { {1, 2, 3}, {4, 5, 6} };\nfor (int r = 0; r < mat.length; r++) {\n    System.out.println(\"Row \" + r + \" sum = \" + (mat[r][0] + mat[r][1] + mat[r][2]));\n}",
        "Row 0 sum = 6\nRow 1 sum = 15",
        "Always check 'mat[r].length' inside the inner column loop rather than assuming every row shares row 0's width.",
        "Practice: Compute the sum of main diagonal elements in a 3x3 square matrix.")

    add(4, "Arrays & Strings Mastery", "Strings & The JVM String Constant Pool",
        "java.lang.String objects are immutable. String literals ('\"Java\"') live inside the String Constant Pool so identical literals reuse memory safely; 'new String(\"Java\")' forces a distinct heap object.",
        "s1.equals(s2) compares characters  |  s1 == s2 compares memory addresses!",
        "Two library books with identical text (equals -> true) sitting on different table spots (== -> false unless same copy).",
        "String a = \"Java\";\nString b = \"Java\";\nString c = new String(\"Java\");\nSystem.out.println((a == b) + \" | \" + (a == c) + \" | \" + a.equals(c));",
        "true | false | true",
        "Always use .equals() or .equalsIgnoreCase() to compare strings—NEVER '=='!",
        "Interview Q: Why are Strings immutable in Java? Ans: Security (URLs/DB creds), thread-safety, and String Pool caching.")

    add(4, "Arrays & Strings Mastery", "Mutable Strings with StringBuilder",
        "Because String is immutable, concatenating strings inside a loop allocates O(n^2) temporary garbage objects. StringBuilder mutates an internal char/byte buffer in place in O(n) total time.",
        "StringBuilder sb = new StringBuilder(); sb.append(\"x\"); sb.reverse();",
        "Editing on a reusable whiteboard instead of buying a brand-new notebook after every added letter.",
        "StringBuilder sb = new StringBuilder();\nfor (int i = 1; i <= 4; i++) sb.append(i).append(\"-\");\nsb.deleteCharAt(sb.length() - 1);\nSystem.out.println(\"Built: \" + sb.toString());",
        "Built: 1-2-3-4",
        "Prefer StringBuilder over legacy StringBuffer in single-threaded code because StringBuilder avoids synchronization overhead.",
        "Practice: Reverse a sentence word-by-word cleanly using split() and StringBuilder.")

    add(4, "Arrays & Strings Mastery", "Essential Array & String Interview Problems",
        "Mastering arrays and strings solves reversing arrays in place (O(1) extra space via two pointers) and finding max/second-max in a single scan.",
        "Two Pointers: swap(left++, right--) while left < right -> O(n) time, O(1) space",
        "Two people swapping books from both ends of a shelf inward until meeting at the center.",
        "int[] arr = {10, 20, 30, 40};\nfor (int l = 0, r = arr.length - 1; l < r; l++, r--) {\n    int tmp = arr[l]; arr[l] = arr[r]; arr[r] = tmp;\n}\nSystem.out.println(java.util.Arrays.toString(arr));",
        "[40, 30, 20, 10]",
        "Never sort an array to find the second largest element (O(n log n)) when a single pass with two variables (max1, max2) runs in O(n)!",
        "Exercise: Check if two strings are anagrams using an int[26] character frequency array.")

    # Chapter 5 (Pages 21-25)
    add(5, "OOP Basics: Classes, Methods & Keywords", "Classes and Objects in Java Memory",
        "A Java class defines fields (state) and methods (behavior). Calling 'new Student()' allocates the object on the Heap while storing the reference variable on the current Stack frame.",
        "Student s = new Student();   // Stack holds ref 's', Heap holds object data",
        "A mobile phone blueprint (class) stamped out onto real phones (objects) in the heap warehouse.",
        "class Learner { String name; int progress = 0; }\npublic class Demo {\n    public static void main(String[] args) {\n        Learner l = new Learner(); l.name = \"Kiran\"; l.progress = 45;\n        System.out.println(l.name + \": \" + l.progress + \"%\");\n    }\n}",
        "Kiran: 45%",
        "Calling a method on an uninitialized null object reference throws NullPointerException.",
        "Q: Where are local primitives stored vs object fields? Ans: Local primitives on Stack; object fields inside the Heap object.")

    add(5, "OOP Basics: Classes, Methods & Keywords", "Constructors (Default, Parameterized & Overloaded)",
        "A constructor initializes a newly created object. It shares the exact class name and has NO return type (not even void). Adding a parameterized constructor removes Java's automatic no-arg default.",
        "public Course(String title) { this.title = title; }",
        "Filling out an admission form when a student enters college so fields start valid from day one.",
        "class Course {\n    String title;\n    Course() { this(\"Untitled Course\"); }\n    Course(String t) { this.title = t; }\n}\n// new Course(\"Java\") -> title=\"Java\"",
        "Course title initialized cleanly: Java",
        "Constructor chaining via 'this(...)' MUST appear on the very first line inside the constructor.",
        "Interview Q: Can constructors be inherited or marked static/final? Ans: No, constructors belong exclusively to constructing that class.")

    add(5, "OOP Basics: Classes, Methods & Keywords", "Methods & Method Overloading (Compile-Time Polymorphism)",
        "Method overloading defines multiple methods with the SAME name in one class having different parameter lists (type, count, or order)—resolved at compile time.",
        "int add(int a, int b) vs double add(double a, double b)",
        "A 'Print' button that handles either 1 document OR a batch of documents depending on what you hand it.",
        "class Calculator {\n    static int add(int a, int b) { return a + b; }\n    static int add(int a, int b, int c) { return a + b + c; }\n}\n// Calculator.add(2, 3) -> 5 | Calculator.add(2, 3, 4) -> 9",
        "5 | 9",
        "Changing ONLY the return type with identical parameters does NOT overload—it causes a compile error!",
        "Practice: Explain why Java passes primitives AND object references by value (copy of reference).")

    add(5, "OOP Basics: Classes, Methods & Keywords", "The static Keyword (Class-Level Members)",
        "'static' binds a field or method to the Class itself rather than individual instances—shared once across all objects (e.g. counters, utility methods like Math.sqrt).",
        "ClassName.staticMethod()  |  Shared static variable lives in Metaspace",
        "A classroom whiteboard shared by every student in the room, unlike each student's personal notebook.",
        "class Counter {\n    static int totalCreated = 0;\n    Counter() { totalCreated++; }\n}\n// After new Counter(); new Counter(); -> Counter.totalCreated == 2",
        "Counter.totalCreated = 2",
        "A static method CANNOT access instance fields or 'this' directly because it executes without an object instance.",
        "Q: Can a non-static method read a static field? Ans: Yes—every instance can see the class's shared static field.")

    add(5, "OOP Basics: Classes, Methods & Keywords", "The this Keyword & Builder Fluency",
        "'this' refers to the current object instance invoking a method or constructor—solving parameter-name shadowing ('this.name = name;') and supporting constructor chaining or fluent method returns.",
        "this.field = param;  |  return this;",
        "Pointing at your own ID badge ('my badge name = input name') when someone asks who holds the value.",
        "class Goal {\n    String topic; int mins;\n    Goal setTopic(String topic) { this.topic = topic; return this; }\n    Goal setMins(int mins) { this.mins = mins; return this; }\n}\n// new Goal().setTopic(\"Java\").setMins(60)",
        "Goal ready: Java (60 mins)",
        "Do not confuse 'this()' (calls constructor in same class) with 'super()' (calls parent class constructor).",
        "Exercise: Rewrite a POJO class with 3 fields using 'this' in its constructor and getters.")

    # Chapter 6 (Pages 26-30)
    add(6, "Four Pillars of Java OOP", "Inheritance (extends, super & IS-A)",
        "Inheritance lets a subclass inherit non-private members from a superclass via 'extends'. Java supports single class inheritance (one parent class) to avoid multiple-inheritance diamond conflicts.",
        "class Dog extends Animal { Dog(String n) { super(n); } }",
        "All ElectricCars ARE Cars—reusing wheel/steering logic while adding battery charging.",
        "class Media { String title; Media(String t) { title = t; } }\nclass PdfMedia extends Media {\n    int pages;\n    PdfMedia(String t, int p) { super(t); pages = p; }\n}\n// new PdfMedia(\"Java Notes\", 50)",
        "PdfMedia: Java Notes (50 pages)",
        "super(...) calling the parent constructor must be the first statement in the child constructor.",
        "Q: What is the root superclass of EVERY Java class implicitly? Ans: java.lang.Object.")

    add(6, "Four Pillars of Java OOP", "Polymorphism & Method Overriding (@Override)",
        "Runtime polymorphism uses a superclass/interface reference to hold a subclass instance; the JVM invokes the child's @Override method dynamically at runtime (Dynamic Method Dispatch).",
        "Resource r = new VideoResource(); r.open();  // runs VideoResource.open()",
        "A universal remote's 'Play' button triggering different device hardware depending on which machine it aims at.",
        "class Resource { String mode() { return \"Link\"; } }\nclass VideoRes extends Resource {\n    @Override String mode() { return \"YouTube Embed\"; }\n}\n// Resource r = new VideoRes(); -> r.mode() returns \"YouTube Embed\"",
        "r.mode() -> YouTube Embed",
        "Always annotate overridden methods with @Override so typos in method signatures fail loudly at compile time! Static and final methods cannot be overridden.",
        "Interview Q: Compare compile-time (overloading) vs runtime (overriding) polymorphism.")

    add(6, "Four Pillars of Java OOP", "Encapsulation (Private Fields & Validated Access)",
        "Encapsulation hides internal state using 'private' fields and exposes safe public getters/setters that enforce business invariants—just like Spring Entity/Service state guards.",
        "private int balance;  +  public void deposit(int amt) { if(amt>0)... }",
        "An ATM machine wrapping cash vaults behind a secure PIN & validation menu.",
        "class EnrollmentProgress {\n    private int pct = 0;\n    public void setPct(int p) {\n        if (p < 0 || p > 100) throw new IllegalArgumentException(\"0..100 only\");\n        this.pct = p;\n    }\n    public int getPct() { return pct; }\n}",
        "Validated progress stored safely (0..100%)",
        "Returning a defensive copy of mutable Lists inside a getter prevents callers from bypassing validation rules.",
        "Practice: Protect a Resource entity's estimatedDurationMinutes against negative updates.")

    add(6, "Four Pillars of Java OOP", "Abstraction (Abstract Classes & Methods)",
        "Abstraction exposes essential behavior while hiding implementation mechanics. An abstract class cannot be instantiated directly with 'new'; concrete subclasses must implement all its abstract methods.",
        "abstract class Parser { abstract String extractText(byte[] data); }",
        "A generic 'ExamPaper' template declaring answerSlots() without filling answers—each course fills its concrete version.",
        "abstract class Exporter {\n    abstract String format();\n    void log() { System.out.println(\"Exporting as \" + format()); }\n}\nclass CsvExporter extends Exporter { String format() { return \"CSV\"; } }",
        "Exporting as CSV",
        "An abstract class CAN still contain constructors, instance fields, and normal concrete helper methods.",
        "Q: Can an abstract method be declared private or final? Ans: No, subclasses must be able to see and override it.")

    add(6, "Four Pillars of Java OOP", "Interfaces & Multiple Behavior Contracts",
        "An interface defines a pure contract ('implements A, B'). Since Java 8, interfaces support 'default' and 'static' methods too, enabling multiple behavior inheritance cleanly without class diamond ambiguity.",
        "interface Transcribable { String transcribe(); }  |  class Video implements Transcribable, Auditable",
        "USB-C standard: laptops, monitors, and chargers follow one shared port contract built by different brands.",
        "interface Searchable { boolean matches(String q); }\nclass Note implements Searchable {\n    String text = \"Java Interfaces\";\n    public boolean matches(String q) { return text.toLowerCase().contains(q); }\n}",
        "matches(\"java\") -> true",
        "Fields inside an interface are implicitly 'public static final' constants, and non-default methods are 'public'.",
        "Interview Q: Abstract class vs Interface? Ans: Abstract classes share state/constructors ('is-a'); interfaces define capabilities ('can-do') and allow implementing multiple contracts.")

    # Chapter 7 (Pages 31-35)
    add(7, "Exceptions, Packages & Generics", "Exception Handling (Checked vs Unchecked)",
        "Checked exceptions (IOException, SQLException) must be caught or declared with 'throws'; unchecked RuntimeExceptions (NullPointerException, IllegalArgumentException) signal bugs or input validation errors.",
        "try { ... } catch (IOException e) { ... } finally { cleanup(); }",
        "Checked baggage rules enforced at check-in (compiler), versus tripping during the walk (unchecked runtime errors).",
        "try {\n    int x = Integer.parseInt(\"abc\");\n} catch (NumberFormatException ex) {\n    System.out.println(\"Invalid number input handled gracefully\");\n} finally {\n    System.out.println(\"Finally block always runs\");\n}",
        "Invalid number input handled gracefully\nFinally block always runs",
        "Prefer try-with-resources: 'try (var in = ...) { ... }' closes files and DB connections automatically even on exceptions!",
        "Practice: Create a custom BusinessRuleException extending RuntimeException returning HTTP 422 in Spring Boot.")

    add(7, "Exceptions, Packages & Generics", "Packages & OpenPath Layered Structure",
        "Packages group related classes under hierarchical reverse-domain namespaces (com.openpath.controller, com.openpath.service, com.openpath.repository) preventing name collisions and organizing layers.",
        "package com.openpath.service;   |   import com.openpath.entity.User;",
        "Organizing hospital departments (Cardiology, Pharmacy, Reception) on dedicated floors instead of one giant hall.",
        "// OpenPath layered call flow:\n// Controller -> Service -> Repository -> Entity -> MySQL\nSystem.out.println(\"Packages keep layers modular & maintainable.\");",
        "Packages keep layers modular & maintainable.",
        "Controllers handle HTTP/DTOs ONLY; put business rules inside @Service and queries inside @Repository.",
        "Exercise: List the 9 OpenPath Java packages and explain each package's single responsibility.")

    add(7, "Exceptions, Packages & Generics", "Access Modifiers (Visibility Matrix)",
        "Java offers 4 visibility levels: private (same class only), package-private (no keyword, same package), protected (same package + subclasses anywhere), and public (visible everywhere).",
        "private < default(package) < protected < public",
        "Private bedroom < Shared family hallway < Relatives visiting < Public front porch.",
        "// Visibility rule:\n// Entity fields: private\n// Service helpers: package-private or private\n// REST Controllers & public API methods: public\nSystem.out.println(\"Principle of Least Privilege applied!\");",
        "Principle of Least Privilege applied!",
        "Always choose the tightest modifier (private first) to prevent external code from corrupting internal state.",
        "Q: Which modifiers are allowed on a top-level Java class? Ans: Only 'public' or package-private (default).")

    add(7, "Exceptions, Packages & Generics", "Wrapper Classes & Autoboxing / Unboxing",
        "Wrapper classes (Integer, Long, Double, Boolean) wrap primitives into Objects so they work inside Generics/Collections and can hold null. Java automatically converts between int and Integer (autoboxing).",
        "List<Integer> list = new ArrayList<>(); list.add(42); // autoboxes int -> Integer",
        "Putting a loose coin inside an envelope so it fits cleanly inside a formal mail-sorting rack.",
        "Integer a = 100, b = 100;\nInteger x = 200, y = 200;\nSystem.out.println((a == b) + \" | \" + (x == y) + \" | \" + x.equals(y));",
        "true | false | true",
        "Integer caches values -128..127! So '200 == 200' compares TWO DIFFERENT Integer objects (false). Always compare Wrappers with .equals()!",
        "Interview Q: What throws NullPointerException during unboxing? Ans: Evaluating 'int n = integerObj;' when integerObj is null.")

    add(7, "Exceptions, Packages & Generics", "Java Generics (<T> Type Safety)",
        "Generics parameterize classes, interfaces, and methods over types ('Box<T>'), eliminating manual casts and catching wrong-type bugs at compile time rather than ClassCastException at runtime.",
        "public class ApiPage<T> { private List<T> content; }   |   ResponseEntity<ResourceResponse>",
        "A labeled shipping crate enforcing 'Books Only' at packing time instead of discovering shoes mixed in upon delivery.",
        "class Box<T> {\n    private final T value;\n    Box(T v) { this.value = v; }\n    T get() { return value; }\n}\n// new Box<>(\"OpenPath\").get().toUpperCase() -> \"OPENPATH\"",
        "OPENPATH",
        "Java Generics use Type Erasure at runtime—so you cannot write 'new T()' or 'List<int>' (must use List<Integer>).",
        "Practice: Write a generic method 'static <T> T firstOrNull(List<T> items)'.")

    # Chapter 8 (Pages 36-40)
    add(8, "Java Collections Framework", "Collections Architecture (List, Set, Queue, Map)",
        "java.util Collections provides standardized interfaces & high-performance implementations: List (ordered/duplicates), Set (unique), Queue/Deque (FIFO/stack), and Map (key -> value, separate hierarchy).",
        "Collection -> List / Set / Queue   |   Map<K, V> (Key-Value pairs)",
        "Choosing the exact organizer tray—sequence rack (List), unique stamp box (Set), ticket dispenser (Queue), or index cabinet (Map).",
        "import java.util.*;\nList<String> list = List.of(\"A\", \"B\", \"A\");\nSet<String> unique = new LinkedHashSet<>(list);\nSystem.out.println(\"List: \" + list + \" | Set: \" + unique);",
        "List: [A, B, A] | Set: [A, B]",
        "Program against interfaces ('List<String> x = new ArrayList<>()') so underlying implementations can swap easily.",
        "Interview Q: Why doesn't Map extend Collection? Ans: Collection models single elements, whereas Map pairs keys to values.",
        diagram={"type": "flow", "caption": "Collections Choice", "nodes": ["Ordered/Dup? List", "Unique? Set", "FIFO/LIFO? Deque", "Key->Val? Map"]})

    add(8, "Java Collections Framework", "ArrayList (Resizable Array Internals)",
        "ArrayList backs elements with a contiguous array that automatically grows (typically 1.5x capacity) when full. Random index access get(i) is O(1); middle insert/remove shifts elements in O(n).",
        "get(i): O(1) | add(end): O(1) amortized | remove(0): O(n)",
        "An elastic folder that doubles shelf slots whenever filled while keeping numbered index lookup instant.",
        "var courses = new java.util.ArrayList<String>();\ncourses.add(\"Python\"); courses.add(\"Java\"); courses.add(1, \"DSA\");\nSystem.out.println(courses + \" | idx 2: \" + courses.get(2));",
        "[Python, DSA, Java] | idx 2: Java",
        "NEVER remove elements directly via list.remove() inside a for-each loop (throws ConcurrentModificationException)—use Iterator.remove() or removeIf().",
        "Practice: Remove all strings shorter than 4 chars from an ArrayList safely using removeIf().")

    add(8, "Java Collections Framework", "LinkedList & Deque (Doubly-Linked Nodes)",
        "LinkedList stores nodes pointing to prev & next elements. Head/tail insertions/deletions (addFirst, removeLast) run in O(1), while get(i) requires O(n) pointer traversal.",
        "Deque<Integer> q = new ArrayDeque<>();  // Faster Stack & Queue in Java!",
        "A train of coupled carriages—fast to hook/unhook front or back cars, slower to count straight to car #47.",
        "var queue = new java.util.ArrayDeque<String>();\nqueue.offer(\"Step 1\"); queue.offer(\"Step 2\");\nSystem.out.println(\"Next up: \" + queue.poll() + \" | Left: \" + queue);",
        "Next up: Step 1 | Left: [Step 2]",
        "Prefer ArrayDeque over legacy Stack and LinkedList for stack/queue algorithms—much better CPU cache locality.",
        "Q: Time complexity of LinkedList.get(n/2)? Ans: O(n), because nodes aren't contiguous in RAM.")

    add(8, "Java Collections Framework", "HashSet & TreeSet (Uniqueness & Ordering)",
        "HashSet uses a HashMap under the hood for O(1) average add/contains/remove. LinkedHashSet preserves insertion order; TreeSet keeps elements sorted via a Red-Black Tree in O(log n).",
        "HashSet: O(1) unordered | LinkedHashSet: insertion order | TreeSet: O(log n) sorted",
        "HashSet is a hashed coat-check; TreeSet is an alphabetically sorted index drawer.",
        "var hash = new java.util.HashSet<>(java.util.List.of(30, 10, 20, 10));\nvar tree = new java.util.TreeSet<>(hash);\nSystem.out.println(\"Count: \" + hash.size() + \" | Sorted: \" + tree);",
        "Count: 3 | Sorted: [10, 20, 30]",
        "Custom objects stored in HashSet or used as HashMap keys MUST override BOTH equals() AND hashCode() consistently!",
        "Practice: Explain what breaks if equals() returns true for two objects having different hashCode() values.")

    add(8, "Java Collections Framework", "HashMap & Frequency Counting",
        "HashMap<K, V> maps keys to values in O(1) average time via bucket hashing (converting high-collision buckets into balanced trees in Java 8+). merge()/getOrDefault() simplify counting.",
        "map.put(k, map.getOrDefault(k, 0) + 1)  |  map.entrySet()",
        "Library call-number hash shelves pointing directly to a book's location instead of scanning every aisle.",
        "var counts = new java.util.HashMap<String, Integer>();\nfor (String t : java.util.List.of(\"PDF\", \"VIDEO\", \"PDF\")) {\n    counts.put(t, counts.getOrDefault(t, 0) + 1);\n}\nSystem.out.println(counts);",
        "{PDF=2, VIDEO=1}",
        "HashMap allows ONE null key and multiple null values; ConcurrentHashMap is required for thread-safe multi-threaded writes.",
        "Interview Q: How does Java 8's HashMap handle severe bucket collisions? Ans: Switches bucket linked lists into balanced Red-Black trees above threshold 8.")

    # Chapter 9 (Pages 41-45)
    add(9, "Concurrency, Files, Streams & JDBC", "Multithreading Basics (Thread, Runnable & Executor)",
        "Java executes concurrent tasks using Thread / Runnable / ExecutorService pools. Use synchronized locks, atomic variables, or ConcurrentHashMap when sharing mutable state across threads.",
        "ExecutorService pool = Executors.newFixedThreadPool(4); pool.submit(task);",
        "Four chefs cooking separate meal orders simultaneously instead of one chef completing dinner #1 before starting #2.",
        "Runnable task = () -> System.out.println(\"Running in: \" + Thread.currentThread().getName());\nThread worker = new Thread(task, \"OpenPath-Worker\");\nworker.start();\nworker.join();",
        "Running in: OpenPath-Worker",
        "NEVER call worker.run() directly to start a thread—run() executes synchronously on the caller's thread! Always call worker.start().",
        "Interview Q: Difference between Runnable and Callable? Ans: Runnable returns void and can't throw checked exceptions; Callable<V> returns a Future<V>.")

    add(9, "Concurrency, Files, Streams & JDBC", "Modern File Handling (java.nio.file.Files)",
        "The NIO.2 Files & Path API reads, writes, validates, and streams files safely without verbose boilerplate. Combine Paths with try-with-resources for large uploads or CSV exports.",
        "Path p = Path.of(\"uploads\", \"notes.pdf\"); Files.readAllBytes(p);",
        "Using an automated parcel scanner & sealed pouch instead of manually opening envelopes with scissors.",
        "import java.nio.file.*;\nPath tmp = Files.createTempFile(\"openpath\", \".txt\");\nFiles.writeString(tmp, \"Java NIO File I/O\");\nSystem.out.println(Files.readString(tmp));",
        "Java NIO File I/O",
        "Always sanitize/normalize user filenames with Paths and block '../' path traversal attacks before saving uploaded files!",
        "Practice: Check '%PDF-' magic header bytes using Files.newInputStream() just like OpenPath's PdfDocumentService.")

    add(9, "Concurrency, Files, Streams & JDBC", "Lambda Expressions & Functional Interfaces",
        "A functional interface has exactly ONE abstract method (@FunctionalInterface), allowing concise lambda implementations '(params) -> expression' for Comparator, Predicate, Function, and Consumer.",
        "@FunctionalInterface -> (a, b) -> Integer.compare(a, b)",
        "Writing a short custom sorting instruction directly on the form instead of hiring a whole class for one line.",
        "java.util.function.Predicate<Integer> isLong = mins -> mins >= 30;\njava.util.List<String> names = new java.util.ArrayList<>(java.util.List.of(\"SQL\", \"Python\", \"Java\"));\nnames.sort((a, b) -> a.length() - b.length());\nSystem.out.println(isLong.test(45) + \" | \" + names);",
        "true | [SQL, Java, Python]",
        "In simple B.Tech-friendly code, only use short 1-line lambdas where clearer than a standard for-each loop.",
        "Q: Name the 4 core functional interfaces in java.util.function. Ans: Predicate<T>, Function<T,R>, Consumer<T>, Supplier<T>.")

    add(9, "Concurrency, Files, Streams & JDBC", "Java Stream API (Filter, Map, Collect)",
        "Streams process collections declaratively via lazy intermediate operations (filter, map, sorted) triggered only by a terminal operation (toList, count, reduce).",
        "list.stream().filter(r -> r.isPublished()).map(Resource::getTitle).toList()",
        "A water filtration pipeline: items flow through filter -> transform -> bottle cleanly without modifying the original spring.",
        "var nums = java.util.List.of(1, 2, 3, 4, 5, 6);\nint evenSum = nums.stream().filter(n -> n % 2 == 0).mapToInt(n -> n * n).sum();\nSystem.out.println(\"Sum of squared evens: \" + evenSum);",
        "Sum of squared evens: 56",
        "A Stream can only be consumed ONCE! Calling a second terminal operation throws IllegalStateException.",
        "Note: OpenPath intentionally prefers clear for-loops in services when student readability beats dense Stream chains.")

    add(9, "Concurrency, Files, Streams & JDBC", "JDBC Introduction (Connecting Java to MySQL)",
        "JDBC (Java Database Connectivity) is Java's core API to execute SQL against relational DBs via DriverManager/DataSource, Connection, PreparedStatement, and ResultSet—and powers Spring Data JPA under the hood.",
        "PreparedStatement ps = conn.prepareStatement(\"SELECT * FROM users WHERE email = ?\");",
        "JDBC is the universal plumbing pipe between your Java code and MySQL port 3306.",
        "// ALWAYS parameterize inputs via '?' placeholders — NEVER string concatenate SQL!\nString sql = \"SELECT id, title FROM learning_resources WHERE format = ? AND published = 1\";\nSystem.out.println(\"Safe SQL pattern: \" + sql);",
        "Safe SQL pattern: SELECT id, title FROM learning_resources WHERE format = ? AND published = 1",
        "Concatenating user input directly into SQL strings opens critical SQL Injection vulnerabilities! Always use PreparedStatement or JPA named parameters.",
        "Practice: List the 5 steps to query MySQL safely with JDBC try-with-resources.")

    # Chapter 10 (Pages 46-50)
    add(10, "Mini-Project, Interview & Revision", "Practical Mini-Project: Resource Bookmark Manager",
        "Combine OOP encapsulation, ArrayList/HashMap, Exception validation, and readable service methods to design an in-memory OpenPath Bookmark Manager.",
        "Domain Model + Validation + Service Layer -> Clean Testable Java",
        "A mini version of OpenPath's actual BookmarkService built using plain Core Java classes.",
        "var bookmarks = new java.util.LinkedHashSet<String>();\nbookmarks.add(\"Java Notes PDF\");\nbookmarks.add(\"SQL Joins Guide\");\nbookmarks.add(\"Java Notes PDF\"); // ignored duplicate\nSystem.out.println(\"Saved count: \" + bookmarks.size() + \" -> \" + bookmarks);",
        "Saved count: 2 -> [Java Notes PDF, SQL Joins Guide]",
        "Separate input validation from storage logic so unit tests can assert duplicate checks and invalid input cleanly.",
        "Mini-Project Task: Add searchByKeyword(String q) returning matching bookmarks case-insensitively.")

    add(10, "Mini-Project, Interview & Revision", "Important Classic Java Programs",
        "Standard campus & lab programs verify control over Strings, arrays, recursion, and frequency maps (Fibonacci, Palindrome, Prime sieve, Anagram check).",
        "Always check edge cases: null, empty input, length 1, duplicates",
        "Warmup drills that sharpen syntax accuracy before writing Spring controllers or DSA solutions.",
        "String s = \"madam\";\nString rev = new StringBuilder(s).reverse().toString();\nSystem.out.println(s + \" palindrome? \" + s.equals(rev));",
        "madam palindrome? true",
        "Test boundary inputs (null, \"\", single character) first before declaring any algorithm finished.",
        "Practice: Write an iterative Fibonacci method handling n=0 and n=1 without ArrayIndexOutOfBoundsException.")

    add(10, "Mini-Project, Interview & Revision", "Top Java Interview Questions & Answers",
        "Evaluators commonly test JDK vs JRE vs JVM, String vs StringBuilder, == vs .equals(), Overloading vs Overriding, HashMap internals, and final/finally/finalize.",
        "final (constant/no-override) | finally (always-run block) | try-with-resources",
        "Knowing WHY Java chose each design rule sets your viva answers apart cleanly.",
        "final String PLATFORM = \"OpenPath\";\nSystem.out.println(\"Equal? \" + \"OpenPath\".equals(PLATFORM));",
        "Equal? true",
        "'final' variable prevents reassignment, 'final' method prevents overriding, 'final' class (like String) prevents subclassing.",
        "Q: Can an interface have a concrete method? Ans: Yes—'default' and 'static' methods added in Java 8, plus 'private' helper methods in Java 9.")

    add(10, "Mini-Project, Interview & Revision", "Java Practice Exercises (Beginner to Advanced)",
        "Progressive coding challenges across OOP, Exceptions, Generics, and Collections ready to run in javac or your IDE.",
        "Goal: Write + compile + verify expected outputs on paper and machine",
        "Deliberate practice builds muscle memory for both hackathons and technical rounds.",
        "// Challenge check: Safe average with empty guard\nint[] nums = {80, 90, 100};\nint total = 0;\nfor (int x : nums) total += x;\nSystem.out.printf(\"Average = %.2f%n\", nums.length == 0 ? 0.0 : (double) total / nums.length);",
        "Average = 90.00",
        "Exercises: 1) Student GPA calculator (Scanner), 2) BankAccount with InsufficientBalanceException, 3) Word frequency via HashMap, 4) Generic Pair<K,V>, 5) Sort objects via Comparator.",
        "Solve #2 and #3 cleanly before moving to Spring Boot.")

    add(10, "Mini-Project, Interview & Revision", "Complete Java Course Revision Cheat Sheet",
        "Consolidated 1-page review connecting Syntax, OOP Pillars, Memory, Collections, Exceptions, Concurrency, and JDBC directly into Spring Boot.",
        "JVM | Primitives vs Objects | Encapsulation/Inheritance/Polymorphism/Abstraction | List/Set/Map",
        "Your quick pre-demo checklist linking Core Java concepts straight to OpenPath's backend classes.",
        "System.out.println(\"Core Java Complete -> Ready for DSA & Spring Boot!\");",
        "Core Java Complete -> Ready for DSA & Spring Boot!",
        "Next step: Open Data Structures & Algorithms OR Spring Boot Course inside OpenPath!",
        "Final Viva Check: Explain why Controller uses constructor injection and Service uses @Transactional.",
        diagram={"type": "flow", "caption": "Core Java to Spring Boot Bridge", "nodes": ["Primitives & OOP", "Collections & Generics", "Exceptions & JDBC", "Spring Boot"]})

    assert len(p) == 50, f"Expected 50 pages, got {len(p)}"
    return p
