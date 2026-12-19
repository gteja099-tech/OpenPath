-- Course Library & Integrated Video Workspace Schema Migration (V8):
-- 1) Educator attribution, thumbnail, course slug, chapter mapping & linked notes PDF columns on learning_resources
-- 2) Chapter/page-range mapping columns on path_items
-- 3) Video watch resume position & explicit completion table (video_watch_progress)

ALTER TABLE learning_resources
    ADD COLUMN educator_name VARCHAR(120) NULL AFTER resource_category,
    ADD COLUMN thumbnail_url VARCHAR(500) NULL AFTER educator_name,
    ADD COLUMN course_slug VARCHAR(100) NULL AFTER thumbnail_url,
    ADD COLUMN chapter_number INT NULL AFTER course_slug,
    ADD COLUMN chapter_title VARCHAR(180) NULL AFTER chapter_number,
    ADD COLUMN pdf_page_start INT NULL AFTER chapter_title,
    ADD COLUMN pdf_page_end INT NULL AFTER pdf_page_start,
    ADD COLUMN notes_resource_id BIGINT NULL AFTER pdf_page_end,
    ADD INDEX idx_res_course_slug (course_slug, published, chapter_number);

ALTER TABLE path_items
    ADD COLUMN chapter_number INT NULL AFTER step_order,
    ADD COLUMN chapter_title VARCHAR(180) NULL AFTER chapter_number,
    ADD COLUMN pdf_page_start INT NULL AFTER chapter_title,
    ADD COLUMN pdf_page_end INT NULL AFTER pdf_page_start;

CREATE TABLE IF NOT EXISTS video_watch_progress (
    id BIGINT NOT NULL AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    resource_id BIGINT NOT NULL,
    last_position_seconds INT NOT NULL DEFAULT 0,
    duration_seconds INT NOT NULL DEFAULT 0,
    manually_completed TINYINT(1) NOT NULL DEFAULT 0,
    completed_at DATETIME(6) NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_vwp_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_vwp_res FOREIGN KEY (resource_id) REFERENCES learning_resources (id) ON DELETE CASCADE,
    CONSTRAINT uq_vwp_user_res UNIQUE (user_id, resource_id),
    INDEX idx_vwp_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
