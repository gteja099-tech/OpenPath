# OpenPath — Inclusive Learning Access Platform

- OpenPath is a learning-resource discovery and progress-management
  platform developed for Tech for Change Hackathon 2026.
- The project addresses the difficulty of finding learning material that
  suits individual language, accessibility and internet-connectivity needs.
- The platform brings learners, resource contributors and
  reviewers into a single resource-publication workflow.
- A learner searches approved materials and chooses
  resources suitable for their current level.
- A contributor submits resource information so useful
  educational materials can be discovered by the community.
- A reviewer examines submissions before
  making them available to learners.
- The application combines a React frontend, a Spring
  Boot backend and a MySQL relational database.
- This document explains the project design, reported
  demonstration, testing approach and potential future improvements.
- Project repository:
  https://github.com/gteja099-tech/OpenPath
## Project background and purpose

- Educational material can be difficult to discover
  when it is distributed across unrelated websites.
- A link alone rarely reveals whether a lesson is suitable
  for a beginner or available in a preferred language.
- Resource descriptions help learners assess suitability
  before spending time or mobile data opening material.
- OpenPath organizes resource details and
  reviews them through defined responsibilities.
- Users can search according to personal requirements
  rather than relying on a single recommendation.
- The system also supports structured paths instead of
  treating every educational resource as an isolated link.
- Personal progress records allow learners to resume
  study without depending on another user's activity.
- The intended outcome is improved access to educational
  opportunities, not merely a larger catalogue.
- The project supports practical, incremental learning
  through discoverable and organized educational content.
## Hackathon context

- OpenPath addresses problem statement 5,
  titled Inclusive Learning Access Platform.
- The project was prepared by team 13, Fantastic four,
  at Prasad V Potluri Siddhartha Institute of Technology.
- The hackathon was organized under
  the Tech for Change 2026 initiative.
- The project report records work across planning,
  frontend development and final demonstration stages.
- Initial planning mapped learner, contributor and
  reviewer interactions with educational resources.
- The design stage established the relationship between
  the application interface, server and database.
- Development focused on role-oriented
  screens and end-to-end functionality.
- The reported demonstration used test accounts to
  show the resource-publication and learning workflow.
- This document describes the project as recorded in the
  report, not an independent audit of its current repository.
## Problem statement

- Learners often encounter resources that are
  unsuitable for their language, device or connection.
- A beginner may need Telugu material rather
  than a lesson written only in English.
- A learner with limited mobile data needs information
  about resource size or bandwidth before opening it.
- Someone who relies on captions needs to know whether
  a video includes appropriate accessibility support.
- Unreviewed submissions may contain missing
  or inaccurate resource information.
- Independent links do not necessarily provide a
  meaningful order for studying related concepts.
- Without saved learning progress, users may
  struggle to identify the next topic to study.
- OpenPath combines resource metadata, review, discovery and
  independent learning progress to address these challenges.
- The system is intended to reduce avoidable barriers
  while preserving learners' freedom to choose content.
## Scope and boundaries

- The application manages resource discovery, publication and learning
  activity rather than replacing all educational content providers.
- A resource can point to external learning
  material supplied by a contributor.
- Resource availability may depend on the external
  provider maintaining its link and content.
- The primary application roles are learner, contributor
  and reviewer, as described in the project report.
- Role permissions restrict the actions
  available during the application workflow.
- Learning progress reflects recorded interactions and
  completion actions, not independently proven subject mastery.
- An approved resource should be understood as a reviewed
  submission rather than a guarantee of educational outcomes.
- The reported demonstration was conducted
  in a local development environment.
- Broader deployment, larger catalogues and usability
  evaluation require their own verification and planning.
## Intended users

- Learners seek content that matches their subject
  knowledge and personal study requirements.
- Beginners benefit from clear difficulty
  descriptions before selecting lessons.
- Learners with limited connectivity can prefer
  suitable file sizes or lower-bandwidth resources.
- Users studying in regional languages can
  identify language-specific materials more easily.
- Contributors help expand the catalogue by
  submitting useful educational links and information.
