"""50 unique handwritten-style classroom notebook pages for Python Programming."""


def get_pages():
    p = []

    def add(ch, ch_title, title, concept, formula, analogy, code, output, important, practice, diagram=None, example_title="Worked Example"):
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
    add(1, "Python Basics & Data Types", "Introduction to Python",
        "Python is a high-level, general-purpose, interpreted programming language created by Guido van Rossum (1991). It emphasizes readability using clean indentation rather than curly braces.",
        "Readable Syntax + Dynamic Typing + Rich Standard Library ('Batteries Included')",
        "Like writing plain English instructions in a recipe book instead of cryptic machine assembly codes.",
        "import sys\nprint('Welcome to OpenPath Python!')\nprint('Version family:', sys.version_info.major)",
        "Welcome to OpenPath Python!\nVersion family: 3",
        "Python 3 is the current standard; Python 2 reached end-of-life in 2020. Indentation depth defines block scope.",
        "Q: Why is Python called an interpreted language? Ans: Source code is compiled to bytecode (.pyc) and executed line-by-line by the Python Virtual Machine (PVM).",
        diagram={"type": "flow", "caption": "How Python Runs", "nodes": ["script.py", "Bytecode (.pyc)", "PVM", "Console Output"]})

    add(1, "Python Basics & Data Types", "Features & Real-World Applications",
        "Python combines simple syntax with cross-platform portability, automatic garbage collection, and object-oriented plus functional support. It powers web backends (Django/Flask), data science, automation, and AI.",
        "Domains: Web APIs | Data Science & ML | Scripting & DevOps | Education",
        "One Swiss Army knife that helps web developers, scientists, and teachers solve very different problems cleanly.",
        "domains = ['Web Dev', 'AI & ML', 'Automation', 'Education']\nfor idx, name in enumerate(domains, start=1):\n    print(f'{idx}. {name}')",
        "1. Web Dev\n2. AI & ML\n3. Automation\n4. Education",
        "Python is slower than C++ in raw CPU loops, so libraries like NumPy execute heavy vector math in compiled C under the hood.",
        "Interview Q: Name two advantages and one trade-off of Python. Exercise: List three Python tools used in daily software work.")

    add(1, "Python Basics & Data Types", "Installation & Execution Modes",
        "You can run Python interactively in the REPL (>>> prompt) for quick experiments or store programs in .py script files executed via 'python3 filename.py'. IDEs like VS Code and IDLE also run scripts.",
        "Terminal check: python3 --version   |   Run file: python3 hello.py",
        "REPL is like testing a single chord on a guitar; running a .py file is playing the entire recorded song.",
        "# Verify interpreter & run inline check\nstatus = 'Ready'\nprint('Interpreter status:', status)",
        "Interpreter status: Ready",
        "Always check 'python3' on macOS/Linux so older Python 2 commands are avoided. Keep filenames lowercase without spaces.",
        "Exercise: Open terminal, run 'python3 -c \"print(2 ** 10)\"' and record the output (1024).")

    add(1, "Python Basics & Data Types", "Your First Python Program & Comments",
        "Every Python program starts executing from top to bottom. The print() function outputs values, while '#' creates single-line comments ignored by the interpreter to explain intent clearly.",
        "print(value1, value2, sep=' ', end='\\n')   |   # single-line comment",
        "Comments are sticky notes left for future teammates explaining WHY a step exists.",
        "# Compute total study minutes cleanly\ncourse = 'Python Basics'\nminutes = 45\nprint('Course:', course, '| Time:', minutes, 'mins')",
        "Course: Python Basics | Time: 45 mins",
        "IndentationErrors happen if lines are accidentally indented at the top level without a loop, condition, or function header.",
        "Practice: Write a script printing your name, learning goal, and today's study minutes using sep=' | '.")

    add(1, "Python Basics & Data Types", "Variables & Built-in Data Types",
        "A variable is a named label referencing an object in memory. Python is dynamically typed: int (integers), float (decimals), str (text), bool (True/False), and NoneType represent core scalar values.",
        "name = 'Asha' (str) | age = 20 (int) | gpa = 8.9 (float) | active = True (bool)",
        "Think of variables as sticky labels attached to storage boxes containing actual values in memory.",
        "count = 12\nprice = 49.5\nis_open = True\nmentor = None\nprint(type(count), type(price), type(is_open), type(mentor))",
        "<class 'int'> <class 'float'> <class 'bool'> <class 'NoneType'>",
        "Variable names cannot start with digits, contain spaces, or match keywords like 'class', 'for', or 'return'. True/False are capitalized.",
        "Q: Difference between '10' and 10? Ans: '10' is str text; 10 is int arithmetic data.",
        diagram={"type": "flow", "caption": "Variable Binding", "nodes": ["Label: age", "->", "Object: 20 (int)"]})

    # Chapter 2 (Pages 6-10)
    add(2, "Operators, I/O & Conditionals", "Arithmetic, Comparison & Logical Operators",
        "Arithmetic operators compute values (+, -, *, /, // floor division, % modulo remainder, ** power). Comparison operators (==, !=, <, >) return booleans combined with 'and', 'or', and 'not'.",
        "/ returns float (7/2=3.5) | // floor division (7//2=3) | % remainder (7%2=1)",
        "Like checking whether you have enough bus fare AND time left before departure using a quick yes/no checklist.",
        "a, b = 17, 5\nprint('Div:', a / b, 'Floor:', a // b, 'Mod:', a % b, 'Pow:', 2 ** 4)\nprint('Eligible:', a > 10 and b < 8)",
        "Div: 3.4 Floor: 3 Mod: 2 Pow: 16\nEligible: True",
        "Always use '==' to compare equality and '=' for assignment. Do not confuse bitwise '&' with logical 'and'.",
        "Practice: Evaluate '15 % 4 + 3 ** 2 // 2' by hand (3 + 4 = 7), then verify in REPL.")

    add(2, "Operators, I/O & Conditionals", "Type Conversion (Implicit & Explicit Casting)",
        "Implicit conversion automatically promotes int to float in mixed math (5 + 2.0 -> 7.0). Explicit conversion uses int(), float(), str(), or bool() when converting user input text or formatting.",
        "int('42') -> 42  |  float('3.14') -> 3.14  |  str(99) -> '99'",
        "Like pouring water measured in millilitres into a litre jug so compatible units add together cleanly.",
        "raw_score = '88'\nbonus = 4\ntotal = int(raw_score) + bonus\nprint('Total marks:', str(total), '| Mixed:', 5 + 2.5)",
        "Total marks: 92 | Mixed: 7.5",
        "Calling int('abc') or int('12.5') raises ValueError! For decimal strings, convert via int(float('12.5')).",
        "Interview Q: What does bool('') vs bool('False') evaluate to? Ans: False (empty string) vs True (non-empty string).")

    add(2, "Operators, I/O & Conditionals", "Input and Output Formatting (input & f-strings)",
        "input(prompt) always returns a string from standard input. Formatted string literals (f-strings) embed expressions directly inside braces {} with optional precision specifiers like :.2f.",
        "val = int(input('Enter n: '))   |   f'{name}: {score:.2f}%'",
        "An f-string is a fillable certificate template where blanks automatically populate from variables.",
        "student = 'Ravi'\ncompleted, total = 7, 10\npct = (completed / total) * 100\nprint(f'{student} progress: {completed}/{total} ({pct:.1f}%)')",
        "Ravi progress: 7/10 (70.0%)",
        "Forgetting to cast input() with int() or float() causes TypeError or '10' + '20' == '1020' string concatenation bugs.",
        "Exercise: Read price and quantity, then format invoice total to two decimal places using an f-string.")

    add(2, "Operators, I/O & Conditionals", "Conditional Statements (if, elif, else)",
        "Conditionals branch execution based on truthy/falsy tests. Python evaluates conditions top-to-bottom and executes ONLY the first matching block, skipping remaining elif/else branches.",
        "if cond1: ... elif cond2: ... else: ...",
        "Like a railway track switch sending a train onto exactly one platform based on destination code.",
        "marks = 82\nif marks >= 90:\n    grade = 'A+'\nelif marks >= 75:\n    grade = 'A'\nelse:\n    grade = 'B'\nprint('Assigned grade:', grade)",
        "Assigned grade: A",
        "Order matters! Testing 'marks >= 60' before 'marks >= 90' would classify 95 into the first branch incorrectly.",
        "Practice: Write an if-elif-else block that classifies integer x as Negative, Zero, Even Positive, or Odd Positive.",
        diagram={"type": "flow", "caption": "Branch Flow", "nodes": ["Check if >=90", "False -> elif >=75", "True -> Grade A", "Done"]})

    add(2, "Operators, I/O & Conditionals", "Nested Conditions & Guard Clauses",
        "A nested condition places one if statement inside another to check dependent constraints (e.g., login verified THEN role check). Shallow guard clauses or 'and' expressions prevent overly deep nesting.",
        "if is_enrolled:\n    if prerequisite_done:\n        print('Unlocked')",
        "Opening a locked school building door first, then checking which lab room key you hold.",
        "bandwidth_low = True\nfile_kb = 140\nif file_kb <= 500:\n    mode = 'Instant Low-Bandwidth Open' if bandwidth_low else 'Standard Open'\nelse:\n    mode = 'Summary View First'\nprint(mode)",
        "Instant Low-Bandwidth Open",
        "Deeply nested 4-level if blocks hurt readability. Return early or combine simple conditions with 'and'.",
        "Interview Q: When should you replace nested 'if' with a guard clause? Ans: Whenever failing an early check exits immediately.")

    # Chapter 3 (Pages 11-15)
    add(3, "Loops & Pattern Programs", "The for Loop and range()",
        "A for loop iterates sequentially over elements of an iterable (string, list, tuple) or numeric progressions produced lazily by range(start, stop, step), where stop is always excluded.",
        "range(1, 6) -> 1, 2, 3, 4, 5   |   range(10, 0, -2) -> 10, 8, 6, 4, 2",
        "Reading every attendance card in a stack from top to bottom one card at a time.",
        "total = 0\nfor num in range(2, 11, 2):\n    total += num\n    print(num, end=' ')\nprint('| Sum =', total)",
        "2 4 6 8 10 | Sum = 30",
        "range(0, 5) produces 0..4, NEVER 5. Using step=0 raises ValueError.",
        "Practice: Use range() to print multiples of 3 from 30 down to 3.")

    add(3, "Loops & Pattern Programs", "The while Loop & Condition-Controlled Repetition",
        "A while loop repeats as long as its boolean guard remains True. It is ideal when the exact number of iterations is unknown beforehand, such as digit extraction or sentinel-based input.",
        "while condition:\n    work()\n    update_state()",
        "Keep stirring soup while it is still below boiling temperature; stop the moment it boils.",
        "n = 4321\nrev = 0\nwhile n > 0:\n    rev = rev * 10 + (n % 10)\n    n //= 10\nprint('Reversed digits:', rev)",
        "Reversed digits: 1234",
        "Every while loop MUST update a variable affecting its condition inside the loop body, or it creates an infinite loop.",
        "Exercise: Trace n=120 through the digit-reversal loop step by step on paper.")

    add(3, "Loops & Pattern Programs", "Nested Loops & Execution Complexity",
        "A nested loop places an inner loop inside an outer loop. For each single step of the outer loop, the inner loop runs all its iterations from start to finish.",
        "Outer runs R times, Inner runs C times -> Total steps = R * C",
        "Like checking every seat row by row in a classroom: Row 1 seats 1..5, then Row 2 seats 1..5.",
        "for r in range(1, 4):\n    row_vals = [r * c for c in range(1, 4)]\n    print(f'Row {r}:', row_vals)",
        "Row 1: [1, 2, 3]\nRow 2: [2, 4, 6]\nRow 3: [3, 6, 9]",
        "Nested loops run in O(R * C) quadratic time when R ~= C, so avoid unnecessary triple nesting on huge inputs.",
        "Q: How many times does the print execute in 'for i in range(4): for j in range(i): print(j)'? Ans: 0+1+2+3 = 6 times.")

    add(3, "Loops & Pattern Programs", "Loop Control: break, continue & pass",
        "'break' terminates the innermost loop immediately; 'continue' skips the rest of the current iteration and jumps to the next step; 'pass' is a no-op placeholder preserving valid syntax.",
        "break -> exit loop | continue -> next iteration | pass -> do nothing",
        "'break' leaves the book early once you find the topic; 'continue' flips past an irrelevant page; 'pass' is a blank bookmark.",
        "nums = [4, -1, 7, 0, 9]\nfor x in nums:\n    if x < 0: continue\n    if x == 0: break\n    print('Kept:', x)",
        "Kept: 4\nKept: 7",
        "'break' only exits the INNERMOST enclosing loop. Optional 'loop: ... else:' runs only if the loop finished without hitting break.",
        "Interview Q: Difference between 'continue' and 'pass'? Ans: continue skips remaining loop body for this turn; pass literally does nothing.")

    add(3, "Loops & Pattern Programs", "Pattern Programs Using Nested Loops",
        "Pattern problems train loop bounds control by connecting row index i with number of leading spaces and characters printed per line.",
        "Right Triangle: row i prints i stars   |   Pyramid: spaces=(n-i), stars=(2*i-1)",
        "Printing patterns is like laying bricks row by row with an exact blueprint for gaps and bricks.",
        "n = 4\nfor i in range(1, n + 1):\n    print(' ' * (n - i) + '*' * (2 * i - 1))",
        "   *\n  ***\n *****\n*******",
        "Off-by-one errors happen easily when loop ranges mix 0-based and 1-based row counts—always test n=3 by hand.",
        "Practice: Modify the loop to print an inverted number pyramid starting from row n down to 1.")

    # Chapter 4 (Pages 16-20)
    add(4, "Strings & Text Processing", "Strings Basics & Immutability",
        "Python strings (str) are ordered, immutable sequences of Unicode characters supporting ASCII, Telugu, Hindi, and symbols natively. Once created, characters inside a string cannot be modified in place.",
        "s = 'OpenPath'  |  len(s) == 8  |  Unicode ready ('తెలుగు', 'हिन्दी')",
        "A printed book page: you can photocopy a corrected version into a new string, never erase ink inside the existing object.",
        "greeting = 'Namaste'\nlang_note = 'తెలుగు'\nnew_msg = greeting + ' · ' + lang_note\nprint(new_msg, '| length:', len(new_msg))",
        "Namaste · తెలుగు | length: 16",
        "Doing s[0] = 'X' raises TypeError: 'str' object does not support item assignment. Always build a new string.",
        "Interview Q: Why does Python make strings immutable? Ans: Safety as dictionary keys (hashability) and string interning optimization.")

    add(4, "Strings & Text Processing", "Essential String Methods",
        "Built-in methods transform text cleanly without mutating the original string: strip() trims whitespace, lower()/upper() normalize case, split() tokenizes into lists, and join() merges lists.",
        "s.strip().lower().split(',')   |   '-'.join(['a', 'b', 'c']) -> 'a-b-c'",
        "Like cleaning and chopping raw ingredients before placing them into labeled bowls.",
        "raw = '  Python, Java, SQL  '\ntopics = [t.strip().upper() for t in raw.split(',')]\nprint(' | '.join(topics))",
        "PYTHON | JAVA | SQL",
        "Always check 'sub in text' for fast membership checks and use str.replace(old, new) knowing it returns a new string.",
        "Practice: Given '  open path learning  ', produce 'Open_Path_Learning' using split, title, and join.")

    add(4, "Strings & Text Processing", "String Indexing (Positive & Negative)",
        "Every character has a 0-based forward index (0 .. len-1) and a negative backward index (-1 is last character, -len is first character).",
        "s = 'PYTHON' -> s[0]='P', s[5]='N', s[-1]='N', s[-6]='P'",
        "Numbering seats from the front door (0, 1, 2) OR counting from the back row (-1, -2).",
        "word = 'OPENPATH'\nprint('First:', word[0], 'Last:', word[-1], 'Second last:', word[-2])",
        "First: O Last: H Second last: T",
        "Accessing index >= len(word) raises IndexError: string index out of range.",
        "Q: In s = 'DATA', what is s[-len(s)]? Ans: 'D' (index -4 equals index 0).")

    add(4, "Strings & Text Processing", "String Slicing Techniques",
        "Slicing extracts substrings using s[start : stop : step]. start is inclusive, stop is exclusive, and omitting indices defaults to beginning or end cleanly without IndexError.",
        "s[:4] first 4 | s[-3:] last 3 | s[::-1] reversed string",
        "Using two bookmarks to highlight a contiguous passage—or reading backwards with step -1.",
        "code = 'OPENPATH-2026'\nprint('Brand:', code[:8], '| Year:', code[-4:], '| Rev:', code[::-1][:4])",
        "Brand: OPENPATH | Year: 2026 | Rev: 6202",
        "Slicing NEVER raises IndexError even if stop exceeds string length ('abc'[:50] == 'abc').",
        "Practice: Extract every second character from 'ABCDEFG' using slicing ('ACEG').")

    add(4, "Strings & Text Processing", "String Programming Problems (Palindrome & Frequency)",
        "Combining slicing, dictionaries, and normalization solves common interview questions such as palindrome verification, anagram checking, and character frequency counting.",
        "Palindrome: clean == clean[::-1]   |   Anagram: sorted(a) == sorted(b)",
        "Checking whether 'malayalam' reads identically from left-to-right and right-to-left.",
        "text = 'Never odd or even'\nclean = ''.join(ch.lower() for ch in text if ch.isalnum())\nfreq = {}\nfor ch in clean: freq[ch] = freq.get(ch, 0) + 1\nprint('Palindrome:', clean == clean[::-1], '| Unique chars:', len(freq))",
        "Palindrome: True | Unique chars: 7",
        "Always strip spaces and normalize case before checking sentence palindromes.",
        "Exercise: Write a function returning the first non-repeating character in a string in O(n) time.")

    # Chapter 5 (Pages 21-25)
    add(5, "Collections: Lists, Tuples, Sets, Dicts", "Lists (Mutable Dynamic Arrays)",
        "A list is an ordered, mutable sequence storing elements of any type. Common operations include append(), insert(), pop(), remove(), sort(), and slicing.",
        "nums = [10, 20, 30]  |  append O(1) amortized  |  insert(0, x) O(n)",
        "An expandable spiral binder where you can insert, replace, or remove sheets anytime.",
        "tasks = ['Read PDF', 'Watch Video']\ntasks.append('Practice Code')\ntasks[1] = 'Watch Lecture 2'\nprint(tasks, '| Popped:', tasks.pop())",
        "['Read PDF', 'Watch Lecture 2', 'Practice Code'] | Popped: Practice Code",
        "b = a copies the REFERENCE, not the items! Use a.copy() or a[:] to clone a list independently.",
        "Interview Q: Difference between list.sort() and sorted(list)? Ans: sort() mutates in place and returns None; sorted() returns a new list.",
        diagram={"type": "flow", "caption": "List Indexing & Mutability", "nodes": ["idx 0: 'Read'", "idx 1: 'Watch'", "idx 2: 'Code'"]})

    add(5, "Collections: Tuples, Sets, Dicts", "Tuples (Immutable Sequences & Unpacking)",
        "Tuples are ordered like lists but immutable, defined with parentheses (). Because tuples cannot change, they are slightly faster, memory-efficient, and safe as dictionary keys when elements are immutable.",
        "coords = (17.38, 78.48)  |  lat, lon = coords (unpacking)",
        "A sealed flight ticket—fixed departure details that can be handed around without accidental edits.",
        "point = (10, 25)\nx, y = point\nsingle = (42,)  # trailing comma required for 1-item tuple!\nprint('x:', x, 'y:', y, 'type(single):', type(single))",
        "x: 10 y: 25 type(single): <class 'tuple'>",
        "(42) without a trailing comma is just the int 42, NOT a tuple! Always write (42,).",
        "Q: Can a tuple contain a mutable list inside it? Ans: Yes—the tuple reference stays fixed, though the inner list's elements can still change.")

    add(5, "Collections: Tuples, Sets, Dicts", "Sets (Unique Unordered Elements & Algebra)",
        "A set stores unique hashable items in O(1) average lookup time using a hash table. Sets automatically remove duplicates and support union (|), intersection (&), and difference (-).",
        "unique = set([1, 2, 2, 3]) -> {1, 2, 3}   |   A & B intersection",
        "A guest badge list: entering the same person twice still leaves one badge on the list.",
        "a = {'Java', 'Python', 'SQL'}\nb = {'Python', 'Spring', 'SQL'}\nprint('Common:', sorted(a & b))\nprint('Only A:', sorted(a - b))",
        "Common: ['Python', 'SQL']\nOnly A: ['Java']",
        "Empty curly braces {} create an empty DICTIONARY, NOT an empty set! Always use set() for an empty set.",
        "Practice: Given [4, 7, 4, 9, 7, 1], print the count of distinct values using set().")

    add(5, "Collections: Tuples, Sets, Dicts", "Dictionaries (Hash Map Key-Value Pairs)",
        "A dict maps unique immutable keys to values with average O(1) lookup, insertion, and deletion (preserving insertion order since Python 3.7). Prefer .get(key, default) to prevent KeyError.",
        "student = {'name': 'Kiran', 'course': 'Python'}  |  student.get('gpa', 0)",
        "A language dictionary: looking up a headword jumps straight to its definition instead of scanning page 1..500.",
        "progress = {'Ch1': 100, 'Ch2': 80}\nprogress['Ch3'] = 40\nfor ch, pct in progress.items():\n    print(f'{ch} -> {pct}%')\nprint('Ch4:', progress.get('Ch4', 'Not started'))",
        "Ch1 -> 100%\nCh2 -> 80%\nCh3 -> 40%\nCh4: Not started",
        "Lists and sets cannot be dictionary keys because they are unhashable (mutable). Use strings, ints, or tuples.",
        "Interview Q: How do you merge two dicts cleanly in Python 3.9+? Ans: merged = d1 | d2.")

    add(5, "Collections: Tuples, Sets, Dicts", "Choosing the Right Collection & Performance",
        "Selecting the optimal built-in container shapes code clarity and speed: use List when order and indexing matter, Tuple for fixed records, Set for membership/deduplication, and Dict for key lookups.",
        "Membership 'x in container': List/Tuple O(n) | Set/Dict key O(1) avg",
        "Like choosing between a queue ticket, sealed ID card, attendance checklist, or phonebook.",
        "import timeit\nitems_list = list(range(10000))\nitems_set = set(items_list)\nprint('Last in set:', 9999 in items_set, '| Count unique:', len({1, 1, 2}))",
        "Last in set: True | Count unique: 2",
        "Avoid searching huge lists repeatedly inside loops ('if id in big_list'); convert to a set once first.",
        "Exercise: Convert a list of (topic, minutes) pairs into a dict summing total minutes per topic.")

    # Chapter 6 (Pages 26-30)
    add(6, "Functions, Recursion & Lambdas", "Defining & Calling Functions",
        "Functions bundle reusable logic under a name using def. They accept inputs (parameters), perform work, and return results—eliminating copy-pasted code across programs.",
        "def func_name(param1, param2=default): ... return result",
        "Like a named coffee machine button: press 'espresso(size)' instead of manually grinding beans every time.",
        "def study_eta(pages, mins_per_page=3):\n    '''Estimate reading time cleanly.'''\n    return pages * mins_per_page\n\nprint('15 pages:', study_eta(15), 'mins | Slow pace:', study_eta(15, 5), 'mins')",
        "15 pages: 45 mins | Slow pace: 75 mins",
        "Never use mutable objects like [] as default argument values ('def f(items=[])')—they persist across calls! Use None instead.",
        "Practice: Write is_prime(n) returning True if integer n > 1 has no divisors other than 1 and itself.",
        diagram={"type": "flow", "caption": "Function Flow", "nodes": ["Inputs (Args)", "Function Body", "return Output"]})

    add(6, "Functions, Recursion & Lambdas", "Arguments: Positional, Keyword, *args & **kwargs",
        "Arguments can pass by position or parameter name (keyword). *args collects extra positional values into a tuple, while **kwargs collects extra keyword pairs into a dictionary.",
        "def log(title, *tags, **meta): -> tags is tuple, meta is dict",
        "Packing a fixed laptop compartment first, then putting extra cables in *args and labeled adapters in **kwargs.",
        "def build_badge(name, *skills, **info):\n    print(name, '| Skills:', skills, '| Meta:', info)\n\nbuild_badge('Teja', 'Python', 'SQL', year=3, city='Hyderabad')",
        "Teja | Skills: ('Python', 'SQL') | Meta: {'year': 3, 'city': 'Hyderabad'}",
        "Order in definition must follow: standard positional/default -> *args -> keyword-only -> **kwargs.",
        "Interview Q: What does '**dict_var' do in a function call? Ans: Unpacks dictionary entries into keyword arguments.")

    add(6, "Functions, Recursion & Lambdas", "Return Values & Variable Scope (LEGB Rule)",
        "Functions return None automatically if no return statement runs, and can return multiple values packed as a tuple. Python resolves names via LEGB: Local -> Enclosing -> Global -> Built-in.",
        "Scope Order: Local (function) -> Enclosing -> Global (module) -> Built-in",
        "Searching your own desk drawer first (Local) before checking the shared shelf (Global).",
        "mode = 'Global'\ndef stats(nums):\n    mode = 'Local'\n    return min(nums), max(nums), sum(nums)\n\nlo, hi, tot = stats([4, 9, 2])\nprint('Stats:', lo, hi, tot, '| Outer mode:', mode)",
        "Stats: 2 9 15 | Outer mode: Global",
        "Reassigning a global variable inside a function creates a separate local variable unless 'global var' is declared (generally avoid mutating globals).",
        "Q: What happens if you try to read and reassign a global count inside a function without 'global'? Ans: UnboundLocalError.")

    add(6, "Functions, Recursion & Lambdas", "Recursion & Call Stack Tracing",
        "Recursion occurs when a function calls itself on a smaller subproblem until reaching a stopping base case. Each call pushes a frame onto the memory call stack.",
        "Base Case (stops recursion) + Recursive Step (shrinks problem toward base case)",
        "Opening nested Russian dolls until you reach the tiniest solid doll inside, then closing them back up.",
        "def factorial(n):\n    if n <= 1:\n        return 1\n    return n * factorial(n - 1)\n\nprint('5! =', factorial(5))",
        "5! = 120",
        "Missing or unreachable base cases trigger RecursionError (default depth limit ~1000 frames).",
        "Practice: Trace factorial(4) showing stack push & unwind return values.",
        diagram={"type": "layers", "caption": "Call Stack Unwind for fact(3)", "nodes": ["fact(3) waits -> 3 * fact(2) = 6", "fact(2) waits -> 2 * fact(1) = 2", "fact(1) base case returns 1"]})

    add(6, "Functions, Recursion & Lambdas", "Lambda Expressions, map() & filter()",
        "A lambda is a small anonymous single-expression function written inline as 'lambda args: expr'. It pairs concisely with sorted(..., key=...), map(), and filter().",
        "sorted(records, key=lambda r: r['score'], reverse=True)",
        "A tiny sticky-note calculation written for a single sorting step without naming a full helper function.",
        "learners = [('Asha', 88), ('Ravi', 95), ('Kiran', 79)]\nranked = sorted(learners, key=lambda item: item[1], reverse=True)\npassed = list(filter(lambda item: item[1] >= 80, ranked))\nprint('Ranked:', ranked)\nprint('Passed:', passed)",
        "Ranked: [('Ravi', 95), ('Asha', 88), ('Kiran', 79)]\nPassed: [('Ravi', 95), ('Asha', 88)]",
        "Use 'def' instead of complex multi-step lambdas; PEP 8 recommends readable named functions over assigning lambdas to variables.",
        "Interview Q: Why does 'lambda' accept only expressions and not statements like if-block loops? Ans: Designed strictly for inline single-value callbacks.")

    # Chapter 7 (Pages 31-35)
    add(7, "Object-Oriented Programming", "Classes & Objects Fundamentals",
        "A class is a user-defined blueprint combining data attributes and behavior methods; an object is a concrete instance built from that blueprint in memory.",
        "class Resource: ...   |   r1 = Resource()",
        "A house architectural floorplan (Class) versus actual physical houses built on plots (Objects).",
        "class Note:\n    kind = 'PDF'  # class attribute\n\nmy_note = Note()\nmy_note.title = 'Python Unit 7'\nprint(my_note.kind, '->', my_note.title)",
        "PDF -> Python Unit 7",
        "Avoid mutating mutable class attributes (like shared lists) across all instances unless truly intentional.",
        "Q: How does Python distinguish a class attribute from an instance attribute? Ans: Lookup checks instance.__dict__ first, then Class.__dict__.")

    add(7, "Object-Oriented Programming", "Constructors (__init__) & self Reference",
        "The __init__ initializer method runs automatically whenever a new object is instantiated, initializing per-object attributes cleanly via 'self', which refers to the current instance.",
        "def __init__(self, title, pages): self.title = title",
        "When assembling a new bike in a factory, __init__ paints its color and serial number immediately at birth.",
        "class CourseModule:\n    def __init__(self, title, pages):\n        self.title = title\n        self.pages = pages\n    def summary(self):\n        return f'{self.title} ({self.pages} pp)'\n\nm = CourseModule('Python OOP', 50)\nprint(m.summary())",
        "Python OOP (50 pp)",
        "Forgetting 'self' as the first parameter of an instance method raises TypeError at runtime when invoked.",
        "Practice: Add a method is_long() returning True if self.pages >= 30.")

    add(7, "Object-Oriented Programming", "Inheritance & super()",
        "Inheritance allows a child (subclass) to reuse and extend attributes and methods from a parent (superclass), avoiding duplicated logic. super() invokes parent initialization safely.",
        "class VideoResource(Resource): super().__init__(title)",
        "A Smartphone inherits basic Call/Text capability from Phone while adding Camera and Apps on top.",
        "class Resource:\n    def __init__(self, title): self.title = title\nclass Video(Resource):\n    def __init__(self, title, mins):\n        super().__init__(title)\n        self.mins = mins\n\nv = Video('CS50P Loops', 45)\nprint(v.title, v.mins, 'mins')",
        "CS50P Loops 45 mins",
        "Use inheritance for genuine 'is-a' relationships; prefer composition ('has-a') when combining unrelated components.",
        "Q: How does isinstance(v, Resource) evaluate above? Ans: True, because Video is a subclass of Resource.",
        diagram={"type": "layers", "caption": "Single Inheritance", "nodes": ["Parent: Resource(title)", "Child: Video(title, mins) via super()"]})

    add(7, "Object-Oriented Programming", "Polymorphism & Method Overriding",
        "Polymorphism allows different classes to share the same method interface while executing type-specific behavior (duck typing & method overriding).",
        "Same method call .open() works uniformly across PdfNote & VideoLecture",
        "Pressing 'Play' works cleanly whether the item inside the player is a video file or audio track.",
        "class PdfNote:\n    def open_label(self): return 'Render pages in PDF.js'\nclass VideoItem:\n    def open_label(self): return 'Play embedded YouTube player'\n\nfor res in [PdfNote(), VideoItem()]:\n    print(res.open_label())",
        "Render pages in PDF.js\nPlay embedded YouTube player",
        "Python supports method overriding naturally; unlike Java, traditional parameter-count overloading is handled via default values or *args.",
        "Interview Q: What is duck typing in Python? Ans: Focusing on whether an object implements required methods rather than its exact class name.")

    add(7, "Object-Oriented Programming", "Encapsulation & @property Controls",
        "Encapsulation bundles internal state and protects invariants via controlled accessors. Prefix '_attr' signals internal/protected use; '__attr' triggers name mangling; @property adds validated getters/setters.",
        "@property + @attr.setter validate values seamlessly without breaking dot access",
        "A thermostat knob restricts room temp between 16C and 30C instead of exposing bare electrical wiring.",
        "class StudyGoal:\n    def __init__(self, mins):\n        self._mins = 0\n        self.mins = mins\n    @property\n    def mins(self): return self._mins\n    @mins.setter\n    def mins(self, v):\n        if v <= 0: raise ValueError('Positive mins required')\n        self._mins = v\n\ng = StudyGoal(60)\nprint('Target:', g.mins, 'min')",
        "Target: 60 min",
        "Python relies on convention ('we are consenting adults'); '__x' is mangled to '_Class__x' to avoid subclass name clashes, not hard encryption.",
        "Practice: Wrap StudyGoal(-5) in try/except ValueError and verify validation catches it.")

    # Chapter 8 (Pages 36-40)
    add(8, "Errors, Files, Modules & Environments", "Exception Handling (try, except, else, finally)",
        "Exceptions represent runtime errors (ZeroDivisionError, FileNotFoundError, ValueError). Wrap risky operations in try/except to recover gracefully, while finally always executes cleanup.",
        "try: ... except ValueError as e: ... else: no_error() finally: cleanup()",
        "Wearing a safety harness when climbing—if a slip occurs, catch the fall safely and clean up gear afterwards.",
        "def safe_divide(a, b):\n    try:\n        res = a / b\n    except ZeroDivisionError:\n        return 'Cannot divide by zero'\n    else:\n        return f'{res:.2f}'\n\nprint(safe_divide(10, 4), '|', safe_divide(10, 0))",
        "2.50 | Cannot divide by zero",
        "NEVER write bare 'except:' silently swallowing all errors—catch specific exception types so real bugs aren't hidden.",
        "Interview Q: When does the 'else' block in try-except run? Ans: Only when the 'try' block finishes with ZERO exceptions.")

    add(8, "Errors, Files, Modules & Environments", "File Handling & Context Managers (with open)",
        "File I/O reads and persists data using open(path, mode, encoding='utf-8'). Using 'with open(...) as f:' guarantees the file descriptor closes automatically even if an exception happens.",
        "with open('notes.txt', 'r', encoding='utf-8') as f: text = f.read()",
        "Opening a library book inside a reading room that automatically logs it back onto the shelf when you leave.",
        "import io\nbuf = io.StringIO()\nbuf.write('Line 1: Python File I/O\\nLine 2: Context Managers')\nbuf.seek(0)\nfor i, line in enumerate(buf, 1):\n    print(f'{i}: {line.strip()}')",
        "1: Line 1: Python File I/O\n2: Line 2: Context Managers",
        "Mode 'w' OVERWRITES existing file contents immediately! Use 'a' to append safely without losing earlier lines.",
        "Practice: Write a snippet saving a list of study tasks into 'tasks.txt', then reading them back stripped.")

    add(8, "Errors, Files, Modules & Environments", "Modules & Standard Library Imports",
        "Any .py file is a module whose functions, classes, and constants can be imported elsewhere. The guard if __name__ == '__main__': ensures demo/test code runs only when executed directly.",
        "import math   |   from datetime import date   |   if __name__ == '__main__':",
        "Importing specialized tools from labeled toolboxes instead of rebuilding sqrt() or date parsing by hand.",
        "import math, statistics\nmarks = [78, 85, 92, 88]\nprint('Sqrt(144):', math.isqrt(144), '| Mean:', statistics.mean(marks))",
        "Sqrt(144): 12 | Mean: 85.75",
        "Avoid 'from module import *'—it pollutes namespaces and hides where functions came from.",
        "Q: What is __name__ set to inside a module imported by another script? Ans: The module's filename, NOT '__main__'.")

    add(8, "Errors, Files, Modules & Environments", "Packages & Project Organization",
        "A package is a folder of related Python modules containing an __init__.py marker (classic packages) that organizes larger applications into clean logical layers (api, models, utils).",
        "openpath_tools/__init__.py, pdf_builder.py, validators.py -> import openpath_tools.validators",
        "Filing chapters inside labeled ring binders instead of tossing 50 loose sheets on a desk.",
        "# Simulated package structure check\npackage_layout = ['course/__init__.py', 'course/notes.py', 'course/quizzes.py']\nprint('Package files:', ' -> '.join(package_layout))",
        "Package files: course/__init__.py -> course/notes.py -> course/quizzes.py",
        "Watch out for circular imports (module A imports B while B imports A at top level)—move shared types into a lower module.",
        "Exercise: Sketch a 3-module package folder structure for a quiz generator.")

    add(8, "Errors, Files, Modules & Environments", "Virtual Environments (venv) & pip Dependencies",
        "python3 -m venv .venv creates an isolated Python environment per project so packages installed via pip never clash with other projects or OS system tools.",
        "python3 -m venv .venv && source .venv/bin/activate && pip install reportlab",
        "Giving each chemistry experiment its own clean beaker set instead of reusing dirty glassware.",
        "cmds = ['python3 -m venv .venv', 'source .venv/bin/activate', 'pip freeze > requirements.txt']\nprint('Workflow:', ' ; '.join(cmds))",
        "Workflow: python3 -m venv .venv ; source .venv/bin/activate ; pip freeze > requirements.txt",
        "Never commit the huge .venv/ folder into Git! Track only requirements.txt.",
        "Interview Q: Why does requirements.txt pin exact versions like reportlab==4.4.10? Ans: Guarantees reproducible installs across teammates and cloud servers.")

    # Chapter 9 (Pages 41-45)
    add(9, "Modern Python Idioms & Libraries", "List, Set & Dict Comprehensions",
        "Comprehensions build new lists, sets, or dicts in one readable expression combining transformation and optional filtering.",
        "[expr for item in iterable if condition]",
        "A assembly-line filter: take raw numbers, keep positives, and square each in one clean pass.",
        "scores = [45, 78, 92, 33, 84]\npassed_labels = [f'Pass:{s}' for s in scores if s >= 50]\nsquare_map = {n: n * n for n in range(1, 5)}\nprint(passed_labels)\nprint(square_map)",
        "['Pass:78', 'Pass:92', 'Pass:84']\n{1: 1, 2: 4, 3: 9, 4: 16}",
        "Avoid cramming 3 nested loops into a single comprehension—when readability drops, use a clear multi-line for loop.",
        "Practice: Build a dict counting word lengths from ['java', 'python', 'sql'] using dict comprehension.")

    add(9, "Modern Python Idioms & Libraries", "Iterators & The Iterator Protocol",
        "An iterable implements __iter__() returning an iterator; an iterator implements __next__() returning items one by one until raising StopIteration. enumerate() and zip() consume iterators lazily.",
        "it = iter(items); next(it)   |   for a, b in zip(names, scores):",
        "A ticket dispenser pulling one number at a time instead of printing all million tickets onto the floor.",
        "subjects = ['Python', 'Java', 'DBMS']\npages = [50, 50, 50]\nfor sub, pg in zip(subjects, pages):\n    print(f'{sub}: {pg} pp')",
        "Python: 50 pp\nJava: 50 pp\nDBMS: 50 pp",
        "Once exhausted, an iterator cannot be rewound—create a new iterator or loop over the original iterable again.",
        "Q: What happens if a list reaches its end inside next(it)? Ans: Python raises StopIteration cleanly (handled automatically by 'for').")

    add(9, "Modern Python Idioms & Libraries", "Generators & yield (Memory-Efficient Streams)",
        "A generator function uses 'yield' instead of 'return', pausing execution state between requests and producing items lazily one at a time—using O(1) memory even for millions of items.",
        "def page_stream(n): for i in range(1, n+1): yield i",
        "Reading a 1000-page PDF one page at a time rather than printing every frame into RAM upfront.",
        "def fibonacci_gen(limit):\n    a, b = 0, 1\n    for _ in range(limit):\n        yield a\n        a, b = b, a + b\n\nprint('First 7 Fib:', list(fibonacci_gen(7)))",
        "First 7 Fib: [0, 1, 1, 2, 3, 5, 8]",
        "Generator expressions use () instead of []: sum(x * x for x in range(10000)) computes without creating a temporary list.",
        "Interview Q: When choose a generator over returning a list? Ans: Huge files, streams, or pipelines where items are processed sequentially once.")

    add(9, "Modern Python Idioms & Libraries", "Decorators (@wrapper Pattern)",
        "A decorator is a higher-order function wrapping another function to add cross-cutting behavior—such as logging, timing, or auth checks—before/after execution cleanly using @ syntax.",
        "@decorator -> fn = decorator(fn)   |   Always use @functools.wraps(fn)",
        "Wrapping a gift box with protective bubble wrap without modifying the item inside.",
        "import functools\ndef trace(fn):\n    @functools.wraps(fn)\n    def inner(*args, **kw):\n        print('Calling:', fn.__name__)\n        return fn(*args, **kw)\n    return inner\n\n@trace\ndef greet(user): return f'Hello, {user}!'\nprint(greet('Teja'))",
        "Calling: greet\nHello, Teja!",
        "Without @functools.wraps(fn), the decorated function loses its original __name__ and docstring.",
        "Practice: Write a decorator verifying a positive numeric argument before calling the wrapped function.")

    add(9, "Modern Python Idioms & Libraries", "Common Standard & Ecosystem Libraries",
        "Python ships with json, pathlib, datetime, collections (Counter, defaultdict), and urllib. Popular ecosystem tools include requests (HTTP), pytest (testing), and reportlab (PDFs).",
        "from pathlib import Path | from collections import Counter | import json",
        "Knowing the hardware store aisles so you pick a ready-made precision tool instead of forging nails from scratch.",
        "from collections import Counter\nimport json\ntags = ['python', 'api', 'python', 'sql', 'python']\ncounts = dict(Counter(tags))\nprint(json.dumps(counts))",
        "{\"python\": 3, \"api\": 1, \"sql\": 1}",
        "Prefer pathlib.Path over raw string concatenation for cross-platform file paths ('Path(\"uploads\") / \"file.pdf\"').",
        "Exercise: Use Counter to identify the top 2 most common words in a paragraph.")

    # Chapter 10 (Pages 46-50)
    add(10, "Project, Interview Prep & Revision", "Practical Mini-Project: Student Study Tracker",
        "Combining dicts, lists, functions, JSON formatting, and exception safety builds a real CLI Study Tracker computing subject totals and mastery flags.",
        "Functions + Dict Records + Input Validation -> Maintainable Mini-App",
        "Connecting LEGO bricks built in Chapters 1-9 into a usable desktop tracker.",
        "def summarize_sessions(sessions):\n    totals = {}\n    for s in sessions:\n        subj = s['subject']\n        totals[subj] = totals.get(subj, 0) + s['mins']\n    return totals\n\nlog = [{'subject': 'Python', 'mins': 45}, {'subject': 'Python', 'mins': 30}, {'subject': 'SQL', 'mins': 40}]\nprint(summarize_sessions(log))",
        "{'Python': 75, 'SQL': 40}",
        "Validate negative durations with ValueError before adding records so charts and totals stay truthful.",
        "Project Extension: Persist sessions to 'study_log.json' using json.dump inside 'with open(...)'.")

    add(10, "Project, Interview Prep & Revision", "Important Classic Python Programs",
        "Core college & technical assessment problems test string manipulation, two-sum hashing, duplicate filtering while preserving order, and prime generation.",
        "Two-Sum with dict: O(n) time instead of O(n^2) nested loops",
        "Keeping a seen-numbers notebook so each element checks instantly whether its partner already arrived.",
        "def two_sum(nums, target):\n    seen = {}\n    for i, val in enumerate(nums):\n        need = target - val\n        if need in seen:\n            return (seen[need], i)\n        seen[val] = i\n    return None\n\nprint('Pair indices for 9:', two_sum([2, 11, 7, 15], 9))",
        "Pair indices for 9: (0, 2)",
        "Never use nested loops for Two-Sum on large inputs when a dictionary lookup solves it in a single pass.",
        "Practice: Write a function deduplicating [3, 1, 3, 2, 1] while preserving first-seen order ([3, 1, 2]).")

    add(10, "Project, Interview Prep & Revision", "Top Python Interview Questions & Answers",
        "Evaluators often ask about mutability, shallow vs deep copy, GIL, list vs tuple, 'is' vs '==', and memory management.",
        "'==' compares VALUE equality   |   'is' checks IDENTITY (same object in memory)",
        "Two identical printed receipts have the same value (==), yet remain two separate paper slips (is -> False).",
        "a = [1, 2, 3]\nb = [1, 2, 3]\nc = a\nprint('a == b:', a == b, '| a is b:', a is b, '| a is c:', a is c)",
        "a == b: True | a is b: False | a is c: True",
        "Always write 'if x is None:' instead of 'if x == None:' (PEP 8).",
        "Q: Difference between shallow copy and deepcopy? Ans: copy() shares nested child lists; copy.deepcopy() clones nested structures recursively.")

    add(10, "Project, Interview Prep & Revision", "Structured Practice Exercises (Beginner to Advanced)",
        "Test mastery across core topics with incremental self-check challenges before advancing to DSA or Backend courses.",
        "Target: Solve 5/5 cleanly without copying solutions first",
        "Practicing scales on paper and keyboard builds lasting fluency far faster than passive reading.",
        "# Quick verification harness for practice functions\ndef clamp(val, lo, hi): return max(lo, min(hi, val))\nassert clamp(-5, 0, 100) == 0\nassert clamp(150, 0, 100) == 100\nprint('Practice assertions passed!')",
        "Practice assertions passed!",
        "1) Count vowels ignoring case. 2) Merge two sorted lists. 3) Parse CSV grades. 4) Write @retry decorator. 5) Stream large log with generator.",
        "Challenge: Implement a word-frequency CLI tool handling FileNotFoundError gracefully.")

    add(10, "Project, Interview Prep & Revision", "Complete Python Course Revision Cheat Sheet",
        "Full roadmap summary across Syntax, Data Structures, Functions, OOP, Exceptions, Files, Comprehensions, Generators, and Decorators.",
        "List [] | Tuple () | Set set() | Dict {} | def / lambda | class / super() | with open()",
        "A pocket map you can revise in 5 minutes before any lab test or hackathon demo.",
        "cheat = {\n    'Types': 'int float str bool None',\n    'Collections': 'list tuple set dict',\n    'Flow': 'if/elif/else for/while break/continue',\n    'Modern': 'comprehension generator decorator venv'\n}\nfor k, v in cheat.items(): print(f'{k:12s} -> {v}')",
        "Types        -> int float str bool None\nCollections  -> list tuple set dict\nFlow         -> if/elif/else for/while break/continue\nModern       -> comprehension generator decorator venv",
        "Next recommended steps in OpenPath: Java Programming OR Data Structures & Algorithms using your strong Python foundation.",
        "Final Check: Can you explain mutability, LEGB scope, __init__, and try/except/finally without notes?",
        diagram={"type": "flow", "caption": "Complete Python Mastery Path", "nodes": ["Syntax & Flow", "Collections", "Functions & OOP", "Files & Idioms", "Projects"]})

    assert len(p) == 50, f"Expected 50 pages, got {len(p)}"
    return p
