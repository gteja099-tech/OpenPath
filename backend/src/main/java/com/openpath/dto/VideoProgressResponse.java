package com.openpath.dto;

import java.time.LocalDateTime;

/**
 * Persisted learner video resume position and completion summary.
 */
public record VideoProgressResponse(
        Long resourceId,
        int lastPositionSeconds,
        int durationSeconds,
        boolean manuallyCompleted,
        LocalDateTime completedAt,
        LocalDateTime updatedAt
) {
}