- Reviewers inspect submissions for quality,
  accuracy and accessibility-related details.
- A user interface should make each role's
  available actions easy to understand.
- People with different devices should be able
  to navigate the same essential workflows.
- Feedback from representative users can reveal
  practical barriers that automated testing may miss.
## Learner role

- A learner discovers resources that
  have been approved for publication.
- The catalogue helps learners compare
  content using available resource metadata.
- Bookmarks allow useful materials
  to be saved for future reference.
- Learning paths provide an
  organized sequence of study items.
- Enrollment associates a learner
  with a selected learning path.
- Completion records represent the learner's own
  study activity rather than global path status.
- Goals and scheduled tasks
  support personal study planning.
- A dashboard summarizes progress and
  helps identify the next activity.
- The learner must not receive reviewer
  privileges merely by changing the frontend page.
## Contributor role

- A contributor supplies information about a
  resource that may benefit other learners.
- The resource form should collect enough
  information to support meaningful review.
- A contributor identifies the topic, URL,
  language and difficulty of the material.
- Duration, format, file size and accessibility
  information help describe resource suitability.
- The contributor should provide honest descriptions
  rather than claiming unverified accessibility support.
- Submitted content enters the
  publication workflow for review.
- Requested corrections give the contributor
  a chance to improve the submission.
- A contributor's ability to submit information does
  not automatically grant permission to approve it.
- The contribution process helps distribute
  catalogue maintenance across participants.
## Reviewer role

- A reviewer examines resource submissions
  before they appear in the approved catalogue.
- Review should compare the provided descriptions
  with the educational material where possible.
- A reviewer checks whether important metadata
  and accessibility-related details are present.
- A review can request changes when
  a submission needs correction.
- Approval permits the resource to participate
  in the learner-facing discovery workflow.
- Reviewer access is protected by
  role authorization on the server.
- The reported registration flow validates
  single-use reviewer invitations.
- Review decisions should be understandable so
  contributors know how to improve a submission.
- Reviewer privileges are a responsibility
  distinct from ordinary learner activities.
## End-to-end publication workflow

- A contributor signs in to the
  application using an authorized account.
- The contributor provides the educational
  resource URL and structured resource information.
- The frontend sends the submission
  to the Spring Boot API.
- The backend validates the request and
  applies relevant permission rules.
- The submitted resource becomes available
  for review according to its workflow status.
- The reviewer checks the resource description
  and can request changes or approve it.
- Approved material becomes eligible for
  discovery through the learner catalogue.
- A learner finds a suitable resource
  and can bookmark or study it.
- Each stage should preserve the distinction between
  submission, approval and learning activity.
## Role-oriented dashboards

- The learner dashboard focuses on
  discovery and personal learning activity.
- The contributor interface focuses on resource submission
  and participation in the publication workflow.
- The reviewer interface focuses on
  evaluating submitted educational resources.
- A role-based dashboard reduces irrelevant
  controls for the currently selected workflow.
- The dashboard is a presentation layer and must
  not be treated as the final security boundary.
- Protected requests must still be checked
  by Spring Security on the backend.
- Routing and session handling should
  guide users away from unavailable pages.
- The application report describes browser
  checks across the three dashboards.
- Future dashboard changes should preserve
  clear navigation and accessible labels.
## Technology stack

- React is used to construct the
  interactive frontend interface.
- Vite supports frontend development
  and local build tooling.
- Java and Spring Boot implement the
  backend application and REST endpoints.
- Spring Security supports authentication
  and authorization checks.
- Spring Data JPA and Hibernate support
  object-oriented access to relational data.
- MySQL stores application
  records and relationships.
- Flyway supports version-controlled
  changes to the database structure.
- Bootstrap, CSS, Axios, Recharts and PDF.js
  are included in the reported frontend stack.
- Git, Maven, npm, Postman, Swagger UI, VS Code and Spring
  Tools for Eclipse support development and testing.
## System architecture

- The frontend is responsible for rendering pages,
  accepting user input and presenting responses.
- The backend receives requests and coordinates
  application operations according to business rules.
