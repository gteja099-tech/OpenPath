package com.openpath.service;

import com.openpath.dto.LearnerPreferenceRequest;
import com.openpath.dto.LearnerPreferenceResponse;
import com.openpath.entity.LearnerPreference;
import com.openpath.entity.User;
import com.openpath.repository.LearnerPreferenceRepository;
import com.openpath.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Stores and retrieves each learner's language, format, accessibility, and reminder preferences.
 */
@Service
public class LearnerPreferenceService {

    private final LearnerPreferenceRepository preferenceRepository;
    private final UserRepository userRepository;

    public LearnerPreferenceService(
            LearnerPreferenceRepository preferenceRepository,
            UserRepository userRepository
    ) {
        this.preferenceRepository = preferenceRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public LearnerPreference getReadOnlyEntity(User learner) {
        return preferenceRepository.findByLearnerId(learner.getId())
                .orElseGet(() -> {
                    LearnerPreference pref = new LearnerPreference();
                    pref.setLearner(learner);
                    pref.setPreferredLanguage(learner.getPreferredLanguage() != null ? learner.getPreferredLanguage() : "English");
                    return pref;
                });
    }

    @Transactional
    public LearnerPreference getOrCreateEntity(User learner) {
        return preferenceRepository.findByLearnerId(learner.getId())
                .orElseGet(() -> {
                    LearnerPreference pref = new LearnerPreference();
                    pref.setLearner(learner);
                    pref.setPreferredLanguage(learner.getPreferredLanguage() != null ? learner.getPreferredLanguage() : "English");
                    return preferenceRepository.save(pref);
                });
    }

    @Transactional
    public LearnerPreferenceResponse getPreferences(User learner) {
        return toResponse(getOrCreateEntity(learner));
    }

    @Transactional
    public LearnerPreferenceResponse updatePreferences(User learner, LearnerPreferenceRequest request) {
        LearnerPreference pref = getOrCreateEntity(learner);
        String language = request.preferredLanguage().trim();

        pref.setPreferredLanguage(language);
        pref.setPreferredDifficulty(request.preferredDifficulty());
        pref.setPreferredFormat(request.preferredFormat());
        pref.setLowBandwidthOnly(request.lowBandwidthOnly());
        pref.setRequireCaptions(request.requireCaptions());
        pref.setRequireTranscripts(request.requireTranscripts());
        pref.setRequireKeyboardNav(request.requireKeyboardNav());
        pref.setRemindersEnabled(request.remindersEnabled());
        pref.setReminderTime(request.reminderTime() != null && !request.reminderTime().isBlank()
                ? request.reminderTime().trim()
                : "19:00");

        if (request.fontScale() != null) {
            pref.setFontScale(Math.max(85, Math.min(160, request.fontScale())));
        }
        if (request.lineSpacing() != null && !request.lineSpacing().isBlank()) {
            pref.setLineSpacing(request.lineSpacing().trim().toUpperCase(java.util.Locale.ROOT));
        }
        if (request.letterSpacing() != null && !request.letterSpacing().isBlank()) {
            pref.setLetterSpacing(request.letterSpacing().trim().toUpperCase(java.util.Locale.ROOT));
        }
        if (request.comfortableReading() != null) {
            pref.setComfortableReading(request.comfortableReading());
        }
        if (request.dyslexiaFont() != null) {
            pref.setDyslexiaFont(request.dyslexiaFont());
        }
        if (request.highContrast() != null) {
            pref.setHighContrast(request.highContrast());
        }
        if (request.colorTheme() != null && !request.colorTheme().isBlank()) {
            String theme = request.colorTheme().trim().toUpperCase(java.util.Locale.ROOT);
            pref.setColorTheme("DARK".equals(theme) ? "DARK" : "LIGHT");
        }
        if (request.reduceMotion() != null) {
            pref.setReduceMotion(request.reduceMotion());
        }

        // Keep User.preferredLanguage synchronized for profile display.
        learner.setPreferredLanguage(language);
        userRepository.save(learner);

        LearnerPreference saved = preferenceRepository.save(pref);
        return toResponse(saved);
    }

    @Transactional
    public LearnerPreferenceResponse resetAccessibilitySettings(User learner) {
        LearnerPreference pref = getOrCreateEntity(learner);
        pref.setFontScale(100);
        pref.setLineSpacing("NORMAL");
        pref.setLetterSpacing("NORMAL");
        pref.setComfortableReading(false);
        pref.setDyslexiaFont(false);
        pref.setHighContrast(false);
        pref.setColorTheme("LIGHT");
        pref.setReduceMotion(false);
        return toResponse(preferenceRepository.save(pref));
    }

    private LearnerPreferenceResponse toResponse(LearnerPreference pref) {
        return new LearnerPreferenceResponse(
                pref.getPreferredLanguage(),
                pref.getPreferredDifficulty(),
                pref.getPreferredFormat(),
                pref.isLowBandwidthOnly(),
                pref.isRequireCaptions(),
                pref.isRequireTranscripts(),
                pref.isRequireKeyboardNav(),
                pref.isRemindersEnabled(),
                pref.getReminderTime(),
                pref.getFontScale(),
                pref.getLineSpacing(),
                pref.getLetterSpacing(),
                pref.isComfortableReading(),
                pref.isDyslexiaFont(),
                pref.isHighContrast(),
                pref.getColorTheme(),
                pref.isReduceMotion(),
                pref.getUpdatedAt()
        );
    }
}
