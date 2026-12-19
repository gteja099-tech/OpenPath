package com.openpath.dto;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Reviewer analytics and SDG 4 / SDG 10 accessibility report.
 * Coverage percentages are null when their denominator is zero (rendered as "Not applicable").
 */
public record AccessibilityReportResponse(
        long totalSubmittedResources,
        long pendingReviewResources,
        long changesRequestedResources,
        long rejectedResources,
        long totalReviewedResources,
        long approvedAndPublishedResources,
        long lowBandwidthApprovedResources,
        long captionsCoveredResources,
        long transcriptsCoveredResources,
        long keyboardNavigableResources,
        long altTextCoveredResources,
        long readableContrastResources,
        long accessibleFormatResources,
        long totalResourceViews,
        long uniqueLearners,
        long totalLearningPathEnrollments,
        long learningPathsStarted,
        long totalLearningStepsCompleted,
        long learningPathsCompleted,
        Double lowBandwidthCoveragePct,
        Double transcriptCoveragePct,
        Double captionCoveragePct,
        Double accessibilityVerificationCoveragePct,
        Double learningPathCompletionRatePct,
        List<LabelCount> resourcesByLanguage,
        List<LabelCount> resourcesByFormat,
        List<LabelCount> resourcesByDifficulty,
        List<LabelCount> resourcesByStatus,
        List<LabelCount> resourcesByTopic,
        String appliedFilters,
        LocalDateTime generatedAt,
        String sdgNote
) {
    public record LabelCount(String label, long count) {
    }
}
