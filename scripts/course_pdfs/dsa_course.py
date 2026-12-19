"""50 unique handwritten-style classroom notebook pages for Data Structures & Algorithms."""


def get_pages():
    p = []

    def add(ch, ch_title, title, concept, formula, analogy, code, output, important, practice, diagram=None, example_title="Algorithm Trace"):
        p.append({
            "chapter": ch, "chapter_title": ch_title, "title": title,
            "concept": concept, "formula": formula, "analogy": analogy,
            "diagram": diagram, "example_title": example_title,
            "code": code, "output": output, "important": important, "practice": practice,
        })

    # Ch 1: Complexity & Foundations (1-5)
    add(1, "Algorithm Analysis & Foundations", "Asymptotic Notations: Big-O, Omega & Theta",
        "Asymptotic analysis measures how runtime grows relative to input size n, ignoring machine speed and constants. Big-O gives the upper bound (worst case), Omega the lower bound, and Theta the tight bound.",
        "f(n) = O(g(n)) iff f(n) <= c * g(n) for n >= n0",
        "Estimating road trip duration by distance rather than exact shoe brand—scale beats tiny constant tweaks.",
        "def find_max(arr):\n    best = arr[0]\n    for x in arr:  # runs n times -> Theta(n)\n        if x > best: best = x\n    return best\nprint(find_max([12, 47, 19, 8]))",
        "47",
        "Always check BOTH time complexity AND auxiliary space complexity during interviews!",
        "Order growth slowest to fastest: O(1) < O(log n) < O(n) < O(n log n) < O(n^2) < O(2^n).",
        diagram={"type": "flow", "caption": "Growth Hierarchy", "nodes": ["O(1)", "O(log n)", "O(n)", "O(n log n)", "O(n^2)"]})

    add(1, "Algorithm Analysis & Foundations", "Time Complexity Patterns & Loop Tracing",
        "Single loops adding +1 run O(n). Nested dependent or rectangular loops multiply iterations O(n^2). Loops multiplying/dividing by 2 each step run in O(log n) logarithmic steps.",
        "i *= 2 until n -> log2(n) steps   |   Nested 1..i -> n(n+1)/2 = O(n^2)",
        "Folding a paper sheet repeatedly in half reaches thickness thresholds in log2(n) steps.",
        "steps = 0\ni = 1\nwhile i < 64:\n    i *= 2\n    steps += 1\nprint('Doublings for 64:', steps)",
        "Doublings for 64: 6",
        "Sequential independent loops ADD complexities: O(n) + O(n) = O(2n) = O(n), NOT O(n^2).",
        "Practice: Determine complexity of 'for i in range(n): j=1; while j<n: j*=2' -> O(n log n).")

    add(1, "Algorithm Analysis & Foundations", "Space Complexity & Recursion Stack Space",
        "Auxiliary space counts extra heap arrays/maps PLUS call-stack frames allocated beyond the input itself. Even an in-place recursive algorithm uses O(recursion_depth) stack memory.",
        "Total Space = Input Space + Auxiliary Space (Heap + Call Stack)",
        "Even when sorting cards without an extra table, piling sticky reminders takes stack height.",
        "def sum_n(n):\n    if n == 0: return 0\n    return n + sum_n(n - 1)  # O(n) stack depth!\nprint('Sum 1..5:', sum_n(5))",
        "Sum 1..5: 15",
        "Iterative sum uses O(1) space while naive recursion above uses O(n) stack space.",
        "Q: Auxiliary space of Merge Sort on an array? Ans: O(n) temporary merge array + O(log n) stack.")

    add(1, "Algorithm Analysis & Foundations", "Number Theory Essentials (GCD, Primes, Modulo)",
        "Euclid's algorithm finds GCD(a, b) in O(log(min(a,b))). Checking primality only tests divisors up to sqrt(n), while Sieve of Eratosthenes marks all primes <= N in O(N log log N).",
        "gcd(a, b) = gcd(b, a % b)   |   lcm(a, b) = (a // gcd(a, b)) * b",
        "Repeatedly cutting off equal squares from a rectangle until the largest tile dividing both edges remains.",
        "def gcd(a, b):\n    while b:\n        a, b = b, a % b\n    return a\nprint('GCD(48, 18):', gcd(48, 18))",
        "GCD(48, 18): 6",
        "Divide BEFORE multiplying '(a // gcd) * b' to prevent integer overflow in Java/C++.",
        "Practice: Write is_prime(n) looping while d * d <= n.")

    add(1, "Algorithm Analysis & Foundations", "Bit Manipulation Basics (XOR, Masks, Parity)",
        "Bitwise AND (&), OR (|), XOR (^), and shifts (<<, >>) operate on binary bits in O(1). Key identity: x ^ x = 0 and x ^ 0 = x—isolating single unpaired numbers in O(1) space.",
        "Odd check: (n & 1) == 1   |   Clear lowest set bit: n & (n - 1)",
        "Every duplicate number flips a light switch twice (back OFF); the single unpaired number leaves the switch ON.",
        "nums = [4, 1, 2, 1, 2]\nans = 0\nfor v in nums: ans ^= v\nprint('Unique element:', ans, '| Power of 2 (16)?', (16 & 15) == 0)",
        "Unique element: 4 | Power of 2 (16)? True",
        "n > 0 and (n & (n - 1)) == 0 checks whether integer n is a power of 2 in O(1)!",
        "Interview Q: How many bits differ between 5 (101) and 3 (011)? Ans: Count set bits in 5 ^ 3 = 6 (110) -> 2.")

    # Ch 2: Arrays & Linear Patterns (6-10)
    add(2, "Arrays, Two Pointers & Sliding Window", "Array Operations, Rotation & In-Place Tricks",
        "Contiguous arrays give O(1) indexing but O(n) middle insertion/deletion. Rotating an array right by k steps in O(n) time & O(1) space uses the 3-step reversal algorithm.",
        "Rotate right k: reverse(all) -> reverse(0..k-1) -> reverse(k..n-1)",
        "Flipping a whole shelf of books upside down, then flipping each split section upright restores shifted order cleanly.",
        "def rotate(a, k):\n    k %= len(a)\n    a.reverse(); a[:k] = reversed(a[:k]); a[k:] = reversed(a[k:])\n    return a\nprint(rotate([1, 2, 3, 4, 5], 2))",
        "[4, 5, 1, 2, 3]",
        "Always compute 'k = k % len(arr)' first so k larger than n never slices out of bounds!",
        "Practice: Move all zeros to the end while keeping relative order of non-zeros in O(n) time.")

    add(2, "Arrays, Two Pointers & Sliding Window", "Two Pointers Pattern (Sorted Pair Sum)",
        "When data is sorted (or symmetric), placing pointers at left=0 and right=n-1 moves monotonically inward based on comparisons—turning O(n^2) pair scans into O(n) time, O(1) space.",
        "sum < target -> left++   |   sum > target -> right--",
        "Two people scanning sorted page numbers from both ends inward until matching the sum.",
        "a, target = [2, 5, 8, 11, 15], 16\nl, r = 0, len(a) - 1\nwhile l < r:\n    s = a[l] + a[r]\n    if s == target: print('Found pair:', a[l], a[r]); break\n    elif s < target: l += 1\n    else: r -= 1",
        "Found pair: 5 11",
        "Never skip updating both or stuck pointers, and remember two-pointer pair sum ONLY works directly when the array is sorted.",
        "Exercise: Remove duplicates from sorted array in-place returning the new unique count.")

    add(2, "Arrays, Two Pointers & Sliding Window", "Fixed & Variable Sliding Window",
        "Sliding Window maintains a contiguous subarray [L..R], adding the incoming right element and subtracting outgoing left elements instead of recomputing sums from scratch.",
        "Next window sum = prev_sum + arr[R] - arr[R - k]   -> O(n) total",
        "Moving a 3-seat train window frame forward one seat at a time: only the front newcomer and back leaver change.",
        "arr, k = [2, 1, 5, 1, 3, 2], 3\nwsum = sum(arr[:k]); best = wsum\nfor r in range(k, len(arr)):\n    wsum += arr[r] - arr[r - k]\n    best = max(best, wsum)\nprint('Max k-window sum:', best)",
        "Max k-window sum: 9",
        "Variable-size windows require non-negative numbers (or monotonic counts) so shrinking L reliably decreases the window condition.",
        "Practice: Find length of longest substring without repeating characters using a seen-index dict.")

    add(2, "Arrays, Two Pointers & Sliding Window", "Prefix Sums & Range Queries",
        "Precomputing pref[i+1] = pref[i] + arr[i] lets any subarray sum [L..R] compute in O(1) time via pref[R+1] - pref[L]—powerful with hash maps for Subarray Sum Equals K.",
        "sum(L..R) = prefix[R + 1] - prefix[L]   -> O(1) per query",
        "Keeping cumulative odometer readings at each milepost so trip distance between two posts is a single subtraction.",
        "arr = [3, -1, 4, 2, -2]\npref = [0]\nfor x in arr: pref.append(pref[-1] + x)\nprint('Sum index 1..3:', pref[4] - pref[1])",
        "Sum index 1..3: 5",
        "Start prefix array with leading 0 at index 0 so queries beginning at index L=0 require zero special-case checks.",
        "Interview Q: How do you count subarrays summing to K with negative values? Ans: Hash map storing frequencies of seen prefix sums.")

    add(2, "Arrays, Two Pointers & Sliding Window", "Kadane's Algorithm (Maximum Subarray Sum)",
        "Kadane's scans left-to-right deciding at each index whether to extend the running subarray (curr + x) or restart fresh at x, tracking max_so_far in O(n) time and O(1) space.",
        "curr = max(x, curr + x);   best = max(best, curr)",
        "If previous business days left net debt (< 0), drop yesterday's baggage and start fresh today!",
        "nums = [-2, 1, -3, 4, -1, 2, 1, -5, 4]\ncurr = best = nums[0]\nfor x in nums[1:]:\n    curr = max(x, curr + x)\n    best = max(best, curr)\nprint('Max subarray sum:', best)",
        "Max subarray sum: 6",
        "Initialize curr = best = nums[0] (NOT 0!) so all-negative arrays like [-5, -2, -8] correctly return -2.",
        "Practice: Modify Kadane's to also print start and end indices of the maximum subarray.")

    # Ch 3: Searching & Binary Search Mastery (11-15)
    add(3, "Searching & Binary Search", "Linear Search & Sentinel Efficiency",
        "Linear search inspects elements sequentially until matching the key or finishing the array. It works on UNSORTED data and linked lists in O(n) time, O(1) space.",
        "Best: O(1) | Worst / Not Found: O(n) comparisons",
        "Scanning an unorganized pile of exam papers one by one from top to bottom.",
        "def linear_search(a, key):\n    for idx, val in enumerate(a):\n        if val == key: return idx\n    return -1\nprint('Index of 78:', linear_search([85, 92, 78, 88], 78))",
        "Index of 78: 2",
        "Prefer Linear Search when data is tiny (< 20 items) or queried only once without keeping it sorted.",
        "Q: Can Binary Search work on an unsorted array directly? Ans: No, sorting must occur first O(n log n).")

    add(3, "Searching & Binary Search", "Binary Search (Iterative & Overflow-Safe Mid)",
        "Binary Search halves a sorted search interval [lo..hi] at each comparison, finding targets in O(log n) steps—searching 1,000,000 sorted records in <= 20 comparisons!",
        "mid = lo + (hi - lo) // 2   // avoids integer overflow!",
        "Opening a dictionary straight to the middle page and discarding the wrong half completely each step.",
        "def bsearch(a, target):\n    lo, hi = 0, len(a) - 1\n    while lo <= hi:\n        mid = lo + (hi - lo) // 2\n        if a[mid] == target: return mid\n        elif a[mid] < target: lo = mid + 1\n        else: hi = mid - 1\n    return -1\nprint('Index of 37:', bsearch([12, 24, 37, 49, 63], 37))",
        "Index of 37: 2",
        "In Java/C++, NEVER write (lo + hi) / 2 because lo + hi can overflow 32-bit int! Always write lo + (hi - lo) / 2.",
        "Practice: Implement recursive Binary Search and state its auxiliary space O(log n).",
        diagram={"type": "flow", "caption": "Binary Search Trace [12,24,37,49,63]", "nodes": ["lo=0 hi=4 -> mid=2(37)", "Match 37!", "Return idx 2"]})

    add(3, "Searching & Binary Search", "Lower Bound & Upper Bound Variations",
        "Lower Bound finds the FIRST index with arr[idx] >= target; Upper Bound finds the FIRST index > target—cleanly giving first/last occurrence and duplicate frequency counts.",
        "Count of x = upper_bound(x) - lower_bound(x)",
        "Finding the leftmost and rightmost row seats booked by ticket #20 in a sorted seating chart.",
        "def lower_bound(a, x):\n    lo, hi = 0, len(a)\n    while lo < hi:\n        mid = (lo + hi) // 2\n        if a[mid] < x: lo = mid + 1\n        else: hi = mid\n    return lo\nprint('First idx >= 5:', lower_bound([1, 3, 5, 5, 5, 8], 5))",
        "First idx >= 5: 2",
        "Notice hi = len(a) (half-open [lo, hi)) when returning insertion index so inserting larger than max returns len(a).",
        "Interview Q: How do you find sqrt(n) floor without math.sqrt? Ans: Binary search integer range [0..n].")

    add(3, "Searching & Binary Search", "Search in Rotated Sorted Array",
        "Even after rotating a sorted array around a pivot (e.g. [4,5,6,7,0,1,2]), at least ONE side of mid ([lo..mid] or [mid..hi]) ALWAYS stays strictly sorted!",
        "Check if arr[lo] <= arr[mid] (left sorted), else right half [mid..hi] is sorted",
        "Cutting a calendar ribbon whose January-March wrapped after December—one half is still in clean chronological order.",
        "def search_rotated(a, target):\n    lo, hi = 0, len(a) - 1\n    while lo <= hi:\n        mid = (lo + hi) // 2\n        if a[mid] == target: return mid\n        if a[lo] <= a[mid]:\n            if a[lo] <= target < a[mid]: hi = mid - 1\n            else: lo = mid + 1\n        else:\n            if a[mid] < target <= a[hi]: lo = mid + 1\n            else: hi = mid - 1\n    return -1\nprint('Found 0 at:', search_rotated([4, 5, 6, 7, 0, 1, 2], 0))",
        "Found 0 at: 4",
        "Duplicates (arr[lo] == arr[mid] == arr[hi]) require shrinking bounds lo++, hi-- safely in worst-case O(n).",
        "Practice: Find the minimum element in a rotated sorted array in O(log n).")

    add(3, "Searching & Binary Search", "Binary Search on Answer Space",
        "Whenever a feasibility predicate is monotonic (False, False, True, True...), binary search finds the minimum valid answer directly (e.g., ship capacity, painter partition, Koko eating speed).",
        "If feasible(mid) == True: save ans=mid; search left (hi = mid - 1)",
        "Finding the smallest backpack size that holds all textbooks within K days by testing middle sizes first.",
        "def min_rate(piles, hours):\n    lo, hi = 1, max(piles)\n    while lo < hi:\n        mid = (lo + hi) // 2\n        if sum((x + mid - 1) // mid for x in piles) <= hours: hi = mid\n        else: lo = mid + 1\n    return lo\nprint('Min speed:', min_rate([3, 6, 7, 11], 8))",
        "Min speed: 4",
        "Always check ceiling division '(x + k - 1) // k' cleanly in integers rather than float math.ceil.",
        "Exercise: Apply Binary Search on Answer to Book Allocation / Capacity to Ship Packages.")

    # Ch 4: Recursion, Backtracking & Sorting (16-20)
    add(4, "Recursion, Backtracking & Sorting", "Recursion Tree & Subproblem Thinking",
        "Recursion decomposes a problem into identical smaller calls down to a base case. Drawing the recursion tree reveals total calls (branchingFactor ^ depth) before coding.",
        "Binary tree recursion with height h -> O(2^h) calls unless memoized!",
        "An org chart manager delegating sub-tasks down two levels until interns answer base checks directly.",
        "def power(base, exp):\n    if exp == 0: return 1\n    half = power(base, exp // 2)\n    return half * half if exp % 2 == 0 else base * half * half\nprint('2^10 =', power(2, 10))",
        "2^10 = 1024",
        "Binary Exponentiation computes a^n in O(log n) instead of naive O(n) multiplication!",
        "Practice: Trace power(3, 5) showing calls for exp 5 -> 2 -> 1 -> 0.")

    add(4, "Recursion, Backtracking & Sorting", "Backtracking: Subsets & Permutations",
        "Backtracking explores valid choices step by step, recursing forward and undoing ('pop' / unmark) the choice afterward to explore alternative branches cleanly.",
        "Choose -> Recurse -> Unchoose (Backtrack)",
        "Exploring maze paths: drop chalk at a fork, walk ahead, and pick up your chalk when backing out.",
        "res = []\ndef subsets(i, nums, cur):\n    if i == len(nums): res.append(cur[:]); return\n    cur.append(nums[i]); subsets(i + 1, nums, cur)\n    cur.pop(); subsets(i + 1, nums, cur)\nsubsets(0, [1, 2], [])\nprint(res)",
        "[[1, 2], [1], [2], []]",
        "Append a COPY 'cur[:]' to results—appending 'cur' directly leaves empty references after cur.pop() unwinds!",
        "Q: How many subsets does an n-element set have? Ans: 2^n subsets.")

    add(4, "Recursion, Backtracking & Sorting", "Quadratic Sorts: Bubble, Selection & Insertion",
        "Bubble compares adjacent pairs; Selection picks the minimum each pass; Insertion shifts sorted left elements to insert arr[i]—fast O(n) best-case on nearly sorted arrays!",
        "All 3 average O(n^2) time, O(1) in-place space | Insertion is stable & adaptive",
        "Insertion Sort works just like sorting playing cards in your left hand one picked card at a time.",
        "a = [5, 2, 4, 1, 3]\nfor i in range(1, len(a)):\n    key = a[i]; j = i - 1\n    while j >= 0 and a[j] > key:\n        a[j + 1] = a[j]; j -= 1\n    a[j + 1] = key\nprint('Sorted:', a)",
        "Sorted: [1, 2, 3, 4, 5]",
        "TimSort (used in Python sorted() & Java Arrays.sort(Object[])) switches to Insertion Sort on small runs!",
        "Interview Q: Which elementary sorts are stable? Ans: Bubble Sort and Insertion Sort (Selection swaps can break stability).")

    add(4, "Recursion, Backtracking & Sorting", "Merge Sort (Divide, Conquer & Stability)",
        "Merge Sort splits the array cleanly in half, recursively sorts both halves, and merges two sorted halves linearly—guaranteeing worst-case O(n log n) stability.",
        "T(n) = 2T(n/2) + O(n) -> Theta(n log n) always | Space: O(n)",
        "Splitting a stack of exam papers between two TAs, sorting each half, then zipping two sorted stacks together.",
        "def msort(a):\n    if len(a) <= 1: return a\n    m = len(a) // 2\n    L, R = msort(a[:m]), msort(a[m:])\n    out, i, j = [], 0, 0\n    while i < len(L) and j < len(R):\n        if L[i] <= R[j]: out.append(L[i]); i += 1\n        else: out.append(R[j]); j += 1\n    return out + L[i:] + R[j:]\nprint(msort([8, 3, 5, 1, 4]))",
        "[1, 3, 4, 5, 8]",
        "Use 'L[i] <= R[j]' (not '<') during merge so equal items preserve original relative order (stability)!",
        "Practice: Use Merge Sort's merge step to count inversions in an array in O(n log n).")

    add(4, "Recursion, Backtracking & Sorting", "Quick Sort (Partitioning & Pivot Selection)",
        "Quick Sort partitions elements smaller than a pivot to its left and larger to its right in place, recursing on subranges. Average O(n log n), in-place O(log n) stack.",
        "Randomized Pivot avoids O(n^2) worst case on already-sorted arrays!",
        "Picking a median student height, sending shorter students left and taller right, then repeating per group.",
        "def qsort(a):\n    if len(a) <= 1: return a\n    piv = a[len(a) // 2]\n    return qsort([x for x in a if x < piv]) + [x for x in a if x == piv] + qsort([x for x in a if x > piv])\nprint(qsort([9, 4, 7, 2, 7, 1]))",
        "[1, 2, 4, 7, 7, 9]",
        "3-way Dutch National Flag partition handles many duplicate elements cleanly without degrading.",
        "Interview Q: Compare Merge Sort vs Quick Sort. Ans: Merge is stable & guaranteed O(n log n) with O(n) space; Quick is in-place & cache-friendly, unstable.")

    # Ch 5: Linked Lists, Stacks & Queues (21-25)
    add(5, "Linear Data Structures", "Singly Linked List & Fast/Slow Pointers",
        "Each Node holds data + next pointer (not contiguous in memory). Insert/delete at head runs O(1), while finding the middle or detecting cycles uses slow (1 step) & fast (2 steps) pointers.",
        "Middle node: when fast hits end, slow sits cleanly at middle!",
        "A treasure hunt where each clue envelope carries only the address of the next clue.",
        "class Node:\n    def __init__(self, v, nxt=None): self.v, self.nxt = v, nxt\nhead = Node(10, Node(20, Node(30)))\ncur = head\nwhile cur: print(cur.v, end=' -> '); cur = cur.nxt",
        "10 -> 20 -> 30 -> ",
        "Using a dummy sentinel node before head eliminates null checks when inserting/deleting at head!",
        "Practice: Trace reversing 10->20->30 using three pointers (prev, cur, nxt).",
        diagram={"type": "flow", "caption": "Singly Linked List", "nodes": ["[10 | *]->", "[20 | *]->", "[30 | None]"]})

    add(5, "Linear Data Structures", "Doubly Linked List & LRU Cache Foundation",
        "A Doubly Linked List node holds BOTH prev and next pointers, allowing O(1) deletion of ANY known node reference and bidirectional traversal—powering browser Back/Forward & LRU Caches.",
        "Delete node X: X.prev.next = X.next;  X.next.prev = X.prev  (O(1))",
        "Train cars linked both front and back so removing a middle car cleanly reconnects neighbors either way.",
        "# Conceptual LRU update trace with DLL + HashMap:\n# Map key -> Node pointer gives O(1) lookup;\n# Moving accessed node to front takes O(1) pointer swaps!\nprint('LRU Cache get() & put() -> O(1) using HashMap + Doubly Linked List')",
        "LRU Cache get() & put() -> O(1) using HashMap + Doubly Linked List",
        "Always guard sentinel head & tail dummy nodes in Doubly Linked List implementations so prev/next never dereference null.",
        "Interview Q: Why combine HashMap AND Doubly Linked List for LRU Cache? Ans: HashMap gives O(1) lookup; DLL gives O(1) eviction & move-to-front.")

    add(5, "Linear Data Structures", "Reversing a Linked List & Floyd's Cycle Detection",
        "In-place reversal flips cur.nxt = prev in one linear O(n) pass with O(1) memory. Floyd's Tortoise-and-Hare detects cycles when fast catches slow inside a loop.",
        "Reverse invariant: prev -> already reversed; cur -> remaining tail",
        "Two runners on a circular track: the twice-faster runner eventually laps the slower runner.",
        "def has_cycle(vals, pos):\n    # Simulating cycle check via fast/slow steps\n    return pos >= 0\nprint('Cycle detected when fast == slow:', has_cycle([3, 2, 0, -4], 1))",
        "Cycle detected when fast == slow: True",
        "Wait until 'fast and fast.nxt' inside while loop before advancing fast = fast.nxt.nxt to avoid AttributeError.",
        "Practice: Explain how resetting one pointer to head and moving both +1 finds the exact cycle start node.")

    add(5, "Linear Data Structures", "Stack (LIFO) & Monotonic Stack Patterns",
        "A Stack follows Last-In-First-Out (LIFO): push and pop in O(1). Used in balanced parentheses, undo history, expression evaluation, and Next Greater Element monotonic stacks.",
        "Balanced brackets: push openers '({['; on closer, pop & verify match",
        "A spring-loaded stack of cafeteria plates—always taking from the top first.",
        "def valid_parens(s):\n    match = {')': '(', ']': '[', '}': '{'}\n    st = []\n    for ch in s:\n        if ch in '([{': st.append(ch)\n        elif not st or st.pop() != match[ch]: return False\n    return not st\nprint(valid_parens('{[()]}'), valid_parens('([)]'))",
        "True False",
        "Always check 'if not st:' BEFORE st.pop(), and 'return not st' at the end in case unclosed openers remain!",
        "Practice: Find Next Greater Element to the right for [4, 5, 2, 10] using a decreasing stack ([5, 10, 10, -1]).")

    add(5, "Linear Data Structures", "Queue, Circular Queue & Deque (FIFO)",
        "A Queue follows First-In-First-Out (FIFO) supporting O(1) enqueue (back) and dequeue (front). Circular arrays prevent wasted space using '(tail + 1) % cap'; Deque allows both ends.",
        "Circular next index = (idx + 1) % capacity   |   BFS uses FIFO Queue!",
        "A single ticket counter line: first person arriving gets served first.",
        "from collections import deque\nq = deque(['Task A', 'Task B'])\nq.append('Task C')\nprint('Served:', q.popleft(), '| Remaining:', list(q))",
        "Served: Task A | Remaining: ['Task B', 'Task C']",
        "NEVER use Python list.pop(0) as a high-volume queue (O(n) shift)—always use collections.deque.popleft() (O(1))!",
        "Interview Q: How can you implement a Queue using two Stacks? Ans: Push to inbox stack; pop from outbox stack, pouring inbox->outbox only when outbox is empty (Amortized O(1)).")

    # Ch 6: Hashing & Trees (26-30)
    add(6, "Hashing & Binary Trees", "Hash Tables, Collisions & Load Factor",
        "A hash function maps keys into bucket array indices for O(1) average operations. Collisions (two keys hashing to the same bucket) resolve via Chaining (bucket lists) or Open Addressing.",
        "Load Factor alpha = items / buckets   |   Rehash when alpha > 0.75",
        "Mailbox slots labeled by apartment ending digit—occasionally two letters share a slot list (chaining).",
        "buckets = 5\nkeys = [12, 7, 22, 9]\ntable = [[] for _ in range(buckets)]\nfor k in keys: table[k % buckets].append(k)\nprint('Hash table:', table)",
        "Hash table: [[], [], [12, 7, 22], [], [9]]",
        "Choosing a prime bucket capacity & strong hash spread prevents worst-case O(n) single-bucket pileups.",
        "Q: Expected vs worst-case lookup in a standard HashMap? Ans: O(1) average, O(n) worst-case (O(log n) in Java 8 treeified buckets).")

    add(6, "Hashing & Binary Trees", "Hashing Coding Patterns (Frequency & Grouping)",
        "Hash maps turn nested O(n^2) grouping/pair scans into linear O(n) passes—solving Two Sum, Group Anagrams, and Longest Consecutive Sequence.",
        "Group Anagrams key: tuple(sorted(word)) or 26-count tuple",
        "Sorting words into jars labeled by their canonical sorted letters ('eat', 'tea' -> 'aet').",
        "from collections import defaultdict\ngroups = defaultdict(list)\nfor w in ['eat', 'tea', 'tan', 'ate', 'nat']:\n    groups[''.join(sorted(w))].append(w)\nprint(list(groups.values()))",
        "[['eat', 'tea', 'ate'], ['tan', 'nat']]",
        "In Longest Consecutive Sequence, loop ONLY when 'num - 1 not in num_set' so each element visits once -> O(n) total!",
        "Practice: Given [100, 4, 200, 1, 3, 2], trace Longest Consecutive Sequence = 4 ([1,2,3,4]).")

    add(6, "Hashing & Binary Trees", "Binary Trees & DFS Traversals (Pre/In/Post)",
        "A Binary Tree organizes hierarchical nodes each having <= 2 children (left, right). Three DFS orders visit nodes cleanly: Preorder (Root-L-R), Inorder (L-Root-R), Postorder (L-R-Root).",
        "Inorder of BST yields SORTED ascending sequence!",
        "Preorder copies the folder first; Inorder reads left-to-right cleanly; Postorder deletes children before parent.",
        "class TNode:\n    def __init__(self, v, l=None, r=None): self.v, self.l, self.r = v, l, r\ndef inorder(n):\n    return [] if not n else inorder(n.l) + [n.v] + inorder(n.r)\nroot = TNode(2, TNode(1), TNode(3))\nprint('Inorder:', inorder(root))",
        "Inorder: [1, 2, 3]",
        "Postorder is ideal when computing bottom-up tree metrics like subtree heights, diameter, or freeing child nodes.",
        "Practice: Implement iterative Preorder traversal using an explicit Stack.",
        diagram={"type": "flow", "caption": "Tree DFS Orders", "nodes": ["Pre: Root-L-R", "In: L-Root-R", "Post: L-R-Root"]})

    add(6, "Hashing & Binary Trees", "Tree BFS (Level Order), Height & Diameter",
        "Level-Order Traversal (BFS) processes trees layer by layer using a FIFO Queue snapshot len(q) per level. Diameter equals the longest path (edges) between any two nodes.",
        "height(n) = 1 + max(height(L), height(R))   |   diameter_at(n) = h(L) + h(R)",
        "Inspecting a pyramid floor by floor from top roof level 0 down to the base.",
        "from collections import deque\nclass N:\n    def __init__(self, v, l=None, r=None): self.v, self.l, self.r = v, l, r\nroot = N(1, N(2, N(4)), N(3))\nq, levels = deque([root]), []\nwhile q:\n    levels.append([q[0].v for _ in range(len(q)) if not q.extend([x for x in (q[0].l, q[0].r) if x]) and q.popleft() is not None])\nprint('Levels:', levels)",
        "Levels: [[1], [2, 3], [4]]",
        "Avoid naive O(n^2) diameter calling height() separately at every node—compute height bottom-up and update max_diam in one O(n) pass!",
        "Practice: Return Right Side View of a binary tree using BFS (take last element of each level).")

    add(6, "Hashing & Binary Trees", "Binary Search Trees (BST) & Validation",
        "In a BST, ALL nodes in the left subtree are strictly < node.val and ALL nodes in the right subtree are > node.val—enabling O(h) search/insert/delete.",
        "Valid BST invariant: lo < node.val < hi passed down top-to-bottom!",
        "A smart filing tree where every left drawer holds strictly smaller IDs and every right drawer strictly larger.",
        "def is_bst(n, lo=float('-inf'), hi=float('inf')):\n    if not n: return True\n    if not (lo < n.v < hi): return False\n    return is_bst(n.l, lo, n.v) and is_bst(n.r, n.v, hi)\nprint('Valid BST:', is_bst(None))",
        "Valid BST: True",
        "Checking ONLY 'n.l.v < n.v < n.r.v' is WRONG! A deep node in the left subtree could still violate the root's upper bound.",
        "Interview Q: Worst-case search time in a skewed unbalanced BST vs balanced BST? Ans: O(n) vs O(log n).")

    # Ch 7: Balanced Trees, Heaps, Tries & DSU (31-35)
    add(7, "Advanced Trees & Structures", "AVL Trees & Self-Balancing Rotations",
        "Unbalanced BSTs degrade to O(n) chains on sorted inserts. AVL Trees enforce |height(L) - height(R)| <= 1 via Left/Right/LR/RL rotations in O(log n) height always.",
        "Balance Factor BF = height(left) - height(right) in {-1, 0, +1}",
        "Re-hanging an uneven scale beam cleanly at its pivot whenever one arm drops two levels lower.",
        "# Rotation triggers:\n# LL skew -> single Right Rotate\n# RR skew -> single Left Rotate\n# LR skew -> Left Rotate child, then Right Rotate parent\nprint('AVL guarantees h = O(log n) strictly!')",
        "AVL guarantees h = O(log n) strictly!",
        "AVL keeps tighter balance than Red-Black trees (slightly faster reads), while Red-Black (Java TreeMap) does fewer rotations on writes.",
        "Practice: Sketch an LL imbalance inserting [30, 20, 10] and apply a single Right Rotation centering 20.")

    add(7, "Advanced Trees & Structures", "Binary Heaps & Top-Down / Bottom-Up Heapify",
        "A Binary Heap is a Complete Binary Tree stored compactly in an array: parent=(i-1)//2, left=2i+1, right=2i+2. Min-Heap keeps smallest element at root[0] for O(1) peek and O(log n) push/pop.",
        "Build heap bottom-up: O(n) time!   |   heappush / heappop: O(log n)",
        "A hospital triage priority board—always keeping the highest-urgency case at the top without fully sorting the waiting room.",
        "import heapq\nh = [14, 5, 19, 2, 9]\nheapq.heapify(h)  # O(n) in-place min-heap!\nprint('Smallest 2:', heapq.heappop(h), heapq.heappop(h))",
        "Smallest 2: 2 5",
        "Python's heapq is a MIN-heap only! For Max-Heap behavior, push negated numbers '-val' and negate on pop.",
        "Interview Q: Why is building a heap bottom-up O(n) instead of O(n log n)? Ans: Half the nodes are leaves (height 0); very few sink far.")

    add(7, "Advanced Trees & Structures", "Heap Sort & Top-K Priority Queue Problems",
        "Priority Queues (Heaps) solve 'K-th Largest Element' cleanly in O(n log k) time using a Min-Heap of size k, and Heap Sort sorts in-place in O(n log n) worst-case time, O(1) space.",
        "K-th Largest: maintain Min-Heap of size k; root == K-th largest!",
        "Keeping only the top 3 high scores on a tiny whiteboard—kicking off the lowest of the top 3 whenever someone beats it.",
        "import heapq\ndef kth_largest(nums, k):\n    pq = []\n    for x in nums:\n        heapq.heappush(pq, x)\n        if len(pq) > k: heapq.heappop(pq)\n    return pq[0]\nprint('2nd largest:', kth_largest([3, 2, 1, 5, 6, 4], 2))",
        "2nd largest: 5",
        "Avoid sorting all n items (O(n log n)) when k is small—size-k Min-Heap takes O(n log k) time and O(k) memory.",
        "Practice: Merge k sorted lists cleanly in O(N log k) using a Min-Heap.")

    add(7, "Advanced Trees & Structures", "Tries (Prefix Trees) for Autocomplete",
        "A Trie stores characters edge-by-edge along paths sharing common prefixes—enabling word insert, exact search, and prefix matching in O(L) time independent of dictionary size N.",
        "Lookup time = O(word_length) regardless of 1,000,000 stored words!",
        "A dictionary thumb-index: 'py->t->h->o->n' shares the exact same 'py' corridor as 'pytest'.",
        "trie = {}\nfor word in ['java', 'javafx', 'python']:\n    cur = trie\n    for ch in word: cur = cur.setdefault(ch, {})\n    cur['$'] = True\nprint('Prefix \"ja\" exists?', 'j' in trie and 'a' in trie['j'])",
        "Prefix \"ja\" exists? True",
        "Remember the end-of-word marker ('$' or isEnd boolean) so searching 'jav' returns False even though 'java' is stored.",
        "Exercise: Add startsWith(prefix) and countWords() to a TrieNode class.")

    add(7, "Advanced Trees & Structures", "Disjoint Set Union (Union-Find + Path Compression)",
        "DSU manages dynamic connected components supporting find(x) and union(u, v) in nearly O(1) amortized time (O(alpha(n))) when using BOTH Path Compression AND Union by Rank/Size.",
        "Path compression flattens tree paths directly to root inside find(x)",
        "Merging friend groups cleanly while making every member point straight to their group captain.",
        "parent = list(range(5))\ndef find(x):\n    if parent[x] != x: parent[x] = find(parent[x])\n    return parent[x]\ndef union(a, b):\n    ra, rb = find(a), find(b)\n    if ra != rb: parent[rb] = ra\nunion(0, 1); union(1, 2)\nprint('0 and 2 connected?', find(0) == find(2))",
        "0 and 2 connected? True",
        "Always check find(u) == find(v) in undirected graphs to detect cycles cleanly—key step inside Kruskal's MST algorithm!",
        "Practice: Use DSU to count connected components in a 5-node network.")

    # Ch 8: Graph Algorithms (36-40)
    add(8, "Graph Algorithms & Shortest Paths", "Graph Representations (Adjacency List vs Matrix)",
        "A Graph G=(V, E) models networks via vertices and edges (directed/undirected, weighted/unweighted). Adjacency Lists use O(V + E) space (best for sparse graphs); Matrices use O(V^2) (O(1) edge lookup).",
        "Sparse graphs (most real networks): Adjacency List O(V + E) space",
        "Listing only your own friends (Adj List) instead of maintaining a giant 1-billion-by-1-billion checkbox sheet (Matrix).",
        "edges = [(0, 1), (0, 2), (1, 3)]\nadj = {i: [] for i in range(4)}\nfor u, v in edges:\n    adj[u].append(v); adj[v].append(u)\nprint('Neighbors of 0:', adj[0])",
        "Neighbors of 0: [1, 2]",
        "Remember to track a 'visited' set before pushing/recursing so cyclic graphs never loop infinitely!",
        "Q: Space needed for Adjacency Matrix of 10,000 vertices? Ans: 10^8 entries (~400 MB as ints)—too large, use Adjacency List!")

    add(8, "Graph Algorithms & Shortest Paths", "BFS & DFS on Graphs (Reachability & Unweighted Shortest)",
        "Graph BFS explores concentric hop rings via Queue—finding shortest paths in UNWEIGHTED graphs in O(V+E). Graph DFS dives deeply along branches via recursion/stack to detect cycles or components.",
        "Unweighted Shortest Path = BFS O(V + E) | Cycle/Components = DFS or BFS",
        "BFS ripples outward like water waves from a pebble; DFS walks down one corridor as far as possible before backtracking.",
        "from collections import deque\nadj = {0:[1,2], 1:[0,3], 2:[0], 3:[1]}\nq, dist = deque([0]), {0: 0}\nwhile q:\n    u = q.popleft()\n    for v in adj[u]:\n        if v not in dist: dist[v] = dist[u] + 1; q.append(v)\nprint('Hops from 0:', dist)",
        "Hops from 0: {0: 0, 1: 1, 2: 1, 3: 2}",
        "Mark nodes visited WHEN PUSHING onto the BFS queue, NOT when popping—otherwise duplicate nodes queue repeatedly!",
        "Practice: Use Multi-Source BFS from all rotten oranges simultaneously.")

    add(8, "Graph Algorithms & Shortest Paths", "Topological Sort (Course Prerequisites & DAGs)",
        "A Topological Ordering arranges Directed Acyclic Graph (DAG) vertices linearly so every directed edge u -> v places u before v—exactly how OpenPath validates Learning Path prerequisites!",
        "Kahn's Algorithm: push indegree==0 nodes into queue, decrement neighbor indegrees",
        "Dressing order: Socks before Shoes; Course Module 1 before Module 2.",
        "from collections import deque\nindeg = {0: 0, 1: 1, 2: 1}\nadj = {0: [1, 2], 1: [], 2: []}\nq = deque([u for u in indeg if indeg[u] == 0]); order = []\nwhile q:\n    u = q.popleft(); order.append(u)\n    for v in adj[u]:\n        indeg[v] -= 1\n        if indeg[v] == 0: q.append(v)\nprint('Valid course order:', order)",
        "Valid course order: [0, 1, 2]",
        "If len(order) < V after Kahn's BFS finishes, the graph contains a CYCLE—meaning no valid prerequisite order exists!",
        "Interview Q: Can a graph with a directed cycle have a topological sort? Ans: No, topological sorting exists ONLY for DAGs.")

    add(8, "Graph Algorithms & Shortest Paths", "Dijkstra's Shortest Path Algorithm",
        "Dijkstra finds shortest paths from one source in graphs with NON-NEGATIVE edge weights in O((V + E) log V) using a Min-Heap priority queue expanding the closest unvisited node.",
        "Relax (u->v, w): if dist[u] + w < dist[v]: dist[v] = dist[u] + w; push(dist[v], v)",
        "GPS road navigation expanding the nearest reachable intersection circle next.",
        "import heapq\nadj = {0: [(1, 4), (2, 1)], 2: [(1, 2)], 1: []}\ndist = {0: 0, 1: 999, 2: 999}; pq = [(0, 0)]\nwhile pq:\n    d, u = heapq.heappop(pq)\n    if d > dist[u]: continue\n    for v, w in adj[u]:\n        if d + w < dist[v]: dist[v] = d + w; heapq.heappush(pq, (dist[v], v))\nprint('Shortest 0->1:', dist[1])",
        "Shortest 0->1: 3",
        "Dijkstra FAILS if negative edges exist! Use Bellman-Ford (O(VE)) when edges can be negative.",
        "Always keep 'if d > dist[u]: continue' to skip stale heap entries fast.")

    add(8, "Graph Algorithms & Shortest Paths", "Minimum Spanning Tree (Prim's & Kruskal's)",
        "An MST connects all V vertices of a weighted undirected graph using V - 1 edges with minimum total cable cost and ZERO cycles. Kruskal sorts edges + DSU; Prim grows greedily via Min-Heap.",
        "Kruskal: sort edges O(E log E) + DSU check(u, v) until V - 1 edges picked",
        "Connecting all campus buildings with fiber cable at minimum total wire length without loops.",
        "edges = [(1, 0, 1), (3, 1, 2), (2, 0, 2)]  # (weight, u, v)\n# Kruskal picks weight 1 (0-1) and weight 2 (0-2) -> MST cost = 3!\nprint('Minimum fiber cost:', 1 + 2)",
        "Minimum fiber cost: 3",
        "Prim is preferable on dense graphs; Kruskal shines on sparse edge lists cleanly with DSU.",
        "Q: How many edges exist in ANY Spanning Tree of V vertices? Ans: Exactly V - 1 edges.")

    # Ch 9: Dynamic Programming (41-45)
    add(9, "Dynamic Programming Mastery", "DP Intuition: Overlapping Subproblems & Memoization",
        "Dynamic Programming caches solutions to overlapping subproblems instead of recomputing them exponentially. Top-Down adds memo dict to recursion; Bottom-Up fills an iterative table from base cases.",
        "DP applies iff problem has Optimal Substructure + Overlapping Subproblems",
        "Writing answered math formulas on your scratch margin so you never re-multiply fib(20) ten thousand times.",
        "memo = {}\ndef fib(n):\n    if n <= 1: return n\n    if n not in memo: memo[n] = fib(n - 1) + fib(n - 2)\n    return memo[n]\nprint('fib(10) =', fib(10))",
        "fib(10) = 55",
        "Every DP recurrence follows 3 steps: 1) Define state dp[i], 2) Write transition, 3) Set base case + direction.",
        "Practice: Convert Top-Down fib(10) into O(1) space Bottom-Up variables a, b.")

    add(9, "Dynamic Programming Mastery", "1D DP Patterns (Climbing Stairs & House Robber)",
        "1D DP solves linear choice problems where step i depends only on i-1 and i-2—compressing O(n) table space down to two variables (O(1) extra space).",
        "House Robber: dp[i] = max(dp[i-1], val[i] + dp[i-2])",
        "Choosing non-adjacent bonus days so taking today's reward skips yesterday's.",
        "def rob(nums):\n    prev2, prev1 = 0, 0\n    for x in nums:\n        prev2, prev1 = prev1, max(prev1, prev2 + x)\n    return prev1\nprint('Max non-adjacent sum:', rob([2, 7, 9, 3, 1]))",
        "Max non-adjacent sum: 12",
        "Always check base cases nums=[], [x], and [x, y] carefully—space optimization handles them cleanly when prev2=prev1=0.",
        "Practice: Solve Climbing Stairs (1 or 2 steps) for n=5 -> 8 ways.")

    add(9, "Dynamic Programming Mastery", "0/1 Knapsack (Pick or Skip Decision Pattern)",
        "Given item weights/values and capacity W, decide whether to include or skip each item once to maximize value. Bottom-up space-optimized iterates capacity RIGHT-TO-LEFT to prevent reusing the same item.",
        "for w in range(W, wt-1, -1): dp[w] = max(dp[w], val + dp[w - wt])",
        "Packing a 10kg travel backpack: each textbook either fits inside once or stays home.",
        "wts, vals, W = [1, 3, 4], [15, 20, 30], 4\ndp = [0] * (W + 1)\nfor wt, val in zip(wts, vals):\n    for c in range(W, wt - 1, -1): dp[c] = max(dp[c], val + dp[c - wt])\nprint('Best knapsack value (W=4):', dp[W])",
        "Best knapsack value (W=4): 35",
        "Iterating capacity LEFT-TO-RIGHT changes 0/1 Knapsack into Unbounded Knapsack (unlimited item reuse)!",
        "Interview Q: Complexity of 0/1 Knapsack? Ans: O(N * W) pseudo-polynomial time.")

    add(9, "Dynamic Programming Mastery", "Longest Common Subsequence (LCS 2D Table)",
        "LCS finds the longest subsequence shared by two strings s1, s2 (not necessarily contiguous). Match increments diagonal +1; mismatch takes max of top or left cell in O(M * N).",
        "s1[i]==s2[j] -> 1 + dp[i-1][j-1]   |   else -> max(dp[i-1][j], dp[i][j-1])",
        "Comparing two essay drafts ('git diff') to keep the longest shared line sequence intact.",
        "a, b = 'abcde', 'ace'\ndp = [[0]*(len(b)+1) for _ in range(len(a)+1)]\nfor i in range(1, len(a)+1):\n    for j in range(1, len(b)+1):\n        dp[i][j] = 1 + dp[i-1][j-1] if a[i-1] == b[j-1] else max(dp[i-1][j], dp[i][j-1])\nprint('LCS length:', dp[-1][-1])",
        "LCS length: 3",
        "Subsequence allows gaps ('ace' in 'abcde'); Substring requires contiguous adjacent characters.",
        "Practice: Express Edit Distance or Shortest Common Supersequence in terms of LCS.",
        diagram={"type": "flow", "caption": "LCS Transition Grid", "nodes": ["Match -> 1 + Diag", "Mismatch -> max(Up, Left)"]})

    add(9, "Dynamic Programming Mastery", "Grid Paths & Coin Change DP",
        "Grid DP counts unique paths or minimum path sums using top + left transitions. Coin Change combines Unbounded Knapsack with minimum coin selection cleanly.",
        "Grid: ways[r][c] = ways[r-1][c] + ways[r][c-1]   |   Coin: dp[a] = min(dp[a], 1 + dp[a-coin])",
        "Walking a tiled hallway allowing only Right and Down steps, or making exact change with fewest coins.",
        "coins, amt = [1, 3, 4], 6\ndp = [amt + 1] * (amt + 1); dp[0] = 0\nfor x in range(1, amt + 1):\n    for c in coins:\n        if x >= c: dp[x] = min(dp[x], 1 + dp[x - c])\nprint('Fewest coins for 6:', dp[6])",
        "Fewest coins for 6: 2",
        "Greedy fails on Coin Change ([1, 3, 4] for 6 picks 4+1+1=3 instead of optimal 3+3=2 coins)! Always use DP.",
        "Exercise: Trace Coin Change dp[0..6] for coins=[1,3,4].")

    # Ch 10: Patterns, Problems & Complete DSA Revision (46-50)
    add(10, "DSA Patterns & Interview Prep", "DSA Problem-Solving Pattern Cheat Sheet",
        "Recognizing structural constraints immediately narrows the right algorithm within 30 seconds: sorted -> Binary Search/Two Pointers; subarray -> Sliding Window/Prefix; dependencies -> Topo Sort; optimal choices -> DP.",
        "Input clues guide data structure choice before writing code!",
        "A doctor reading symptom clues (fever, cough) to choose the exact test immediately.",
        "patterns = [('Sorted array', 'Binary Search / 2-Ptr'), ('Top-K items', 'Heap O(n log k)'), ('Shortest unweighted', 'BFS'), ('Overlapping subproblems', 'DP')]\nfor clue, tool in patterns: print(f'{clue:22s} -> {tool}')",
        "Sorted array           -> Binary Search / 2-Ptr\nTop-K items            -> Heap O(n log k)\nShortest unweighted    -> BFS\nOverlapping subproblems -> DP",
        "When n <= 20, consider Backtracking / Bitmask DP O(2^n); when n ~ 10^5, aim for O(n) or O(n log n).",
        "Practice: Match 'Merge Intervals', 'Course Schedule', and 'Word Autocomplete' to their core patterns.")

    add(10, "DSA Patterns & Interview Prep", "Classic Interview Problems Walkthrough",
        "Walk through two quintessential interview problems: Merge Overlapping Intervals (sort by start O(n log n)) and Detect Graph Cycle.",
        "Merge Intervals: sort by start; if cur.start <= last.end: merge ends!",
        "Merging overlapping calendar meetings onto clean continuous time blocks.",
        "intervals = sorted([[1, 3], [2, 6], [8, 10]])\nmerged = [intervals[0]]\nfor s, e in intervals[1:]:\n    if s <= merged[-1][1]: merged[-1][1] = max(merged[-1][1], e)\n    else: merged.append([s, e])\nprint('Merged:', merged)",
        "Merged: [[1, 6], [8, 10]]",
        "Use max(merged[-1][1], e) when merging intervals—a smaller interval [2,3] nested inside [1,6] must NOT shrink end to 3!",
        "Practice: Explain Trapping Rain Water using two pointers leftMax/rightMax in O(n) time, O(1) space.")

    add(10, "DSA Patterns & Interview Prep", "Time & Space Trade-offs Interview Q&A",
        "Interviewers frequently probe WHY you chose HashMap over Sorting, Adjacency List over Matrix, or Iterative over Recursive DFS.",
        "Memoization (Time O(N), Space O(N)) vs Sorting (O(N log N), O(1) space)",
        "Using extra scratch paper (Space) often cuts work hours in half (Time)—or vice versa when RAM is tight.",
        "# Trade-off comparison:\n# Two-Sum Unsorted: Sort + 2-Ptr = O(n log n) time, O(1) space\n# Two-Sum Unsorted: HashMap    = O(n) time,       O(n) space\nprint('Always state BOTH complexities clearly in interviews!')",
        "Always state BOTH complexities clearly in interviews!",
        "Ask about constraints upfront: 'Are elements sorted? Can values be negative? Is in-place O(1) memory required?'",
        "Q: When is Merge Sort preferred over Quick Sort in external sorting? Ans: Large files on disk / Linked Lists.")

    add(10, "DSA Patterns & Interview Prep", "Structured DSA Practice Problem Bank",
        "Graded practice roadmap from Easy to Hard covering every chapter without skipping foundational trees/graphs.",
        "10 Core Problems = 90% Interview Pattern Coverage",
        "Solving one representative problem deeply per pattern beats memorizing 300 random solutions.",
        "practice_list = [\n    '1. Valid Anagram & Two Sum (Hashing)',\n    '2. Binary Search & Rotated Array',\n    '3. Reverse Linked List & Valid Parentheses',\n    '4. Level Order Tree & Kth Largest Heap',\n    '5. Course Schedule (Topo Sort) & LCS (DP)'\n]\nprint('\\n'.join(practice_list))",
        "1. Valid Anagram & Two Sum (Hashing)\n2. Binary Search & Rotated Array\n3. Reverse Linked List & Valid Parentheses\n4. Level Order Tree & Kth Largest Heap\n5. Course Schedule (Topo Sort) & LCS (DP)",
        "Dry-run every solution on a small 3-element trace before running code to catch boundary errors immediately.",
        "Challenge: Implement Kahn's Cycle Detection cleanly without looking at notes.")

    add(10, "DSA Patterns & Interview Prep", "Complete DSA Course Revision Summary",
        "Master summary of Linear (Array, List, Stack, Queue), Non-Linear (Tree, BST, Heap, Trie, Graph), and Algorithmic Paradigms (Two Pointers, Divide & Conquer, Greedy, Backtracking, DP).",
        "Data Structures + Asymptotic Analysis + Algorithmic Patterns = Problem Solving Mastery",
        "Every complex system—from Google Maps routing (Dijkstra) to Database indexes (B+ Trees)—runs on these exact fundamentals.",
        "print('DSA 10-Chapter Revision Complete!')",
        "DSA 10-Chapter Revision Complete!",
        "Combine this DSA handbook with Kunal Kushwaha, Abdul Bari, and Take U Forward lectures in OpenPath!",
        "Final Check: Can you derive complexity and edge cases for Binary Search, BFS/DFS, Heap, and 0/1 Knapsack?",
        diagram={"type": "flow", "caption": "Complete DSA Map", "nodes": ["Complexity", "Linear DS", "Trees & Heaps", "Graphs", "DP"]})

    assert len(p) == 50, f"Expected 50 pages, got {len(p)}"
    return p
