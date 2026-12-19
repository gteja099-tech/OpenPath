# Complete Entity-Relationship (ER) Diagram (MySQL `openpath_db`)

Matches Flyway migrations `V1__day1_users.sql`, `V2__day2_core_tables.sql`, `V3__day3_innovations.sql`, `V4__reviewer_invitation_codes.sql`, `V5__user_roles_multi_role.sql`, and `V6__phase1_transcripts_accessibility_and_quality.sql` cleanly (25 tables).

```mermaid
erDiagram
    USERS ||--|{ USER_ROLES : "holds activated roles"
    USERS ||--o{ REVIEWER_INVITATION_CODES : "consumes (used_by_user_id)"
    USERS ||--o{ LEARNING_RESOURCES : "submits (contributor_id)"
    LEARNING_RESOURCES ||--o{ RESOURCE_TRANSCRIPTS : "includes transcripts"
    LEARNING_RESOURCES ||--o{ RESOURCE_CAPTIONS : "includes captions"
    USERS ||--o{ ACCESSIBILITY_REVIEWS : "audits (reviewer_id)"
    LEARNING_RESOURCES ||--o{ ACCESSIBILITY_REVIEWS : "receives"
    USERS ||--o{ LEARNING_PATHS : "creates (creator_id)"
    LEARNING_PATHS ||--|{ PATH_ITEMS : "orders"
    LEARNING_RESOURCES ||--o{ PATH_ITEMS : "linked in"
    PATH_ITEMS ||--o{ PATH_ITEMS : "prerequisite_item_id"
    USERS ||--o{ ENROLLMENTS : "enrolls"
    LEARNING_PATHS ||--o{ ENROLLMENTS : "has"
    ENROLLMENTS ||--o{ PROGRESS_RECORDS : "tracks"
    PATH_ITEMS ||--o{ PROGRESS_RECORDS : "completed in"
    USERS ||--o{ BOOKMARKS : "saves"
    LEARNING_RESOURCES ||--o{ BOOKMARKS : "saved by"
    USERS ||--|| LEARNER_PREFERENCES : "configures"
    USERS ||--o{ NOTIFICATIONS : "receives"
    LEARNING_RESOURCES ||--o{ RESOURCE_VIEWS : "viewed in"
    USERS ||--o{ STUDY_GOALS : "sets"
    STUDY_GOALS ||--o{ STUDY_TASKS : "generates"
    USERS ||--o{ STUDY_TASKS : "owns"
    STUDY_TASKS ||--o{ STUDY_SESSIONS : "logs actual time"
    USERS ||--o{ RESOURCE_RATINGS : "rates"
    LEARNING_RESOURCES ||--o{ RESOURCE_RATINGS : "rated by"
    USERS ||--o{ LEARNING_EXPERIENCES : "shares"
    LEARNING_EXPERIENCES ||--o{ HELPFUL_VOTES : "receives"
    LEARNING_EXPERIENCES ||--o{ EXPERIENCE_BOOKMARKS : "bookmarked by"
    USERS ||--o{ RESOURCE_REPORTS : "reports"
    USERS ||--o{ PERSONAL_NOTES : "writes"

    USERS {
        BIGINT id PK
        VARCHAR name
        VARCHAR email UK
        VARCHAR password_hash
        ENUM role
        VARCHAR preferred_language
    }
    USER_ROLES {
        BIGINT id PK
        BIGINT user_id FK
        ENUM role "UK(user_id, role)"
        DATETIME created_at
    }
    REVIEWER_INVITATION_CODES {
        BIGINT id PK
        CHAR code_hash UK
        DATETIME expires_at
        DATETIME used_at
        BIGINT used_by_user_id FK
    }
    LEARNING_RESOURCES {
        BIGINT id PK
        BIGINT contributor_id FK
        BIGINT reviewer_id FK
        VARCHAR title
        VARCHAR topic
        VARCHAR language
        VARCHAR difficulty_level
        VARCHAR format
        INT estimated_duration_minutes
        VARCHAR resource_url
        VARCHAR normalized_url
        VARCHAR external_video_id
        INT file_size_kb
        BIT low_bandwidth_friendly
        VARCHAR link_check_status
        INT resubmission_count
        BIT accessibility_reviewed
        VARCHAR status
        BIT published
        DOUBLE average_rating
        INT rating_count
    }
    RESOURCE_TRANSCRIPTS {
        BIGINT id PK
        BIGINT resource_id FK
        VARCHAR language
        VARCHAR source_type
        TEXT content
        VARCHAR file_format
        VARCHAR original_filename
        VARCHAR storage_path
        VARCHAR review_status
    }
    RESOURCE_CAPTIONS {
        BIGINT id PK
        BIGINT resource_id FK
        VARCHAR language
        VARCHAR source_type
        TEXT content
        VARCHAR file_format
        VARCHAR original_filename
        VARCHAR storage_path
        VARCHAR review_status
    }
    ACCESSIBILITY_REVIEWS {
        BIGINT id PK
        BIGINT resource_id FK
        BIGINT reviewer_id FK
        BIT metadata_complete
        VARCHAR captions_status
        VARCHAR transcripts_status
        VARCHAR keyboard_navigation_status
        VARCHAR alt_text_status
        VARCHAR color_contrast_status
        VARCHAR accessible_format_status
        VARCHAR link_validity_status
        VARCHAR language_accuracy_status
        VARCHAR license_info_status
        VARCHAR low_bandwidth_status
        VARCHAR decision
    }
    LEARNER_PREFERENCES {
        BIGINT id PK
        BIGINT learner_id FK
        INT font_scale
        VARCHAR line_spacing
        VARCHAR letter_spacing
        BIT comfortable_reading
        BIT dyslexia_font
        BIT high_contrast
        VARCHAR color_theme
        BIT reduce_motion
    }
    LEARNING_PATHS {
        BIGINT id PK
        BIGINT creator_id FK
        VARCHAR title
        VARCHAR topic
        VARCHAR language
        VARCHAR difficulty_level
    }
    PATH_ITEMS {
        BIGINT id PK
        BIGINT learning_path_id FK
        BIGINT resource_id FK
        INT step_order
        BIGINT prerequisite_item_id FK
    }
    ENROLLMENTS {
        BIGINT id PK
        BIGINT learner_id FK
        BIGINT learning_path_id FK
        VARCHAR status
        INT progress_percentage
    }
    PROGRESS_RECORDS {
        BIGINT id PK
        BIGINT enrollment_id FK
        BIGINT path_item_id FK
        BIT completed
        INT revision_count
        DATETIME last_revised_at
    }
    RESOURCE_REPORTS {
        BIGINT id PK
        BIGINT reporter_id FK
        VARCHAR target_type
        BIGINT target_id
        VARCHAR category
        VARCHAR status
    }
    BOOKMARKS {
        BIGINT id PK
        BIGINT learner_id FK
        BIGINT resource_id FK
    }
    STUDY_GOALS {
        BIGINT id PK
        BIGINT learner_id FK
        VARCHAR subject
        DATE start_date
        DATE end_date
        INT daily_minutes
    }
    STUDY_TASKS {
        BIGINT id PK
        BIGINT learner_id FK
        BIGINT study_goal_id FK
        VARCHAR category
        VARCHAR status
        INT planned_minutes
        INT actual_minutes
        DATE scheduled_date
        DATE recurrence_end_date
    }
    STUDY_SESSIONS {
        BIGINT id PK
        BIGINT learner_id FK
        BIGINT study_task_id FK
        VARCHAR category
        DATE study_date
        INT duration_minutes
    }
    RESOURCE_RATINGS {
        BIGINT id PK
        BIGINT resource_id FK
        BIGINT learner_id FK
        INT overall_rating
        TEXT written_feedback
    }
    LEARNING_EXPERIENCES {
        BIGINT id PK
        BIGINT author_id FK
        VARCHAR topic
        VARCHAR title
        INT study_duration_days
        DOUBLE daily_study_hours
        INT helpful_count
        BIT hidden
    }
    PERSONAL_NOTES {
        BIGINT id PK
        BIGINT learner_id FK
        BIGINT resource_id FK
        INT page_number
        VARCHAR title
        BIT ai_generated
    }
```
