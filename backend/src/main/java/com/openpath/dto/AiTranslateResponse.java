package com.openpath.dto;

/**
 * Response from the Floating AI Translation Assistant.
 * Never fabricates translations when live AI is unconfigured or unavailable.
 */
public record AiTranslateResponse(
        String translatedOrExplainedText,
        String originalText,
        String detectedSourceLanguage,
        String targetLanguage,
        String actionType,
        boolean liveAi,
        boolean aiConfigured,
        String modeLabel,
        String disclaimer
) {
}
