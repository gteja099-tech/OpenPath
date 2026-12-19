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
