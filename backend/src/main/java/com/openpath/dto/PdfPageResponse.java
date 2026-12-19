package com.openpath.dto;

import java.time.LocalDateTime;

public record PdfPageResponse(
        Integer pageNumber,
        String extractedText,
        String ocrTranscript,
        String textSource,
        LocalDateTime updatedAt
) {
}
