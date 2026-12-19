package com.openpath.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

/**
 * Request payload for the floating AI Chatbot inside the OpenPath Video Workspace.
 */
public record VideoAiRequest(
        @NotNull(message = "Resource ID is required.")
        Long resourceId,

        Integer currentTimeSeconds,

        @Size(max = 30)
        String actionType,

        @Size(max = 50)
        String targetLanguage,

        @Size(max = 4000)
        String selectedText,

        @NotBlank(message = "Question or prompt is required.")
        @Size(max = 2000, message = "Question must be at most 2000 characters.")
        String question,

        boolean consentGranted,

        List<AiCompanionRequest.ConversationTurn> history
) {
}