- The database persists records so information
  survives across requests and sessions.
- Controllers form an entry point
  for backend HTTP requests.
- Service classes organize workflow rules
  independently from presentation details.
- Repository interfaces provide an
  abstraction for database operations.
- The authentication layer checks identity
  and privileges on protected routes.
- A separation of concerns helps isolate
  changes and identify where failures occur.
- The server should remain the authority for
  persisted data and permission decisions.
## Frontend component design

- React components divide the interface
  into smaller reusable pieces.
- A resource card can present important
  metadata consistently across search results.
- A search control should communicate
  its current value to the relevant page.
- Form components gather contributor
  information and show validation feedback.
- Dashboard sections can display progress
  summaries and relevant shortcuts.
- Loading indicators should distinguish an
  unfinished request from an empty result.
- Error states should provide understandable
  recovery options instead of technical stack traces.
- Shared components can reduce
  duplication across role-oriented pages.
- Component behavior should be tested when
  props, state or API responses change.
## Frontend navigation and session handling

- React Router supports movement between
  pages in the single-page application.
- Navigation should guide users toward
  actions available for their current role.
- Protected pages should wait for session verification
  before exposing account-specific content.
- The report describes a GET /api/auth/me
  request when the page is refreshed.
- An authenticated user can remain on the
  current page unless the session has expired.
- An expired session should lead to an
  understandable sign-in recovery flow.
- Frontend route restrictions are useful for
  usability but cannot replace server authorization.
- Browser navigation should preserve expected
  behavior when moving backward or forward.
- Session and layout checks should be repeated
  whenever routing behavior is modified.




  ## REST API design

- A REST API provides the communication
  boundary between frontend and backend.
- The frontend sends HTTP requests to endpoints
  instead of connecting directly to MySQL.
- Requests carry the information needed to
  perform authorized application operations.
- Responses communicate results using
  appropriate status codes and structured data.
- GET /api/health was used in the reported
  demonstration to verify availability.
- POST /api/auth/login was used to
  demonstrate account authentication.
- GET /api/auth/me is associated with
  restoring or checking the current session.
- POST /api/resources was used to
  submit a demonstration resource.
- Refer to the repository's controllers, Swagger UI or Postman
  collection for the complete current endpoint contract.
## Authentication

- Authentication determines whether a request
  belongs to a valid application user.
- The login operation accepts credentials and
  checks them against account information.
- The reported successful login response
  includes a signed JSON Web Token.
- An unauthenticated request must not be able
  to perform protected resource operations.
- Frontend session logic should handle
  login success and authentication failure.
- The backend checks protected requests even
  when they arrive directly from Postman.
- Authentication should not reveal sensitive
  internal details when credentials are invalid.
- User passwords and authentication tokens must
  not be included in public repository files.
- Session expiration and sign-out behavior
  should be included in regression testing.
## JSON Web Token handling

- A JSON Web Token represents authentication
  information for a signed-in session.
- The server validates a token before
  trusting its authenticated identity.
- A bearer token accompanies requests
  that require authenticated access.
- Signature verification is necessary to
  reject unauthorized token modification.
- The service should also enforce token validity
  and applicable expiration requirements.
- Authentication identifies the account; authorization
  determines whether an action is allowed.
- JWT configuration should be supplied securely
  through the development or deployment environment.
- The project report records a local startup
  issue resolved by supplying JWT configuration.
- Token values must be redacted from logs,
  screenshots and shared troubleshooting reports.
## Password handling and account security

- The reported backend uses
  BCrypt to hash user passwords.
- A password hash allows verification without
  storing the original plaintext password.
- Passwords should never be exposed through
  response objects or public documentation.
- Configuration secrets and database
  credentials should not be committed to Git.
- Authentication failures should be handled without
  unnecessary disclosure of account details.
- Authorization must use verified identity instead
  of a role value supplied by the client alone.
- Test credentials should be separated
  from real account credentials.
- A deployment should review transport security
  and secret management before public use.
- Security-related changes require testing
  both valid and invalid request scenarios.
## Reviewer invitation workflow

