-- Phase 1 Schema Enhancements:
-- 1) Normalized video transcripts & captions tables (resource_transcripts, resource_captions)
-- 2) URL normalization, video ID deduplication, resubmission counter, and link check metadata on learning_resources
-- 3) Expanded 10-item checklist columns on accessibility_reviews
-- 4) Persistent reading & accessibility UI settings on learner_preferences
-- 5) Revision counter & last_revised_at on progress_records
-- 6) Structured report categories on resource_reports

CREATE TABLE IF NOT EXISTS resource_transcripts (
    id BIGINT NOT NULL AUTO_INCREMENT,
    resource_id BIGINT NOT NULL,
    language VARCHAR(50) NOT NULL DEFAULT 'English',
    file_format VARCHAR(16) NOT NULL,
    source_type VARCHAR(30) NOT NULL,
    content LONGTEXT NULL,
    external_url VARCHAR(500) NULL,
    original_filename VARCHAR(255) NULL,
    storage_filename VARCHAR(255) NULL,
    file_size_bytes INT NULL,
    review_status VARCHAR(30) NOT NULL DEFAULT 'PENDING_REVIEW',
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_transcripts_resource FOREIGN KEY (resource_id) REFERENCES learning_resources (id) ON DELETE CASCADE,
    CONSTRAINT uq_resource_transcripts_res_lang UNIQUE (resource_id, language),
    INDEX idx_transcripts_resource (resource_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS resource_captions (
    id BIGINT NOT NULL AUTO_INCREMENT,
    resource_id BIGINT NOT NULL,
    language VARCHAR(50) NOT NULL DEFAULT 'English',
    file_format VARCHAR(16) NOT NULL,
    source_type VARCHAR(30) NOT NULL,
    content LONGTEXT NULL,
    external_url VARCHAR(500) NULL,
    original_filename VARCHAR(255) NULL,
    storage_filename VARCHAR(255) NULL,
    file_size_bytes INT NULL,
    review_status VARCHAR(30) NOT NULL DEFAULT 'PENDING_REVIEW',
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_captions_resource FOREIGN KEY (resource_id) REFERENCES learning_resources (id) ON DELETE CASCADE,
    CONSTRAINT uq_resource_captions_res_lang UNIQUE (resource_id, language),
    INDEX idx_captions_resource (resource_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE learning_resources
    ADD COLUMN normalized_url VARCHAR(500) NULL AFTER resource_url,
    ADD COLUMN video_external_id VARCHAR(64) NULL AFTER normalized_url,
    ADD COLUMN transcript_source_type VARCHAR(30) NOT NULL DEFAULT 'NONE' AFTER has_transcript,
    ADD COLUMN caption_source_type VARCHAR(30) NOT NULL DEFAULT 'NONE' AFTER has_captions,
    ADD COLUMN resubmission_count INT NOT NULL DEFAULT 0 AFTER status,
    ADD COLUMN last_link_check_status VARCHAR(30) NULL AFTER reviewed_at,
    ADD COLUMN last_link_checked_at DATETIME(6) NULL AFTER last_link_check_status,
    ADD INDEX idx_resources_normalized_url (normalized_url),
    ADD INDEX idx_resources_video_external_id (video_external_id);

-- Backfill normalized_url safely for existing resources
UPDATE learning_resources
SET normalized_url = LOWER(TRIM(TRAILING '/' FROM resource_url))
WHERE normalized_url IS NULL;

ALTER TABLE accessibility_reviews
    ADD COLUMN link_validity_status VARCHAR(30) NOT NULL DEFAULT 'UNKNOWN' AFTER accessible_format_status,
    ADD COLUMN language_accuracy_status VARCHAR(30) NOT NULL DEFAULT 'UNKNOWN' AFTER link_validity_status,
    ADD COLUMN license_info_status VARCHAR(30) NOT NULL DEFAULT 'UNKNOWN' AFTER language_accuracy_status,
    ADD COLUMN low_bandwidth_status VARCHAR(30) NOT NULL DEFAULT 'UNKNOWN' AFTER license_info_status;

ALTER TABLE learner_preferences
    ADD COLUMN font_scale INT NOT NULL DEFAULT 100 AFTER reminder_time,
    ADD COLUMN line_spacing VARCHAR(20) NOT NULL DEFAULT 'NORMAL' AFTER font_scale,
    ADD COLUMN letter_spacing VARCHAR(20) NOT NULL DEFAULT 'NORMAL' AFTER line_spacing,
    ADD COLUMN comfortable_reading BIT(1) NOT NULL DEFAULT b'0' AFTER letter_spacing,
    ADD COLUMN dyslexia_font BIT(1) NOT NULL DEFAULT b'0' AFTER comfortable_reading,
    ADD COLUMN high_contrast BIT(1) NOT NULL DEFAULT b'0' AFTER dyslexia_font,
    ADD COLUMN color_theme VARCHAR(16) NOT NULL DEFAULT 'LIGHT' AFTER high_contrast,
    ADD COLUMN reduce_motion BIT(1) NOT NULL DEFAULT b'0' AFTER color_theme;

ALTER TABLE progress_records
    ADD COLUMN revision_count INT NOT NULL DEFAULT 0 AFTER completed_at,
    ADD COLUMN last_revised_at DATETIME(6) NULL AFTER revision_count;

ALTER TABLE resource_reports
    ADD COLUMN category VARCHAR(40) NOT NULL DEFAULT 'ACCESSIBILITY_ISSUE' AFTER target_id;
