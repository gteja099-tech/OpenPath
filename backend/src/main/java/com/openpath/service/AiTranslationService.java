package com.openpath.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.openpath.dto.AiCompanionRequest;
import com.openpath.dto.AiTranslateRequest;
import com.openpath.dto.AiTranslateResponse;
import com.openpath.entity.LearningResource;
import com.openpath.entity.User;
import com.openpath.exception.AiProviderException;
import com.openpath.exception.BusinessRuleException;
import com.openpath.exception.RateLimitExceededException;
import com.openpath.repository.LearningResourceRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Private snippet-level AI translation and learning explanation service.
 * Reuses backend environment variables (AI_API_KEY, AI_API_URL, AI_MODEL) and never
 * fabricates fake translations when an AI key is unconfigured or unreachable.
 */
@Service
public class AiTranslationService {

    private static final Logger log = LoggerFactory.getLogger(AiTranslationService.class);
    private static final Set<String> SUPPORTED_LANGUAGES = Set.of(
            "English", "Telugu", "Hindi", "Tamil", "Kannada", "Malayalam"
    );
    private static final int MAX_REQUESTS_PER_WINDOW = 20;
    private static final long WINDOW_MILLIS = 60_000L;

    private final LearningResourceRepository resourceRepository;
    private final ObjectMapper objectMapper;
    private final String aiApiKey;
    private final String aiApiUrl;
    private final String aiModel;
    private final Map<Long, Deque<Long>> rateWindows = new ConcurrentHashMap<>();

    public AiTranslationService(
            LearningResourceRepository resourceRepository,
            ObjectMapper objectMapper,
            @Value("${app.ai.api-key:}") String aiApiKey,
            @Value("${app.ai.api-url:https://api.openai.com/v1/chat/completions}") String aiApiUrl,
            @Value("${app.ai.model:gpt-4o-mini}") String aiModel
    ) {
        this.resourceRepository = resourceRepository;
        this.objectMapper = objectMapper;
        this.aiApiKey = aiApiKey != null ? aiApiKey.trim() : "";
        this.aiApiUrl = aiApiUrl != null ? aiApiUrl.trim() : "";
        this.aiModel = aiModel != null && !aiModel.isBlank() ? aiModel.trim() : "gpt-4o-mini";
    }

    public AiTranslateResponse translateOrExplain(AiTranslateRequest request, User learner) {
        enforceRateLimit(learner.getId());

        String sourceLanguage = normalizeSourceLanguage(request.sourceLanguage());
        String targetLanguage = normalizeTargetLanguage(
                request.targetLanguage() != null && !request.targetLanguage().isBlank()
                        ? request.targetLanguage()
                        : (learner.getPreferredLanguage() != null ? learner.getPreferredLanguage() : "English")
        );
        String action = normalizeAction(request.actionType());
        String cleanText = request.text().trim();

        // Missing key: return explicit configuration status with zero fake/mock translation
        if (aiApiKey.isBlank()) {
            return new AiTranslateResponse(
                    null,
                    cleanText,
                    sourceLanguage,
                    targetLanguage,
                    action,
                    false,
                    false,
                    "AI API key not configured",
                    "Live AI translation is unavailable because AI_API_KEY is not configured in the Spring Boot backend (.env). Configure AI_API_KEY, AI_API_URL, and AI_MODEL, then restart the backend."
            );
        }

        String topicContext = resolveSafeTopicContext(request.resourceId());
        ProviderOutput output = callExternalTranslationProvider(
                cleanText,
                sourceLanguage,
                targetLanguage,
                action,
                topicContext,
                request.followUpQuestion(),
                request.history()
        );

        String detected = output.detectedSourceLanguage() != null && !output.detectedSourceLanguage().isBlank()
                ? output.detectedSourceLanguage()
                : sourceLanguage;

        return new AiTranslateResponse(
                output.result(),
                cleanText,
                detected,
                targetLanguage,
                action,
                true,
                true,
                "Live AI Translation (" + aiModel + ")",
                "AI-generated and unverified. This translation is private to you and never alters approved OpenPath resources."
        );
    }

    private void enforceRateLimit(Long userId) {
        long now = System.currentTimeMillis();
        Deque<Long> timestamps = rateWindows.computeIfAbsent(userId, k -> new ArrayDeque<>());
        synchronized (timestamps) {
            while (!timestamps.isEmpty() && now - timestamps.peekFirst() > WINDOW_MILLIS) {
                timestamps.pollFirst();
            }
            if (timestamps.size() >= MAX_REQUESTS_PER_WINDOW) {
                throw new RateLimitExceededException(
                        "Too many AI translation requests in a short time. Please wait a minute before trying again."
                );
            }
            timestamps.addLast(now);
        }
    }

    private String normalizeSourceLanguage(String raw) {
        if (raw == null || raw.isBlank() || "AUTO".equalsIgnoreCase(raw.trim()) || "Auto-detect".equalsIgnoreCase(raw.trim())) {
            return "Auto";
        }
        for (String lang : SUPPORTED_LANGUAGES) {
            if (lang.equalsIgnoreCase(raw.trim())) {
                return lang;
            }
        }
        throw new BusinessRuleException("Unsupported source language. Supported options: Auto, English, Telugu, Hindi, Tamil, Kannada, Malayalam.");
    }

    private String normalizeTargetLanguage(String raw) {
        if (raw == null || raw.isBlank()) {
            return "English";
        }
        String trimmed = raw.trim();
        for (String lang : SUPPORTED_LANGUAGES) {
            if (lang.equalsIgnoreCase(trimmed)) {
                return lang;
            }
        }
        throw new BusinessRuleException("Unsupported target language. Supported options: English, Telugu, Hindi, Tamil, Kannada, Malayalam.");
    }

