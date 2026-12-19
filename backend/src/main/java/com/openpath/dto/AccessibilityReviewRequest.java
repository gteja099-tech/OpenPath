package com.openpath.dto;

import com.openpath.enums.ChecklistStatus;
import com.openpath.enums.ResourceStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Reviewer checklist + approval/correction decision payload for PATCH /api/resources/{id}/review.
 */
public record AccessibilityReviewRequest(
        boolean metadataComplete,

        @NotNull(message = "Captions verification status is required.")
        ChecklistStatus captionsStatus,

        @NotNull(message = "Transcripts verification status is required.")
        ChecklistStatus transcriptsStatus,

        @NotNull(message = "Keyboard navigation verification status is required.")
        ChecklistStatus keyboardNavigationStatus,

        @NotNull(message = "Alternative text verification status is required.")
        ChecklistStatus altTextStatus,

        @NotNull(message = "Readable colour contrast verification status is required.")
        ChecklistStatus colorContrastStatus,

        @NotNull(message = "Accessible document format verification status is required.")
        ChecklistStatus accessibleFormatStatus,

        ChecklistStatus linkValidityStatus,
        ChecklistStatus languageAccuracyStatus,
        ChecklistStatus licenseInfoStatus,
        ChecklistStatus lowBandwidthStatus,

        @NotNull(message = "Review decision is required.")
        ResourceStatus decision,

        @Size(max = 2000, message = "Feedback must be at most 2000 characters.")
        String feedback
) {
}
