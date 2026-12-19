-- Multi-role RBAC support:
-- Allows one user account (one unique email) to hold one or more roles
-- (LEARNER, CONTRIBUTOR, REVIEWER) while preserving all existing users records.

CREATE TABLE IF NOT EXISTS user_roles (
    id BIGINT NOT NULL AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    role ENUM('CONTRIBUTOR', 'LEARNER', 'REVIEWER') NOT NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    CONSTRAINT fk_user_roles_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT uq_user_roles_user_role UNIQUE (user_id, role),
    INDEX idx_user_roles_user_id (user_id)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;

-- Safely migrate every existing user account's role into user_roles.
INSERT IGNORE INTO user_roles (user_id, role, created_at)
SELECT id, role, created_at
FROM users
WHERE role IS NOT NULL;
