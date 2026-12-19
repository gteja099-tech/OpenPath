package com.openpath.dto;

import java.util.List;

/**
 * Structured response from OpenPath PDF AI Study Assistant.
 */
public record PdfAiResponse(
        String answer,
        String transcriptText,
        Integer primaryPage,
        List<Integer> citedPages,
        String scopeMode,
        String actionType,
        String targetLanguage,
        boolean liveAi,
        boolean aiConfigured,
        boolean usedVisionInput,
        String modeLabel,
        String disclaimer
) {
}
