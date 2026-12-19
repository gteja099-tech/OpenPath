package com.openpath.dto;

import com.openpath.enums.DifficultyLevel;
import com.openpath.enums.ResourceFormat;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Validated request payload used by a Contributor to submit or update a resource.
 */
public record ResourceRequest(
        @NotBlank(message = "Title is required.")
        @Size(min = 3, max = 180, message = "Title must be between 3 and 180 characters.")
        String title,

        @NotBlank(message = "Description is required.")
        @Size(min = 10, max = 3000, message = "Description must be between 10 and 3000 characters.")
        String description,

        @NotBlank(message = "Topic is required.")
        @Size(max = 100, message = "Topic must be at most 100 characters.")
        String topic,

        @NotBlank(message = "Language is required.")
        @Size(max = 50, message = "Language must be at most 50 characters.")
        String language,

        @NotNull(message = "Difficulty level is required.")
        DifficultyLevel difficultyLevel,

        @NotNull(message = "Resource format is required.")
        ResourceFormat format,

        @NotNull(message = "Estimated duration is required.")
        @Min(value = 1, message = "Estimated duration must be at least 1 minute.")
        @Max(value = 10000, message = "Estimated duration must be at most 10000 minutes.")
        Integer estimatedDurationMinutes,

        @NotBlank(message = "Resource URL is required.")
        @Size(max = 500, message = "Resource URL must be at most 500 characters.")
        String resourceUrl,

        @Min(value = 1, message = "File size must be at least 1 KB.")
        Integer fileSizeKb,

        boolean lowBandwidthFriendly,
        boolean hasCaptions,
        boolean hasTranscript,
        boolean keyboardNavigable,
        boolean altTextProvided,
        boolean readableContrast,
        boolean accessibleFormat,

        @Size(max = 500, message = "Accessibility notes must be at most 500 characters.")
        String accessibilityNotes,

        @Size(max = 120, message = "Content license must be at most 120 characters.")
        String contentLicense,

        String transcriptSourceType,
        String captionSourceType,
        String transcriptLanguage,
        String transcriptFileFormat,
        String transcriptContent,
        String externalTranscriptUrl,
        String captionLanguage,
        String captionFileFormat,
        String captionContent,
        String externalCaptionUrl,
        String subject,
        String resourceCategory,
        Boolean handwritten,
        Boolean ownershipConfirmed
) {
}