- Reviewer registration is a privileged
  operation in the reported implementation.
- Single-use invitation validation helps
  control access to the reviewer role.
- The project report records HTTP 422 for missing,
  invalid or reused invitations in registration tests.
- The report records HTTP 201 for
  registration using a valid invitation.
- A consumed invitation should not be accepted
  as a second valid reviewer invitation.
- Invitation validation belongs in the backend
  rather than relying on form visibility.
- Any future invitation-management interface
  needs appropriate permission restrictions.
- Invitation codes should not be displayed in logs
  or copied into public project documentation.
- Tests should verify rejection behavior as
  well as the successful registration path.
## Relational database overview

- MySQL is the relational database
  used by the documented project.
- The report describes a database
  schema containing 22 tables.
- Primary keys uniquely identify the
  records in their respective tables.
- Foreign keys establish relationships
  between related records.
- Unique constraints help prevent duplicate
  values where uniqueness is required.
- The report records verification of 22 primary
  keys, 41 foreign keys and 10 unique constraints.
- The backend accesses persisted information
  through repository and persistence abstractions.
- Database changes should preserve valid relationships
  between users, resources and learning activities.
- The latest migration files remain the authoritative
  description of the current physical schema.
## Persistence and migration

- Spring Data JPA provides repository
  abstractions for common persistence operations.
- Hibernate manages mapping between Java
  entities and relational database records.
- Transactions help maintain consistency when
  related records must be updated together.
- Flyway applies version-controlled migration
  scripts to establish or update database structures.
- The report records Flyway schema version
  4 during the local demonstration.
- The team reported migrating its local database
  connection from port 3307 to port 3306.
- Row counts were reportedly checked
  across all 22 tables after migration.
- Future schema changes should be tested against
  both migration requirements and existing records.
- Database backups and restoration tests are advisable
  before applying changes to production data.
## Learning resource metadata

- A resource title identifies the learning
  material for users browsing the catalogue.
- The resource URL directs learners
  to its educational content.
- Topic descriptions help organize
  related material by subject or concept.
- Language metadata identifies which
  language the learning material uses.
- Difficulty metadata helps users choose materials
  appropriate to their current knowledge.
- Format information distinguishes
  different types of learning materials.
- Duration and file-size information can support
  study planning and bandwidth decisions.
- Accessibility descriptions record features
  such as captions where applicable.
- Contributors and reviewers should prioritize clear,
  accurate metadata over vague promotional text.
## Language and inclusive discovery

- Regional-language discovery helps learners locate
  material that they can understand more comfortably.
- A specific language filter is more useful
  when language metadata is consistent.
- The interface should make it possible to
  distinguish language from the subject being studied.
- The project report uses the example of a
  beginner Java learner looking for Telugu content.
- A resource's language should describe its actual
  educational material rather than the contributor's language.
- Mixed-language resources may require more
  nuanced descriptions in future catalogue design.
- Language-neutral UI icons should be
  supplemented by clear textual labels.
- Future translation work should be reviewed for clarity
  rather than relying on unverified automated output.
- Catalogue expansion should prioritize genuinely
  useful materials in underrepresented languages.
## Accessibility and resource descriptions

- Accessibility information helps users choose
  resources that support their individual requirements.
- Captions can support learners who
  cannot access the audio of a video.
- Clear resource descriptions help users
  anticipate how content is presented.
- An accessibility checklist can organize
  the details supplied by contributors.
- Reviewers should avoid marking
  unsupported features as present.
- The application report describes plans for
  additional keyboard and screen-reader evaluation.
- The platform's own accessibility is a separate
  concern from the accessibility of external resources.
- Future interface checks should include focus visibility,
  meaningful labels and logical navigation order.
- Accessibility claims should be supported by observed
  behavior or clearly identified resource information.
## Connectivity and bandwidth considerations

- A learner with limited internet access may
  need to select smaller learning resources.
- File size and bandwidth information
  can help users compare alternatives.
- Resource format may influence how much
  data the learner needs to access content.
- Text-based material can be a useful option
  when video streaming is impractical.
