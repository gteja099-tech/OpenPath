# OpenPath — Phase 1 Implementation & Verification Report

**Project:** OpenPath – Inclusive Learning Access Platform  
**Hackathon:** TechForChange 2026  
**Environment:** Frontend `http://localhost:5173` (React + Vite), Backend `http://localhost:8080` (Java 17+ / Spring Boot 3.5), MySQL `127.0.0.1:3306` (`openpath_db`, 25 tables via Flyway `V1`–`V6`).  
**Database Safety:** Pre-Phase-1 backup saved locally at `database/backups/openpath_db_pre_phase1_20261219_040435.sql` (gitignored); MySQL `3307` and existing user accounts remained untouched.

---

## 1. Pre-Phase-1 Audit Summary (Implemented vs Completed)

Before implementing Phase 1, the existing codebase already provided Multi-Role RBAC (`user_roles` via Flyway `V5`), Study Planner & Tasks, Recharts dashboards, PDF.js Reader + AI Companion, Bookmarks/Ratings/Community Experiences, and Reviewer checklist auditing (`hasTranscript`/`hasCaptions` Boolean flags). The following gaps were completed across Modules 1–6:

- **Module 1 (Video Transcripts & Captions):** Extended Boolean metadata into normalized transcript/caption storage (`resource_transcripts`, `resource_captions`), validated file/manual `.txt`/`.srt`/`.vtt` submissions, and built a synchronized Video + Transcript Workspace.
- **Module 2 (Learner Accessibility Settings & Read Aloud):** Added account-persisted UI/reading preferences in `learner_preferences`, a global slide-over `AccessibilityPanel`, and browser `window.speechSynthesis` `ReadAloudControls`.
- **Module 3 (Reviewer Accessibility Verification):** Upgraded `ResourceReviewPage` with live Video/PDF/transcript/caption preview, an expanded 10-criteria verification audit, live URL reachability checking, resubmission tracking (`resubmissionCount`), and verified Learner-facing accessibility badges.
- **Module 4 (Learning Path Prerequisites & Non-Destructive Revision):** Added Contributor path editing/reordering (`PUT /api/learning-paths/{id}`, `PUT /api/learning-paths/{id}/items/reorder`), strict step states (`COMPLETED`, `IN_PROGRESS`, `AVAILABLE`, `LOCKED` + `lockedReason`), and `POST /api/enrollments/{id}/revise/{itemId}` topic revision tracking while keeping 100% completion intact.
- **Module 5 (Analytics & Report Export):** Added 9 backend filters, division-by-zero-safe coverage percentages (returning `null` -> `"Not applicable"`), unique learner counts (`uniqueLearners`), formula-injection-neutralized CSV export, binary PDF 1.4 export (`SimplePdfReportBuilder`), horizontal BarCharts + Donut PieChart, and a dedicated UN SDG 4 & SDG 10 alignment panel.
- **Module 6 (URL Validation, Duplicates, Uploads & 7-Category Moderation):** Added SSRF-safe external HTTP link probing (`UrlSafetyService`), normalized URL / YouTube / Vimeo duplicate detection, safe `.txt`/`.srt`/`.vtt` upload validation, low-bandwidth >50MB guard, and structured 7-category moderation reporting (`ReportCategory`).

---

## 2. Database Schema Updates (`V6` Flyway Migration)

Migration file: `backend/src/main/resources/db/migration/V6__phase1_transcripts_accessibility_and_quality.sql`

- Created `resource_transcripts` (`id`, `resource_id` FK, `language`, `source_type`, `content`, `external_url`, `file_format`, `original_filename`, `storage_path`, `review_status`, `created_at`, `updated_at`).
- Created `resource_captions` (`id`, `resource_id` FK, `language`, `source_type`, `content`, `external_url`, `file_format`, `original_filename`, `storage_path`, `review_status`, `created_at`, `updated_at`).
- Added columns to:
  - `learning_resources`: `normalized_url`, `external_video_id`, `link_check_status`, `link_checked_at`, `resubmission_count`, `accessibility_reviewed`, `verified_captions`, `verified_transcript`, `verified_keyboard_nav`, `verified_accessible_format`, `verified_low_bandwidth`, `transcript_source_type`, `caption_source_type`
  - `accessibility_reviews`: `link_validity_status`, `language_accuracy_status`, `license_info_status`, `low_bandwidth_status`
  - `learner_preferences`: `font_scale`, `line_spacing`, `letter_spacing`, `comfortable_reading`, `dyslexia_font`, `high_contrast`, `color_theme`, `reduce_motion`
  - `progress_records`: `revision_count`, `last_revised_at`
  - `resource_reports`: `category`
- Updated ER diagram: [`docs/day1/diagrams/er-diagram.md`](day1/diagrams/er-diagram.md).

---

## 3. Backend Components & Verified Endpoints

### Key Services & Entities
- `UrlSafetyService`: Enforces HTTP/HTTPS rules (plus sandboxed `/samples/...`), blocks loopback/private/link-local/reserved IPs, validates up to 3 manual redirects, normalizes URLs, and extracts YouTube/Vimeo IDs for duplicate matching.
- `TranscriptCaptionService`: Parses and validates `.txt`/`.srt`/`.vtt` content, rejects empty payloads, malformed timestamps, unsafe scripts (`<script>`, `<iframe>`, `javascript:`), stores uploaded tracks via UUID names inside gitignored `uploads/media`, converts `.srt` cues to `.vtt`, and serves authorized downloads.
- `LearnerPreferenceService`: Persists accessibility reading settings per learner ID and supports `POST /api/preferences/reset`.
- `LearningPathService`: Validates step sequences, prevents circular/cross-path/self prerequisites and duplicate enrollments, computes `stepStatus` (`COMPLETED`/`IN_PROGRESS`/`AVAILABLE`/`LOCKED`) and `lockedReason`, and increments `revisionCount` on completed steps without resetting `progressPercentage`.
- `AnalyticsReportService` & `SimplePdfReportBuilder`: Computes real-DB metrics, neutralizes CSV formula injection (`'`), and generates valid `%PDF-1.4` summary reports.

