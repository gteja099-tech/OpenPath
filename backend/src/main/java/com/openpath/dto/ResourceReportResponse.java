package com.openpath.dto;

import com.openpath.enums.ReportCategory;
import com.openpath.enums.ReportStatus;
import com.openpath.enums.ReportTargetType;

import java.time.LocalDateTime;

public record ResourceReportResponse(
        Long id,
        String reporterName,
        ReportTargetType targetType,
        Long targetId,
        ReportCategory category,
        String targetSummary,
        String reason,
        ReportStatus status,
        String moderatorName,
        String resolutionNote,
        LocalDateTime createdAt,
        LocalDateTime resolvedAt
) {
}