- Showing relevant metadata before opening
  content can reduce unnecessary data consumption.
- The project report describes learner
  filtering based on bandwidth needs.
- The platform should distinguish a missing
  estimate from a verified small file size.
- Future testing should measure performance under
  slower and less reliable network conditions.
- External resources may impose their own network
  requirements that OpenPath cannot directly control.
## Review decisions and status management

- Review decisions help separate unpublished
  submissions from approved catalogue entries.
- A request for changes should communicate
  what needs attention before approval.
- Approval should occur only after the submission
  meets the applicable review requirements.
- The backend should validate whether each
  requested status transition is allowed.
- A learner-facing listing should not
  accidentally expose unapproved resources.
- Contributors should be able to understand the
  current stage of their submitted material.
- Reviewers should make decisions consistently
  using the available resource information.
- Future audit enhancements could record decision
  reasons and review timestamps where appropriate.
- The reported demonstration covers submission,
  review approval and subsequent learner discovery.
## Search and catalogue browsing

- The catalogue displays resources that are
  available for learner discovery following approval.
- Search helps learners locate materials
  without scrolling across unrelated content.
- Filters narrow results according to relevant
  metadata such as language and bandwidth.
- Consistent metadata improves the usefulness
  of search and filter combinations.
- Empty results should explain that
  no matching resource was found.
- Search behavior should distinguish an
  empty catalogue from a failed API request.
- Server-side filtering can avoid transferring
  large collections when the catalogue grows.
- Pagination is a useful consideration for
  maintaining responsiveness with larger result sets.
- Tests should verify that search results
  respect publication and permission rules.
## Learning path structure

- A learning path organizes related
  educational resources in a study sequence.
- A path item associates a resource
  with its place in that sequence.
- A learner can enroll in a path that
  suits their current study goals.
- The path provides a consistent structure while
  progress remains personal to each enrollment.
- A completed item does not imply that every
  learner has completed the same resource.
- A path can be updated carefully when
  educational resources need maintenance.
- Prerequisite relationships should be explicit when
  a topic genuinely depends on earlier material.
- Future path-authoring improvements should protect
  against circular dependencies or invalid ordering.
- The project report distinguishes the shared path
  structure from individualized progress records.
## Enrollment and completion

- Enrollment connects a specific
  learner to a learning path.
- Progress data refers to the learner's enrollment
  rather than altering the shared path definition.
- Each learner may complete the
  same sequence at a different pace.
- Completion actions should correspond to
  valid items belonging to the enrolled path.
- The backend should reject attempts to modify
  another learner's progress without authorization.
- Repeated completion requests should
  not inflate percentage calculations.
- Completing the final required item should produce
  progress consistent with the path's completion rules.
- The project's reported demonstration used a path whose
  first completed step produced 25 percent progress.
- The current implementation should be consulted
  for exact enrollment and completion API contracts.

  ## Progress calculation and revision

- Progress can be expressed as completed
  eligible items divided by total eligible items.
- For example, one completed item out
  of four produces 25 percent progress.
- Completion percentages should remain within
  the expected range from zero to one hundred.
- Viewing a resource is distinct from completing
  a path item, as explained in the project report.
- Revisiting previously studied material should
  not automatically count as additional completion.
- A learner-oriented revision workflow should make
  previously completed topics accessible where supported.
- Progress displays should be based on current
  recorded data rather than frontend assumptions.
- Empty paths and changes to path items require
  careful handling when calculating percentages.
- Additional tests should examine repeated
  completion, distinct users and path modifications.
## Bookmark workflow

- Bookmarks help learners save educational
  material that they want to revisit.
- A bookmark should represent a relationship
  between a learner and a selected resource.
- Bookmark lists can support personalized resource
  discovery beyond a prescribed learning path.
- The application should respect ownership
  when adding, listing or removing bookmarks.
- A duplicate bookmark should not
  create confusing repeated entries.
- A bookmark does not establish that the learner
  has completed the educational resource.
- Removing a bookmark should not remove the
  underlying resource from the shared catalogue.
