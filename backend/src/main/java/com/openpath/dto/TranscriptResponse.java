package com.openpath.dto;

import com.openpath.enums.MediaReviewStatus;
import com.openpath.enums.MediaSourceType;

import java.time.LocalDateTime;

public record TranscriptResponse(
        Long id,
        Long resourceId,
        String language,
        String fileFormat,
        MediaSourceType sourceType,
        String content,
        String externalUrl,
        String originalFilename,
        Integer fileSizeBytes,
        MediaReviewStatus reviewStatus,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
}
