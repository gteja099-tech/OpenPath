package com.openpath.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record PdfPageCacheRequest(
        @NotNull(message = "Page number is required.")
        @Min(value = 1, message = "Page number must be at least 1.")
        Integer pageNumber,

        @Size(max = 25000, message = "Extracted page text must be at most 25000 characters.")
        String extractedText
) {
}