- The project report describes bookmarking an approved
  Git and GitHub guide during the demonstration.
- Future improvements could include
  bookmark grouping if users find it useful.
## Study goals and scheduled tasks

- Personal goals allow learners to define
  objectives that are relevant to their own studies.
- Scheduled tasks help learners organize
  what they intend to study and when.
- A study plan can connect available
  time with a structured learning path.
- Goals should remain separate
  for different learner accounts.
- Completion of a study task should not be
  confused with mastery of an entire subject.
- The report describes learners setting
  goals and recording scheduled tasks.
- The interface should communicate completed,
  upcoming and incomplete tasks clearly.
- Future reminder functionality should be
  configurable and avoid unnecessary interruptions.
- Useful planning improvements should be evaluated
  with learners who have different study schedules.
## Community learning plans

- The frontend report includes a community
  plans screen in the learner interface.
- Community discovery can help learners identify
  study arrangements relevant to their interests.
- A shared plan should preserve the distinction between
  publicly available content and personal progress.
- The interface should communicate which
  information is community-visible.
- User-provided text should be
  validated and safely displayed.
- Permissions for modifying a community item
  should be defined explicitly in the backend.
- The exact sharing and participation features should be
  checked against the current repository implementation.
- Future community additions could include better
  discovery and clear reporting of inappropriate content.
- Community features should support learning without
  unnecessarily disclosing personal information.
## PDF reading and offline assistance

- The reported frontend stack includes
  PDF.js for working with PDF resources.
- The project report describes browser checks
  covering the PDF reader and offline study helper.
- A reader should provide clear loading and
  failure states when opening a document.
- Large documents may require
  performance-conscious rendering strategies.
- Offline assistance should clearly communicate which
  materials or actions remain available without a connection.
- An external learning resource may not be available
  offline merely because its metadata has been saved.
- The platform should respect resource licensing
  and avoid unauthorized content duplication.
- Future offline enhancements could
  evaluate caching scope and storage limits.
- Tests should include unavailable files, interrupted
  connections and reasonable device sizes.
## Learning dashboards and data visualization

- The reported frontend stack includes
  Recharts to support chart-based displays.
- Progress charts can communicate changes in learning
  activity more quickly than raw values alone.
- Dashboard metrics should use clear labels
  that explain what is being measured.
- A resource view, bookmark and path
  completion represent different activities.
- Charts should not combine different
  users' private progress unintentionally.
- Values should remain consistent with the
  underlying API response and calculation rules.
- Empty data should produce a useful
  state rather than a misleading chart.
- Future visualization refinements should include
  readable labels and non-color-only distinctions.
- A dashboard is most useful when it helps
  learners choose their next study activity.
## Form validation

- Form validation reduces incomplete or malformed
  requests before they enter application workflows.
- Client-side validation provides immediate
  feedback for missing or invalid inputs.
- Server-side validation remains necessary
  because requests can bypass the frontend.
- Resource submission should validate required
  fields and applicable URL requirements.
- Registration should enforce the rules
  associated with the requested account role.
- Validation failures should communicate the field
  or condition requiring correction when appropriate.
- User-entered strings should be handled
  safely before display and persistence.
- The frontend should allow correction without
  unnecessarily losing other valid form values.
- Tests should cover valid submissions, missing
  data and intentionally malformed inputs.
## HTTP status codes and error handling

- HTTP status codes help the frontend
  distinguish successful requests from failures.
- HTTP 200 indicates a successful request
  in the documented login demonstration.
- HTTP 201 was recorded for successful reviewer
  registration using a valid invitation.
- HTTP 401 was recorded for submitting a
  resource without a valid bearer token.
- HTTP 422 was recorded for invalid
  reviewer invitation scenarios.
- Permission failures, missing records and internal
  failures should have clear handling strategies.
- Global backend error handling can
  provide a consistent response format.
- The frontend should translate error responses
  into understandable recovery guidance.
- Detailed internal exception traces should be
  reserved for controlled diagnostic environments.
## Authorization and data isolation

- Role-based authorization determines which
  application operations a verified user may perform.
