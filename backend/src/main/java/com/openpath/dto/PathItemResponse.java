package com.openpath.dto;

import com.openpath.enums.DifficultyLevel;
import com.openpath.enums.ResourceFormat;

import java.time.LocalDateTime;
import java.util.List;

/**
 * One step inside a LearningPath response.
 */
public record PathItemResponse(
        Long id,
        Long resourceId,
        String resourceTitle,
        String resourceTopic,
        String resourceLanguage,
        DifficultyLevel resourceDifficulty,
        ResourceFormat resourceFormat,
        Integer estimatedDurationMinutes,
        boolean lowBandwidthFriendly,
        Integer stepOrder,
        Long prerequisiteItemId,
        String prerequisiteTitle,
        String notes,
        Integer chapterNumber,
        String chapterTitle,
        Integer pdfPageStart,
        Integer pdfPageEnd
) {
}
