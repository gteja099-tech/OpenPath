package com.openpath.dto;

import java.util.List;

/**
 * Detailed view of one resource, separating contributor metadata from latest reviewer audit,
 * transcript/caption tracks, and alternative approved resources on the same topic.
 */
public record ResourceDetailResponse(
        ResourceResponse resource,
        AccessibilityReviewResponse latestReview,
        List<TranscriptResponse> transcripts,
        List<CaptionResponse> captions,
        List<ResourceResponse> alternativeResources
) {
}