### Added / Extended REST Endpoints
- `GET /api/resources/check-duplicate?url=&excludeId=`
- `POST /api/resources/check-url` and `POST /api/resources/{id}/check-url`
- `GET/POST /api/resources/{id}/transcripts`, `POST /api/resources/{id}/transcripts/upload`, `GET /api/resources/{id}/transcripts/{tid}/download`, `DELETE /api/resources/{id}/transcripts/{tid}`
- `GET/POST /api/resources/{id}/captions`, `POST /api/resources/{id}/captions/upload`, `GET /api/resources/{id}/captions/{cid}/vtt`, `DELETE /api/resources/{id}/captions/{cid}`
- `POST /api/preferences/reset`
- `PUT /api/learning-paths/{id}`, `PUT /api/learning-paths/{id}/items/reorder`
- `POST /api/enrollments/{id}/revise/{itemId}`
- `GET /api/reports/accessibility/export-pdf` (plus 9 filter parameters across `/api/reports/accessibility` and `/export`)

---

## 4. Frontend Modules Implemented

- **Module 1:** `frontend/src/utils/transcriptParser.js`, `frontend/src/components/VideoTranscriptPlayer.jsx`, rewritten `AddResourcePage.jsx` & `ResourceDetailPage.jsx`.
- **Module 2:** `frontend/src/context/AccessibilityContext.jsx` (global root CSS classes & `data-*` attributes persisted per user in MySQL + `localStorage`), `AccessibilityPanel.jsx` (slide-over modal with Escape/focus handling + live screen-reader announcements), `ReadAloudControls.jsx` (`speechSynthesis` play/pause/resume/stop/speed/voice selector supporting English, Telugu & Hindi voices where installed), and `PdfReaderWithAi.jsx` integration.
- **Module 3:** Upgraded `ResourceReviewPage.jsx` (Video/PDF live preview, 10-criteria checklist, link verification probe) & `PendingQueuePage.jsx` (resubmission badge), plus verified badge strip in `ResourceDetailPage.jsx` & `ExploreResourcesPage.jsx`.
- **Module 4:** Upgraded `LearningPathBuilderPage.jsx` (edit details, Up/Down step reordering, sequential preview) & `LearningProgressPage.jsx` (locked-step disablement + `lockedReason`, `Revise topic`, and `Reopen Completed Path for Revision`).
- **Module 5 & 6:** Upgraded `ReviewerAnalyticsPage.jsx` (9 filters, Donut + horizontal BarCharts, difficulty chart, UN SDG 4 & 10 summary, CSV & PDF downloads) & `ModerationQueuePage.jsx` (7-category badge display).

---

## 5. Verification Results (Run After Final Code Edit)

| Verification Suite | Scope | Result |
|---|---|---|
| `mvn -ntp test` (isolated H2 DB) | Auth/Security (24), Day 2 Core (3), Day 3 Innovations (2), Phase 1 Modules (4) | **33 / 33 passed (0 failures, 0 skipped)** |
| `cd frontend && npm test` (Vitest) | AuthGuard, LoginPage, RegisterPage, MultiRoleMenu, Phase1Components | **14 / 14 passed across 5 test files** |
| `cd frontend && npm run build` | Vite production bundle + localized `@fontsource/inter` & CSS | **Built cleanly in 280 ms** |
| `./scripts/day1-api-smoke.sh` | Live Spring Boot (`:8080`) + MySQL (`3306`) RBAC & invite checks | **52 / 52 passed (0 failed)** |
| `verify_phase1_e2e.mjs` (Headless Chrome CDP) | Full 15-step workflow + dark/spacing persistence across reload & re-login + `320px`–`1920px` overflow checks + zero console/5xx errors | **36 / 36 passed (0 failed)** |
| `verify_multirole_browser.mjs` (Headless Chrome CDP) | Single-account Multi-Role RBAC activation, role switch, refresh persistence, self-approval block | **25 / 25 passed (0 failed)** |
| Swagger OpenAPI (`/v3/api-docs`) | Live backend API specification | **72 paths verified (HTTP 200)** |

---

## 6. Accessibility Targets & Honest Limitations

- **Targeted WCAG 2.2 AA Practices:** Semantic landmarks, visible `:focus-visible` rings, Escape modal dismissal, accessible labels, reduced motion media/preference support, adjustable typography spacing/theme, transcript search/seek/captions, and low-bandwidth transcript-only toggles were implemented and tested in headless Chrome. Full assistive-technology compliance requires manual audit with real screen readers (NVDA/JAWS/VoiceOver).
- **Speech Synthesis & Third-Party Players:** `ReadAloudControls` relies on voices installed in the learner's OS/browser (`window.speechSynthesis`), and third-party video embeds (such as restricted YouTube videos) cannot expose frames/seek APIs if the provider blocks embedding; clear fallback messages and direct external resource links are shown instead.
- **No Unsolicited GitHub Push:** All changes remain local in the workspace pending explicit user approval.
