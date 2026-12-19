package com.openpath.dto;

import com.openpath.dto.AiCompanionRequest.ConversationTurn;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

/**
 * Request payload for PDF-aware study Q&A, multimodal handwriting OCR, and translation.
 */
public record PdfAiRequest(
        @NotNull(message = "Resource ID is required.")
        Long resourceId,

        @Min(value = 1, message = "Page number must be at least 1.")
        Integer pageNumber,

        @Size(max = 30)
        String scopeMode, // PAGE | SELECTION | DOCUMENT

        @Size(max = 50)
        String actionType, // EXPLAIN_PAGE | OCR_TRANSCRIBE | SUMMARIZE | TRANSLATE | EXPLAIN_SIMPLE | EXAMPLE | EXPLAIN_DIAGRAM | EXPLAIN_CODE | PRACTICE_QUESTIONS | EXAM_POINTS | CHAT

        @Size(max = 50)
        String targetLanguage,

        @Size(max = 1500, message = "Question must be at most 1500 characters.")
        String question,

        @Size(max = 8000, message = "Current page text exceeds limit.")
        String currentPageText,

        @Size(max = 3000, message = "Selected text must be at most 3000 characters.")
        String selectedText,

        @Size(max = 3500000, message = "Image payload exceeds maximum allowed size.")
        String imageBase64,

        @Size(max = 30)
        String imageMimeType,

        boolean consentGranted,

        @Size(max = 12, message = "History supports up to 12 turns.")
        List<@Valid ConversationTurn> history
) {
}
