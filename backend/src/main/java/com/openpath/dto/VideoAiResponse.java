package com.openpath.dto;

/**
 * Response returned by the video lecture AI assistant with transparent source disclosure.
 */
public record VideoAiResponse(
        String answer,
        String targetLanguage,
        String actionType,
        boolean hasVerifiedTranscriptContext,
        boolean usedChapterStudyNotesFallback,
        String timestampContextSummary,
        boolean liveAi,
        boolean aiConfigured,
        String modeLabel,
        String disclaimer
) {
}
