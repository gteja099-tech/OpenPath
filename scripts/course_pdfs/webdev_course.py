"""50 unique handwritten-style classroom notebook pages for HTML, CSS & JavaScript."""


def get_pages():
    p = []

    def add(ch, ch_title, title, concept, formula, analogy, code, output, important, practice, diagram=None, example_title="Web Code Example"):
        p.append({
            "chapter": ch, "chapter_title": ch_title, "title": title,
            "concept": concept, "formula": formula, "analogy": analogy,
            "diagram": diagram, "example_title": example_title,
            "code": code, "output": output, "important": important, "practice": practice,
        })

    # Ch 1: Web Foundations & HTML5 (1-5)
    add(1, "Web Basics & HTML5 Semantics", "How the Web Works (DNS, HTTP, Browser)",
        "Typing a URL resolves its server IP via DNS, opens TCP/TLS, sends an HTTP GET request, and receives HTML, CSS, and JavaScript that the browser parses into DOM + CSSOM to paint pixels.",
        "Client Request (GET /index.html) -> Server Response (200 OK + HTML)",
        "Ordering from a restaurant menu: your table request reaches the kitchen (server), which delivers structured plates back.",
        "GET /index.html HTTP/1.1\nHost: localhost:5173\n--> HTTP/1.1 200 OK (Content-Type: text/html)",
        "Browser receives HTML -> builds DOM Tree -> loads CSS & JS -> Renders Page",
        "Render-blocking scripts without 'defer' pause HTML parsing—put scripts with 'defer' in <head> or at bottom of <body>.",
        "Interview Q: What do HTTP status codes 200, 301, 404, 500 mean?",
        diagram={"type": "flow", "caption": "Browser Render Pipeline", "nodes": ["HTML -> DOM", "CSS -> CSSOM", "Render Tree", "Paint Screen"]})

    add(1, "Web Basics & HTML5 Semantics", "HTML5 Document Skeleton & Metadata",
        "<!DOCTYPE html> switches the browser into standards mode. <head> carries charset, responsive viewport meta tag, and <title>, while <body> holds visible page landmarks.",
        "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\" />",
        "The title page and table of contents (<head>) before the visible chapters (<body>).",
        "<!DOCTYPE html>\n<html lang=\"en\">\n<head>\n  <meta charset=\"UTF-8\" />\n  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\" />\n  <title>OpenPath Notes</title>\n</head>\n<body><h1>Hello Web</h1></body>\n</html>",
        "Valid accessible HTML5 page scaled properly on mobile & desktop",
        "Always include lang=\"en\" on <html> and viewport meta tag—omitting viewport makes mobile browsers zoom pages down unreadably!",
        "Practice: Explain why UTF-8 charset is essential for Telugu & Hindi content.")

    add(1, "Web Basics & HTML5 Semantics", "Headings, Paragraphs, Links & Images",
        "Use hierarchical headings <h1>..<h6> (only one main h1 per page), <a href> hyperlinks (with descriptive link text), and <img src alt> with descriptive alt attributes for screen readers and broken-image fallback.",
        "<a href=\"/explore\">Explore Courses</a>  |  <img src=\"chart.png\" alt=\"Weekly chart\" />",
        "Chapter headlines, clickable cross-references, and photo captions read aloud for blind readers.",
        "<article>\n  <h1>Python Arrays</h1>\n  <p>Read <a href=\"/docs\">the Python reference</a>.</p>\n  <img src=\"diagram.png\" alt=\"Memory blocks showing marks[0..3]\" />\n</article>",
        "Screen-reader accessible heading, link, and image description",
        "Never skip heading levels (e.g., h1 straight to h4) just for smaller text—style sizes with CSS instead!",
        "Q: When should alt=\"\" (empty string) be used? Ans: Purely decorative icons so screen readers skip noise.")

    add(1, "Web Basics & HTML5 Semantics", "Semantic HTML5 Landmarks",
        "Semantic tags (<header>, <nav>, <main>, <article>, <section>, <aside>, <footer>) communicate meaning directly to screen readers and search engines instead of nested meaningless <div> tags.",
        "Prefer <main>, <nav>, <button> over clickable <div onClick>",
        "Labeling rooms Kitchen, Bedroom, Study instead of naming every room 'Box 1, Box 2, Box 3'.",
        "<header><nav aria-label=\"Main nav\">...</nav></header>\n<main id=\"main-content\">\n  <section><h2>Featured Courses</h2></section>\n</main>\n<footer>Copyright OpenPath</footer>",
        "Keyboard users can jump straight to Main landmark cleanly",
        "Native <button> gives Enter/Space activation and focus ring for free; never fake buttons with <div> unless unavoidable.",
        "Practice: Refactor a <div>-heavy card layout into <article>, <header>, and <section>.")

    add(1, "Web Basics & HTML5 Semantics", "Accessible HTML Forms, Labels & Validation",
        "Forms collect input via <label for='id'> bound explicitly to <input id='id'>, native types (email, number, password), required/minlength validation, and aria-describedby error hints.",
        "<label for=\"email\">Email</label><input id=\"email\" type=\"email\" required />",
        "Printed admission forms with clear line labels next to every blank box.",
        "<form>\n  <label for=\"topic\">Course Topic</label>\n  <input id=\"topic\" name=\"topic\" type=\"text\" required minlength=\"3\" />\n  <button type=\"submit\">Search</button>\n</form>",
        "Clicking label focuses input; invalid blank input blocks submit cleanly",
        "Never rely ONLY on placeholder text instead of <label>—placeholders disappear as soon as the user types!",
        "Interview Q: What is the difference between GET and POST form submissions?")

    # Ch 2: HTML Media, ARIA & CSS Core (6-10)
    add(2, "ARIA Accessibility & CSS Foundations", "Tables, Media Elements & ARIA Attributes",
        "Data tables use <table>, <thead>, <th scope='col'> for screen-reader headers. Audio/video embed native <track kind='captions'> subtitles, while aria-live announces dynamic status updates.",
        "<th scope=\"col\">Topic</th>   |   role=\"status\" aria-live=\"polite\"",
        "Subtitles and audio descriptions letting every learner access multimedia equally.",
        "<video controls>\n  <source src=\"lesson.mp4\" type=\"video/mp4\" />\n  <track kind=\"captions\" src=\"en.vtt\" srclang=\"en\" label=\"English\" default />\n</video>",
        "HTML5 video player with toggleable English closed captions",
        "First rule of ARIA: use native semantic HTML (<button>, <nav>) BEFORE reaching for ARIA roles!",
        "Practice: Explain difference between aria-live=\"polite\" and role=\"alert\".")

    add(2, "ARIA Accessibility & CSS Foundations", "CSS Selectors, Cascade & Specificity",
        "CSS matches HTML via element (p), class (.card), id (#hero), attribute ([type='email']), and pseudo-class (:hover, :focus-visible). Specificity resolves conflicts: Inline > ID (100) > Class (10) > Element (1).",
        "Specificity tuple: (Inline, #ID, .Class/Attr, Element)",
        "Company policy hierarchy: specific person ID order overrides department class rule, which overrides company default.",
        ".btn { background: gray; color: white; }\n.btn-primary { background: #0E4F4A; } /* Later same specificity wins! */\n#submit-btn { background: #083F3B; } /* ID beats class */",
        "Color resolves by specificity + source order cleanly",
        "Avoid '!important' hacks—keep CSS maintainable using clean single-class selectors like '.op-btn-primary'.",
        "Q: Which wins: 'div.card p' (0,1,2) or '.title' (0,1,0)? Ans: 'div.card p' has higher element weight!")

    add(2, "ARIA Accessibility & CSS Foundations", "Colors, Contrast, Typography & Relative Units",
        "Accessible designs pair legible font sizes (>= 14-16px body), comfortable line-height (1.5), relative units (rem, %, vw/vh instead of rigid fixed px everywhere), and WCAG AA color contrast (>= 4.5:1).",
        "1rem = root <html> font size (16px)  |  Contrast >= 4.5:1 for normal text",
        "Zooming text cleanly scales rem-spaced buttons & cards proportionally without crowding.",
        ":root { font-size: 16px; }\nbody { font-family: 'Inter', sans-serif; line-height: 1.6; color: #191919; }\nh1 { font-size: 2rem; } /* 32px scaled accessibly */",
        "Scales seamlessly when users increase browser default font size",
        "Always check light-grey placeholder text contrast and dark-mode contrast ratios too.",
        "Exercise: Convert 24px margin and 14px font into rem relative to a 16px root.")

    add(2, "ARIA Accessibility & CSS Foundations", "The CSS Box Model & box-sizing: border-box",
        "Every HTML box wraps Content -> Padding -> Border -> Margin. Default content-box ADDS padding/border outside width; setting 'box-sizing: border-box' makes declared width include padding and border!",
        "* { box-sizing: border-box; }  // prevents unexpected width overflow!",
        "Measuring a framed painting: content-box measures glass only, border-box measures total frame edge-to-edge.",
        ".card {\n  box-sizing: border-box;\n  width: 300px; padding: 20px; border: 2px solid #E8E8E5;\n} /* Total rendered width stays EXACTLY 300px! */",
        "Box stays exact 300px width without breaking 2-column grid math",
        "Forgetting border-box is the #1 beginner cause of 100%-width + padding overflowing sideways!",
        "Practice: Calculate total outer box width when width=200px, padding=15px, border=5px under content-box (240px) vs border-box (200px).",
        diagram={"type": "layers", "caption": "CSS Box Model (Outer -> Inner)", "nodes": ["Margin (Transparent outer gap)", "Border", "Padding (Inner cushion)", "Content (Text / Image)"]})

    add(2, "ARIA Accessibility & CSS Foundations", "CSS Display & Positioning (Relative, Absolute, Fixed, Sticky)",
        "block takes full line, inline flows inline, and inline-block allows padding/height. Position controls placement: relative (offset from self), absolute (relative to nearest positioned ancestor), fixed (viewport), sticky (scroll threshold).",
        "Parent { position: relative; } + Child { position: absolute; right: 12px; }",
        "Fixed is the floating chatbot button pinned to bottom-right; sticky is a notebook header staying at top while scrolling.",
        ".fab {\n  position: fixed; right: 24px; bottom: 24px;\n  width: 58px; height: 58px; border-radius: 50%;\n}",
        "Circular 58px button stays fixed cleanly at bottom-right corner",
        "Absolute elements leave normal document flow—reserve fixed/absolute for floating widgets/badges so main content never overlaps.",
        "Q: Relative to what does position: absolute position itself if no ancestor sets position? Ans: Initial containing block (viewport).")

    # Ch 3: Modern Layout, Responsive & UI Systems (11-15)
    add(3, "Flexbox, Grid & Responsive Design", "CSS Flexbox (1-Dimensional Alignment)",
        "Flexbox lays out items along ONE main axis (row or column) via 'display: flex', distributing space with justify-content (main axis) and align-items (cross axis), plus gap and flex-wrap.",
        "display: flex; justify-content: space-between; align-items: center; gap: 12px;",
        "Threading beads onto one elastic string where spaces expand cleanly between beads.",
        ".navbar { display: flex; justify-content: space-between; align-items: center; gap: 16px; }\n.child-shrink { min-width: 0; } /* prevents flex text overflow! */",
        "Logo left, links/avatar right centered vertically across any bar height",
        "Remember 'min-width: 0' on flex children holding wide content/canvases—otherwise browsers let flex items expand wider than the viewport!",
        "Practice: Center a card both horizontally and vertically using 3 lines of Flexbox.",
        diagram={"type": "flow", "caption": "Flex Main Axis (Row)", "nodes": ["Brand Logo", "-- justify-content: space-between --", "Profile & Bell"]})

    add(3, "Flexbox, Grid & Responsive Design", "CSS Grid (2-Dimensional Responsive Grids)",
        "CSS Grid controls rows AND columns simultaneously via grid-template-columns, fr fractions, minmax(), and repeat(auto-fit, ...), making responsive card galleries effortless without media queries.",
        "grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 20px;",
        "An egg carton or chessboard managing vertical tracks and horizontal rows together.",
        ".course-grid {\n  display: grid;\n  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));\n  gap: 20px;\n}",
        "4 cols on 1440px, 2 cols on tablet, 1 col on 375px phone automatically",
        "Use minmax(0, 1fr) inside columns so long unbroken URLs or code snippets never blow out a grid track!",
        "Interview Q: When choose Flexbox vs CSS Grid? Ans: Flexbox for 1D toolbars/rows; Grid for 2D page layouts and card galleries.")

    add(3, "Flexbox, Grid & Responsive Design", "Responsive Design & Media Queries",
        "Media queries adapt styles at screen breakpoints (375px mobile, 768px tablet, 1024px+ laptop). Mobile-first design starts clean on narrow viewports and enhances layout columns upward.",
        "@media (max-width: 767px) { .sidebar { transform: translateX(-100%); } }",
        "Folding a wide dining table seamlessly down into a compact laptop desk in smaller rooms.",
        ".split { display: grid; grid-template-columns: 1fr 400px; gap: 20px; }\n@media (max-width: 991px) { .split { grid-template-columns: 1fr; } }",
        "Side-by-side desktop PDF+Chat shifts cleanly to stacked layout on mobile",
        "Test scrollWidth <= clientWidth at 320px and 375px so phones NEVER require horizontal sideways scrolling!",
        "Exercise: Write a responsive rule converting a horizontal toolbar to wrapping pills below 640px.")

    add(3, "Flexbox, Grid & Responsive Design", "CSS Custom Properties (Variables) & Transitions",
        "CSS variables (--op-teal: #0E4F4A) centralize theme tokens for instant light/dark/high-contrast switching. Transitions animate hover states smoothly while respecting prefers-reduced-motion.",
        ":root { --op-teal: #0E4F4A; }  |  background: var(--op-teal);",
        "Master paint swatches in a studio—changing one bucket updates every matching accent across 20 pages.",
        ":root { --brand: #0E4F4A; --surface: #FFFFFF; }\n.btn { background: var(--brand); transition: background 0.16s ease; }\n@media (prefers-reduced-motion: reduce) { * { transition: none !important; } }",
        "Smooth accessible theme system honoring OS motion sensitivity",
        "Always support @media (prefers-reduced-motion: reduce) on an inclusive educational platform!",
        "Practice: Toggle a 'data-theme=\"dark\"' CSS rule overriding --surface and --text cleanly.")

    add(3, "Flexbox, Grid & Responsive Design", "Focus Rings, Touch Targets & UI Polish",
        "Keyboard users navigate via Tab requiring crisp ':focus-visible' outlines (never 'outline: none;' without replacement!). Mobile interactive buttons should stay >= 40-44px tall for comfortable tapping.",
        "a:focus-visible, button:focus-visible { outline: 2.5px solid #0E4F4A; }",
        "Illuminated crosswalk buttons so both mouse users and keyboard/touch users clearly see active selection.",
        "button:focus-visible {\n  outline: 2.5px solid #0E4F4A;\n  outline-offset: 2px;\n}",
        "Clear high-contrast focus ring appears for Tab navigation without noisy mouse click borders",
        "Using ':focus-visible' gives clean rings to keyboard Tab users while keeping mouse clicks tidy!",
        "Check: Can you open the OpenPath sidebar, filter bar, and AI chatbot using Tab and Enter alone?")

    # Ch 4: JavaScript Fundamentals & Modern ES6+ (16-20)
    add(4, "JavaScript Core & Modern Arrays", "Variables (let, const, var) & Data Types",
        "Modern JS uses block-scoped const (default, no reassignment) and let (when variable updates), avoiding function-scoped var hoisting bugs. Primitives: string, number, boolean, undefined, null, symbol, bigint.",
        "Prefer const by default; use let only for counters/reassignments; NEVER var",
        "const is a locked nameplate; let is a whiteboard variable slot inside one block.",
        "const course = 'Web Dev';\nlet completed = 2;\ncompleted += 1;\nconsole.log(`${course}: ${completed} modules | typeof null =`, typeof null);",
        "Web Dev: 3 modules | typeof null = object",
        "const prevents REASSIGNING the variable binding, though objects/arrays held by const can still mutate properties/items.",
        "Interview Q: Difference between null and undefined? Ans: undefined means uninitialized/missing; null is intentional empty value.")

    add(4, "JavaScript Core & Modern Arrays", "Operators, Strict Equality (===) & Truthy/Falsy",
        "Loose equality '==' performs surprising type coercion ('5' == 5 is true, '' == 0 is true). ALWAYS use strict equality '===' and '!==' checking BOTH value and type.",
        "6 Falsy values in JS: false, 0, '', null, undefined, NaN  (Everything else is Truthy!)",
        "Strict === verifies both passenger ID and ticket number match; == guesses loosely across formats.",
        "console.log(5 === '5', 5 == '5');\nconst title = '';\nconsole.log('Display:', title || 'Untitled');",
        "false true\nDisplay: Untitled",
        "Beware: empty array [] and empty object {} are TRUTHY in JavaScript! Always check 'arr.length > 0'.",
        "Practice: Explain Nullish Coalescing (x ?? 'default') vs Logical OR (x || 'default') when x = 0.")

    add(4, "JavaScript Core & Modern Arrays", "Functions, Arrow Syntax & Default Parameters",
        "Functions are first-class values declared with function statements or concise arrow expressions '(a, b) => a + b'. Default parameters replace verbose fallback checks.",
        "const calcPct = (done, total = 1) => Math.round((done / total) * 100);",
        "Short lambda arrows make inline array transforms and React event handlers readable.",
        "const formatDuration = (mins = 0) => `${mins} min${mins === 1 ? '' : 's'}`;\nconsole.log(formatDuration(1), '|', formatDuration(45));",
        "1 min | 45 mins",
        "Arrow functions inherit 'this' lexically from surrounding scope and do NOT have their own 'arguments' or 'new' constructor.",
        "Q: Difference between function declaration hoisting and const arrow function? Ans: function declarations hoist above calls; const hits Temporal Dead Zone until initialized.")

    add(4, "JavaScript Core & Modern Arrays", "Modern Array Methods (map, filter, find, reduce)",
        "map() transforms every item 1-to-1; filter() keeps matching items; find() stops at the first match; reduce() aggregates into a single total/object—all WITHOUT mutating the original array.",
        "arr.filter(...).map(...) returns brand-new array leaving arr untouched",
        "A conveyor belt inspecting (filter), packaging (map), and totaling (reduce) fruit crates cleanly.",
        "const res = [{t:'JS', p:50}, {t:'CSS', p:20}, {t:'HTML', p:15}];\nconst longTitles = res.filter(r => r.p >= 20).map(r => r.t);\nconst totalPages = res.reduce((sum, r) => sum + r.p, 0);\nconsole.log(longTitles, 'Total:', totalPages);",
        "[ 'JS', 'CSS' ] Total: 85",
        "Unlike React state updates, NEVER call .push() or .sort() directly on state arrays—create copies '[...arr]' first!",
        "Practice: Use .some() and .every() to test if all resources in an array are published.")

    add(4, "JavaScript Core & Modern Arrays", "Objects, Destructuring & JSON Serialization",
        "Objects store key-value pairs; destructuring unpacks fields cleanly ('const { title, format } = resource;'). JSON.stringify() and JSON.parse() convert between JS objects and API transport strings.",
        "const { id, title = 'Note' } = item;   |   JSON.parse(jsonStr)",
        "Unpacking labeled items directly out of a shipping box onto named variables on your desk.",
        "const video = { id: 46, title: 'DOM', meta: { mins: 18 } };\nconst { title, meta: { mins } } = video;\nconst raw = JSON.stringify({ title, mins });\nconsole.log(JSON.parse(raw).title, mins);",
        "DOM 18",
        "Always wrap JSON.parse(localStorage.getItem(...)) inside try/catch in case corrupted strings were saved!",
        "Interview Q: What does Optional Chaining 'user?.profile?.language ?? \"English\"' prevent? Ans: TypeError when reading properties of null/undefined.")

    # Ch 5: DOM Manipulation, Events & Storage (21-25)
    add(5, "DOM Manipulation, Events & Storage", "The Browser DOM Tree & Element Selection",
        "The Document Object Model (DOM) turns HTML into a live tree of element nodes accessible from JS via querySelector (first CSS match) and querySelectorAll (NodeList of all matches).",
        "document.querySelector('#search-input')   |   document.querySelectorAll('.op-card')",
        "A live family tree where JavaScript can locate any room or button by ID/class and inspect it.",
        "// Converting NodeList safely into Array for filter/map:\nconst titles = Array.from(document.querySelectorAll('.card h3')).map(el => el.textContent);\nconsole.log('Matched card count:', titles.length);",
        "Matched card count: N",
        "Prefer querySelector / getElementById over legacy getElementsByTagName—NodeList doesn't shift live while looping.",
        "Practice: Inspect an element's DOM path using Chrome DevTools Elements panel.")

    add(5, "DOM Manipulation, Events & Storage", "Updating Text, Classes & Attributes Safely",
        "Modify element text via element.textContent (safe against script injection!), CSS state via classList.add/remove/toggle, and accessibility flags via setAttribute('aria-expanded', ...).",
        "ALWAYS prefer el.textContent over el.innerHTML for user-entered strings!",
        "Writing clean plain chalk text onto a slate (textContent) rather than interpreting executable tags inside text (innerHTML XSS risk!).",
        "const badge = document.createElement('span');\nbadge.className = 'op-badge op-badge-teal';\nbadge.textContent = '<script>safe</script> text';\nconsole.log(badge.outerHTML);",
        "<span class=\"op-badge op-badge-teal\">&lt;script&gt;safe&lt;/script&gt; text</span>",
        "Setting untrusted strings into innerHTML causes Cross-Site Scripting (XSS) security vulnerabilities! textContent escapes HTML automatically.",
        "Q: Difference between innerText and textContent? Ans: innerText triggers CSS layout reflow and skips hidden text; textContent reads raw text fast.")

    add(5, "DOM Manipulation, Events & Storage", "Event Listeners, Bubbling & Event Delegation",
        "addEventListener reacts to clicks, inputs, and keydowns without overwriting earlier handlers. Events bubble upward from target child to ancestors, enabling 1 delegated listener on a parent list!",
        "list.addEventListener('click', e => { const btn = e.target.closest('button'); ... })",
        "One school reception desk catching bell rings from 50 classrooms instead of hiring 50 receptionists.",
        "// Event bubbling + e.preventDefault():\n// form.addEventListener('submit', (e) => { e.preventDefault(); submitForm(); });\nconsole.log('Delegation handles dynamically added items automatically!');",
        "Delegation handles dynamically added items automatically!",
        "Call e.preventDefault() inside form submit handlers so the browser doesn't reload the whole page; call e.stopPropagation() inside modal cards so backdrop clicks don't trigger.",
        "Practice: Build a keyboard Escape handler closing open dialogs cleanly.")

    add(5, "DOM Manipulation, Events & Storage", "Interactive Form Validation in JavaScript",
        "Client-side JS validates trimmed fields, email pattern, matching passwords, and field-level error ARIA text immediately before sending Axios requests—while backend Bean Validation enforces security server-side.",
        "Trim input -> Validate rules -> Show accessible role='alert' -> Re-validate on backend!",
        "Spell-checking your application at your desk (instant feedback) before the office registrar verifies official IDs.",
        "function validateForm({ title, url }) {\n  const errs = {};\n  if (!title.trim()) errs.title = 'Title required';\n  if (!url.startsWith('https://')) errs.url = 'HTTPS link required';\n  return errs;\n}\nconsole.log(validateForm({ title: '', url: 'http://bad' }));",
        "{ title: 'Title required', url: 'HTTPS link required' }",
        "NEVER trust client-side validation for security—attackers can bypass JS using curl or Postman directly!",
        "Exercise: Connect aria-invalid and aria-describedby dynamically on invalid input fields.")

    add(5, "DOM Manipulation, Events & Storage", "Browser Web Storage (localStorage vs sessionStorage)",
        "localStorage persists string key-value data across page refreshes and browser restarts (~5MB per origin); sessionStorage lasts only for that browser tab session (ideal for temporary UI consents).",
        "localStorage.setItem('key', value)  |  sessionStorage.setItem('consent', '1')",
        "localStorage is your home bookshelf; sessionStorage is your library desk scratchpad cleared when you close the tab.",
        "const prefs = { theme: 'light', fontScale: 1.1 };\nconst serialized = JSON.stringify(prefs);\nconsole.log('Saved payload:', serialized);",
        "Saved payload: {\"theme\":\"light\",\"fontScale\":1.1}",
        "NEVER store raw passwords, API keys, or secrets in localStorage—any script on the origin can read Web Storage!",
        "Q: How does OpenPath keep login alive on refresh? Ans: Restores saved JWT & user session cleanly with backend verification.")

    # Ch 6: Async JS, Promises & Fetch API (26-30)
    add(6, "Asynchronous JavaScript & APIs", "The Event Loop, Call Stack & Non-Blocking I/O",
        "JavaScript executes code single-threaded on one Call Stack, offloading timers/network waits to Browser Web APIs and scheduling callbacks through Microtask (Promises) & Macrotask queues.",
        "Execution priority: Synchronous Stack -> All Microtasks (Promises) -> Next Macrotask (setTimeout)",
        "A solo chef puts water on the stove (Web API), preps salad synchronously, checks timer microtasks first, then handles doorbells.",
        "console.log('1: Start');\nPromise.resolve().then(() => console.log('3: Microtask Promise'));\nconsole.log('2: Sync Done');",
        "1: Start\n2: Sync Done\n3: Microtask Promise",
        "Never block the JS main thread with heavy 5-second synchronous while loops—the entire UI & scroll will freeze!",
        "Interview Q: In what order print 'sync', 'setTimeout(0)', and 'Promise.resolve'? Ans: sync -> Promise -> setTimeout.",
        diagram={"type": "flow", "caption": "JS Event Loop Order", "nodes": ["Call Stack", "Microtasks (Promises)", "Task Queue (Timers)", "Paint UI"]})

    add(6, "Asynchronous JavaScript & APIs", "Callbacks, Pyramid of Doom & Promises",
        "A Promise represents an eventual async outcome in one of three states: pending, fulfilled (.then), or rejected (.catch). Chaining .then() flattens deeply nested callbacks.",
        "fetchData().then(res => transform(res)).catch(err => showError(err))",
        "A numbered restaurant buzzer—initially pending until buzzing either 'Meal Ready' or 'Sold Out'.",
        "const checkUrl = (ok) => new Promise((resolve, reject) => ok ? resolve('200 OK') : reject(new Error('404')));\ncheckUrl(true).then(v => console.log('Resolved:', v));",
        "Resolved: 200 OK",
        "Use Promise.all([p1, p2]) to wait for independent API calls concurrently instead of sequentially doubling load latency!",
        "Practice: Explain Promise.all vs Promise.allSettled when 1 of 3 parallel API requests fails.")

    add(6, "Asynchronous JavaScript & APIs", "Async / Await & Clean Error Handling",
        "'async function' lets you write asynchronous Promise steps synchronously with 'await' inside clean try / catch / finally blocks—making React data loading super readable.",
        "try { setLoading(true); const data = await apiCall(); } catch (e) { ... } finally { setLoading(false); }",
        "Reading sequential recipe instructions cleanly while pausing only at steps waiting on the oven.",
        "async function loadCourse(id) {\n  try {\n    const data = await Promise.resolve({ id, title: 'Java' });\n    return data.title;\n  } catch (err) { return 'Fallback'; }\n}\nloadCourse(1).then(console.log);",
        "Java",
        "Always reset loading states inside 'finally { setLoading(false); }' so spinners never hang permanently when an API fails!",
        "Q: What does an async function ALWAYS return? Ans: A Promise wrapping the returned value (or rejecting on uncaught throw).")

    add(6, "Asynchronous JavaScript & APIs", "Fetch API (GET, POST, Headers & Status Checks)",
        "fetch(url, options) makes HTTP requests natively. CRITICAL: fetch() ONLY rejects on network failure—HTTP 404 or 500 still resolve with response.ok === false, so ALWAYS check if (!res.ok)!",
        "const res = await fetch(url); if (!res.ok) throw new Error(res.status);",
        "Getting an envelope marked '404 Not Found' from the mail carrier still completes delivery—you must read the status stamp inside!",
        "// POST JSON pattern with Fetch:\nconst body = JSON.stringify({ title: 'PDF Study Note', content: 'Array notes' });\n// await fetch('/api/notes', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body });\nconsole.log('Fetch POST ready:', body);",
        "Fetch POST ready: {\"title\":\"PDF Study Note\",\"content\":\"Array notes\"}",
        "Unlike raw fetch(), Axios rejects automatically on 4xx/5xx status codes and auto-parses JSON responses.",
        "Practice: Write a fetch wrapper attaching Authorization Bearer JWT header automatically.")

    add(6, "Asynchronous JavaScript & APIs", "Connecting Frontend Widgets to REST APIs",
        "Robust API-connected UIs handle 4 explicit states cleanly: loading spinner, empty state, error retry banner, and populated data—plus abort/cleanup guards on fast navigation.",
        "4 UI States: Loading -> Error (+Retry) -> Empty State -> Populated View",
        "Showing a helpful 'No bookmarks yet' guide rather than leaving learners staring at a blank white rectangle.",
        "function uiState({ loading, error, items }) {\n  if (loading) return 'Spinner';\n  if (error) return 'Alert + Retry';\n  if (!items.length) return 'Helpful Empty State';\n  return `Render ${items.length} cards`;\n}\nconsole.log(uiState({ loading: false, error: '', items: [1, 2] }));",
        "Render 2 cards",
        "Always sanitize or pass explicit AbortController signals / cancellation booleans in React useEffect so stale slow responses don't overwrite newer filters!",
        "Exercise: Trace why a cancellation flag inside useEffect fixes race conditions when switching courses fast.")

    # Ch 7: Advanced JS & Debugging (31-35)
    add(7, "Advanced JS & Frontend Craft", "ES6 Modules (import / export) & Bundlers",
        "ES Modules split JS into cohesive files using named exports ('export function a') and default exports ('export default Component'). Vite bundles and tree-shakes unused exports cleanly for production.",
        "Named: import { askAi } from './aiApi'  |  Default: import PdfReader from './PdfReader'",
        "Keeping separate labeled kitchen drawers (spices, utensils) brought together automatically when cooking.",
        "// api/resourceApi.js -> export async function getResource(id) { ... }\n// Page.jsx -> import { getResource } from '../../api/resourceApi';\nconsole.log('ES Modules enable clean tree-shaking in Vite!');",
        "ES Modules enable clean tree-shaking in Vite!",
        "Named exports prevent accidental renaming bugs across imports; reserve default exports for main React page/component files.",
        "Q: What does tree-shaking mean in Vite / Rollup? Ans: Eliminating dead unimported code from final production bundles.")

    add(7, "Advanced JS & Frontend Craft", "Spread, Rest Parameters & Immutable Updates",
        "The '...' spread operator clones arrays/objects shallowly ('{ ...user, activeRole: \"REVIEWER\" }') cleanly without mutating original references—essential for React state updates.",
        "setItems(prev => [...prev, newItem]);   setForm(prev => ({ ...prev, title }));",
        "Photocopying a form with one updated field instead of scratching ink directly over last week's ledger.",
        "const user = { name: 'Teja', role: 'LEARNER' };\nconst switched = { ...user, activeRole: 'CONTRIBUTOR' };\nconsole.log(user.activeRole, '->', switched.activeRole);",
        "undefined -> CONTRIBUTOR",
        "Remember '{ ...obj }' is a SHALLOW copy—nested objects inside obj still share references unless spread too!",
        "Practice: Update item index 2 inside a React array state immutably using .map().")

    add(7, "Advanced JS & Frontend Craft", "Closures & Lexical Scope",
        "A closure happens when an inner function remembers variables from its outer lexical scope even after the outer function has returned—powering React hooks, private counters, and memoized callbacks.",
        "Inner function retains live reference to outer scope variables",
        "A backpack worn by a hiking guide carrying trail maps packed back at base camp.",
        "function makeCounter(start = 0) {\n  let count = start;\n  return () => ++count;\n}\nconst next = makeCounter(10);\nconsole.log(next(), next());",
        "11 12",
        "Watch out for stale closures in React useEffect/setInterval! Always include dependencies or functional state updaters 'setCount(c => c + 1)'.",
        "Interview Q: Why can missing dependencies in React useEffect cause stale data bugs? Ans: The effect callback closes over initial render values.")

    add(7, "Advanced JS & Frontend Craft", "Debouncing & Throttling User Input",
        "Debouncing delays running a function until X ms AFTER the user stops typing (ideal for live search API inputs). Throttling limits calls to at most once every X ms (ideal for scroll/video sync).",
        "Debounce: search bar (wait 300ms after keyup) | Throttle: scroll/video progress",
        "Waiting 1 second after someone stops talking before answering (debounce) vs checking clock once per 5 seconds (throttle).",
        "function debounce(fn, ms) {\n  let t; return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };\n}\nconsole.log('Debounce utility ready -> saves backend API calls!');",
        "Debounce utility ready -> saves backend API calls!",
        "Always clear pending timeouts on React component unmount to prevent calling callbacks after navigation.",
        "Practice: Throttle video resume-position saves cleanly every 5 seconds instead of every animation frame.")

    add(7, "Advanced JS & Frontend Craft", "Browser DevTools Debugging Workflow",
        "Chrome DevTools Console inspects JS errors/logs, Network tab verifies exact API status codes & JWT headers, Elements inspects Flexbox/Grid boxes, and Application inspects localStorage & Cookies.",
        "Console Errors + Network Payload/Response + Elements Box Model + Sources Breakpoints",
        "A mechanic's diagnostic scanner plugged straight into the engine while running live.",
        "// Quick interactive breakpoint & assertion trick:\n// console.table([{ step: 'Upload', ok: true }, { step: 'Approve', ok: true }]);\nconsole.log('Inspect Network tab whenever API responses surprise the UI!');",
        "Inspect Network tab whenever API responses surprise the UI!",
        "When an Axios call returns 401/403/422, open Network -> Fetch/XHR -> Response tab immediately to see the exact server error message!",
        "Exercise: Use DevTools Toggle Device Toolbar to inspect a page at 375x812 mobile width.")

    # Ch 8: Web Quality, Accessibility, Security & Performance (36-40)
    add(8, "Web Quality, Accessibility & Security", "WCAG Accessibility & Screen Reader Craft",
        "WCAG organizes accessibility around POUR: Perceivable (alt text, captions, contrast), Operable (keyboard Tab, focus, no keyboard traps), Understandable (clear errors), and Robust (valid ARIA/HTML).",
        "POUR: Perceivable | Operable | Understandable | Robust",
        "Building ramps, tactile signs, and captions upfront benefits wheelchair users, deaf learners, AND bright-sunlight mobile users alike!",
        "// Accessible interactive modal checklist:\n// role=\"dialog\" aria-modal=\"true\" aria-labelledby=\"modal-title\" + Escape closes!",
        "Verified modal accessibility pattern",
        "NEVER disable zoom ('user-scalable=no') in the viewport meta tag—low-vision learners depend on pinch-zoom!",
        "Practice: Audit a page for buttons lacking visible text or aria-label.")

    add(8, "Web Quality, Accessibility & Security", "Semantic SEO & Open Graph Fundamentals",
        "Search engines index clean semantic HTML (<main>, <h1>, unique <title>, <meta name='description'>), fast Largest Contentful Paint (LCP), clean canonical URLs, and valid heading order.",
        "<title>Course Name | OpenPath</title> + clean <h1> -> <h2> hierarchy",
        "Clear book cover titles and structured index chapters helping librarians catalog accurately.",
        "// Clean semantic hierarchy:\n// 1. Single <h1> per page\n// 2. Logical <h2> sections -> <h3> cards\n// 3. Descriptive anchor links ('Watch Python Loops Lecture', never 'Click here')",
        "Meaningful link labels help BOTH screen-reader users and search crawlers",
        "Never use 'Click here' or 'Read more' alone as link text—screen readers list links out of context!",
        "Q: Why does fast initial HTML/CSS help both SEO and rural mobile learners? Ans: Low bandwidth + faster first paint.")

    add(8, "Web Quality, Accessibility & Security", "Frontend Performance & Low-Bandwidth Craft",
        "Optimize for 2G/3G networks by self-hosting crisp subsets (Inter WOFF2), lazy-rendering large PDF pages one page at a time, compressing images, and avoiding redundant heavy JS dependencies.",
        "Render ONLY visible active PDF page (1/50), NOT all 50 canvases upfront!",
        "Downloading only Chapter 1's map right now instead of printing 50 poster rolls onto a phone's memory.",
        "// OpenPath PDF page-by-page rule:\n// pdfDoc.getPage(pageNumber) renders ONLY current active page!\nconsole.log('50-page PDF stays smooth with O(1) active canvas RAM.');",
        "50-page PDF stays smooth with O(1) active canvas RAM.",
        "Cancel stale PDF.js render tasks ('renderTask.cancel()') when users flip pages quickly to avoid canvas race glitches!",
        "Practice: Measure bundle size in Vite ('npm run build') and explain how gzip size impacts mobile loads.")

    add(8, "Web Quality, Accessibility & Security", "Web Security Basics (XSS, CSRF & CORS)",
        "XSS injects malicious scripts into rendered DOM—prevent via escaping / React JSX text interpolation / URL scheme validation (allow http/https only, NEVER javascript:). CORS lets backends restrict allowed frontend origins explicitly.",
        "Block 'javascript:' links + Avoid dangerouslySetInnerHTML + Strict Backend CORS Origins",
        "Airport border check verifying both origin passport (CORS) and luggage contents (XSS sanitization).",
        "const isSafeUrl = (u) => /^https?:\\/\\//i.test(u) || u.startsWith('/');\nconsole.log('Safe?', isSafeUrl('https://youtube.com'), '| Bad?', isSafeUrl('javascript:alert(1)'));",
        "Safe? true | Bad? false",
        "NEVER embed secret AI API keys or DB credentials inside frontend '.env' (VITE_*)—browser code is publicly visible to anyone!",
        "Interview Q: Why must CORS be enforced by the browser + backend rather than JS? Ans: Prevents unauthorized websites from calling authenticated endpoints from your browser.")

    add(8, "Web Quality, Accessibility & Security", "Component State Architecture & Clean Code",
        "Divide pages into small single-responsibility components (Toolbar, Card, Modal), hoist shared state only as high as needed, and keep pure helpers testable outside React DOM.",
        "Pure Utils (unit tested fast) + Reusable Presentational Components + Clean API Layer",
        "Separating bicycle wheels, chain, and frame so one worn tire swaps cleanly without rebuilding the whole bike.",
        "// Example clean separation:\n// utils/speechCleaner.js (pure tested logic)\n// components/ReadAloudControls.jsx (UI controls)",
        "Modular architecture tested cleanly by Vitest",
        "Always check empty/error/loading cases in components so undefined API fields never throw TypeError crashes.",
        "Practice: List 3 benefits of keeping Axios API calls inside frontend/src/api/ rather than inline inside JSX.")

    # Ch 9: Mini-Project (41-45)
    add(9, "Project: Interactive Study Board", "Project Architecture & HTML Layout (Part 1)",
        "Build a complete Interactive Study Task Board with semantic HTML5 landmarks, add-task form, status filter tabs, and live counter.",
        "Header + Accessible Form + Filter Tabs + Live Task List + LocalStorage Persistence",
        "Putting Chapters 1-8 together into an authentic single-file web application.",
        "<section aria-label=\"Task Board\">\n  <form id=\"task-form\"><input id=\"task-title\" required /><button>Add</button></form>\n  <ul id=\"task-list\"></ul>\n</section>",
        "Accessible skeleton ready for CSS styling and JS interactivity",
        "Design HTML structure BEFORE writing CSS or JS so keyboard navigation works cleanly right from step 1.",
        "Step 1 Task: Wire explicit <label> and focus styles cleanly.")

    add(9, "Project: Interactive Study Board", "CSS Layout & Responsive Styling (Part 2)",
        "Style the Study Board using OpenPath's neutral background, white surface cards, 1px borders, Deep Teal buttons, and Flexbox alignment that adapts neatly down to 375px phones.",
        "Max-width 720px centered | Card padding 16px | Mobile stack below 600px",
        "Giving structural HTML walls clean white paint, tidy trim, and comfortable breathing room.",
        ".board { max-width: 720px; margin: 24px auto; padding: 16px; }\n.task-row { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 12px; border: 1px solid #E8E8E5; border-radius: 10px; background: #FFF; }",
        "Spacious clean cards with aligned delete/toggle actions",
        "Keep long task titles wrap-safe ('word-break: break-word; min-width: 0;') so mobile cards never overflow.",
        "Step 2 Task: Add distinct subtle completed styling without lowering contrast below WCAG AA.")

    add(9, "Project: Interactive Study Board", "JS State Rendering & DOM Events (Part 3)",
        "Manage tasks cleanly inside a JS array, render DOM items via createElement + textContent (zero XSS), and handle toggle/delete clicks cleanly through one delegated listener.",
        "State Array -> render() builds DOM cleanly via textContent",
        "Updating the central clipboard ledger first, then refreshing the whiteboard cleanly from that single source of truth.",
        "const tasks = [{ id: 1, text: 'Revise Flexbox', done: false }];\ntasks[0].done = !tasks[0].done;\nconsole.log('Completed count:', tasks.filter(t => t.done).length);",
        "Completed count: 1",
        "Never duplicate state across hidden DOM attributes and JS arrays—render directly from the JS state array cleanly!",
        "Step 3 Task: Implement filter tabs (All / Pending / Done).")

    add(9, "Project: Interactive Study Board", "LocalStorage Persistence & Error Safety (Part 4)",
        "Persist task updates to localStorage via JSON.stringify and hydrate cleanly inside try/catch on startup so refreshes preserve user progress automatically.",
        "save() -> localStorage.setItem | load() -> try { JSON.parse } catch { [] }",
        "Saving progress into a lockbox drawer whenever checkboxes flip so reloading restores everything.",
        "function safeParse(raw) {\n  try { const v = JSON.parse(raw); return Array.isArray(v) ? v : []; }\n  catch { return []; }\n}\nconsole.log(safeParse('[{\"id\":1}]'), '| Corrupt:', safeParse('{bad'));",
        "[ { id: 1 } ] | Corrupt: []",
        "Always check Array.isArray() after JSON.parse so unexpected data shapes never break '.map()'.",
        "Step 4 Task: Add a Clear Completed confirmation button.")

    add(9, "Project: Interactive Study Board", "Live API Integration & Testing (Part 5)",
        "Upgrade the Study Board from localStorage-only to fetching/saving tasks against a backend REST API with loading indicator, error retry, and keyboard accessibility verification.",
        "GET /api/tasks -> POST /api/tasks -> PATCH toggle -> DELETE item",
        "Graduating from a single-browser notebook to multi-device cloud database sync.",
        "async function syncToggle(id, current) {\n  // await apiClient.patch(`/tasks/${id}`, { completed: !current });\n  return !current;\n}\nsyncToggle(7, false).then(v => console.log('Synced completed:', v));",
        "Synced completed: true",
        "Disable submit buttons while an async POST is in flight to prevent double-creating duplicate records on impatient double-clicks!",
        "Step 5 Task: Test full keyboard Tab -> Type -> Enter -> Toggle -> Refresh flow.")

    # Ch 10: Snippets, Debugging, Interview & Revision (46-50)
    add(10, "Web Snippets, Debugging & Revision", "High-Utility Frontend Code Snippets",
        "Keep clean battle-tested patterns handy: copy-to-clipboard with fallback, URL validation, relative time formatting, and scroll-into-view.",
        "navigator.clipboard.writeText(txt).then(...).catch(...)",
        "A pocket toolkit of ready-made verified utilities.",
        "const pct = (part, whole) => (!whole ? 0 : Math.min(100, Math.round((part / whole) * 100)));\nconsole.log('Progress:', pct(4, 12) + '% | Edge 0/0:', pct(0, 0) + '%');",
        "Progress: 33% | Edge 0/0: 0%",
        "Always guard division by zero ('!whole ? 0 : ...') before displaying dashboard percentages!",
        "Practice: Write an HTML-safe highlighter splitting search query safely with escaped regex.")

    add(10, "Web Snippets, Debugging & Revision", "Common Frontend Bugs & How to Fix Them",
        "Spot and resolve classic bugs fast: horizontal mobile overflow (min-width:0 + border-box), stale React closures (functional updates), missing key props in loops, and CORS blocked headers.",
        "Broken Flexbox? Check min-width: 0 | API fails? Check Network status + response JSON",
        "A troubleshooting diagnostic table saving hours during hackathon crunches.",
        "// Buggy list key:\n// items.map((x, idx) => <Row key={idx} />) // breaks when reordering/deleting!\n// Fixed list key:\n// items.map(x => <Row key={x.id} />)\nconsole.log('Always use stable unique IDs for React list keys!');",
        "Always use stable unique IDs for React list keys!",
        "Never suppress ESLint React hook warnings lightly—missing useEffect dependencies cause subtle stale-data bugs.",
        "Debug Drill: How do you quickly find which element causes horizontal scroll on 375px mobile? Ans: Inspect elements with 'el.getBoundingClientRect().right > window.innerWidth'.")

    add(10, "Web Snippets, Debugging & Revision", "Top HTML, CSS & JS Interview Questions",
        "Common frontend interviews cover Semantic HTML, Box Model, Flexbox vs Grid, Specificity, Event Bubbling/Delegation, Event Loop, == vs ===, Closures, Promises vs async/await, and XSS/CORS.",
        "Know exact behavior + WHY each mechanism exists in real browsers",
        "Turning memorized definitions into practical engineering intuition.",
        "console.log('Event Delegation + Event Loop + Semantic A11y + CORS = Strong Interviews!');",
        "Event Delegation + Event Loop + Semantic A11y + CORS = Strong Interviews!",
        "Back up answers with concrete examples from your OpenPath project (e.g. 'Our PDF marquee & React chatbot used...').",
        "Interview Q: Explain why a React SPA needs SPA fallback routing (serving index.html for deep routes on page reload).")

    add(10, "Web Snippets, Debugging & Revision", "Web Development Practice Problems",
        "Hands-on UI + JS exercises spanning semantic accessibility, responsive Grid/Flex, array pipelines, async Fetch, and DOM interaction.",
        "Build without frameworks first so React feels transparent afterward!",
        "Practicing core JS & CSS directly sharpens everything you build in React & Vite.",
        "const filterResources = (list, lang) => list.filter(r => !lang || r.lang === lang);\nconsole.log(filterResources([{t:'A',lang:'English'},{t:'B',lang:'Telugu'}], 'Telugu'));",
        "[ { t: 'B', lang: 'Telugu' } ]",
        "1) Semantic accessible signup form. 2) 3-col responsive Grid collapsing to 1 col. 3) Debounced live search filter. 4) Async Fetch wrapper with timeout & retry.",
        "Build #3 and test with keyboard navigation only!")

    add(10, "Web Snippets, Debugging & Revision", "Complete HTML, CSS & JavaScript Revision Map",
        "End-to-end summary connecting HTML5 Semantics, CSS Box/Flex/Grid/Variables, Modern JS ES6+, DOM/Events, Async Fetch, and Accessibility directly into React applications.",
        "Semantic HTML Structure + CSS Responsive System + JS State & Fetch API",
        "Mastering the core browser triad makes React components, routing, and hooks intuitive.",
        "console.log('HTML + CSS + JS Foundation Complete!');",
        "HTML + CSS + JS Foundation Complete!",
        "Next step in OpenPath: Explore React components inside OpenPath frontend or study Spring Boot backend APIs!",
        "Final Check: Can you build a responsive, keyboard-accessible API-connected page from scratch?",
        diagram={"type": "flow", "caption": "Browser Engineering Stack", "nodes": ["HTML5 Semantics", "CSS Flex & Grid", "JS ES6+ & DOM", "Async Fetch", "Accessible UI"]})

    assert len(p) == 50, f"Expected 50 pages, got {len(p)}"
    return p
