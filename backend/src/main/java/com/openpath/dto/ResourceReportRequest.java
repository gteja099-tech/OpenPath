package com.openpath.dto;

import com.openpath.enums.ReportCategory;
import com.openpath.enums.ReportTargetType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ResourceReportRequest(
        @NotNull(message = "Target type is required.")
        ReportTargetType targetType,

        @NotNull(message = "Target id is required.")
        Long targetId,

        ReportCategory category,

        @NotBlank(message = "Reason is required.")
        @Size(min = 5, max = 500)
        String reason
) {
}
