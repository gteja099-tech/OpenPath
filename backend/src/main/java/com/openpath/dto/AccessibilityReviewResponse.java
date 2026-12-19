package com.openpath.dto;

import com.openpath.enums.ChecklistStatus;
import com.openpath.enums.ResourceStatus;

import java.time.LocalDateTime;

/**
 * Reviewer-verified accessibility audit record returned to clients.
 */
public record AccessibilityReviewResponse(
        Long id,
        Long resourceId,
        String resourceTitle,
        String reviewerName,
        boolean metadataComplete,
        ChecklistStatus captionsStatus,
        ChecklistStatus transcriptsStatus,
        ChecklistStatus keyboardNavigationStatus,
        ChecklistStatus altTextStatus,
        ChecklistStatus colorContrastStatus,
        ChecklistStatus accessibleFormatStatus,
        ChecklistStatus linkValidityStatus,
        ChecklistStatus languageAccuracyStatus,
        ChecklistStatus licenseInfoStatus,
        ChecklistStatus lowBandwidthStatus,
        ResourceStatus decision,
        String feedback,
        LocalDateTime reviewedAt
) {
}
