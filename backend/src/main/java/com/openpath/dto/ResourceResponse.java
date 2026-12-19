package com.openpath.dto;

import com.openpath.enums.DifficultyLevel;
import com.openpath.enums.LinkCheckStatus;
import com.openpath.enums.ResourceFormat;
import com.openpath.enums.ResourceStatus;

import java.time.LocalDateTime;

/**
 * Full resource view returned by the API.
 * Contributor-reported accessibility flags, source distinctions, and reviewer-verified flags are kept distinct.
 */
public record ResourceResponse(
        Long id,
        String title,
        String description,
        String topic,
        String language,
        DifficultyLevel difficultyLevel,
        ResourceFormat format,
        String submissionMethod,
        String subject,
        String resourceCategory,
        boolean handwritten,
        boolean ownershipConfirmed,
        String originalFilename,
        Integer pageCount,
        Integer estimatedDurationMinutes,
        String resourceUrl,
        Integer fileSizeKb,
        boolean lowBandwidthFriendly,
        boolean hasCaptions,
        String captionSourceType,
        boolean hasTranscript,
        String transcriptSourceType,
        boolean keyboardNavigable,
        boolean altTextProvided,
        boolean readableContrast,
        boolean accessibleFormat,
        String accessibilityNotes,
        String contentLicense,
        ResourceStatus status,
        int resubmissionCount,
        boolean published,
        String contributorName,
        Long contributorId,
        String reviewerName,
        String reviewerFeedback,
        LocalDateTime reviewedAt,
        LinkCheckStatus lastLinkCheckStatus,
        boolean accessibilityReviewed,
        boolean verifiedCaptions,
        boolean verifiedTranscript,
        boolean verifiedKeyboardNav,
        boolean verifiedAccessibleFormat,
        boolean verifiedLowBandwidth,
        double averageRating,
        int ratingCount,
        boolean bookmarked,
        long viewCount,
        LocalDateTime createdAt,
        LocalDateTime updatedAt,
        String educatorName,
        String thumbnailUrl,
        String courseSlug,
        Integer chapterNumber,
        String chapterTitle,
        Integer pdfPageStart,
        Integer pdfPageEnd,
        Long notesResourceId
) {
}
