-- Feature 1 & Feature 2 Schema Migration (V7):
-- 1) PDF upload metadata & handwritten notes columns on learning_resources
-- 2) Per-page extracted text & Gemini OCR transcript cache table (resource_pdf_pages)
-- 3) Non-destructive cleanup of automated test / placeholder URL resources from public learner catalogue

ALTER TABLE learning_resources
    ADD COLUMN submission_method VARCHAR(30) NOT NULL DEFAULT 'EXTERNAL_URL' AFTER format,
    ADD COLUMN subject VARCHAR(100) NULL AFTER topic,
    ADD COLUMN resource_category VARCHAR(60) NULL AFTER subject,
    ADD COLUMN is_handwritten TINYINT(1) NOT NULL DEFAULT 0 AFTER resource_category,
    ADD COLUMN ownership_confirmed TINYINT(1) NOT NULL DEFAULT 0 AFTER is_handwritten,
    ADD COLUMN stored_file_path VARCHAR(500) NULL AFTER resource_url,
    ADD COLUMN original_filename VARCHAR(255) NULL AFTER stored_file_path,
    ADD COLUMN mime_type VARCHAR(100) NULL AFTER original_filename,
    ADD COLUMN page_count INT NULL AFTER mime_type;

UPDATE learning_resources
SET subject = topic
WHERE subject IS NULL;

CREATE TABLE IF NOT EXISTS resource_pdf_pages (
    id BIGINT NOT NULL AUTO_INCREMENT,
    resource_id BIGINT NOT NULL,
    page_number INT NOT NULL,
    extracted_text LONGTEXT NULL,
    ocr_transcript LONGTEXT NULL,
    text_source VARCHAR(30) NOT NULL DEFAULT 'PDF_TEXT',
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_pdf_pages_resource FOREIGN KEY (resource_id) REFERENCES learning_resources (id) ON DELETE CASCADE,
    CONSTRAINT uq_resource_pdf_page UNIQUE (resource_id, page_number),
    INDEX idx_pdf_pages_resource (resource_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Safely exclude automated test / placeholder URL resources from learner catalogue without deleting any DB row
UPDATE learning_resources
SET published = 0,
    status = 'REJECTED',
    reviewer_feedback = COALESCE(reviewer_feedback, 'Removed from learner catalogue: automated test or placeholder URL.')
WHERE LOWER(resource_url) LIKE '%example.org%'
   OR LOWER(resource_url) LIKE '%example.com%'
   OR LOWER(resource_url) LIKE '%example.net%'
   OR LOWER(resource_url) LIKE '%e2ephase1vid%'
   OR LOWER(title) = 'ytgf'
   OR LOWER(title) LIKE 'qa %'
   OR LOWER(title) LIKE 'audit %'
   OR LOWER(title) LIKE 'e2e %'
   OR LOWER(title) LIKE 'multirole resource %'
   OR title LIKE '%1797%';

-- Keep only genuine published learning paths visible while preserving test enrollment/progress history
UPDATE learning_paths
SET published = 0
WHERE LOWER(title) LIKE 'audit path %'
   OR LOWER(title) LIKE 'qa %'
   OR LOWER(title) LIKE 'java mastery %'
   OR title LIKE '%1797%';
