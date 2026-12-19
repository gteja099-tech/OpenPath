package com.openpath.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.List;

/**
 * Request payload for POST /api/ai/voice-tutor across PDF, Video, and Translation chatbots.
 */
public record VoiceTutorRequest(
        Long resourceId,
        Long learningPathId,

        @Size(max = 120, message = "Subject hint must be at most 120 characters.")
        String subjectHint,

        @NotBlank(message = "Please ask or speak a question.")
        @Size(max = 2000, message = "Question must be at most 2000 characters.")
        String question,

        @Size(max = 50)
        String spokenLanguage,

        @Size(max = 50)
        String responseLanguage,

        @Size(max = 20)
        String contextType,

        Integer pageNumber,
        Integer currentTimeSeconds,

        @Size(max = 6000)
        String currentPageText,

        @Size(max = 4000)
        String selectedText,

        Boolean conciseMode,
        boolean consentGranted,

        List<AiCompanionRequest.ConversationTurn> history
) {
}
