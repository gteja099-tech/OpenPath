# OpenPath — Inclusive Learning Access Platform

> **Your Goals. Your Pace. Your Path.**

OpenPath helps learners overcome language barriers, limited internet connectivity, accessibility difficulties, and fragmented learning materials through the complete learning journey:

**Discover → Plan → Learn → Practise → Track → Achieve → Share**

---

## Project Documentation

Read the complete OpenPath problem statement, proposed solution, system architecture, and design specification PDF:

- [View Project Documentation](docs/OpenPath-Project-Documentation.pdf)

---

## Implemented Modules (Day 1, Day 2 & Day 3)

### 1. Security & Role-Based Foundation
- **Spring Security + JWT + BCrypt** (`SecurityConfig`, `JwtService`, `JwtAuthenticationFilter`).
- Exactly **three primary roles**: `LEARNER`, `CONTRIBUTOR`, `REVIEWER`.
- Public `/api/auth/register` lets a person choose `LEARNER`, `CONTRIBUTOR`, or `REVIEWER`. The role is stored on the server after validation. Reviewers must also provide a valid, expiring, single-use invitation code issued with `scripts/issue-reviewer-invite.sh` (only a SHA-256 hash is stored in MySQL). Demo Contributor/Reviewer accounts still come from `.env` via `DemoAccountInitializer`.
- Strict backend `@PreAuthorize` role enforcement and record ownership checks (`401`, `403`, `409`, `422`).

### 2. Educational Resource Catalogue & Quality-Gated Review Workflow
- Supports `VIDEO`, `TEXT_TUTORIAL`, `PDF`, `BOOK`, `ARTICLE`, `AUDIO`, `WEBSITE`, and `PRACTICE`.
- **Workflow:** Contributor submits (`PENDING_REVIEW`, `published = false`) → Reviewer inspects metadata and completes the **6-item Accessibility Checklist** (`Captions`, `Transcripts`, `Keyboard Navigation`, `Alt Text`, `Readable Colour Contrast`, `Accessible Document Format` with `YES` / `NO` / `NOT_APPLICABLE` / `UNKNOWN`) → Approves (`published = true`) or Requests Corrections (notifies Contributor) → Contributor edits and resubmits.
- Self-review/approval is blocked on the backend (`403 Forbidden`).

### 3. Personalized Discovery & Structured Learning Paths
- Server-side search, pagination, sorting, and multi-criteria filtering (topic, language, difficulty, duration, format, file size, low-bandwidth, captions, transcripts, keyboard navigation, rating).
- Rule-based personalized recommendations with explicit match reasons (`RecommendedResourceResponse`) plus alternative approved resources on the same topic.
- **Learning Paths:** Ordered resource steps with prerequisite validation (prevents self-links, circular prerequisites, cross-path prerequisites, duplicate enrollments, and out-of-order completion).

### 4. Innovations
1. **Personalized Study Planner & Task Manager:** Customizable study goals (subject, dates, daily minutes split across Tutorial, Practice, Project, Revision, preferred days), single & recurring tasks strictly bounded by `recurrenceEndDate` with duplicate-safe uniqueness, reschedule support, daily/weekly/monthly calendar views, and separate actual `StudySession` time logging.
2. **Real-Database Learner Dashboard & 7 Graphs (Recharts + Heatmap):** Daily learning activity, Weekly planned vs actual study time, Monthly task completion, Category distribution, Learning consistency, Learning-path progress, and 30-day activity heatmap.
3. **Context-Aware Multilingual AI Companion + PDF.js Reader:** Split desktop / collapsible mobile reader (`PdfReaderWithAi.jsx`) extracting current page text & selected text, sending page context to Spring Boot (`AiCompanionService`, keeping `AI_API_KEY` strictly on backend and clearly labeling offline fallback mode when blank), plus saving Personal Notes (`personal_notes`).
4. **Ratings, Community Experiences & "Use This Study Plan":** Engagement-gated multi-criteria ratings, peer learning experiences (clearly labeled self-reported), helpful votes, moderation reports, and one-click study plan adoption into the learner's Study Planner.
5. **Reviewer SDG 4 & SDG 10 Analytics & CSV Export:** Separates resource views from learning-path enrollments, starts, step completions, and path completions, with date/status/topic filters and CSV download.

---

## Technology Stack