- The backend must enforce permissions even if an
  unauthorized client submits a direct HTTP request.
- Learner-owned records should not be accessible to
  unrelated accounts without appropriate authorization.
- Resource approval should require reviewer
  privileges as defined by the backend.
- Contributor capabilities should not
  automatically grant reviewer permissions.
- User-supplied identifiers must be checked against
  the authenticated session and operation rules.
- Frontend route protection improves navigation
  but does not prove that an API is secure.
- Regression tests should include attempts to
  access data belonging to another account.
- Permission requirements should be documented
  alongside new endpoints during development.
## Responsive and usable interface

- The project targets desktop and mobile
  browser usage according to the report.
- Responsive design should adapt spacing,
  typography and layouts to different screen widths.
- Form fields and buttons should remain
  understandable and usable on narrow screens.
- A resource list should avoid unnecessary
  horizontal scrolling where possible.
- Navigation should make role-specific
  functionality discoverable.
- Visual contrast and focus behavior should
  support users with different accessibility needs.
- The report records browser session and
  layout checks across six screen widths.
- Future interface testing should include representative
  mobile devices and assistive technologies.
- Usability feedback should influence design
  changes more strongly than decorative additions.
## Local development workflow

- Developers should use the repository's current
  setup instructions to prepare the application.
- The report records use of macOS during development,
  while the web application targets browsers.
- Java, Maven and a compatible MySQL installation
  are required for the documented backend stack.
- Node.js and npm support the frontend
  development and build process.
- The database connection configuration must
  correspond to the local MySQL environment.
- JWT-related configuration must be supplied appropriately
  before starting protected backend services.
- The documented frontend development
  demonstration uses localhost on port 5173.
- The report records troubleshooting a
  backend port conflict on port 8080.
- Exact commands and version requirements should be confirmed
  from the repository configuration before running it.
## API and integration testing

- Postman is used to exercise API behavior
  independently of frontend interactions.
- Swagger UI can help developers explore
  the endpoints exposed by the backend.
- A health request can help identify whether
  the application and database are available.
- Authentication tests should verify that valid
  credentials receive the expected successful result.
- Unauthorized requests should be
  checked against protected endpoints.
- Publication tests should exercise resource submission,
  review and learner discovery as a sequence.
- Persistence tests should examine whether saved
  data remains accessible after subsequent requests.
- The project report records 26 backend
  integration tests and 45 API smoke tests passing.
- Those recorded results describe the hackathon
  test run and should be rerun after code changes.
## Frontend and browser testing

- Unit testing helps verify individual
  frontend functions and components.
- Browser testing checks behavior across
  pages and complete user interactions.
- Tests should verify session restoration
  and unauthenticated navigation.
- Forms should be tested with
  both valid and invalid values.
- Dashboard checks should cover
  loading, empty and populated states.
- Responsive checks should include screen widths
  appropriate to mobile and desktop browsing.
- The report records eight
  frontend unit tests passing.
- It also records 26 session and layout checks and 43 checks
  covering dashboards, the PDF reader and offline helper.
- New frontend changes should be tested against the existing
  suite rather than assuming previous results remain valid.
## Demonstration scenario

- The documented demonstration started by
  checking backend health through Postman.
- A login request returned
  HTTP 200 and a signed JWT.
- An unauthorized resource
  submission returned HTTP 401.
- A contributor used POST /api/resources to
  submit a Git and GitHub learning guide.
- A reviewer approved
  the submitted material.
- A learner discovered the approved
  guide through the catalogue.
- The learner bookmarked the guide
  and enrolled in a learning path.
- Completing one path step resulted
  in recorded progress of 25 percent.
- This scenario illustrates the interaction between
  authentication, publication, discovery and learning progress.
## Challenges and solutions reported

- Reviewer registration originally had a test that
  assumed anyone could register as a reviewer.
- The test was updated to check rejection of
  missing, invalid or reused invitation codes.
- Successful registration with a valid invitation
  was also verified in the reported tests.
- The team encountered a local startup issue that
  required the JWT configuration to be supplied.
