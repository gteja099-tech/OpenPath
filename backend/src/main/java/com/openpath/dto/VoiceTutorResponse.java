package com.openpath.dto;

import java.util.List;

/**
 * Structured response from POST /api/ai/voice-tutor with separate visual text
 * and conversational teacher-style spoken output.
 */
public record VoiceTutorResponse(
        String visualAnswer,
        String spokenAnswer,
        String activeSubject,
        boolean onTopic,
        String responseLanguage,
        boolean liveAi,
        String modeLabel,
        String disclaimer,
        List<Integer> citedPages,
        boolean usedTranscript,
        boolean usedChapterNotes
) {
}
