package com.openpath.dto;

import com.openpath.dto.AiCompanionRequest.ConversationTurn;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.List;

/**
 * Validated request payload for the Floating AI Translation Assistant.
 * Only sends the specific snippet the learner selects or enters.
 */
public record AiTranslateRequest(
        @NotBlank(message = "Please enter or select text to translate or explain.")
        @Size(min = 1, max = 3000, message = "Input text must be between 1 and 3000 characters.")
        String text,

        @Size(max = 50, message = "Source language must be at most 50 characters.")
        String sourceLanguage,

        @NotBlank(message = "Target language is required.")
        @Size(max = 50, message = "Target language must be at most 50 characters.")
        String targetLanguage,

        @Size(max = 50, message = "Action type must be at most 50 characters.")
        String actionType,

        Long resourceId,

        @Size(max = 1200, message = "Follow-up question must be at most 1200 characters.")
        String followUpQuestion,

        @Size(max = 12, message = "Conversation history supports up to 12 turns.")
        List<@Valid ConversationTurn> history
) {
}
