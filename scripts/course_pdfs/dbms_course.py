"""50 unique handwritten-style classroom notebook pages for SQL & DBMS."""


def get_pages():
    p = []

    def add(ch, ch_title, title, concept, formula, analogy, code, output, important, practice, diagram=None, example_title="SQL / Schema Example"):
        p.append({
            "chapter": ch, "chapter_title": ch_title, "title": title,
            "concept": concept, "formula": formula, "analogy": analogy,
            "diagram": diagram, "example_title": example_title,
            "code": code, "output": output, "important": important, "practice": practice,
        })

    # Ch 1: DBMS Architecture & Models (1-5)
    add(1, "DBMS Foundations & Architecture", "File Processing Systems vs DBMS",
        "Flat file systems suffer from data redundancy, inconsistency, difficult querying, weak concurrency, and zero atomicity. A DBMS centralizes structured storage, constraints, transactions, and multi-user security.",
        "DBMS Benefits: Reduced Redundancy + ACID Safety + Fast Indexing + Security",
        "Replacing 10 scattered departmental spreadsheets (each drifting out of sync) with one synchronized college database.",
        "-- Relational DBMS guarantees single source of truth via keys:\nSELECT id, email FROM users WHERE role = 'LEARNER';",
        "Consistent, concurrent, indexed multi-user records in MySQL 8",
        "DBMS eliminates UNCONTROLLED redundancy; controlled foreign keys reuse IDs instead of duplicating full user names everywhere.",
        "Interview Q: Name 4 problems of traditional file systems solved cleanly by a Relational DBMS.")

    add(1, "DBMS Foundations & Architecture", "Three-Schema Architecture & Data Independence",
        "ANSI/SPARC separates External Level (user views), Conceptual Level (logical tables/constraints), and Physical Level (disk pages/B+ tree indexes). Changes below don't break queries above (Logical & Physical Data Independence).",
        "External Views <-> Conceptual Schema <-> Internal Physical Storage",
        "Adding a new index on disk (Physical) speeds up SELECT queries without changing a single SQL query or React screen!",
        "-- Logical view insulates consumers from underlying schema details:\nCREATE VIEW v_public_resources AS\nSELECT id, title, format FROM learning_resources WHERE published = 1;",
        "View v_public_resources hides internal file paths & audit columns",
        "Physical Data Independence is easier to achieve than Logical Data Independence because conceptual column drops affect applications.",
        "Practice: Explain Physical vs Logical Data Independence using an OpenPath example.",
        diagram={"type": "layers", "caption": "Three-Schema Architecture", "nodes": ["External Level (Views per User/Role)", "Conceptual Level (Tables & Keys)", "Physical Level (Disk Blocks & B+ Indexes)"]})

    add(1, "DBMS Foundations & Architecture", "SQL Sub-Languages: DDL, DML, DQL, DCL & TCL",
        "DDL defines schema (CREATE, ALTER, DROP, TRUNCATE); DML modifies rows (INSERT, UPDATE, DELETE); DQL queries data (SELECT); DCL manages permissions (GRANT, REVOKE); TCL controls transactions (COMMIT, ROLLBACK).",
        "DDL = Structure (Auto-commits!) | DML = Data Rows | TCL = Transaction Safety",
        "DDL builds the empty filing cabinets; DML files/updates folders inside; TCL saves or cancels the batch.",
        "-- Quick classification:\nCREATE TABLE notes (id BIGINT PRIMARY KEY, title VARCHAR(150)); -- DDL\nINSERT INTO notes VALUES (1, 'DBMS Ch1');                      -- DML\nCOMMIT;                                                       -- TCL",
        "Schema created, row inserted, transaction committed",
        "DDL commands like DROP and TRUNCATE auto-commit in MySQL and cannot simply be rolled back like DELETE!",
        "Q: Which SQL sub-language does TRUNCATE belong to—DML or DDL? Ans: DDL (deallocates data pages directly).")

    add(1, "DBMS Foundations & Architecture", "Database Users, Roles & Least Privilege",
        "DBAs manage backups, tuning, and user privileges; application services connect via dedicated least-privilege accounts (e.g., openpath_user on openpath_db only) rather than root.",
        "GRANT SELECT, INSERT, UPDATE, DELETE ON openpath_db.* TO 'openpath_user'@'localhost';",
        "Giving a library clerk keys to the circulation desk only—never master keys to the whole university vault.",
        "-- Verify current app database privileges safely:\nSHOW GRANTS FOR CURRENT_USER();",
        "Dedicated openpath_user scoped strictly to openpath_db",
        "NEVER configure Spring Boot to connect as MySQL 'root' in production!",
        "Practice: Why did OpenPath separate port 3306 Dedicated User from MySQL root?")

    add(1, "DBMS Foundations & Architecture", "Relational Model Concepts (Tuples, Attributes, Domains)",
        "Codd's Relational Model stores data in mathematical relations (Tables) with named columns (Attributes), rows (Tuples), column value rules (Domains), and unordered row sets identified by keys.",
        "Degree = # of columns | Cardinality = # of rows | NULL = unknown/missing",
        "A clean grid where every cell holds a single atomic value from its column's allowed domain.",
        "-- Checking relation degree and cardinality conceptually:\nSELECT COUNT(*) AS cardinality FROM learning_resources;",
        "cardinality = total rows stored in relation",
        "In SQL, NULL is NOT equal to 0 or ''—even 'NULL = NULL' evaluates to UNKNOWN (false)! Always use 'IS NULL' or 'IS NOT NULL'.",
        "Q: Difference between Relation Schema and Relation Instance? Ans: Schema is static structure; Instance is the current snapshot of rows.")

    # Ch 2: ER Modeling & Keys (6-10)
    add(2, "ER Modeling & Keys", "Entity-Relationship (ER) Model Building Blocks",
        "ER diagrams model real-world domains visually BEFORE creating SQL tables using Rectangles (Entity sets), Ovals (Attributes), Diamonds (Relationships), and lines showing participation constraints.",
        "Entity (Noun) -> Table  |  Attribute -> Column  |  Relationship -> FK / Join Table",
        "An architectural sketch drawn with boxes & diamonds before pouring MySQL concrete.",
        "-- Entities in OpenPath:\n-- [User] --(1:N)--> [LearningResource] --(1:N)--> [ResourcePdfPage]",
        "Clear conceptual blueprint translating cleanly into V1..V8 Flyway tables",
        "Multi-valued attributes (like user_roles!) CANNOT fit in a single scalar cell—convert them to a child table with a foreign key!",
        "Practice: Draw an ER fragment connecting Learner, Enrollment, LearningPath, and PathItem.",
        diagram={"type": "flow", "caption": "OpenPath Core ER Links", "nodes": ["User (1)", "-- submits -->", "LearningResource (N)", "-- has pages -->", "PdfPage (N)"]})

    add(2, "ER Modeling & Keys", "Attributes, Cardinality Ratios & Weak Entities",
        "Attributes classify into Simple vs Composite (full_name), Single vs Multi-valued (phones), Stored vs Derived (age from DOB). Cardinalities specify 1:1, 1:N, or M:N; Weak entities borrow identity from an owner entity.",
        "Cardinality: 1:1 | 1:N | M:N (M:N ALWAYS requires a Junction Table!)",
        "A dependent Ticket Item inside an Order cannot exist meaningfully without its parent Order.",
        "-- M:N User <-> LearningPath modeled via Enrollment junction table:\nCREATE TABLE enrollments (\n  id BIGINT PRIMARY KEY, learner_id BIGINT, learning_path_id BIGINT,\n  UNIQUE (learner_id, learning_path_id)\n);",
        "M:N cleanly normalized via unique composite pair on junction table",
        "M:N relationships NEVER embed cleanly as comma-separated IDs inside one text column—always use a junction table!",
        "Q: How is a Weak Entity represented in SQL? Ans: Composite primary key combining owner's FK + partial discriminator (plus ON DELETE CASCADE).")

    add(2, "ER Modeling & Keys", "Extended ER Features (ISA Specialization & Aggregation)",
        "Extended ER adds Superclass/Subclass ISA inheritance (e.g., Resource -> VideoResource / PdfResource), disjoint vs overlapping constraints, and aggregation when relationships relate to another relationship.",
        "ISA mapping choices: Single Table + Type Discriminator OR Subclass Joined Tables",
        "Categorizing vehicles into Cars and Bikes—either sharing one Vehicle table with nullable bike columns or joining subtables.",
        "-- OpenPath uses Single-Table with 'format' + nullable PDF/video columns:\nSELECT id, format, submission_method, page_count FROM learning_resources;",
        "Zero extra joins needed during fast Explore catalogue queries!",
        "Single-table inheritance avoids slow multi-table JOINs on every search query when most columns are shared.",
        "Practice: Compare Single-Table vs Class-Table Inheritance tradeoffs.")

    add(2, "ER Modeling & Keys", "Translating ER Diagrams to Relational Tables",
        "Follow systematic rules: Strong Entity -> Table; 1:N -> add parent's PK as FK on the 'N' side; M:N -> new junction table holding both FKs; Multi-valued attr -> separate table.",
        "Always place the Foreign Key on the MANY ('N') side of a 1:N relationship!",
        "Putting User_ID on every Book Loan row ('N' side) instead of squeezing 50 Book_IDs onto one User row.",
        "-- 1:N User -> StudyGoals:\nALTER TABLE study_goals ADD CONSTRAINT fk_goal_user FOREIGN KEY (learner_id) REFERENCES users(id);",
        "1 User owns N StudyGoals cleanly with referential integrity",
        "Index Foreign Key columns cleanly in MySQL so JOINs and cascade checks stay fast as rows scale!",
        "Exercise: Convert User(1) -- Bookmark(M:N) -- Resource(N) into exact CREATE TABLE DDL.")

    add(2, "ER Modeling & Keys", "Database Keys: Super, Candidate, Primary, Alternate & Foreign",
        "A Super Key uniquely identifies rows (minimal or with extras). Minimal Super Keys are Candidate Keys. One Candidate Key becomes Primary Key (NOT NULL + UNIQUE); others are Alternate Keys. Foreign Keys link to parent PKs.",
        "Super Key >= Candidate Key (minimal) -> Choose 1 Primary Key",
        "Passport# alone or Email alone are Candidate Keys; Student_ID becomes Primary Key; Department_ID linking Departments is Foreign Key.",
        "-- Users table keys:\n-- PK: id (surrogate BIGINT AUTO_INCREMENT)\n-- Candidate/Alternate Unique Key: email (UNIQUE)",
        "Surrogate BIGINT id + Natural UNIQUE email constraint",
        "Can a Primary Key accept NULL? NEVER—Entity Integrity forbids NULL in any part of a Primary Key!",
        "Interview Q: Difference between Primary Key and Unique Constraint? Ans: 1 PK per table & no NULLs allowed; multiple UNIQUE constraints allowed.")

    # Ch 3: Relational Algebra, Integrity & Normalization (11-15)
    add(3, "Relational Algebra & Normalization", "Relational Algebra Operations",
        "Relational Algebra forms the mathematical query core behind SQL: Select filters rows (sigma), Project picks columns (pi), Rename (rho), Set Union/Diff/Intersection, Cartesian Product (X), and Join (bowtie).",
        "SQL 'SELECT col WHERE cond' = pi_col( sigma_cond(Table) )",
        "Filtering index cards matching a condition first (sigma), then reading only the Title field (pi).",
        "-- Algebraic optimization: push Selection (WHERE) BEFORE Join!\nSELECT r.title, u.name FROM learning_resources r JOIN users u ON r.contributor_id = u.id WHERE r.published = 1;",
        "Filters published=1 early to shrink join input rows dramatically",
        "Relational Algebra operates on mathematical sets (duplicates removed), whereas SQL tables are multisets requiring DISTINCT explicitly.",
        "Practice: Express 'Find learner names enrolled in Python' using sigma, pi, and join.")

    add(3, "Relational Algebra & Normalization", "Integrity Constraints & Referential Actions",
        "Domain Constraints enforce types/CHECK; Entity Integrity bans NULL PKs; Referential Integrity requires every non-null FK value to match an existing parent PK—protected via RESTRICT, CASCADE, or SET NULL.",
        "ON DELETE CASCADE deletes child rows automatically; RESTRICT blocks orphan parent deletes",
        "Preventing deleting an author account if published course rows still point at that author—or cascading deletion cleanly for personal notes.",
        "FOREIGN KEY (resource_id) REFERENCES learning_resources(id) ON DELETE CASCADE",
        "Deleting a parent resource cleans orphan PDF page rows safely without dangling FKs",
        "Use ON DELETE CASCADE carefully! Never put CASCADE on financial/audit history unless intended.",
        "Q: What are the 3 anomalies prevented by proper schema constraints & normalization? Ans: Insertion, Update, and Deletion anomalies.")

    add(3, "Relational Algebra & Normalization", "Functional Dependencies & Attribute Closure",
        "A Functional Dependency X -> Y holds if knowing X uniquely determines Y. Computing X+ (attribute closure) systematically tests whether X is a Super Key or Candidate Key of a relation.",
        "If Closure(X)+ == All Attributes of Table R -> X is a Super Key!",
        "Knowing Aadhaar/Roll Number uniquely determines Student Name and Branch—not the reverse!",
        "-- FD example on R(A, B, C, D) with A -> B, B -> C, C -> D:\n-- Closure(A)+ = {A, B, C, D} => A is a Candidate Key!",
        "Closure algorithm confirms Candidate Keys cleanly for normalization proofs",
        "Remember Armstrong's Axioms: Reflexivity, Augmentation, and Transitivity let us derive ALL valid FDs!",
        "Exercise: Given FDs {AB->C, C->D, D->A}, find all Candidate Keys cleanly ({AB}, {BC}, {BD}).")

    add(3, "Relational Algebra & Normalization", "Normalization: 1NF & 2NF (Atomic & No Partial Dependency)",
        "1NF forbids multi-valued/nested attributes (atomic cells only). 2NF requires 1NF PLUS NO Partial Dependency—every non-prime attribute must depend on the ENTIRE composite Candidate Key, not just half of it.",
        "2NF Violation check: Partial dependency exists ONLY when Candidate Key has >= 2 attributes!",
        "Splitting CourseTitle out of (StudentID, CourseID, CourseTitle) so 'Java Programming' isn't updated in 500 student rows.",
        "-- Unnormalized: Enrollment(student_id, course_id, course_title)\n-- 2NF Fix: Courses(course_id PK, course_title) + Enrollment(student_id, course_id)",
        "Updates course title in ONE place instead of hundreds of enrollment rows!",
        "Any relation already in 1NF whose Candidate Keys are ALL single-attribute keys is AUTOMATICALLY in 2NF!",
        "Practice: Explain Insertion, Update, and Deletion anomalies in an unnormalized table.")

    add(3, "Relational Algebra & Normalization", "3NF & BCNF (Eliminating Transitive Dependencies)",
        "3NF eliminates Transitive Dependencies (NonPrime -> NonPrime): for every non-trivial X -> Y, either X is a Super Key OR Y is prime. BCNF strengthens this strictly: X MUST be a Super Key always!",
        "BCNF rule: For EVERY non-trivial FD X -> Y, X is a Super Key!",
        "Removing ZipCode -> City out of Student(ID, Zip, City) into ZipCity(Zip PK, City) so City doesn't change redundantly.",
        "-- 3NF/BCNF decomposition:\n-- Users(id PK, email, name)\n-- LearningResources(id PK, contributor_id FK, title) -- never stores contributor_email redundantly!",
        "Lossless-join decomposition eliminating update anomalies completely",
        "3NF is ALWAYS achievable with both Lossless Join AND Dependency Preservation; BCNF guarantees zero FD redundancy cleanly.",
        "Interview Q: Difference between 3NF and BCNF? Ans: 3NF permits non-superkey X -> prime attribute Y; BCNF requires X to ALWAYS be a Super Key.",
        diagram={"type": "layers", "caption": "Normal Forms Ladder", "nodes": ["1NF: Atomic Values", "2NF: No Partial Dependency", "3NF: No Transitive Dependency", "BCNF: LHS Always Super Key"]})

    # Ch 4: SQL DDL & Basic Queries (16-20)
    add(4, "SQL Schema & Core Queries", "SQL Data Types & CREATE TABLE",
        "MySQL offers exact numeric types (INT, BIGINT, DECIMAL(10,2)), strings (VARCHAR, TEXT), temporal types (DATE, DATETIME(6)), and BOOLEAN (TINYINT(1)). Prefer DECIMAL over FLOAT for exact money/hours!",
        "BIGINT AUTO_INCREMENT PRIMARY KEY | VARCHAR(n) | DECIMAL(10,2) | DATETIME(6)",
        "Choosing exact shelf dimensions before carpentry—DECIMAL avoids 0.1+0.2=0.300000004 floating-point drift!",
        "CREATE TABLE learning_modules (\n  id BIGINT AUTO_INCREMENT PRIMARY KEY,\n  title VARCHAR(180) NOT NULL,\n  hours DECIMAL(5,1) NOT NULL DEFAULT 1.0,\n  created_at DATETIME(6) NOT NULL\n);",
        "Table created cleanly with strict types & defaults",
        "Use utf8mb4 charset in MySQL so Telugu, Hindi, Tamil, and emojis store safely without truncation!",
        "Q: Why use VARCHAR(255) instead of CHAR(255) for titles? Ans: VARCHAR stores variable actual length (+1-2 bytes); CHAR pads spaces.")

    add(4, "SQL Schema & Core Queries", "SQL Constraints (NOT NULL, UNIQUE, CHECK, FK)",
        "Enforcing rules right inside the database protects data integrity even if multiple services or scripts connect simultaneously.",
        "PRIMARY KEY | NOT NULL | UNIQUE | CHECK (duration > 0) | FOREIGN KEY",
        "Guardrails built into the highway itself so bad data is blocked automatically regardless of driver.",
        "CREATE TABLE quiz_scores (\n  id BIGINT AUTO_INCREMENT PRIMARY KEY,\n  learner_id BIGINT NOT NULL,\n  score INT NOT NULL CHECK (score BETWEEN 0 AND 100),\n  UNIQUE KEY uk_learner (learner_id)\n);",
        "MySQL rejects score = 150 or duplicate learner_id immediately",
        "Name constraints explicitly (e.g., CONSTRAINT fk_notes_res ...) so Flyway migrations & error logs stay clean and readable.",
        "Practice: Write a Flyway ALTER statement adding a UNIQUE pair on (user_id, page_number).")

    add(4, "SQL Schema & Core Queries", "ALTER, DROP, DELETE vs TRUNCATE Comparison",
        "ALTER modifies columns/indexes on live tables safely (used inside incremental Flyway V7/V8 scripts). Know DELETE vs TRUNCATE vs DROP for interviews!",
        "DELETE (DML, WHERE, rollbackable) | TRUNCATE (DDL, fast all-rows) | DROP (removes table)",
        "DELETE removes selected notebooks from a drawer; TRUNCATE empties the whole drawer; DROP throws away the cabinet itself.",
        "-- Safe schema extension without losing existing rows:\nALTER TABLE learning_resources ADD COLUMN educator_name VARCHAR(120) NULL;",
        "Existing 46 rows preserved untouched with new nullable column",
        "In production, NEVER run DROP or TRUNCATE or un-WHERE'd DELETE without taking a verified backup first!",
        "Interview Q: Which leaves the table structure intact and resets AUTO_INCREMENT cleanly—DELETE or TRUNCATE? Ans: TRUNCATE.")

    add(4, "SQL Schema & Core Queries", "INSERT, UPDATE & Safe DELETE Operations",
        "INSERT adds records, UPDATE modifies matching rows (ALWAYS include WHERE!), and DELETE removes targeted rows. Soft-archiving via status='REJECTED'/published=0 preserves historical references cleanly.",
        "UPDATE tbl SET col = val WHERE id = ?;   -- NEVER omit WHERE!",
        "Archiving outdated catalogue flyers in a binder instead of shredding records needed by active bookmarks.",
        "INSERT INTO bookmarks (user_id, resource_id, created_at) VALUES (1, 46, NOW());\nUPDATE study_tasks SET completed = 1 WHERE id = 12 AND learner_id = 1;",
        "Single row inserted/updated safely scoped to owner user_id",
        "Include ownership predicates ('AND learner_id = ?') or service-layer ID checks so one user cannot modify another user's task!",
        "Practice: Write an INSERT ... ON DUPLICATE KEY UPDATE statement updating video resume progress.")

    add(4, "SQL Schema & Core Queries", "SELECT, WHERE, ORDER BY & Pagination (LIMIT/OFFSET)",
        "SQL evaluates clauses logically in strict order: FROM/JOIN -> WHERE -> GROUP BY -> HAVING -> SELECT -> ORDER BY -> LIMIT. Understanding logical execution explains why SELECT aliases can't appear in WHERE!",
        "Logical Execution Order: FROM -> WHERE -> GROUP BY -> HAVING -> SELECT -> ORDER BY -> LIMIT",
        "Picking raw ingredients first (FROM/WHERE), grouping trays (GROUP BY), labeling plates (SELECT), sorting & serving (ORDER BY/LIMIT).",
        "SELECT id, title, estimated_duration_minutes\nFROM learning_resources\nWHERE published = 1 AND difficulty_level = 'BEGINNER'\nORDER BY updated_at DESC\nLIMIT 12 OFFSET 0;",
        "Returns first page of 12 published beginner resources cleanly",
        "Always pair ORDER BY with LIMIT/OFFSET—without ORDER BY, paginated page 1 & page 2 row order is non-deterministic!",
        "Interview Q: Why can't a column alias defined in SELECT be referenced inside WHERE? Ans: WHERE executes BEFORE SELECT!")

    # Ch 5: Filtering, Aggregations & CASE (21-25)
    add(5, "SQL Filtering & Aggregations", "LIKE, IN, BETWEEN & Safe NULL Checks",
        "LIKE matches patterns ('%' any chars, '_' single char), IN tests set membership cleanly, BETWEEN checks inclusive ranges, and IS NULL / COALESCE handle missing values.",
        "WHERE title LIKE '%Python%'  |  COALESCE(subject, 'General')",
        "Wildcard searches let learners find 'Java Arrays' by typing partial keywords quickly.",
        "SELECT title, COALESCE(subject, topic) AS category\nFROM learning_resources\nWHERE published = 1 AND estimated_duration_minutes BETWEEN 10 AND 60;",
        "Readable category fallback even when legacy rows have NULL subject",
        "Leading wildcard LIKE '%java%' cannot use a standard B+ Tree prefix index—consider fulltext or indexed filter columns on large tables.",
        "Practice: Notice 'col NOT IN (1, NULL)' ALWAYS returns 0 rows in SQL! Explain why (x != NULL is UNKNOWN).")

    add(5, "SQL Filtering & Aggregations", "Aggregate Functions (COUNT, SUM, AVG, MIN, MAX)",
        "Aggregates summarize multiple rows into single metrics. CRITICAL: COUNT(*) counts ALL rows including NULLs; COUNT(col) skips NULL values!",
        "COUNT(*) counts all rows  |  COUNT(DISTINCT col) counts unique non-null values",
        "Counting total envelopes received (COUNT(*)) vs envelopes containing filled postal codes (COUNT(zip)).",
        "SELECT COUNT(*) AS total_courses, SUM(page_count) AS total_pages\nFROM learning_resources WHERE format = 'PDF' AND published = 1;",
        "Summarizes active PDF count and total pages directly inside MySQL",
        "AVG(col) ignores NULL rows completely—if missing scores should count as 0, write AVG(COALESCE(score, 0)).",
        "Q: How many rows does 'SELECT COUNT(*)' return on an empty table? Ans: 1 row with value 0!")

    add(5, "SQL Filtering & Aggregations", "GROUP BY & HAVING (Grouped Filtering)",
        "GROUP BY partitions rows into summary buckets by column value; WHERE filters individual rows BEFORE grouping, whereas HAVING filters whole summary buckets AFTER aggregation!",
        "WHERE filters BEFORE GROUP BY   |   HAVING filters AFTER GROUP BY",
        "Discarding expired tickets BEFORE sorting into city piles (WHERE), then keeping only piles having >= 5 tickets (HAVING).",
        "SELECT topic, COUNT(*) AS res_count, AVG(estimated_duration_minutes) AS avg_mins\nFROM learning_resources\nWHERE published = 1\nGROUP BY topic\nHAVING COUNT(*) >= 2\nORDER BY res_count DESC;",
        "Top topics having at least 2 approved resources with average duration",
        "Every non-aggregated column in SELECT MUST appear inside GROUP BY (enforced by MySQL ONLY_FULL_GROUP_BY mode)!",
        "Practice: Write a query listing contributors who uploaded more than 3 approved resources.")

    add(5, "SQL Filtering & Aggregations", "Scalar String, Numeric & Date Functions",
        "MySQL provides clean built-in transformations: LOWER/UPPER, TRIM, CONCAT, CHAR_LENGTH, ROUND, TIMESTAMPDIFF, and UTC_TIMESTAMP(6) matching OpenPath's UTC backend clock.",
        "LOWER(TRIM(email))  |  DATE(created_at)  |  UTC_TIMESTAMP(6)",
        "Formatting dates & emails identically before saving so timezone and casing bugs never duplicate logins.",
        "SELECT DATE(created_at) AS day, COUNT(*) AS sessions\nFROM study_sessions\nWHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)\nGROUP BY DATE(created_at);",
        "Actual 7-day daily study counts powering OpenPath Learner Dashboard!",
        "Avoid wrapping indexed date columns in functions like 'WHERE YEAR(created_at) = 2026'—write range bounds 'created_at >= \"2026-01-01\"' so indexes work!",
        "Practice: Calculate study streak days concisely from grouped study session dates.")

    add(5, "SQL Filtering & Aggregations", "Conditional Logic with CASE & Pivot Summaries",
        "CASE WHEN cond THEN val ELSE other END brings if-else conditional logic directly inside SQL SELECT/ORDER BY—creating instant analytics counts in a single scan.",
        "SUM(CASE WHEN status='APPROVED' THEN 1 ELSE 0 END) AS approved_cnt",
        "One single pass tallying Approved, Pending, and Changes Requested counters simultaneously instead of 3 separate queries.",
        "SELECT\n  SUM(CASE WHEN status = 'APPROVED' THEN 1 ELSE 0 END) AS approved,\n  SUM(CASE WHEN is_handwritten = 1 THEN 1 ELSE 0 END) AS handwritten\nFROM learning_resources;",
        "Single fast table scan returning reviewer analytics totals!",
        "Remember CASE evaluates conditions top-to-bottom and returns NULL if no WHEN matches and ELSE is omitted.",
        "Exercise: Classify durations into 'Quick (<15m)', 'Standard (15-45m)', and 'Deep (>45m)' using CASE.")

    # Ch 6: Joins & Subqueries (26-30)
    add(6, "SQL Joins & Subqueries", "INNER JOIN (Matching Records Across Tables)",
        "INNER JOIN pairs rows between two tables whenever the ON join condition matches, discarding unmatched rows on either side—connecting LearningResources -> Users or Enrollments -> Paths cleanly.",
        "SELECT a.*, b.col FROM A a INNER JOIN B b ON a.b_id = b.id;",
        "Matching student ID cards against enrollment slips—showing only students with matching enrollments.",
        "SELECT r.title, u.name AS contributor\nFROM learning_resources r\nINNER JOIN users u ON r.contributor_id = u.id\nWHERE r.published = 1;",
        "Pairs every published resource cleanly with its contributor display name",
        "ALWAYS specify join condition via ON! Omitting ON produces an accidental M x N Cartesian Cross Join!",
        "Q: Does INNER JOIN change order if tables swap left/right? Ans: Same rows returned; query optimizer chooses scan order.",
        diagram={"type": "flow", "caption": "SQL Join Overlap", "nodes": ["INNER: Match Only", "LEFT: All L + Match R", "RIGHT: Match L + All R"]})

    add(6, "SQL Joins & Subqueries", "LEFT, RIGHT & FULL OUTER JOIN",
        "LEFT JOIN keeps ALL rows from the left table and fills NULLs when no match exists on the right—essential for finding learners with 0 enrollments or resources with 0 ratings!",
        "Keep unmatched left rows? LEFT JOIN   |   Find missing match? WHERE right.id IS NULL",
        "Calling full classroom attendance: every registered student appears on sheet even if they submitted 0 assignments (NULL).",
        "SELECT r.title, COUNT(rt.id) AS rating_count\nFROM learning_resources r\nLEFT JOIN resource_ratings rt ON r.id = rt.resource_id\nWHERE r.published = 1\nGROUP BY r.id, r.title;",
        "Includes 0-rated newly published resources cleanly instead of hiding them!",
        "NEVER place a filter on the right-side column inside WHERE ('WHERE rt.score >= 4') on a LEFT JOIN—that converts it back into an INNER JOIN! Put it inside ON.",
        "Practice: Explain how UNION simulates FULL OUTER JOIN in MySQL (LEFT JOIN UNION RIGHT JOIN).")

    add(6, "SQL Joins & Subqueries", "Self Joins, Cross Joins & Hierarchical Data",
        "A Self Join joins a table to itself using distinct aliases—modeling manager-employee trees or OpenPath's PathItem prerequisite chain (item.prerequisite_item_id -> parentItem.id)!",
        "SELECT step.step_order, pre.step_order AS prereq FROM path_items step LEFT JOIN path_items pre ON step.prerequisite_item_id = pre.id;",
        "One roster list pairing each mentor buddy beside another employee from the same directory.",
        "SELECT cur.step_order, res.title, pre_res.title AS prerequisite_title\nFROM path_items cur\nJOIN learning_resources res ON cur.resource_id = res.id\nLEFT JOIN path_items pre ON cur.prerequisite_item_id = pre.id\nLEFT JOIN learning_resources pre_res ON pre.resource_id = pre_res.id;",
        "Shows exact step sequence & prerequisite title per course chapter",
        "Always give distinct short aliases (cur, pre) in self joins—unqualified column names raise 'Column is ambiguous' errors.",
        "Q: When is CROSS JOIN genuinely useful? Ans: Generating small date/slot combinations (e.g., 7 days x 3 time slots).")

    add(6, "SQL Joins & Subqueries", "Subqueries (Scalar, Column & Derived Tables)",
        "A subquery nests one SELECT inside WHERE, FROM, or SELECT. Non-correlated subqueries evaluate once cleanly; CTEs ('WITH summary AS (...)') improve readability of complex multi-step analytics.",
        "WITH course_stats AS (SELECT topic, COUNT(*) cnt FROM ...) SELECT ... FROM course_stats;",
        "Calculating the class average on a scratch note first, then listing everyone who scored above that single number.",
        "SELECT title, estimated_duration_minutes\nFROM learning_resources\nWHERE published = 1\n  AND estimated_duration_minutes > (SELECT AVG(estimated_duration_minutes) FROM learning_resources WHERE published = 1);",
        "Finds longer deep-dive resources exceeding platform average duration",
        "If an IN (...) subquery could return NULL, prefer NOT EXISTS over NOT IN so NULL never blanks out the whole NOT IN result!",
        "Practice: Rewrite a nested FROM subquery using a clean MySQL 8 Common Table Expression (WITH).")

    add(6, "SQL Joins & Subqueries", "Correlated Subqueries & EXISTS / NOT EXISTS",
        "A Correlated Subquery references columns from the outer query row-by-row. EXISTS short-circuits to TRUE immediately upon finding the first matching child row—often much faster than COUNT(*) > 0.",
        "WHERE EXISTS (SELECT 1 FROM progress p WHERE p.enrollment_id = e.id AND p.completed = 1)",
        "Checking 'Did this student submit AT LEAST ONE quiz?'—stop inspecting as soon as quiz #1 is found!",
        "SELECT r.id, r.title\nFROM learning_resources r\nWHERE r.published = 1\n  AND EXISTS (SELECT 1 FROM resource_pdf_pages p WHERE p.resource_id = r.id);",
        "Lists only published resources already indexed into cached searchable pages",
        "Prefer EXISTS / JOIN over correlated scalar subqueries inside SELECT on huge tables to avoid N+1 scan slowdowns.",
        "Interview Q: Compare IN vs EXISTS performance characteristics on small vs huge inner tables.")

    # Ch 7: Views, Indexes & Query Tuning (31-35)
    add(7, "Views, Indexing & Performance", "Views & Security / Simplification Benefits",
        "A View is a saved virtual query exposing simplified or restricted columns/rows to callers without duplicating stored bytes on disk—great for role-scoped analytics summaries.",
        "CREATE OR REPLACE VIEW name AS SELECT ...  // virtual, computes fresh dynamically",
        "A custom tinted window showing only safe approved rows & summary stats without giving raw ledger access.",
        "CREATE OR REPLACE VIEW v_course_overview AS\nSELECT lp.id, lp.title, COUNT(pi.id) AS step_count\nFROM learning_paths lp LEFT JOIN path_items pi ON lp.id = pi.learning_path_id\nGROUP BY lp.id, lp.title;",
        "Clean reusable SQL summary hiding multi-table join boilerplate",
        "Views don't automatically make heavy queries faster (unless materialized); indexes on underlying tables drive speed!",
        "Q: When is a SQL View updatable via UPDATE/INSERT? Ans: Simple 1-table views containing PK without DISTINCT, GROUP BY, or aggregates.")

    add(7, "SQL Joins & Subqueries", "Database Indexing & B+ Tree Internals",
        "Indexes build sorted balanced B+ Tree lookup structures mapping key values directly to disk row pointers—turning O(N) Full Table Scans into O(log N) seeks (millions of rows in ~3-4 disk hops!).",
        "B+ Tree: Internal keys route fast; ALL data pointers sit sorted at Leaf nodes linked horizontally!",
        "Book back-of-the-book alphabetical index jumping straight to Page 312 instead of flipping pages 1..311.",
        "CREATE INDEX idx_res_published_fmt ON learning_resources (published, format, topic);",
        "Composite index accelerates Explore filters dramatically!",
        "Indexes accelerate SELECTs yet slightly slow down INSERT/UPDATE/DELETE because indexes must update too—index selective query columns intentionally!",
        "Practice: Explain Leftmost Prefix Rule for composite index (published, format, topic).",
        diagram={"type": "layers", "caption": "B+ Tree Index Lookup", "nodes": ["Root Block (Range Keys)", "Internal Branch Blocks", "Linked Sorted Leaf Pages -> Disk Row"]})

    add(7, "Views, Indexing & Performance", "Clustered vs Non-Clustered Indexes",
        "In MySQL InnoDB, the PRIMARY KEY IS the Clustered Index—physically storing entire row data sorted inside B+ Tree leaves (1 per table). Secondary indexes are Non-Clustered, storing key + Primary Key pointer.",
        "InnoDB Clustered Index = PK leaf holds FULL row! Secondary index points to PK.",
        "Dictionary sorted alphabetically (Clustered) vs separate Topic Index pointing back to main Word entries (Secondary).",
        "-- Covering index satisfies query from Secondary Index leaf alone (zero table lookup!):\nCREATE INDEX idx_res_title_cov ON learning_resources (published, title);",
        "EXPLAIN shows 'Using index' (Covering Index fastest read!)",
        "Because secondary indexes store the PK in InnoDB, keeping Primary Keys compact (BIGINT vs giant 36-char random UUID string) shrinks EVERY secondary index!",
        "Q: How many Clustered Indexes can a table physically have? Ans: At most ONE, since physical row storage can only sort one way.")

    add(7, "Views, Indexing & Performance", "Query Execution Plans (EXPLAIN & N+1 Fix)",
        "Prefixing any SELECT with EXPLAIN shows join order, index chosen ('key'), estimated rows scanned, and whether slow ALL (Full Table Scan) or fast 'ref'/'range' access occurred.",
        "EXPLAIN SELECT ...  -> Watch out for type=ALL or Using filesort on huge tables!",
        "Inspecting the route GPS picked BEFORE taking a long drive.",
        "EXPLAIN SELECT id, title FROM learning_resources WHERE published = 1 AND format = 'VIDEO';",
        "Confirms index usage vs full table scan immediately",
        "In JPA/Hibernate, watch out for N+1 queries (1 query fetching 20 paths + 20 lazy queries fetching items)! Use JOIN FETCH or batching cleanly.",
        "Practice: Run EXPLAIN on a joined query in MySQL Workbench and check 'rows' and 'key'.")

    add(7, "Views, Indexing & Performance", "Stored Procedures, Triggers & When to Avoid Overuse",
        "Stored Procedures compile SQL workflows inside the DB; Triggers fire automatically BEFORE/AFTER INSERT/UPDATE/DELETE. In modern Spring Boot apps, prefer Java @Service logic + Flyway over hidden DB triggers.",
        "Java @Service (versioned, unit-tested) > Hidden DB Triggers for business rules",
        "Keeping rules clearly visible inside Java code rather than hidden tripwires buried inside the storage room.",
        "-- Minimal valid trigger example (audit timestamp safety):\n-- Most business validation in OpenPath lives clearly inside @Service classes!",
        "Easy debugging, clean Mockito/JUnit integration tests, zero hidden DB magic",
        "Hidden triggers firing cascading writes make production bugs super tricky to trace across app logs.",
        "Interview Q: Name one justified trigger use case vs when @Service belongs in Spring Boot.")

    # Ch 8: Transactions, Concurrency & Recovery (36-40)
    add(8, "Transactions, ACID & Concurrency", "Transactions & ACID Properties",
        "A Transaction is an indivisible unit of work satisfying ACID: Atomicity (all or nothing), Consistency (all constraints remain valid), Isolation (concurrent transactions don't corrupt each other), Durability (survives crash after COMMIT).",
        "ACID: Atomicity | Consistency | Isolation | Durability",
        "Bank transfer (-500 from A, +500 to B): either BOTH succeed cleanly or NEITHER happens on power failure.",
        "START TRANSACTION;\nUPDATE enrollments SET progress_percentage = 100 WHERE id = 5;\nUPDATE learning_paths SET updated_at = NOW() WHERE id = 2;\nCOMMIT; -- or ROLLBACK on error!",
        "Atomic commit verified; @Transactional automates this in Spring!",
        "In Spring Boot, '@Transactional' rolls back automatically ONLY on unchecked RuntimeExceptions by default—add rollbackFor = Exception.class if needed!",
        "Interview Q: Explain each letter of ACID with a concrete OpenPath example.",
        diagram={"type": "flow", "caption": "Transaction Lifecycle", "nodes": ["Active", "Partially Committed", "COMMIT -> Committed", "Fail -> Aborted/Rollback"]})

    add(8, "Transactions, ACID & Concurrency", "Schedules & Conflict Serializability",
        "Interleaving concurrent transactions improves throughput yet risks anomalies (Dirty Read, Non-Repeatable Read, Phantom Read). A schedule is Conflict Serializable if equivalent to some serial order (acyclic Precedence Graph!).",
        "Conflicting ops on SAME item where >= 1 is WRITE: R-W, W-R, W-W",
        "Checking whether interleaved ATM edits still give the exact same final balances as running Person A then Person B sequentially.",
        "-- Cycle in Precedence Graph T1 -> T2 -> T1 == NOT Conflict Serializable!\n-- Acyclic graph -> Topological sort gives exact equivalent serial order!",
        "Precedence Graph test verifies concurrency safety formally",
        "Two concurrent READ operations (R-R) on the same item NEVER conflict!",
        "Practice: Check if R1(X), W2(X), W1(X) is conflict serializable (T1->T2 and T2->T1 cycle -> No!).")

    add(8, "Transactions, ACID & Concurrency", "SQL Isolation Levels & Concurrency Tradeoffs",
        "SQL defines 4 isolation levels balancing consistency vs concurrency: READ UNCOMMITTED, READ COMMITTED, REPEATABLE READ (MySQL InnoDB default via MVCC!), and SERIALIZABLE.",
        "MySQL InnoDB default = REPEATABLE READ (prevents Dirty + Non-Repeatable reads)",
        "Choosing whether readers see unsealed drafts (Dirty), snapshots from when they started reading (Repeatable), or strict single-file lines (Serializable).",
        "SELECT @@transaction_isolation; -- MySQL 8 returns REPEATABLE-READ",
        "REPEATABLE-READ with MVCC non-blocking consistent reads",
        "InnoDB uses Multi-Version Concurrency Control (MVCC) so SELECT queries don't even block normal UPDATE writers!",
        "Q: Which concurrency anomaly can still occur under READ COMMITTED? Ans: Non-Repeatable Reads (value changes if read twice in one txn).")

    add(8, "Transactions, ACID & Concurrency", "Locking Protocols (2PL) & Deadlock Handling",
        "Two-Phase Locking (2PL) acquires Shared/Exclusive locks in a Growing Phase and releases them in a Shrinking Phase (Strict 2PL holds Exclusive locks until COMMIT). Deadlocks occur when T1 waits for T2 while T2 waits for T1.",
        "Strict 2PL prevents cascading aborts | Deadlock resolved by victim rollback",
        "Two drivers each blocking half a single-lane bridge waiting for the other to back up first.",
        "-- Deadlock avoidance best practice:\n-- ALWAYS lock resources in consistent ascending ID order (lock ID 1 before ID 5)!",
        "Consistent lock ordering eliminates circular deadlock cycles!",
        "Watch out for MySQL 'Lock wait timeout exceeded' caused by holding @Transactional open while making slow external HTTP calls (like Gemini API)! NEVER wrap external HTTP calls inside @Transactional DB locks.",
        "Practice: Explain the 4 Coffman conditions necessary for Deadlock.")

    add(8, "Transactions, ACID & Concurrency", "Database Recovery & Write-Ahead Logging (WAL)",
        "Recovery restores Atomicity & Durability after crashes using Write-Ahead Logging (redo/undo log flushed to disk BEFORE modifying data pages) and periodic Checkpoints.",
        "WAL Rule: Write Undo/Redo log record to disk BEFORE overwriting data page",
        "Keeping a tamper-proof black-box flight log before repainting the scoreboard—letting crashes replay COMMITs (REDO) and revert uncommitted drafts (UNDO).",
        "-- Backups + Binary/Redo logs work together:\n-- mysqldump snapshots tables cleanly without losing live data!",
        "Redo guarantees committed durability; Undo rolls back crashed uncommitted writes",
        "Always verify backups restore cleanly BEFORE running risky schema migrations!",
        "Q: Compare REDO vs UNDO log operations after sudden power loss.")

    # Ch 9: Schema Design Case Study & Architecture (41-45)
    add(9, "Applied Schema Design & Operations", "Case Study: E-Learning Database Schema",
        "Walk through OpenPath's real normalized tables: users + user_roles (1:N RBAC), learning_resources + resource_pdf_pages (1:N), learning_paths + path_items (DAG roadmap), enrollments + progress_records.",
        "26 Clean Normalized MySQL Tables Managed Version-by-Version with Flyway",
        "Seeing how theoretical 3NF/BCNF ER modeling translates directly into your real OpenPath hackathon backend.",
        "SELECT table_name, table_rows FROM information_schema.tables\nWHERE table_schema = 'openpath_db' ORDER BY table_rows DESC LIMIT 5;",
        "Live inspection of actual record counts in openpath_db",
        "Never edit already-applied V1..V7 Flyway SQL files after execution—Flyway checksum validation fails! Always create a new V8__... migration.",
        "Practice: Trace all foreign keys connected to learning_resources.")

    add(9, "Applied Schema Design & Operations", "Analytics & Dashboard Reporting Queries",
        "Power real dashboard charts directly from database queries (never hardcoded dummy numbers!): weekly actual minutes, category distribution, completion percentages, and reviewer accessibility rates.",
        "COALESCE(SUM(...), 0) + GROUP BY + Indexed user/date predicates",
        "Calculating honest report cards straight from actual recorded study sessions.",
        "SELECT r.format, COUNT(*) AS count,\n  ROUND(AVG(CASE WHEN ar.decision='APPROVED' THEN 100 ELSE 0 END), 1) AS approval_pct\nFROM learning_resources r LEFT JOIN accessibility_reviews ar ON r.id = ar.resource_id\nGROUP BY r.format;",
        "Live breakdown powering OpenPath Reviewer Analytics & CSV export",
        "Always return explicit zeros for empty chart buckets cleanly so first-time users see honest 0/empty states rather than fabricated progress.",
        "Exercise: Write a query summarizing total completed steps per enrolled learning path.")

    add(9, "Applied Schema Design & Operations", "SQL Anti-Patterns & Common Mistakes",
        "Avoid anti-patterns: SELECT * fetching huge BLOB/TEXT columns unnecessarily, storing comma-separated IDs in VARCHAR instead of junction tables, N+1 loops, and unsanitized dynamic SQL concatenation.",
        "Explicit Projection > SELECT * | Junction Table > CSV String | PreparedStatement > Concatenation",
        "Downloading only resource titles/counts instead of hauling giant transcript TEXT blobs on Explore list loads.",
        "-- BAD: SELECT * FROM resource_pdf_pages;\n-- GOOD: SELECT page_number, LEFT(extracted_text, 200) FROM resource_pdf_pages WHERE resource_id = ?;",
        "Lightweight query cutting network bandwidth 10x!",
        "Remember low-bandwidth learners on 2G/3G mobile networks benefit directly from lean SQL projections & paginated responses.",
        "Identify and refactor any comma-separated tag column into 3NF.")

    add(9, "Applied Schema Design & Operations", "Relational SQL vs NoSQL Trade-offs",
        "Relational DBs (MySQL/PostgreSQL) shine for structured relationships, multi-table joins, constraints, and ACID transactions. NoSQL stores (Document/Key-Value) fit flexible schemaless logs, caches (Redis), or high-write horizontal shards.",
        "Choose MySQL when relationships, consistency & structured analytics matter!",
        "Using a precision ledger (SQL) for student enrollments/grades vs a quick sticky-note cache (Redis) for rate-limit counters.",
        "-- OpenPath fits MySQL ideally: User roles, Prerequisite DAGs, Accessibility Audits & Progress require strict relational integrity!",
        "Clean relational guarantees with zero orphan records",
        "Don't reach for NoSQL just because of hype—joins & constraints eliminate massive duplicate cleanup code in application logic.",
        "Interview Q: Could OpenPath's enrollment & prerequisite system run safely without ACID checks? Explain.")

    add(9, "Applied Schema Design & Operations", "Connection Pooling, Backups & Secret Safety",
        "HikariCP pools reusable TCP connections between Spring Boot and MySQL so requests don't pay connection handshake overhead every time. Credentials live strictly in .env environment variables.",
        "HikariCP Pool + .env Credentials + Pre-Migration mysqldump Backups",
        "Keeping 5 phones off-hook directly to the front desk rather than dialing 10 digits fresh for every question.",
        "# Safe local mysqldump (never commit .sql dumps to Git!):\n# MYSQL_PWD=\"$DB_PASSWORD\" mysqldump -h 127.0.0.1 -P 3306 -u openpath_user openpath_db > backup.sql\necho 'Always back up BEFORE schema migrations!'",
        "Safe backup strategy preserving all user & resource rows",
        "Add *.sql and backups to .gitignore so personal data dumps and credentials never reach GitHub!",
        "Practice: Check active Hikari pool properties in application.yml.")

    # Ch 10: Interview Queries & Complete DBMS Revision (46-50)
    add(10, "Top SQL Problems & Revision", "Must-Know SQL Interview Queries",
        "Master classic campus SQL queries: Nth Highest Salary/Score (LIMIT 1 OFFSET N-1 or DENSE_RANK), Finding Duplicate Emails (GROUP BY HAVING COUNT > 1), and Running Totals (SUM() OVER).",
        "DENSE_RANK() OVER (ORDER BY score DESC) handles ties cleanly without skipping ranks!",
        "Finding who came 2nd highest when two toppers tied for 1st place (DENSE_RANK returns rank=2 accurately).",
        "SELECT email, COUNT(*) AS dup_count\nFROM users GROUP BY email HAVING COUNT(*) > 1;",
        "Expected empty result (0 rows) thanks to UNIQUE email constraint!",
        "In MySQL 8, Window Functions (ROW_NUMBER, RANK, DENSE_RANK) compute rankings cleanly WITHOUT collapsing individual rows like GROUP BY.",
        "Practice: Write both a subquery AND a DENSE_RANK() query to find the 2nd highest resource rating.")

    add(10, "Top SQL Problems & Revision", "Normalization & FD Practice Problems",
        "Work through decomposing concrete messy tables like CourseNotes(course_id, course_title, chapter, pdf_url, contributor_id, contributor_email) step by step into BCNF cleanly.",
        "Check Partial Dependencies (2NF) -> Transitive Dependencies (3NF) -> Super Keys (BCNF)",
        "Practicing decomposing real tables builds unshakeable ER/normalization exam confidence.",
        "-- Decomposition check:\n-- Courses(course_id PK, course_title)\n-- Contributors(contributor_id PK, contributor_email)\n-- Notes(note_id PK, course_id FK, contributor_id FK, chapter, pdf_url)",
        "Zero partial or transitive redundancy in 3 clean tables",
        "Always check BOTH Lossless Join (common attribute is key of at least one split table) AND Dependency Preservation!",
        "Exercise: Normalize Order(order_id, cust_id, cust_name, item_id, qty, item_price) to 3NF.")

    add(10, "Top SQL Problems & Revision", "Top DBMS & SQL Interview Questions",
        "Interviewers frequently probe Primary vs Unique Key, Clustered vs Non-Clustered Index, DELETE vs TRUNCATE vs DROP, ACID, Normalization benefits/when to denormalize, and LEFT JOIN vs INNER JOIN.",
        "Know exact examples + WHY indexes/normalization improve reliability",
        "Explaining how our own OpenPath openpath_db works makes every answer authentic!",
        "SELECT 'Primary Key + Foreign Key + B+ Tree Index + ACID = Reliable Data Platform' AS summary;",
        "Primary Key + Foreign Key + B+ Tree Index + ACID = Reliable Data Platform",
        "Remember: Controlled denormalization (like caching pageCount right on learning_resources) is fine for read-heavy dashboards when updated safely!",
        "Interview Q: When might you intentionally denormalize one column? Ans: Caching computed counts/totals for slow analytics dashboards.")

    add(10, "Top SQL Problems & Revision", "SQL Practice Bank (10 Hands-On Queries)",
        "Ten progressive queries to run safely inside MySQL Workbench on openpath_db (read-only SELECT practice!) covering filtering, multi-joins, grouping, window ranks, and EXISTS.",
        "Practice read-only SELECTs directly against real openpath_db tables!",
        "Running real SQL against 26 live OpenPath tables cements concepts faster than abstract textbooks.",
        "SELECT lp.title, COUNT(pi.id) AS total_steps\nFROM learning_paths lp\nLEFT JOIN path_items pi ON lp.id = pi.learning_path_id\nGROUP BY lp.id, lp.title ORDER BY total_steps DESC;",
        "Lists structured learning paths ranked by chapter/step count",
        "Always test complex UPDATE/DELETE queries as SELECT first to verify which exact rows match BEFORE modifying data!",
        "Practice: List all approved videos with their educator name sorted by duration descending.")

    add(10, "Top SQL Problems & Revision", "Complete SQL & DBMS Revision Cheat Sheet",
        "One-page consolidation of ER Modeling, Keys, 1NF-BCNF, SQL Clauses & Execution Order, Joins, Window Functions, B+ Tree Indexes, ACID & Locking.",
        "FROM -> WHERE -> GROUP BY -> HAVING -> SELECT -> ORDER BY -> LIMIT",
        "Connecting Relational Theory directly to JDBC / Spring Data JPA / MySQL 8.",
        "SELECT 'SQL & DBMS Complete! Ready for Spring Boot Data JPA & Flyway!' AS ready;",
        "SQL & DBMS Complete! Ready for Spring Boot Data JPA & Flyway!",
        "Next step in OpenPath: Open the Spring Boot Course to see how JPA repositories generate these SQL queries safely!",
        "Final Check: Can you write a LEFT JOIN + GROUP BY + HAVING query and explain BCNF & ACID cleanly?",
        diagram={"type": "flow", "caption": "SQL & DBMS Mastery Path", "nodes": ["ER Model", "1NF..BCNF", "SQL Joins/Agg", "B+ Indexes", "ACID & Spring JPA"]})

    assert len(p) == 50, f"Expected 50 pages, got {len(p)}"
    return p