- A port conflict on 8080 also needed
  resolution during backend startup.
- The local database connection was moved
  from port 3307 to MySQL 8.0.45 on port 3306.
- Row counts and database constraints were
  verified during the reported migration.
- Separating frontend, backend and database responsibilities
  helped the team identify where problems occurred.
- Future troubleshooting should record reproducible steps
  without exposing credentials or other sensitive configuration.
## Git and repository collaboration

- The original project repository is
  gteja099-tech/OpenPath on GitHub.
- Git commits should capture identifiable changes rather
  than artificially inflate contributor statistics.
- A fork allows a team member to work on changes
  separately from the upstream repository.
- A branch can isolate one coherent
  improvement while it is being developed.
- A pull request makes proposed changes available
  for review before they join the main branch.
- Reviewers should inspect changed files and
  confirm that the change serves the stated purpose.
- A useful commit message describes the documentation
  change, issue fix or implemented functionality.
- Generated secrets, local configuration and unnecessary
  temporary files should stay out of version control.
- Meaningful documentation improvements, tests and bug fixes
  provide clearer evidence of development than dummy files.
## Maintainability and documentation

- A project README should summarize the problem,
  features, stack and verified setup instructions.
- Detailed documentation can explain application
  roles and resource-publication workflows.
- API documentation should identify request
  requirements, outcomes and relevant permissions.
- Database documentation should describe relationships
  using the latest schema as its reference.
- A testing guide should distinguish reproducible
  commands from historical test results.
- Documentation should be updated when functionality
  changes rather than preserving obsolete claims.
- Links to external material should be
  checked periodically for availability.
- Code changes should be accompanied by documentation
  or tests when they affect user-visible behavior.
- Maintainers should prefer concise, accurate explanations
  over content added solely to increase line or commit counts.
## Sustainable Development Goal alignment

- The project report identifies alignment with
  Sustainable Development Goal 4, Quality Education.
- Resource discovery can help learners identify
  educational materials suited to their needs.
- Structured learning paths support
  organized access to learning opportunities.
- The project report also identifies alignment with
  Sustainable Development Goal 10, Reduced Inequalities.
- Regional-language metadata may reduce
  language-related discovery barriers.
- Bandwidth and accessibility metadata may improve
  the ability to choose suitable learning materials.
- These features are intended to support inclusion, not
  to prove that inequality has already been reduced.
- Meaningful impact evaluation would require participation
  and outcome data from representative learners.
- Future evaluation should distinguish platform usage
  from demonstrated educational or inclusion outcomes.
## Future improvements and validation priorities

- Conduct keyboard and screen-reader usability
  testing with representative workflows.
- Measure page-loading behavior under slower
  and interrupted connectivity conditions.
- Expand the reviewed resource catalogue to
  include useful regional-language materials.
- Investigate resource-link health checking while
  avoiding unnecessary access or collection.
- Improve documentation of failure scenarios
  and endpoint authorization requirements.
- Consider enhanced learner revision tools based
  on actual feedback and current path behavior.
- Evaluate reporting, notifications and other proposed
  features against learner and reviewer requirements.
- Add regression tests for ownership boundaries,
  duplicate actions and concurrent workflow changes.
- Treat these items as suggested future work until
  implementation and verification are documented.
## Conclusion and project evidence

- OpenPath connects educational resource contribution,
  review, discovery and personal learning progress.
- The documented architecture separates React presentation
  from Spring Boot processing and MySQL persistence.
- Structured metadata supports learner decisions about topic,
  language, difficulty, accessibility and connectivity.
- The publication workflow gives reviewers a defined
  responsibility before approved resources reach the catalogue.
- Learning paths and enrollment records allow different
  learners to progress through shared material independently.
- The reported local demonstration and test results
  establish the evidence available in the hackathon report.
- Additional accessibility, performance and
  user evaluation remain important next steps.
- This documentation is based on the latest available OpenPath_Localhost_Report.docx,
  version 2, rather than a direct inspection of every repository file.
- Maintainers should review this document against the current code
  and update details whenever implementation or test results change.













































































































































































