    private String normalizeAction(String raw) {
        if (raw == null || raw.isBlank()) {
            return "TRANSLATE";
        }
        return raw.trim().toUpperCase(Locale.ROOT);
    }

    private String resolveSafeTopicContext(Long resourceId) {
        if (resourceId == null) {
            return "General study snippet";
        }
        LearningResource res = resourceRepository.findById(resourceId).orElse(null);
        if (res == null) {
            return "General study snippet";
        }
        return res.getTitle() + " (" + res.getTopic() + ")";
    }

    private ProviderOutput callExternalTranslationProvider(
            String text,
            String sourceLanguage,
            String targetLanguage,
            String action,
            String topicContext,
            String followUpQuestion,
            List<AiCompanionRequest.ConversationTurn> history
    ) {
        String systemPrompt = """
                You are OpenPath AI Translation Assistant, a careful educational translator and tutor.
                Supported languages: English, Telugu, Hindi, Tamil, Kannada, Malayalam.
                CRITICAL RULES:
                1. Preserve all programming keywords (e.g., class, public, static, void, int, String, if, else, for, while, return, import, SELECT, FROM), source code blocks, variable names, identifiers, and technical syntax unchanged.
                2. Only translate or explain the specific snippet provided by the learner.
                3. If action is TRANSLATE, accurately translate from %s into %s cleanly and naturally.
                4. If action is EXPLAIN_SIMPLE, explain in simple student-friendly words in %s.
                5. If action is EXAMPLE, give a clear real-life + coding/study example in %s.
                6. If action is SUMMARIZE, summarize the key points concisely in %s.
                7. If action is PREFERRED_LANGUAGE or FOLLOW_UP, respond to the learner's question naturally in %s using the conversation history.
                8. Reply ONLY as a JSON object: {"detectedSourceLanguage":"<language name>","result":"<your response>"}.
                """.formatted(sourceLanguage, targetLanguage, targetLanguage, targetLanguage, targetLanguage, targetLanguage);

        String userPrompt = """
                Context: %s
                Action: %s
                Source Language Setting: %s
                Target Language: %s
                Selected/Entered Text:
                %s
                %s
                """.formatted(
                topicContext,
                action,
                sourceLanguage,
                targetLanguage,
                text,
                followUpQuestion != null && !followUpQuestion.isBlank()
                        ? "Learner Follow-up / Instruction: " + followUpQuestion.trim()
                        : ""
        );

        List<Map<String, String>> messages = new ArrayList<>();
        messages.add(Map.of("role", "system", "content", systemPrompt));
        if (history != null && !history.isEmpty()) {
            int start = Math.max(0, history.size() - 8);
            for (int i = start; i < history.size(); i++) {
                AiCompanionRequest.ConversationTurn turn = history.get(i);
                if (turn == null || turn.content() == null || turn.content().isBlank()) {
                    continue;
                }
                String role = "assistant".equalsIgnoreCase(turn.role()) ? "assistant" : "user";
                messages.add(Map.of("role", role, "content", turn.content().trim()));
            }
        }
        messages.add(Map.of("role", "user", "content", userPrompt));

        try {
            Map<String, Object> payload = Map.of(
                    "model", aiModel,
                    "messages", messages,
                    "temperature", 0.2
            );

            HttpClient client = HttpClient.newBuilder()
                    .connectTimeout(Duration.ofSeconds(10))
                    .build();
            HttpRequest httpRequest = HttpRequest.newBuilder()
                    .uri(URI.create(aiApiUrl))
                    .timeout(Duration.ofSeconds(30))
                    .header("Content-Type", "application/json")
                    .header("Authorization", "Bearer " + aiApiKey)
                    .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(payload)))
                    .build();

            HttpResponse<String> response = client.send(httpRequest, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() == 429) {
                throw new RateLimitExceededException("External AI service is busy right now. Please retry shortly.");
            }
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                log.warn("AI translation provider returned HTTP {}", response.statusCode());
                throw new AiProviderException("Could not complete translation because the external AI provider returned an error.");
            }

            JsonNode root = objectMapper.readTree(response.body());
            JsonNode choices = root.path("choices");
            if (!choices.isArray() || choices.isEmpty()) {
                throw new AiProviderException("AI provider returned an empty response.");
            }
            String content = choices.get(0).path("message").path("content").asText("").trim();
            if (content.isEmpty()) {
                throw new AiProviderException("AI provider returned an empty translation.");
            }
            return parseProviderContent(content, sourceLanguage);
        } catch (RateLimitExceededException ex) {
            throw ex;
        } catch (AiProviderException ex) {
            throw ex;
        } catch (Exception ex) {
            log.warn("AI translation call failed: {}", ex.getMessage());
            throw new AiProviderException("Network or timeout error while contacting the AI translation provider. Please retry.");
        }
    }

    private ProviderOutput parseProviderContent(String rawContent, String fallbackSource) {
        String cleaned = rawContent.trim();
        if (cleaned.startsWith("```")) {
            cleaned = cleaned.replaceFirst("^```(?:json)?\\s*", "").replaceFirst("\\s*```$", "").trim();
        }
        try {
            JsonNode node = objectMapper.readTree(cleaned);
            String result = node.path("result").asText("").trim();
            String detected = node.path("detectedSourceLanguage").asText(fallbackSource).trim();
            if (!result.isEmpty()) {
                return new ProviderOutput(detected.isEmpty() ? fallbackSource : detected, result);
            }
        } catch (Exception ignored) {
            // Fall back cleanly if the model responded in plain text instead of JSON.
        }
        return new ProviderOutput(fallbackSource, rawContent);
    }

    private record ProviderOutput(String detectedSourceLanguage, String result) {
    }
}