- **Backend:** Java 17+, Spring Boot 3.5, Spring Data JPA, Hibernate (`ddl-auto: validate`), Flyway (`V1`–`V4`), Spring Security, JWT (`jjwt`), BCrypt, Bean Validation, SpringDoc OpenAPI / Swagger.
- **Database:** MySQL 8+ (`openpath_db` on `127.0.0.1:3306` locally via MySQL Workbench Local Instance 3306, configurable via `.env`).
- **Frontend:** React 19, JavaScript, Vite, React Router, Axios, Bootstrap 5 + Bootstrap Icons, Recharts, PDF.js (`pdfjs-dist`), custom `#FFFFFF` / `#FFFEE8` / `#0E4F4A` responsive `theme.css` (`320px`–`1920px`).

---

## Quick Start (Local Development)

### 1. Environment Setup
```bash
cp .env.example .env
```
Configure `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET` (32+ chars), and optional `DEMO_CONTRIBUTOR_*` / `DEMO_REVIEWER_*` / `AI_API_KEY` in `.env` (never commit `.env`).

### 2. Verify MySQL (Local Instance 3306)
```bash
./scripts/start-local-mysql.sh
```

### 3. Start Backend (`http://localhost:8080`)
```bash
./scripts/start-backend.sh
```
- Health check: `http://localhost:8080/api/health`
- Swagger UI: `http://localhost:8080/swagger-ui.html`

### 4. Start Frontend (`http://localhost:5173`)
```bash
cd frontend
npm install
npm run dev
```

---

## Cloud Deployment (Railway)

OpenPath is ready for 3-service Railway deployment (keeping your local MacBook free):
1. **Railway MySQL:** Persistent database (`openpath_db`) accessed only over Railway private networking (`${{MySQL.MYSQLHOST}}`), with dedicated app user template [`database/04_railway_dedicated_user.sql`](database/04_railway_dedicated_user.sql) and Flyway migrations `V1`–`V3`.
2. **Railway Backend (Spring Boot):** Built from [`backend/Dockerfile`](backend/Dockerfile) (Java 17) + [`backend/railway.json`](backend/railway.json), binding `${PORT}` automatically and checking `/api/health`.
3. **Railway Websites (React + Vite Static):** Built from `frontend/` (`dist/` output with `index.html` SPA fallback) pointing `VITE_API_BASE_URL` to the backend URL and listed in `CORS_ALLOWED_ORIGINS`.

See the complete step-by-step instructions and production variable checklist in:
- [Railway Cloud Deployment Guide](docs/deployment/railway-deployment-guide.md)
- Production variable template: [`.env.production.example`](.env.production.example)

---

## Verification Commands

- **Backend Integration Tests (21 tests across Auth, Day 2 Core Workflows, and Day 3 Innovations):**
  ```bash
  cd backend && mvn test
  ```
- **Live Backend API Smoke Test (35 HTTP checks against MySQL):**
  ```bash
  ./scripts/day1-api-smoke.sh
  ```
- **Frontend Production Build:**
  ```bash
  cd frontend && npm run build
  ```
- **Postman Collections:** `postman/OpenPath-Day1.postman_collection.json` and `postman/OpenPath-Full-API.postman_collection.json` (see `postman/README.md`).

---

## Documentation & Student Learning Guides

- **Architecture & Planning (`docs/day1/`):**
  - [Problem Definition & Proposed Solution](docs/day1/problem-and-solution.md)
  - [Actors & Responsibilities](docs/day1/actors-and-responsibilities.md)
  - [Complete REST API Reference](docs/day1/rest-api-plan.md)
  - [SDG 4 & SDG 10 Report + Final Demo Guide](docs/day1/sdg-report-and-demo-guide.md)
  - [Likely Judges' Questions & Answers](docs/day1/judges-qa.md)
- **Diagrams (`docs/day1/diagrams/`):**
  - [UML Use-Case Diagram (Solid Ovals)](docs/day1/diagrams/use-case-diagram.md)
  - [Complete ER Diagram](docs/day1/diagrams/er-diagram.md)
  - [System Architecture Diagram](docs/day1/diagrams/architecture-diagram.md)
  - [Business Workflow Diagram](docs/day1/diagrams/business-workflow-diagram.md)
- **Simple-English Learning Guides (`docs/learning/`):**
  - [1. Backend & MySQL Connectivity](docs/learning/01-project-and-backend-walkthrough.md)
  - [2. BCrypt, JWT & Spring Security](docs/learning/02-jwt-and-security-explained.md)
  - [3. React Frontend & API Integration](docs/learning/03-react-frontend-walkthrough.md)
  - [4. Git & GitHub Commands](docs/learning/04-git-and-github-guide.md)
  - [5. Day 2 Resources, Reviews & Learning Paths](docs/learning/05-day2-resources-paths-and-reviews.md)
  - [6. Day 3 Study Planner, Graphs, AI Companion & Community](docs/learning/06-day3-planner-ai-and-community.md)
 










hi

