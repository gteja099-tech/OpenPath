package com.openpath.dto;

import java.time.LocalDateTime;

/**
 * Progress status for one PathItem inside a Learner's Enrollment.
 */
public record ProgressItemResponse(
        Long pathItemId,
        Integer stepOrder,
        Long resourceId,
        String resourceTitle,
        Integer estimatedDurationMinutes,
        Long prerequisiteItemId,
        String prerequisiteTitle,
        boolean completed,
        LocalDateTime completedAt,
        String stepStatus,
        String lockedReason,
        int revisionCount,
        LocalDateTime lastRevisedAt
) {
}
