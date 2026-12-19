"""50 unique handwritten-style classroom notebook pages for Spring Boot."""


def get_pages():
    p = []

    def add(ch, ch_title, title, concept, formula, analogy, code, output, important, practice, diagram=None, example_title="Spring Boot Code"):
        p.append({
            "chapter": ch, "chapter_title": ch_title, "title": title,
            "concept": concept, "formula": formula, "analogy": analogy,
            "diagram": diagram, "example_title": example_title,
            "code": code, "output": output, "important": important, "practice": practice,
        })

    # Ch 1: Spring Boot Core & IoC (1-5)
    add(1, "Spring Boot Architecture & IoC", "Why Spring Boot? Auto-Configuration & Embedded Server",
        "Traditional Spring required verbose XML wiring and external Tomcat WAR deployments. Spring Boot provides opinionated Starters (spring-boot-starter-web, data-jpa), Auto-Configuration, and embedded Tomcat so apps start cleanly with one JAR.",
        "Spring Boot = Spring Core + Auto-Configuration + Embedded Server + Production Metrics",
        "Buying a pre-assembled ready-to-drive car instead of bolting every wire and wheel manually.",
        "@SpringBootApplication\npublic class OpenPathApplication {\n    public static void main(String[] args) {\n        SpringApplication.run(OpenPathApplication.class, args);\n    }\n}",
        "Tomcat started on port 8080 | Started OpenPathApplication in ~2.5s",
        "@SpringBootApplication combines 3 annotations: @SpringBootConfiguration, @EnableAutoConfiguration, and @ComponentScan!",
        "Interview Q: How does Spring Boot decide whether to configure Tomcat/MySQL DataSource? Ans: Inspects classpath starters & @ConditionalOnClass/@ConditionalOnMissingBean.")

    add(1, "Spring Boot Architecture & IoC", "Maven & pom.xml Dependency Management",
        "Maven manages compilation, dependencies, test execution ('mvn test'), and packaging ('mvn package') declaratively via pom.xml using spring-boot-starter-parent for compatible dependency versions.",
        "spring-boot-starter-web | starter-data-jpa | starter-security | starter-validation",
        "A restaurant combo meal ('starter-web' automatically includes Jackson JSON + Tomcat + Spring MVC at matching tested versions!).",
        "<!-- Core OpenPath starters inside backend/pom.xml -->\n<dependency><groupId>org.springframework.boot</groupId><artifactId>spring-boot-starter-web</artifactId></dependency>\n<dependency><groupId>org.springframework.boot</groupId><artifactId>spring-boot-starter-data-jpa</artifactId></dependency>",
        "Clean compatible Spring MVC + Hibernate + Jackson dependency graph",
        "Never mix incompatible manual Hibernate/Jackson versions when starter-parent already manages BOM versions cleanly.",
        "Practice: Explain what 'mvn -ntp test' executes across OpenPath backend tests.")

    add(1, "Spring Boot Architecture & IoC", "IoC Container & ApplicationContext Lifecycle",
        "Inversion of Control (IoC) shifts object creation & wiring from your classes to Spring's ApplicationContext container, which discovers @Component/@Service/@Repository beans and injects dependencies automatically.",
        "ApplicationContext creates, wires, and manages Singleton Beans by default!",
        "Instead of teachers hiring their own sound crew, the University Office (IoC Container) supplies microphones ready in each hall.",
        "// Spring instantiates ResourceService once (Singleton scope)\n// and injects it wherever a constructor asks for ResourceService!",
        "1 shared stateless Service bean serves concurrent HTTP threads cleanly",
        "Because Spring Beans default to Singleton scope, NEVER store mutable per-user state in Controller or Service instance fields!",
        "Q: What scopes exist besides Singleton? Ans: Prototype, Request, Session.")

    add(1, "Spring Boot Architecture & IoC", "Dependency Injection (Constructor vs Field Injection)",
        "Always prefer Constructor-Based Dependency Injection with 'private final' fields over field '@Autowired'. Constructor injection enforces immutability, fails fast on missing beans, and lets plain unit tests instantiate classes with 'new' without Spring!",
        "private final ResourceRepository repo; public Service(ResourceRepository repo) { this.repo = repo; }",
        "Handing a driver required keys directly when entering the car instead of secretly poking keys through the window later.",
        "@Service\npublic class BookmarkService {\n    private final BookmarkRepository repo;\n    public BookmarkService(BookmarkRepository repo) { this.repo = repo; }\n}",
        "Immutable, null-safe, easily mock-testable service class!",
        "If a class has only ONE constructor, Spring 4.3+ automatically wires it—'@Autowired' isn't even required!",
        "Interview Q: Why does OpenPath ban field '@Autowired'? Ans: Enables final fields, prevents hidden coupling, simplifies JUnit/Mockito testing.")

    add(1, "Spring Boot Architecture & IoC", "Stereotypes & Package Structure",
        "Spring provides semantic specializations of @Component: @RestController (HTTP APIs), @Service (business logic), @Repository (data access + SQL exception translation), and @Configuration (@Bean factories).",
        "HTTP Request -> @RestController -> @Service -> @Repository -> MySQL",
        "Hospital roles: Reception (@RestController), Doctor (@Service), Medical Records Clerk (@Repository).",
        "// OpenPath strict package layout:\n// controller | service | repository | entity | dto | config | security | enums | exception",
        "Clear separation of concerns across all 9 packages",
        "NEVER inject a Repository straight into a Controller skipping the Service layer—business rules & ownership checks belong in @Service!",
        "Practice: Trace which bean annotations exist on ResourceController, ResourceService, and LearningResourceRepository.",
        diagram={"type": "flow", "caption": "Spring Boot Request Flow", "nodes": ["React UI", "@RestController", "@Service", "@Repository", "MySQL 3306"]})

    # Ch 2: Configuration & REST APIs (6-10)
    add(2, "Configuration & REST Controllers", "application.yml, Profiles & Environment Variables",
        "Externalize ports, DB URLs, JWT secrets, and AI keys using ${ENV_VAR:default} placeholders inside application.yml—keeping real secrets safely in .env rather than committed YAML files.",
        "port: ${SERVER_PORT:8080}   |   spring.profiles.active=test (uses H2 in tests!)",
        "One electrical appliance working seamlessly across different countries simply by swapping its wall plug (.env)!",
        "server:\n  port: ${PORT:8080}\nspring:\n  datasource:\n    url: jdbc:mysql://${DB_HOST:127.0.0.1}:${DB_PORT:3306}/${DB_NAME:openpath_db}",
        "Runs seamlessly on local dev :8080 AND Railway dynamic $PORT!",
        "NEVER hardcode passwords, JWT secrets, or Gemini API keys directly inside application.yml!",
        "Q: How does application-test.yml keep Maven tests fast and safe? Ans: Switches tests to in-memory H2 without touching live MySQL 3306.")

    add(2, "Configuration & REST Controllers", "REST API Principles & HTTP Verb Mapping",
        "REST designs clean resource-oriented endpoints over stateless HTTP: GET (read, idempotent), POST (create), PUT (full replace), PATCH (partial update/review decision), DELETE (remove).",
        "@GetMapping | @PostMapping | @PatchMapping | @DeleteMapping",
        "Library transactions: Check catalog (GET), Submit book (POST), Update review status (PATCH), Remove bookmark (DELETE).",
        "@RestController\n@RequestMapping(\"/api/resources\")\npublic class ResourceController {\n    @GetMapping(\"/{id}\") public ResourceDetailResponse detail(@PathVariable Long id) { ... }\n}",
        "GET /api/resources/46 -> 200 OK JSON",
        "Keep REST URLs as plural nouns ('/api/resources', '/api/notes')—let the HTTP method express the verb, not '/getResourcesByUser'!",
        "Practice: Explain why GET must NEVER mutate database state.")

    add(2, "Configuration & REST Controllers", "Path Variables, Query Params & Pagination",
        "@PathVariable extracts URI segments ('/resources/{id}'), while @RequestParam captures optional search filters ('?topic=Java&handwritten=true&page=0&size=12') backed cleanly by Pageable.",
        "@RequestParam(required = false) String topic, Pageable pageable",
        "Opening specific book shelf #46 (@PathVariable) vs filtering books by Language and Page Size (@RequestParam).",
        "@GetMapping\npublic Page<ResourceResponse> search(\n    @RequestParam(required = false) String q,\n    @RequestParam(required = false) Boolean handwritten,\n    @RequestParam(defaultValue = \"0\") int page) { ... }",
        "Paginated JSON Page<ResourceResponse> with totalPages & totalElements",
        "Always enforce sane maximum page size limits (e.g., Math.min(size, 50)) so clients cannot crash memory requesting '?size=1000000'!",
        "Exercise: Trace how ExploreResourcesPage sends query parameters to ResourceController.search.")

    add(2, "Configuration & REST Controllers", "DTO Pattern with Java Records (Never Expose Entities)",
        "Never accept or return JPA @Entity classes directly in Controllers! Use clean DTO records (ResourceRequest, ResourceResponse) to prevent mass-assignment attacks, hide internal fields (passwordHash, storedFilePath), and avoid LazyInitializationException JSON loops.",
        "Java 17 record AuthResponse(String token, UserSummary user, String message) {}",
        "Shipping customers a neat printed receipt DTO rather than handing over raw internal warehouse ledgers.",
        "public record BookmarkResponse(Long id, Long resourceId, String title, LocalDateTime savedAt) {}\n// Zero passwordHash or internal server paths ever leaked in JSON!",
        "Clean minimal JSON contract decoupled from DB tables",
        "Without DTOs, an attacker posting JSON '{\"role\":\"REVIEWER\"}' straight into a User entity could escalate privileges (Mass Assignment)!",
        "Interview Q: Give 3 concrete security/stability reasons to separate DTOs from JPA Entities.")

    add(2, "Configuration & REST Controllers", "Bean Validation (@Valid, @NotBlank, @Size) & Error Maps",
        "Annotate Request DTOs with Jakarta Bean Validation (@NotBlank, @Email, @Min, @Max, @Size) and add @Valid before @RequestBody so Spring rejects invalid input cleanly with HTTP 400 before hitting business logic.",
        "@Valid @RequestBody ResourceRequest req -> 400 Bad Request + field errors",
        "Automated security gate validating passport completeness before handing forms to the officer.",
        "public record StudyGoalRequest(\n    @NotBlank @Size(max = 120) String title,\n    @Min(5) @Max(600) int targetMinutesPerDay\n) {}",
        "HTTP 400 returned automatically with fieldErrors map when targetMinutesPerDay = 0",
        "Notice @NotBlank checks non-null AND non-whitespace! (@NotNull allows \"   \", @NotEmpty allows \"   \").",
        "Practice: Check how GlobalExceptionHandler formats MethodArgumentNotValidException.")

    # Ch 3: Exception Handling, ResponseEntity & OpenAPI (11-15)
    add(3, "HTTP Contracts & Validation", "ResponseEntity & Accurate HTTP Status Codes",
        "ResponseEntity<T> controls exact status codes & headers explicitly: 200 OK, 201 Created, 400 Bad Request, 401 Unauthorized, 403 Forbidden, 404 Not Found, 409 Conflict, 422 Unprocessable Entity, 429 Too Many Requests.",
        "return ResponseEntity.status(HttpStatus.CREATED).body(saved);",
        "Returning exact postal stamps instead of stamping every parcel '200 OK' even when validation failed!",
        "// Status semantics in OpenPath:\n// 401 -> Missing/expired JWT | 403 -> Wrong role / self-approval blocked\n// 409 -> Duplicate email | 422 -> Placeholder URL or missing AI consent | 429 -> AI rate limit",
        "Frontend Axios shows crisp tailored messages per HTTP code",
        "Differentiate 401 (Unauthenticated—who are you?) from 403 (Unauthorized—we know you, but you lack permission!).",
        "Q: What HTTP status does OpenPath return when a Contributor tries to approve their own PDF? Ans: 403 Forbidden.")

    add(3, "HTTP Contracts & Validation", "Global Exception Handling (@RestControllerAdvice)",
        "@RestControllerAdvice centralizes exception-to-JSON mapping in one class so controllers stay clean without repetitive try-catch blocks everywhere.",
        "@RestControllerAdvice + @ExceptionHandler(ResourceNotFoundException.class)",
        "A single hospital customer-care desk converting internal error codes cleanly into calm, helpful notices—never raw stack traces!",
        "@RestControllerAdvice\npublic class GlobalExceptionHandler {\n    @ExceptionHandler(ResourceNotFoundException.class)\n    public ResponseEntity<ApiError> notFound(ResourceNotFoundException ex) {\n        return ResponseEntity.status(404).body(new ApiError(404, ex.getMessage()));\n    }\n}",
        "Consistent JSON error payload; zero internal stack traces leaked to browser!",
        "NEVER return raw exception stack traces or SQL constraint details to clients in production—log details server-side and return clean messages.",
        "Inspect OpenPath's actual GlobalExceptionHandler.java to verify handled exceptions.")

    add(3, "HTTP Contracts & Validation", "Swagger / OpenAPI 3 Interactive Docs",
        "springdoc-openapi-starter-webmvc-ui auto-generates live OpenAPI JSON (/v3/api-docs) and interactive Swagger UI (/swagger-ui.html) directly from your controllers & validation annotations.",
        "Open in browser: http://localhost:8080/swagger-ui.html",
        "An interactive instruction manual where evaluators can inspect and execute every endpoint live.",
        "@Operation(summary = \"Upload PDF notes and submit for review\")\n@PostMapping(value = \"/upload-pdf\", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)\npublic ResponseEntity<ResourceResponse> uploadPdf(...) { ... }",
        "Documented cleanly under Swagger ResourceController section",
        "Ensure SecurityConfig permits '/swagger-ui/**' and '/v3/api-docs/**' while still requiring JWT Authorization inside protected API calls!",
        "Practice: Test Swagger Authorize button using a Learner JWT token.")

    add(3, "HTTP Contracts & Validation", "Content Negotiation & Streaming Files Safely",
        "Serve binary PDFs via ResponseEntity<Resource> with Content-Type: application/pdf, Content-Disposition: inline, and X-Content-Type-Options: nosniff so browsers stream PDFs safely without executing HTML/scripts.",
        "MediaType.APPLICATION_PDF + UrlResource(path.toUri())",
        "Handing over a sealed library book directly inside a viewing booth without exposing raw server directory paths.",
        "return ResponseEntity.ok()\n    .contentType(MediaType.APPLICATION_PDF)\n    .header(HttpHeaders.CONTENT_DISPOSITION, \"inline; filename=\\\"notes.pdf\\\"\")\n    .body(new UrlResource(resolvedPath.toUri()));",
        "Streams stored PDF pages directly into PDF.js with JWT auth",
        "Always check resource status (published || owner || reviewer) inside Java BEFORE streaming stored files!",
        "Q: How does PdfReaderWithAi authenticate PDF.js fetch for /api/resources/{id}/file? Ans: Passes httpHeaders Authorization Bearer JWT.")

    add(3, "HTTP Contracts & Validation", "Input Sanitization & URL Safety Rules",
        "Validate URLs strictly (http/https scheme, valid host, block localhost SSRF, block placeholder example.org domains) and enforce ownership/MIME checks on uploads via %PDF- magic bytes.",
        "NEVER trust file extension '.pdf' alone—check first 5 bytes == '%PDF-'!",
        "Opening the parcel to confirm it truly contains paper pages rather than trusting a handwritten '.pdf' sticker!",
        "// Magic header check in PdfDocumentService:\nboolean isPdf = bytes.length >= 5 && bytes[0]=='%' && bytes[1]=='P' && bytes[2]=='D' && bytes[3]=='F' && bytes[4]=='-';",
        "Blocks disguised executable uploads renamed to notes.pdf!",
        "Sanitize filenames with UUID storage keys on disk so uploaded names like '../../secret.yml' never traverse directories.",
        "Practice: Trace OpenPath's UrlSafetyService.validateExternalUrl().")

    # Ch 4: Spring Data JPA & Hibernate (16-20)
    add(4, "Spring Data JPA & Hibernate", "ORM Concept: Entities (@Entity, @Table, @Id)",
        "JPA maps Java classes (@Entity) to MySQL tables (@Table) cleanly while Hibernate executes SQL via JDBC. Prefer GenerationType.IDENTITY for MySQL AUTO_INCREMENT keys and FetchType.LAZY on relationships.",
        "@Entity @Table(name = \"learning_resources\")  |  @GeneratedValue(strategy = IDENTITY)",
        "Translating OOP Java objects seamlessly to/from relational rows without hand-writing 500 ResultSet loops.",
        "@Entity @Table(name = \"video_watch_progress\")\npublic class VideoWatchProgress {\n    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;\n    private int lastPositionSeconds;\n}",
        "Maps cleanly to V8 Flyway table with Hibernate ddl-auto: validate!",
        "Always use spring.jpa.hibernate.ddl-auto=validate in production alongside Flyway—NEVER ddl-auto=update or create-drop on real MySQL!",
        "Q: Why use FetchType.LAZY on @ManyToOne associations? Ans: Prevents loading huge User graphs on every single list row automatically.")

    add(4, "Spring Data JPA & Hibernate", "Entity Relationships (@OneToMany, @ManyToOne, @ElementCollection)",
        "Map 1:N relationships cleanly with @ManyToOne on the child holding the @JoinColumn FK. For simple value sets like User roles, @ElementCollection + @CollectionTable maps user_roles cleanly!",
        "@ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = \"contributor_id\")",
        "Linking each book row back to its author row using one compact numeric foreign key column.",
        "@ElementCollection(fetch = FetchType.EAGER)\n@CollectionTable(name = \"user_roles\", joinColumns = @JoinColumn(name = \"user_id\"))\n@Enumerated(EnumType.STRING)\nprivate Set<Role> roles = new LinkedHashSet<>();",
        "Maps multi-role RBAC cleanly to user_roles(user_id, role) table!",
        "Avoid bi-directional @OneToMany without care—infinite JSON serialization or toString() loops crash when entities reference each other!",
        "Practice: Check how User.java maps roles and primary role cleanly.")

    add(4, "Spring Data JPA & Hibernate", "JpaRepository & Derived Query Methods",
        "Extending JpaRepository<Entity, Long> generates save, findById, findAll, deleteById, count, and pagination automatically—PLUS parses method names like findByUserIdAndResourceIdOrderByUpdatedAtDesc!",
        "public interface VideoWatchProgressRepository extends JpaRepository<VideoWatchProgress, Long>",
        "An automatic SQL generator writing verified prepared statements straight from clear Java method names.",
        "Optional<VideoWatchProgress> findByUserIdAndResourceId(Long userId, Long resourceId);\nList<ResourcePdfPage> findByResourceIdOrderByPageNumberAsc(Long resourceId);",
        "Zero SQL boilerplate; parameter binding prevents SQL Injection automatically!",
        "When a derived method name grows beyond 3-4 conditions, switch to an explicit @Query JPQL method for readability.",
        "Exercise: Write a derived query counting pending resources by format.")

    add(4, "Spring Data JPA & Hibernate", "Custom @Query (JPQL & Native Search)",
        "JPQL queries Entity class/field names rather than raw DB table/column names cleanly. Use explicit LEFT JOIN FETCH or filtered dynamic parameters (:param IS NULL OR ...) for multi-filter Explore searches.",
        "@Query(\"SELECT r FROM LearningResource r WHERE (:topic IS NULL OR LOWER(r.topic) LIKE ...)\")",
        "Writing portable object-oriented SQL that Hibernate translates accurately for both MySQL 8 and H2 tests!",
        "@Query(\"SELECT r FROM LearningResource r WHERE r.published = true AND (:handwrittenOnly = false OR r.handwritten = true)\")\nPage<LearningResource> searchPublished(...);",
        "Clean multi-filter Explore catalogue powered directly by SQL indexes",
        "Always check ':handwrittenOnly = true' style null-safe guards or Criteria specifications when optional filter parameters can be null.",
        "Q: Main difference between JPQL and Native SQL (@Query(nativeQuery=true))? Ans: JPQL queries Entities (portable across H2/MySQL); Native queries raw DB tables.")

    add(4, "Spring Data JPA & Hibernate", "Pagination, Sorting & @Transactional Boundaries",
        "Pass PageRequest.of(page, size, Sort.by(...)) into Repositories so MySQL executes efficient LIMIT/OFFSET queries and returns Page<T> totals. Mark read queries @Transactional(readOnly = true).",
        "@Transactional(readOnly = true) skips Hibernate dirty-checking overhead on GET requests!",
        "Handing out 12 cards per page rather than dumping 1,000 database records over slow connections.",
        "PageRequest pageable = PageRequest.of(page, Math.min(size, 50), Sort.by(\"updatedAt\").descending());\nPage<LearningResource> res = repo.findApproved(pageable);",
        "Fast paginated queries with minimal memory footprint",
        "Watch out: NEVER keep @Transactional open across external AI network calls (e.g., Gemini HTTP POST)—finish quick DB reads FIRST, call Gemini, then save result!",
        "Practice: Explain why ResourceService methods use @Transactional on create/approve flows.")

    # Ch 5: Migrations, Uploads & Ops (21-25)
    add(5, "Flyway Migrations, Uploads & Production Ops", "Versioned Database Migrations with Flyway",
        "Flyway runs numbered SQL scripts (V1__, V2__ ... V8__) strictly once in order on startup and records SHA-256 checksums inside flyway_schema_history—keeping team & cloud schemas identical!",
        "src/main/resources/db/migration/V8__course_library_and_video_progress.sql",
        "Git commits for your SQL schema—every migration moves forward deterministically without manual SQL guesswork.",
        "-- Safe idempotent/incremental column addition:\nALTER TABLE learning_resources ADD COLUMN educator_name VARCHAR(120) NULL;",
        "Applies cleanly once on MySQL 3306; skipped automatically on future restarts",
        "NEVER modify an already-applied Flyway migration file! Add a brand-new V{N+1}__description.sql file instead.",
        "Check: Notice OpenPath tests set spring.flyway.enabled=false (H2 create-drop), while dev/prod MySQL validates via Flyway!")

    add(5, "Flyway Migrations, Uploads & Production Ops", "Multipart File Uploads & Size/Type Limits",
        "Configure spring.servlet.multipart.max-file-size (20MB) and max-request-size (22MB), stream MultipartFile bytes safely onto persistent filesystem paths using UUID names, and persist metadata in MySQL.",
        "@RequestPart(\"file\") MultipartFile pdfFile + @RequestPart(\"metadata\") String json",
        "Accepting scanned classroom PDFs cleanly at a courier desk, checking inside for real PDF magic bytes, and shelving under UUID.",
        "Path dest = uploadRoot.resolve(UUID.randomUUID() + \".pdf\");\nFiles.copy(file.getInputStream(), dest);",
        "Uploaded PDF persists safely across backend restarts!",
        "Keep 'uploads/' outside src/main/resources and inside .gitignore so user files aren't packaged inside temporary JAR targets!",
        "Practice: Check max-file-size configuration in OpenPath's application.yml.")

    add(5, "Flyway Migrations, Uploads & Production Ops", "Idempotent Content Seeding on Startup",
        "CommandLineRunner / ApplicationRunner seeds starter courses cleanly ONLY if missing (checking by normalized URL / slug / title before inserting) so restarting Spring Boot 10 times NEVER duplicates courses!",
        "Check existsByNormalizedUrl(url) BEFORE inserting -> 100% Idempotent Restarts",
        "A smart librarian checking the shelf before buying another copy of 'Python Programming Notes'.",
        "if (resourceRepository.findFirstByTitleIgnoreCase(title).isEmpty()) {\n    saveApprovedCourseResource(...);\n}",
        "Restarting Spring Boot leaves exact count of 6 courses untouched!",
        "Remember idempotent seeders must still preserve genuine user edits, bookmarks, enrollments, and progress!",
        "Verify: Restart backend and confirm SELECT COUNT(*) stays identical.")

    add(5, "Flyway Migrations, Uploads & Production Ops", "Structured Logging & Health Monitoring (Actuator)",
        "Use SLF4J Logger ('log.info(...)') instead of System.out.println so logs carry timestamps, thread names, and log levels—while NEVER printing passwords, JWT tokens, or API keys!",
        "NEVER log Authorization headers, DB passwords, or AI_API_KEY values!",
        "Keeping clear airport flight logs without shouting passenger PIN codes over the intercom.",
        "private static final Logger log = LoggerFactory.getLogger(ResourceService.class);\nlog.info(\"Course library check complete: {} courses verified\", count);",
        "Readable structured startup diagnostics with zero secret leaks",
        "Expose lightweight '/api/health' returning DB & service status for quick browser/Railway uptime checks.",
        "Practice: Inspect /api/health output in browser or curl.")

    add(5, "Flyway Migrations, Uploads & Production Ops", "Calling External REST APIs & AI Safely (RestClient)",
        "Spring Boot 3's RestClient calls external APIs (like Gemini's OpenAI-compatible endpoint) with explicit connect/read timeouts, Authorization headers from env vars, and per-user rate limiting.",
        "RestClient + Server-Side Env Key + Timeouts + Input Length & Rate Limits",
        "Sending carefully trimmed study excerpts through a guarded server post-office instead of exposing API keys in React.",
        "// OpenPath AI Backend Pattern:\n// 1. Check consentGranted\n// 2. Enforce learner rate-limit (25 req / 60s -> 429)\n// 3. Wrap untrusted doc text cleanly before calling Gemini API",
        "Secure server-to-server Gemini AI integration returning live answers",
        "NEVER call external paid APIs straight from React! Keep credentials strictly server-side behind JWT auth & rate limits.",
        "Inspect AiPdfStudyService.java to see prompt-injection fencing and rate limiting in action.")

    # Ch 6: Security, BCrypt, JWT & RBAC (26-30)
    add(6, "Spring Security, JWT & Multi-Role RBAC", "Spring Security Filter Chain Architecture",
        "Spring Security intercepts incoming requests BEFORE Controllers via a Servlet Filter Chain. OpenPath configures SessionCreationPolicy.STATELESS (no server HTTP sessions), CSRF disabled for JWT APIs, and public vs authenticated matchers.",
        "HTTP Request -> CORS Filter -> JwtAuthenticationFilter -> Controller (@PreAuthorize)",
        "Building security lobby badges checked automatically before visitors ever reach office elevators.",
        "http.sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))\n    .authorizeHttpRequests(auth -> auth\n        .requestMatchers(\"/api/auth/login\", \"/api/auth/register\", \"/api/health\").permitAll()\n        .anyRequest().authenticated());",
        "Unauthenticated private requests fail cleanly with HTTP 401/403",
        "Always check BOTH URL security matchers AND method-level '@PreAuthorize' + service ownership checks!",
        "Inspect SecurityConfig.java in OpenPath backend.",
        diagram={"type": "flow", "caption": "Spring Security JWT Chain", "nodes": ["Request + Bearer JWT", "JwtAuthFilter", "SecurityContext", "@PreAuthorize", "Controller"]})

    add(6, "Spring Security, JWT & Multi-Role RBAC", "BCrypt Password Hashing (Salted & Adaptive)",
        "Never store plaintext passwords or fast MD5/SHA-256 hashes! BCryptPasswordEncoder automatically generates a unique random salt per password and enforces intentional computational cost resisting brute force.",
        "passwordEncoder.encode(rawPassword) -> \"$2a$10$...\"   |   matches(raw, hash)",
        "Turning every user's password into a unique salted scrambled key verified without ever storing the original.",
        "String hash = passwordEncoder.encode(\"StrongPass123!\");\nboolean valid = passwordEncoder.matches(\"StrongPass123!\", hash);",
        "valid == true; two hashes of identical passwords differ due to random salt!",
        "When rotating demo passwords in scripts or SQL, ALWAYS hash via BCrypt—NEVER insert plaintext strings into users.password_hash!",
        "Q: Why can't you decrypt a BCrypt hash back to plaintext? Ans: Hashing is strictly one-way (authentication verifies via re-hashing + matches()).")

    add(6, "Spring Security, JWT & Multi-Role RBAC", "Stateless JWT Tokens (Header.Payload.Signature)",
        "After login/registration/role-switch, JwtService signs a compact JSON Web Token carrying subject (email), activeRole, issuedAt, and expiration signed with HMAC-SHA256 using an env secret.",
        "Authorization: Bearer eyJhbGciOiJIUzI1NiJ9.payload.signature",
        "A cryptographically tamper-proof wrist-band issued at entry: modifying 'LEARNER' to 'REVIEWER' breaks the signature immediately!",
        "// JwtAuthenticationFilter validates HMAC signature + expiry,\n// reloads User from DB, verifies activeRole is in user.getRoles(),\n// and sets SecurityContextHolder authorities!",
        "Tampered or revoked roles blocked server-side instantaneously!",
        "Never trust roles sent in client JSON bodies! Always validate role membership against user.getRoles() in MySQL on the server.",
        "Practice: Explain what happens when a user switches from LEARNER to CONTRIBUTOR in OpenPath.")

    add(6, "Spring Security, JWT & Multi-Role RBAC", "Multi-Role RBAC & Self-Approval Prevention",
        "OpenPath allows one email account to hold multiple roles (LEARNER, CONTRIBUTOR, REVIEWER) while isolating permissions to the currently activeRole in JWT and blocking self-review via contributorId == reviewerId checks!",
        "if (resource.getContributor().getId().equals(reviewer.getId())) throw ForbiddenOperationException!",
        "Even a student serving as both Club Author and Club Judge is barred from grading their own entry.",
        "@PreAuthorize(\"hasRole('REVIEWER')\")\n@PatchMapping(\"/resources/{id}/review\")\npublic ResponseEntity<ResourceResponse> review(...) { /* Service checks contributorId != reviewer.id! */ }",
        "Self-review returns HTTP 403 Forbidden every time",
        "Never rely only on hiding frontend buttons! Backend service + @PreAuthorize checks guard every API endpoint independently.",
        "Verify: Check AuthAndSecurityIntegrationTest & PdfSharingAndAiIntegrationTest for 403 proofs.")

    add(6, "Spring Security, JWT & Multi-Role RBAC", "CORS Configuration for React Frontends",
        "Browsers enforce Same-Origin Policy blocking localhost:5173 -> localhost:8080 unless Spring Boot configures CorsConfigurationSource allowing trusted frontend origins, methods, and Authorization headers.",
        "allowedOrigins: http://localhost:5173 (+ configured deployed frontend URL)",
        "An explicit guest-list at the backend door permitting your React app origin while blocking random third-party sites.",
        "// NEVER combine allowCredentials(true) with wildcard allowedOrigins(\"*\")!\nconfig.setAllowedOrigins(allowedFrontendOrigins);\nconfig.setAllowedHeaders(List.of(\"Authorization\", \"Content-Type\"));",
        "Preflight OPTIONS + authenticated Axios requests succeed cleanly",
        "Keep CORS origins configurable via environment variable (CORS_ALLOWED_ORIGINS) so local dev and cloud deployment both stay tight.",
        "Q: What HTTP method does the browser send before a POST with Authorization Bearer header? Ans: Preflight OPTIONS.")

    # Ch 7: Testing, MySQL & Clean Architecture (31-35)
    add(7, "Testing, Architecture & Integration", "Spring Boot Integration Testing (@SpringBootTest & MockMvc)",
        "Integration tests load the Spring context on fast H2 in-memory DB (application-test.yml) and fire real HTTP requests through Security & Controllers using MockMvc—catching routing, 403, validation, and JPA bugs!",
        "mockMvc.perform(post(\"/api/resources\").header(\"Authorization\", \"Bearer \" + jwt))",
        "Simulating full guest check-ins through real reception doors without modifying your production hotel ledger.",
        "@SpringBootTest @AutoConfigureMockMvc @ActiveProfiles(\"test\")\nclass MyApiTest {\n    @Autowired MockMvc mockMvc;\n    // Assert 201 Created, 403 Forbidden, 422 Placeholder URL rejection!\n}",
        "Runs all 37+ integration assertions reliably in ~12 seconds!",
        "ALWAYS run tests against an isolated test DB (H2), NEVER against live MySQL openpath_db!",
        "Inspect Day2CoreWorkflowIntegrationTest.java and PdfSharingAndAiIntegrationTest.java.")

    add(7, "Testing, Architecture & Integration", "Unit Testing Services with Mockito",
        "Fast unit tests isolate Service business rules by mocking Repositories with Mockito ('@Mock', 'when(...).thenReturn(...)'), verifying edge cases cleanly in milliseconds.",
        "@ExtendWith(MockitoExtension.class) -> Fast isolated business rule verification",
        "Testing a car's braking algorithm on a simulator bench without driving through city traffic.",
        "// Verify business rule cleanly:\n// when(repo.findById(1L)).thenReturn(Optional.of(resOwnedByUser1));\n// assertThrows(ForbiddenOperationException.class, () -> reviewService.submit(..., user1));",
        "Verifies domain guards instantly with zero database overhead",
        "Combine fast unit tests with end-to-end MockMvc tests—Mockito mocks don't catch bad JPQL queries, while MockMvc + H2/MySQL does!",
        "Practice: Explain difference between @Mock (plain unit test) and @MockitoBean (Spring context test).")

    add(7, "Testing, Architecture & Integration", "Layered Architecture Best Practices",
        "Keep Controllers thin (routing + DTO -> call Service -> ResponseEntity), Services focused on transactions/rules/ownership checks, and Repositories clean on persistence.",
        "Zero business logic in Controllers | Zero HTTP status logic in Services",
        "Keeping plumbing, wiring, and interior paint cleanly separated by trade.",
        "// Clean Service Boundary:\n// Service throws domain exception (ResourceNotFoundException / ForbiddenOperationException)\n// GlobalExceptionHandler maps it to 404 / 403 cleanly!",
        "Code stays understandable by third-year students during viva reviews!",
        "Prefer short clear methods + simple for-loops/if-else checks over overly clever nested lambdas when explaining code to teammates.",
        "Check: Review VideoProgressService we build in V8—thin controller, clear service!")

    add(7, "Testing, Architecture & Integration", "HikariCP Connection Pooling & MySQL Tuning",
        "Spring Boot uses HikariCP automatically to maintain fast warmed MySQL connections. Configure timeouts and pool sizing cleanly, and keep serverTimezone=UTC matching Flyway timestamps.",
        "jdbc:mysql://127.0.0.1:3306/openpath_db?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC",
        "Keeping an Express lane of ready database lines open instead of redialing MySQL on every API call.",
        "spring:\n  datasource:\n    hikari:\n      maximum-pool-size: 10\n      connection-timeout: 20000",
        "Stable pooled connections between Spring Boot :8080 and MySQL :3306",
        "Never leak JDBC connections in manual JDBC code—use Spring Data JPA or try-with-resources.",
        "Practice: Verify MySQL connection status via GET /api/health.")

    add(7, "Testing, Architecture & Integration", "Rate Limiting, Caching & Performance Patterns",
        "Protect expensive external AI endpoints with per-user sliding-window ConcurrentHashMap rate limiters returning HTTP 429, and cache extracted PDF page text inside resource_pdf_pages to minimize redundant calls.",
        "Window Map<Long, List<Instant>> per user + Cached resource_pdf_pages in MySQL",
        "Putting a smart study librarian who checks cached shelf summaries BEFORE calling an external expert!",
        "// OpenPath AI cost & latency optimization:\n// Cache OCR/digital page text once in resource_pdf_pages,\n// then send ONLY top-K relevant snippets instead of all 50 PDF pages!",
        "10x lower Gemini token cost and sub-second page retrieval!",
        "Remember to prune stale timestamps in ConcurrentHashMap rate limiters so memory never grows unboundedly.",
        "Practice: Trace how AiPdfStudyService selects top pages from a 50-page course PDF.")

    # Ch 8: Production Hygiene & Deployment (36-40)
    add(8, "Production Hygiene & Deployment", "Secrets Hygiene & .gitignore Guardrails",
        "Never commit .env, database SQL dumps, uploaded private PDFs, target/, or node_modules/ to GitHub. Maintain safe '.env.example' templates documenting required variable names without values.",
        "ALWAYS inspect 'git diff --cached' and '.gitignore' before committing!",
        "Shipping assembly blueprints (.env.example) publicly while locking actual house keys (.env) strictly at home.",
        "# Safe repository hygiene:\n# .gitignore excludes .env, *.sql dumps, uploads/, target/, node_modules/, dist/\necho '.env.example shows keys safely with empty values.'",
        "Zero secrets leaked into commit history",
        "If a credential was EVER accidentally exposed in logs or commits, ROTATE the DB password / JWT secret / API key immediately!",
        "Check OpenPath's .gitignore to confirm uploads/ and .env are excluded.")

    add(8, "Production Hygiene & Deployment", "Packaging & Dockerizing Spring Boot (Multi-Stage)",
        "A multi-stage Dockerfile builds the Maven JAR inside a JDK container and copies only the tiny compiled app.jar into a slim JRE runtime image—binding cleanly to Cloud $PORT.",
        "FROM maven:3.9-eclipse-temurin-17 AS build -> FROM eclipse-temurin:17-jre",
        "Building furniture inside a heavy woodshop (build stage), then shipping only the finished chair into the house (runtime stage).",
        "EXPOSE 8080\nENTRYPOINT [\"java\", \"-jar\", \"app.jar\"]",
        "Lean, portable Spring Boot container runnable on Railway or any cloud host",
        "Keep Java toolchain aligned (Java 17+) across pom.xml, Dockerfile, and local scripts.",
        "Inspect OpenPath's backend/Dockerfile to trace build and runtime stages.")

    add(8, "Production Hygiene & Deployment", "Troubleshooting Common Spring Boot & JPA Errors",
        "Diagnose startup errors rapidly: Port 8080 already in use (lsof -tiTCP:8080), MySQL Access Denied 1045 (check .env vs MySQL host), Flyway Checksum Mismatch, and LazyInitializationException.",
        "Read the ROOT CAUSE ('Caused by:') at the bottom of Spring stack traces first!",
        "Checking the lowest broken link in the chain instead of panicking at 80 lines of top wrapper trace.",
        "# Common diagnostics:\n# 1. lsof -nP -iTCP:8080 -sTCP:LISTEN\n# 2. Check 'Caused by: java.sql.SQLSyntaxErrorException' -> missing Flyway column!",
        "Fixes most Spring startup & Hibernate issues in under 2 minutes",
        "Never delete your database to fix a Flyway validation error—diagnose which V* SQL file diverged or add a corrective forward migration.",
        "Exercise: Explain why LazyInitializationException occurs when accessing lazy collections outside @Transactional.")

    add(8, "Production Hygiene & Deployment", "Environment Compatibility (Local Mac vs Cloud)",
        "Design paths, CORS origins, port bindings, and DB configs so the exact same codebase runs effortlessly on localhost:8080 + localhost:5173 AND Railway without code edits!",
        "12-Factor App Config: Strict parity via Environment Variables only!",
        "Using standard voltage adapters so one laptop travels effortlessly between lab desks and cloud servers.",
        "// Frontend base URL cleanly reads VITE_API_BASE_URL || 'http://localhost:8080/api'\n// Backend CORS reads CORS_ALLOWED_ORIGINS || 'http://localhost:5173'",
        "Zero localhost hardcoding breaking cloud builds!",
        "Remember Vite replaces 'import.meta.env.VITE_*' at BUILD time—changing frontend env vars requires rebuilding!",
        "Check frontend/src/api/axiosClient.js to confirm clean base URL resolution.")

    add(8, "Production Hygiene & Deployment", "Audit Trails & Soft-Rejection Hygiene",
        "Preserve user progress, enrollments, and history safely by rejecting/unpublishing invalid items (status = REJECTED, published = false) rather than running destructive DELETE cascades.",
        "Safe Unpublish > Destructive DELETE on linked educational records",
        "Moving an outdated textbook to the archive storeroom rather than ripping out student study notes referencing its ID.",
        "UPDATE learning_resources SET status = 'REJECTED', published = 0 WHERE id = ?;",
        "Zero broken foreign keys across bookmarks or enrollments!",
        "Filter ALL public learner queries explicitly on 'published = true' (or status = APPROVED) on the server.",
        "Verify Feature 1's V7 migration preserved all existing enrollments & bookmarks.")

    # Ch 9: Mini-Project (41-45)
    add(9, "Mini-Project: Course Notes API", "Step 1: Designing the Course Note Entity & Migration",
        "Build a clean CourseNote feature end-to-end starting with Flyway SQL DDL + JPA Entity mapping with Bean Validation & timestamps.",
        "V1 SQL -> @Entity -> @PrePersist timestamps",
        "Laying solid database foundations first guarantees clean Java layers above.",
        "@Entity @Table(name = \"course_notes\")\npublic class CourseNote {\n    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;\n    @Column(nullable = false, length = 160) private String title;\n}",
        "Hibernate validates entity <-> MySQL schema identically on startup",
        "Always include created_at and updated_at audit columns on user-created tables.",
        "Mini-Project Step 1: Write the matching CREATE TABLE SQL with FK and NOT NULL constraints.")

    add(9, "Mini-Project: Course Notes API", "Step 2: Repository & DTO Records",
        "Create the JpaRepository interface plus clean immutable Java 17 Request and Response records decoupled from internal columns.",
        "NoteRequest(@NotBlank title, @NotBlank content) -> NoteResponse(id, title, createdAt)",
        "Preparing safe postal forms before opening the counter.",
        "public record NoteRequest(@NotBlank @Size(max=160) String title, @NotBlank String content) {}\npublic record NoteResponse(Long id, String title, String content, LocalDateTime updatedAt) {}",
        "Bean Validation + safe immutable DTO projections ready",
        "Never accept userId directly inside NoteRequest—derive the current User strictly from @AuthenticationPrincipal / JWT!",
        "Mini-Project Step 2: Add findByUserIdOrderByUpdatedAtDesc query method.")

    add(9, "Mini-Project: Course Notes API", "Step 3: Transactional Service & Ownership Check",
        "Implement NoteService with constructor injection, @Transactional boundaries, 404 Not Found handling, and strict 'if (!note.getUser().getId().equals(user.getId())) throw ForbiddenOperationException'.",
        "Always enforce record ownership inside Service before update or delete!",
        "Verifying your library card matches the locker owner before opening or deleting stored notes.",
        "@Transactional\npublic void deleteNote(Long id, User currentUser) {\n    var note = repo.findById(id).orElseThrow(() -> new ResourceNotFoundException(\"Note missing\"));\n    if (!note.getUser().getId().equals(currentUser.getId())) throw new ForbiddenOperationException(\"Forbidden\");\n    repo.delete(note);\n}",
        "Blocks IDOR (Insecure Direct Object Reference) attacks cleanly with 403!",
        "Never forget IDOR ownership checks—authenticated Learner A must NEVER read or delete Learner B's personal notes by guessing '?id=2'!",
        "Security Check: Explain why IDOR prevention requires comparing user IDs inside the Service layer.")

    add(9, "Mini-Project: Course Notes API", "Step 4: Clean REST Controller Endpoints",
        "Expose GET /api/notes, POST /api/notes (201), and DELETE /api/notes/{id} (204) cleanly delegating directly to NoteService.",
        "@GetMapping | @PostMapping (201) | @DeleteMapping (204 No Content)",
        "A clean front desk passing validated requests straight to the Service department.",
        "@PostMapping\npublic ResponseEntity<NoteResponse> create(@Valid @RequestBody NoteRequest req, Authentication auth) {\n    return ResponseEntity.status(HttpStatus.CREATED).body(service.create(req, auth));\n}",
        "Returns clean HTTP 201 Created with serialized NoteResponse JSON",
        "Keep Controllers ~5-15 lines per endpoint—any multi-step branching belongs in the Service.",
        "Mini-Project Step 4: Add Swagger @Operation summary on each endpoint.")

    add(9, "Mini-Project: Course Notes API", "Step 5: MockMvc Security & Integration Tests",
        "Write integration tests asserting 401 when unauthenticated, 400 on blank title, 201 on valid POST, and 403 when Learner B tries deleting Learner A's note!",
        "Test Happy Path + Auth Guard + Ownership Guard + Validation!",
        "Running automated fire drills verifying every lock holds fast before hackathon judges test live.",
        "// mockMvc.perform(delete(\"/api/notes/\" + noteA.id).header(\"Authorization\", \"Bearer \" + tokenB))\n//        .andExpect(status().isForbidden());",
        "Green automated test verifying full security stack end-to-end!",
        "Run 'mvn -ntp test' after EVERY backend change before restarting servers.",
        "Mini-Project Step 5: Verify all tests pass with 0 skips.")

    # Ch 10: Cheat Sheets, Interview & Revision (46-50)
    add(10, "Spring Boot Interview & Revision", "Spring Boot Production Readiness Checklist",
        "Final verification checklist: dedicated MySQL user, .env secrets excluded from Git, Flyway clean, HikariCP tuned, rate limiters active, pagination capped, CORS locked down, and /api/health returning UP.",
        "10-Point Production Gate Before Live Deployment",
        "A pilot's pre-flight checklist verifying fuel, instruments, and safety locks before takeoff.",
        "System.out.println(\"Flyway + BCrypt + JWT + DTO + Validation + RateLimit = Ready!\");",
        "Flyway + BCrypt + JWT + DTO + Validation + RateLimit = Ready!",
        "Check '/api/health' and '/v3/api-docs' immediately after any deployment.",
        "Review OpenPath's startup scripts in scripts/ to verify environment cleanliness.")

    add(10, "Spring Boot Interview & Revision", "Essential Spring Boot Annotations Cheat Sheet",
        "Quick reference distinguishing @SpringBootApplication, @RestController, @Service, @Repository, @Entity, @Transactional, @PreAuthorize, @Valid, @PathVariable, @RequestParam, and @RestControllerAdvice.",
        "Know BOTH what each annotation does AND which layer owns it!",
        "A quick-lookup wall chart of Spring Boot labels.",
        "// Layer -> Key Annotations:\n// Web: @RestController, @RequestMapping, @Valid, @RestControllerAdvice\n// Logic: @Service, @Transactional, @PreAuthorize\n// Data: @Entity, @Repository, @Query",
        "Crystal-clear mental map for oral evaluation & viva!",
        "Be ready when evaluators ask why OpenPath prefers @RestController (@Controller + @ResponseBody) over @Controller.",
        "Practice: Explain @Transactional readOnly=true and rollback rules concisely.")

    add(10, "Spring Boot Interview & Revision", "Top Spring Boot Backend Interview Questions",
        "Prepare confident answers for: IoC & DI, Constructor vs Field injection, @SpringBootApplication internals, JWT stateless auth vs HTTP sessions, JPA Lazy vs Eager + N+1 problem, and Flyway vs ddl-auto.",
        "Connect every answer to concrete files in your OpenPath repository!",
        "Showing working code paths inside OpenPath proves authentic engineering ownership.",
        "// Tip: Mention ResourceController -> ResourceService -> UrlSafetyService -> PdfDocumentService -> LearningResourceRepository!",
        "Strong practical viva explanations grounded in real codebase",
        "Review SecurityConfig.java and JwtAuthenticationFilter.java before evaluation.",
        "Interview Q: How does Spring Boot handle multi-role switching safely without re-entering passwords? Ans: Validates target role in user.getRoles() & issues a signed JWT carrying activeRole.")

    add(10, "Spring Boot Interview & Revision", "Spring Boot Practice Exercises",
        "Build mastery with 5 backend tasks: 1) Book Review endpoint + DTO validation, 2) Paginated search query, 3) Ownership-protected PATCH progress endpoint, 4) MockMvc 403 test, 5) Flyway migration adding an index.",
        "Practice writing clean Constructor-Injected Services & DTO Records",
        "Hands-on Spring coding turns annotations from magic into familiar tools.",
        "// Exercise goal: Clean HTTP 201, 400, 403, 404 semantics backed by MySQL + Flyway!",
        "All 5 exercises follow OpenPath's exact layered conventions",
        "Remember to check both happy paths AND negative unauthorized/invalid cases!",
        "Implement VideoWatchProgressController next to inspect this exact pattern live in OpenPath!")

    add(10, "Spring Boot Interview & Revision", "Complete Spring Boot Course Revision Summary",
        "Unified end-to-end overview connecting Core Java -> Maven -> IoC/DI -> REST/DTOs/Validation -> JPA/Flyway/MySQL -> Spring Security JWT -> Testing & Cloud Deployment.",
        "Controller (HTTP/DTO) -> Service (@Transactional/Rules) -> Repository (JPA/MySQL)",
        "The full architectural map powering OpenPath's entire backend API.",
        "System.out.println(\"Spring Boot 10-Chapter Mastery Complete!\");",
        "Spring Boot 10-Chapter Mastery Complete!",
        "You now understand every layer behind OpenPath's backend—keep building cleanly!",
        "Final Check: Can you trace a request from React Axios through JwtAuthFilter, Controller, Service, JPA, MySQL, and back cleanly?",
        diagram={"type": "flow", "caption": "Full Spring Boot Architecture", "nodes": ["React + Axios", "JWT Filter", "@RestController", "@Service", "@Repository + MySQL"]})

    assert len(p) == 50, f"Expected 50 pages, got {len(p)}"
    return p
