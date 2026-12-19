package com.openpath.dto;

import com.openpath.enums.MediaSourceType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CaptionCreateRequest(
        @NotBlank(message = "Caption language is required.")
        @Size(max = 50, message = "Language must be at most 50 characters.")
        String language,

        String fileFormat,
        MediaSourceType sourceType,
        String content,

        @Size(max = 500, message = "External caption URL must be at most 500 characters.")
        String externalUrl
) {
}
