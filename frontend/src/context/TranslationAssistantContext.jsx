import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { translateWithAi } from '../api/aiApi';
import { getPreferences } from '../api/resourceApi';
import { useAuth } from './AuthContext';
import { getApiErrorMessage } from '../utils/apiError';

export const TRANSLATION_LANGUAGES = [
  'English',
  'Telugu',
  'Hindi',
  'Tamil',
  'Kannada',
  'Malayalam',
];

export const SOURCE_LANGUAGES = ['Auto', ...TRANSLATION_LANGUAGES];

const TranslationAssistantContext = createContext(null);

function normalizeSupportedLanguage(lang, fallback = 'English') {
  if (!lang) return fallback;
  const match = TRANSLATION_LANGUAGES.find(
    (item) => item.toLowerCase() === String(lang).trim().toLowerCase()
  );
  return match || fallback;
}

export function TranslationAssistantProvider({ children }) {
  const { isAuthenticated, user } = useAuth();
  const activeRole = user?.activeRole || user?.role;
  const isLearner = Boolean(isAuthenticated && activeRole === 'LEARNER');

  const [isOpen, setIsOpen] = useState(false);
  const [isMinimised, setIsMinimised] = useState(false);
  const [sourceLanguage, setSourceLanguage] = useState('Auto');
  const [targetLanguage, setTargetLanguage] = useState(() =>
    normalizeSupportedLanguage(user?.preferredLanguage, 'Telugu')
  );
  const [preferredLanguage, setPreferredLanguage] = useState(() =>
    normalizeSupportedLanguage(user?.preferredLanguage, 'Telugu')
  );
  const [lastDetectedLanguage, setLastDetectedLanguage] = useState('');
  const [selectedSnippet, setSelectedSnippet] = useState('');
  const [draftInput, setDraftInput] = useState('');
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pdfChatbotMounted, setPdfChatbotMounted] = useState(false);
  const idCounter = useRef(0);
  const messagesRef = useRef([]);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  // Sync saved learner preferred language on login / role switch
  useEffect(() => {
    let cancelled = false;
    if (!isLearner) {
      setIsOpen(false);
      setIsMinimised(false);
      setMessages([]);
      setSelectedSnippet('');
      return undefined;
    }

    const fromUser = normalizeSupportedLanguage(user?.preferredLanguage, 'English');
    setPreferredLanguage(fromUser);
    setTargetLanguage(fromUser);

    async function loadSavedLang() {
      try {
        const prefs = await getPreferences();
        if (!cancelled && prefs?.preferredLanguage) {
          const normalized = normalizeSupportedLanguage(prefs.preferredLanguage, fromUser);
          setPreferredLanguage(normalized);
          setTargetLanguage(normalized);
        }
      } catch {
        // Non-blocking fallback to user.preferredLanguage
      }
    }
    loadSavedLang();
    return () => {
      cancelled = true;
    };
  }, [isLearner, user?.id, user?.preferredLanguage]);

  const nextId = () => {
    idCounter.current += 1;
    return `tr-msg-${Date.now()}-${idCounter.current}`;
  };

  const openAssistant = useCallback(() => {
    setIsOpen(true);
    setIsMinimised(false);
  }, []);

  const closeAssistant = useCallback(() => {
    setIsOpen(false);
    setIsMinimised(false);
  }, []);

  const minimiseAssistant = useCallback(() => {
    setIsOpen(true);
    setIsMinimised(true);
  }, []);

  const newChat = useCallback(() => {
    setMessages([]);
    setSelectedSnippet('');
    setDraftInput('');
    setLastDetectedLanguage('');
  }, []);

  const swapLanguages = useCallback(() => {
    if (sourceLanguage === 'Auto') {
      const nextTarget = normalizeSupportedLanguage(lastDetectedLanguage, 'English');
      const nextSource = targetLanguage;
      setSourceLanguage(nextSource);
      setTargetLanguage(nextTarget === nextSource && nextSource === 'English' ? 'Telugu' : nextTarget);
      return;
    }
    setSourceLanguage(targetLanguage);
    setTargetLanguage(sourceLanguage);
  }, [sourceLanguage, targetLanguage, lastDetectedLanguage]);

  const submitTranslation = useCallback(async ({
    text,
    actionType = 'TRANSLATE',
    targetLanguageOverride = null,
    sourceLanguageOverride = null,
    followUpQuestion = '',
    resourceId = null,
    skipUserBubble = false,
  }) => {
    const cleanText = (text || '').trim();
    if (!cleanText) return;

    const effectiveTarget = normalizeSupportedLanguage(
      targetLanguageOverride || (actionType === 'PREFERRED_LANGUAGE' ? preferredLanguage : targetLanguage),
      preferredLanguage
    );
    const effectiveSource = sourceLanguageOverride || sourceLanguage;

    if (targetLanguageOverride) {
      setTargetLanguage(effectiveTarget);
    }

    setIsOpen(true);
    setIsMinimised(false);
    setLoading(true);

    if (!skipUserBubble) {
      const userTurn = {
        id: nextId(),
        role: 'user',
        originalText: cleanText,
        displayText: followUpQuestion ? `${followUpQuestion}\n\n"${cleanText}"` : cleanText,
        actionType,
        sourceLanguage: effectiveSource,
        targetLanguage: effectiveTarget,
      };
      setMessages((prev) => [...prev, userTurn]);
    }

    const historyPayload = messagesRef.current
      .filter((m) => !m.error && (m.displayText || m.originalText))
      .slice(-8)
      .map((m) => ({
        role: m.role === 'assistant' ? 'assistant' : 'user',
        content: (m.displayText || m.originalText).slice(0, 2200),
      }));

    const payload = {
      text: cleanText.slice(0, 3000),
      sourceLanguage: effectiveSource,
      targetLanguage: effectiveTarget,
      actionType,
      resourceId,
      followUpQuestion: followUpQuestion ? followUpQuestion.slice(0, 1200) : null,
      history: historyPayload,
    };

    try {
      const res = await translateWithAi(payload);
      if (res.detectedSourceLanguage && res.detectedSourceLanguage !== 'Auto') {
        setLastDetectedLanguage(res.detectedSourceLanguage);
      }

      const assistantTurn = {
        id: nextId(),
        role: 'assistant',
        originalText: res.originalText || cleanText,
        displayText: res.translatedOrExplainedText || '',
        actionType: res.actionType || actionType,
        sourceLanguage: effectiveSource,
        detectedSourceLanguage: res.detectedSourceLanguage || effectiveSource,
        targetLanguage: res.targetLanguage || effectiveTarget,
        liveAi: Boolean(res.liveAi),
        aiConfigured: Boolean(res.aiConfigured),
        modeLabel: res.modeLabel,
        disclaimer: res.disclaimer,
        error: false,
        retryPayload: { text: cleanText, actionType, targetLanguageOverride: effectiveTarget, sourceLanguageOverride: effectiveSource, followUpQuestion, resourceId, skipUserBubble: true },
      };
      setMessages((prev) => [...prev, assistantTurn]);
    } catch (err) {
      const errMsg = getApiErrorMessage(err, 'Could not complete translation request. Please check your connection and retry.');
      const errorTurn = {
        id: nextId(),
        role: 'assistant',
        originalText: cleanText,
        displayText: errMsg,
        actionType,
        targetLanguage: effectiveTarget,
        liveAi: false,
        aiConfigured: true,
        modeLabel: 'Translation Request Failed',
        error: true,
        retryPayload: { text: cleanText, actionType, targetLanguageOverride: effectiveTarget, sourceLanguageOverride: effectiveSource, followUpQuestion, resourceId, skipUserBubble: true },
      };
      setMessages((prev) => [...prev, errorTurn]);
    } finally {
      setLoading(false);
    }
  }, [preferredLanguage, sourceLanguage, targetLanguage]);

  const handleSelectedTextAction = useCallback((text, mode, resourceId = null) => {
    const clean = (text || '').trim();
    if (!clean) return;
    openAssistant();

    if (mode === 'ASK_AI') {
      setSelectedSnippet(clean);
      setDraftInput('');
      return;
    }

    setSelectedSnippet('');
    const actionType = mode === 'EXPLAIN_SIMPLE' ? 'EXPLAIN_SIMPLE' : 'TRANSLATE';
    submitTranslation({
      text: clean,
      actionType,
      targetLanguageOverride: preferredLanguage,
      resourceId,
    });
  }, [openAssistant, preferredLanguage, submitTranslation]);

  const appendVoiceExchange = useCallback(({ question, response }) => {
    setMessages((prev) => [
      ...prev,
      {
        id: nextId(),
        role: 'user',
        originalText: question,
        displayText: question,
        actionType: 'VOICE_TUTOR',
        sourceLanguage,
        targetLanguage: response?.responseLanguage || targetLanguage,
      },
      {
        id: nextId(),
        role: 'assistant',
        originalText: question,
        displayText: response?.visualAnswer || response?.spokenAnswer || '',
        actionType: 'VOICE_TUTOR',
        sourceLanguage,
        detectedSourceLanguage: sourceLanguage,
        targetLanguage: response?.responseLanguage || targetLanguage,
        liveAi: Boolean(response?.liveAi),
        aiConfigured: true,
        modeLabel: response?.modeLabel || 'Voice Tutor',
        disclaimer: response?.disclaimer || '',
        error: false,
      },
    ]);
  }, [sourceLanguage, targetLanguage]);

  return (
    <TranslationAssistantContext.Provider
      value={{
        isLearner,
        isOpen,
        isMinimised,
        sourceLanguage,
        targetLanguage,
        preferredLanguage,
        lastDetectedLanguage,
        selectedSnippet,
        draftInput,
        messages,
        loading,
        pdfChatbotMounted,
        setPdfChatbotMounted,
        setSourceLanguage,
        setTargetLanguage,
        setSelectedSnippet,
        setDraftInput,
        openAssistant,
        closeAssistant,
        minimiseAssistant,
        newChat,
        swapLanguages,
        submitTranslation,
        handleSelectedTextAction,
        appendVoiceExchange,
      }}
    >
      {children}
    </TranslationAssistantContext.Provider>
  );
}

export function useTranslationAssistant() {
  const ctx = useContext(TranslationAssistantContext);
  if (!ctx) {
    throw new Error('useTranslationAssistant must be used within TranslationAssistantProvider.');
  }
  return ctx;
}
