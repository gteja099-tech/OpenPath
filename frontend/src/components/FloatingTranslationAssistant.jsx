import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  SOURCE_LANGUAGES,
  TRANSLATION_LANGUAGES,
  useTranslationAssistant,
} from '../context/TranslationAssistantContext';
import VoiceModePanel from './VoiceModePanel';

const LANG_TO_BCP47 = {
  English: 'en-IN',
  Telugu: 'te-IN',
  Hindi: 'hi-IN',
  Tamil: 'ta-IN',
  Kannada: 'kn-IN',
  Malayalam: 'ml-IN',
};

const QUICK_ACTIONS = [
  { id: 'TRANSLATE', label: 'Translate' },
  { id: 'EXPLAIN_SIMPLE', label: 'Explain in simple words' },
  { id: 'EXAMPLE', label: 'Explain with an example' },
  { id: 'SUMMARIZE', label: 'Summarise selected text' },
  { id: 'PREFERRED_LANGUAGE', label: 'In my preferred language' },
];

function getResourceIdFromPath(pathname) {
  const match = /^\/learner\/resources\/(\d+)/.exec(pathname || '');
  return match ? Number(match[1]) : null;
}

/**
 * Floating bottom-right AI Translation Assistant for Learners.
 * Opens as a 400px white right-side panel on desktop and responsive bottom-sheet on mobile,
 * without navigating away from the active learning resource.
 */
export default function FloatingTranslationAssistant() {
  const location = useLocation();
  const {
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
    appendVoiceExchange,
  } = useTranslationAssistant();

  const [voiceMode, setVoiceMode] = useState(false);
  const [copiedMsgId, setCopiedMsgId] = useState(null);
  const [speakingMsgId, setSpeakingMsgId] = useState(null);
  const [ttsNotice, setTtsNotice] = useState('');
  const [langPickerMsgId, setLangPickerMsgId] = useState(null);
  const endRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!isOpen) setVoiceMode(false);
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && !isMinimised && typeof endRef.current?.scrollIntoView === 'function') {
      endRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [messages, loading, isOpen, isMinimised]);

  useEffect(() => {
    function onKeyDown(e) {
      if (e.key === 'Escape' && isOpen && !isMinimised) {
        closeAssistant();
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen, isMinimised, closeAssistant]);

  useEffect(() => () => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  }, []);

  if (!isLearner || pdfChatbotMounted) {
    return null;
  }

  const resourceId = getResourceIdFromPath(location.pathname);

  function handleSend(actionType = 'TRANSLATE', customFollowUp = '') {
    const trimmedDraft = draftInput.trim();
    const hasHistory = messages.length > 0;
    const textToSend = selectedSnippet || trimmedDraft;

    if (!textToSend && !customFollowUp) {
      inputRef.current?.focus();
      return;
    }

    // Support natural follow-up turns even if no new snippet is pasted
    const effectiveAction = (!selectedSnippet && hasHistory && !['TRANSLATE', 'EXPLAIN_SIMPLE', 'EXAMPLE', 'SUMMARIZE', 'PREFERRED_LANGUAGE'].includes(actionType))
      ? 'FOLLOW_UP'
      : (hasHistory && !selectedSnippet && trimmedDraft && actionType === 'TRANSLATE' ? 'FOLLOW_UP' : actionType);

    const effectiveText = selectedSnippet || trimmedDraft || customFollowUp;
    const effectiveFollowUp = selectedSnippet && trimmedDraft ? trimmedDraft : customFollowUp;

    setDraftInput('');
    setSelectedSnippet('');

    submitTranslation({
      text: effectiveText,
      actionType: effectiveAction,
      followUpQuestion: effectiveFollowUp,
      resourceId,
    });
  }

  function handleCopy(msg) {
    if (!msg.displayText || !navigator.clipboard) return;
    navigator.clipboard.writeText(msg.displayText).then(() => {
      setCopiedMsgId(msg.id);
      setTimeout(() => setCopiedMsgId(null), 1600);
    }).catch(() => {});
  }

  function handleReadAloud(msg) {
    setTtsNotice('');
    if (typeof window === 'undefined' || !window.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') {
      setTtsNotice('Read aloud is not supported in this browser.');
      return;
    }

    if (speakingMsgId === msg.id) {
      window.speechSynthesis.cancel();
      setSpeakingMsgId(null);
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(msg.displayText || msg.originalText);
    const bcp47 = LANG_TO_BCP47[msg.targetLanguage] || 'en-IN';
    utterance.lang = bcp47;

    const voices = window.speechSynthesis.getVoices();
    const prefix = bcp47.split('-')[0].toLowerCase();
    const matchingVoice = voices.find((v) => v.lang?.toLowerCase().startsWith(prefix));
    if (matchingVoice) {
      utterance.voice = matchingVoice;
    } else if (prefix !== 'en') {
      setTtsNotice(`No native ${msg.targetLanguage} voice installed on this device; attempting browser fallback voice.`);
    }

    utterance.onend = () => setSpeakingMsgId(null);
    utterance.onerror = () => {
      setSpeakingMsgId(null);
      setTtsNotice(`Could not speak ${msg.targetLanguage} text on this device.`);
    };
    setSpeakingMsgId(msg.id);
    window.speechSynthesis.speak(utterance);
  }

  if (!isOpen) {
    return (
      <button
        type="button"
        className="op-fab-translate"
        aria-label="Open OpenPath AI Translation Assistant"
        onClick={openAssistant}
      >
        <i className="bi bi-stars" aria-hidden="true"></i>
        <span>Translate AI</span>
      </button>
    );
  }

  if (isMinimised) {
    return (
      <div className="op-tr-minbar" data-translation-panel="true" role="region" aria-label="Minimised Translation Assistant">
        <button type="button" className="op-tr-minbar-restore" onClick={openAssistant}>
          <i className="bi bi-stars" aria-hidden="true"></i>
          <span>OpenPath AI · Translation Assistant</span>
        </button>
        <button
          type="button"
          className="op-tr-icon-btn"
          aria-label="Close translation assistant"
          onClick={closeAssistant}
        >
          <i className="bi bi-x-lg" aria-hidden="true"></i>
        </button>
      </div>
    );
  }

  return (
    <aside
      className="op-tr-panel"
      data-translation-panel="true"
      role="dialog"
      aria-label="OpenPath AI Translation Assistant"
    >
      {/* Header */}
      <div className="op-tr-header">
        <div className="op-tr-brand">
          <div className="op-tr-avatar" aria-hidden="true">
            <i className="bi bi-stars"></i>
          </div>
          <div>
            <h2>OpenPath AI</h2>
            <p>Translation Assistant</p>
          </div>
        </div>
        <div className="op-tr-head-actions">
          <button
            type="button"
            className="op-tr-icon-btn"
            title="New chat"
            aria-label="New chat"
            onClick={newChat}
          >
            <i className="bi bi-plus-square" aria-hidden="true"></i>
          </button>
          <button
            type="button"
            className="op-tr-icon-btn"
            title="Minimise"
            aria-label="Minimise translation assistant"
            onClick={minimiseAssistant}
          >
            <i className="bi bi-dash-lg" aria-hidden="true"></i>
          </button>
          <button
            type="button"
            className="op-tr-icon-btn"
            title="Close"
            aria-label="Close translation assistant"
            onClick={closeAssistant}
          >
            <i className="bi bi-x-lg" aria-hidden="true"></i>
          </button>
        </div>
      </div>

      {/* Language Bar */}
      <div className="op-tr-langbar">
        <div className="op-tr-langfield">
          <label htmlFor="op-tr-src" className="visually-hidden">Source language</label>
          <select
            id="op-tr-src"
            className="op-input op-select op-input-xs"
            value={sourceLanguage}
            onChange={(e) => setSourceLanguage(e.target.value)}
          >
            {SOURCE_LANGUAGES.map((lang) => (
              <option key={lang} value={lang}>
                {lang === 'Auto' ? 'Auto-detect' : lang}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          className="op-tr-swap-btn"
          title="Swap source and target languages"
          aria-label="Swap languages"
          onClick={swapLanguages}
        >
          <i className="bi bi-arrow-left-right" aria-hidden="true"></i>
        </button>

        <div className="op-tr-langfield">
          <label htmlFor="op-tr-dst" className="visually-hidden">Target language</label>
          <select
            id="op-tr-dst"
            className="op-input op-select op-input-xs"
            value={targetLanguage}
            onChange={(e) => setTargetLanguage(e.target.value)}
          >
            {TRANSLATION_LANGUAGES.map((lang) => (
              <option key={lang} value={lang}>{lang}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="op-tr-privacy-strip">
        <i className="bi bi-shield-check" aria-hidden="true"></i>
        <span>
          Private to you · AI-generated &amp; unverified · Target: <strong>{targetLanguage}</strong>
          {lastDetectedLanguage && sourceLanguage === 'Auto' ? ` (Detected: ${lastDetectedLanguage})` : ''}
        </span>
      </div>

      {ttsNotice && (
        <div className="op-tr-tts-notice" role="status">{ttsNotice}</div>
      )}

      {/* Scrollable Conversation History */}
      <div className="op-tr-body">
        {messages.length === 0 ? (
          <div className="op-tr-empty">
            <p><strong>Study smoothly in your language.</strong></p>
            <p className="op-muted-xs">
              Highlight text inside a resource description, PDF.js page, video transcript, or note and click <strong>Translate</strong> — or paste external text below. Code keywords &amp; syntax are preserved.
            </p>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`op-tr-msg ${msg.role === 'user' ? 'op-tr-msg-user' : 'op-tr-msg-ai'}`}
            >
              {msg.role === 'user' ? (
                <div className="op-tr-bubble op-tr-bubble-user">
                  <span className="op-tr-meta">
                    {msg.actionType?.replace(/_/g, ' ')} → {msg.targetLanguage}
                  </span>
                  <div className="op-tr-text-pre">{msg.displayText}</div>
                </div>
              ) : (
                <div className="op-tr-bubble op-tr-bubble-ai">
                  <div className="op-tr-ai-top">
                    <span className={`op-badge ${msg.liveAi ? 'op-badge-success' : 'op-badge-warning'}`}>
                      {msg.modeLabel || (msg.liveAi ? 'AI-generated · Unverified' : 'Notice')}
                    </span>
                    {msg.liveAi && (
                      <span className="op-muted-xs">
                        {msg.detectedSourceLanguage} → {msg.targetLanguage}
                      </span>
                    )}
                  </div>

                  {msg.error || !msg.aiConfigured ? (
                    <div className="op-tr-error-box">
                      <p className="op-muted-sm">
                        {msg.error ? msg.displayText : msg.disclaimer}
                      </p>
                      {!msg.aiConfigured && (
                        <p className="op-muted-xs">
                          Required backend env vars: <code>AI_API_KEY</code>, <code>AI_API_URL</code>, <code>AI_MODEL</code>.
                        </p>
                      )}
                      {msg.retryPayload && (
                        <button
                          type="button"
                          className="op-btn op-btn-outline op-btn-xs"
                          onClick={() => submitTranslation(msg.retryPayload)}
                        >
                          <i className="bi bi-arrow-clockwise" aria-hidden="true"></i> Retry
                        </button>
                      )}
                    </div>
                  ) : (
                    <>
                      <div className="op-tr-original-quote">
                        <span className="op-muted-xs"><strong>Original:</strong> {msg.originalText.length > 140 ? `${msg.originalText.slice(0, 140)}...` : msg.originalText}</span>
                      </div>
                      <div className="op-tr-text-pre">{msg.displayText}</div>
                      <div className="op-muted-xs op-tr-disclaimer">{msg.disclaimer}</div>

                      <div className="op-tr-actions">
                        <button type="button" className="op-tr-chip-btn" onClick={() => handleCopy(msg)}>
                          <i className="bi bi-clipboard" aria-hidden="true"></i>
                          {copiedMsgId === msg.id ? 'Copied' : 'Copy'}
                        </button>
                        <button type="button" className="op-tr-chip-btn" onClick={() => handleReadAloud(msg)}>
                          <i className={`bi ${speakingMsgId === msg.id ? 'bi-stop-circle' : 'bi-volume-up'}`} aria-hidden="true"></i>
                          {speakingMsgId === msg.id ? 'Stop' : 'Read aloud'}
                        </button>
                        <button
                          type="button"
                          className="op-tr-chip-btn"
                          onClick={() => submitTranslation({
                            text: msg.originalText,
                            actionType: msg.actionType || 'TRANSLATE',
                            targetLanguageOverride: msg.targetLanguage,
                            skipUserBubble: true,
                          })}
                        >
                          Translate again
                        </button>
                        <button
                          type="button"
                          className="op-tr-chip-btn"
                          onClick={() => setLangPickerMsgId(langPickerMsgId === msg.id ? null : msg.id)}
                        >
                          Change language
                        </button>
                        <button
                          type="button"
                          className="op-tr-chip-btn"
                          onClick={() => submitTranslation({
                            text: msg.originalText,
                            actionType: 'EXPLAIN_SIMPLE',
                            targetLanguageOverride: msg.targetLanguage,
                          })}
                        >
                          Explain simply
                        </button>
                      </div>

                      {langPickerMsgId === msg.id && (
                        <div className="op-tr-retranslate-row">
                          <label htmlFor={`re-lang-${msg.id}`} className="op-muted-xs">Re-translate to:</label>
                          <select
                            id={`re-lang-${msg.id}`}
                            className="op-input op-select op-input-xs"
                            value={msg.targetLanguage}
                            onChange={(e) => {
                              const nextLang = e.target.value;
                              setLangPickerMsgId(null);
                              submitTranslation({
                                text: msg.originalText,
                                actionType: 'TRANSLATE',
                                targetLanguageOverride: nextLang,
                              });
                            }}
                          >
                            {TRANSLATION_LANGUAGES.map((l) => (
                              <option key={l} value={l}>{l}</option>
                            ))}
                          </select>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          ))
        )}

        {loading && (
          <div className="op-tr-msg op-tr-msg-ai" role="status" aria-live="polite">
            <div className="op-tr-bubble op-tr-bubble-ai">
              <span className="op-muted-sm">Translating into {targetLanguage}...</span>
            </div>
          </div>
        )}

        {voiceMode && (
          <VoiceModePanel
            activeSubjectLabel="OpenPath Studies"
            contextType="TRANSLATION"
            resourceId={resourceId}
            selectedText={selectedSnippet}
            responseLanguage={targetLanguage}
            onResponseLanguageChange={setTargetLanguage}
            consentGranted={true}
            conversationHistory={(messages || []).filter((m) => m.displayText).slice(-8).map((m) => ({
              role: m.role === 'assistant' ? 'assistant' : 'user',
              content: m.displayText,
            }))}
            onExchangeComplete={appendVoiceExchange}
            onCloseVoiceMode={() => setVoiceMode(false)}
          />
        )}
        <div ref={endRef} />
      </div>

      {/* Quick Actions + Composer */}
      <div className="op-tr-footer">
        <div className="op-tr-quick-row" aria-label="Quick translation actions">
          {QUICK_ACTIONS.map((qa) => (
            <button
              key={qa.id}
              type="button"
              className="op-tr-quick-btn"
              disabled={loading || (!selectedSnippet && !draftInput.trim() && messages.length === 0)}
              onClick={() => handleSend(
                qa.id,
                qa.id === 'PREFERRED_LANGUAGE'
                  ? `Explain or translate in ${preferredLanguage}`
                  : ''
              )}
            >
              {qa.id === 'PREFERRED_LANGUAGE' ? `In ${preferredLanguage}` : qa.label}
            </button>
          ))}
        </div>

        {selectedSnippet && (
          <div className="op-tr-snippet-pill">
            <span>Selected: &ldquo;{selectedSnippet.length > 70 ? `${selectedSnippet.slice(0, 70)}...` : selectedSnippet}&rdquo;</span>
            <button
              type="button"
              className="op-tr-snippet-clear"
              aria-label="Clear selected snippet"
              onClick={() => setSelectedSnippet('')}
            >
              <i className="bi bi-x" aria-hidden="true"></i>
            </button>
          </div>
        )}

        <form
          className="op-tr-composer"
          onSubmit={(e) => {
            e.preventDefault();
            handleSend('TRANSLATE');
          }}
        >
          <label htmlFor="op-tr-input" className="visually-hidden">
            Enter text to translate or ask a follow-up question
          </label>
          <textarea
            id="op-tr-input"
            ref={inputRef}
            rows={2}
            className="op-input op-tr-textarea"
            placeholder="Paste text to translate or ask a follow-up..."
            value={draftInput}
            onChange={(e) => setDraftInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend('TRANSLATE');
              }
            }}
          />
          <button
            type="button"
            className={`op-btn op-btn-sm op-voice-toggle-btn ${voiceMode ? 'op-btn-primary' : 'op-btn-outline'}`}
            aria-label="Toggle Voice Tutor Mode"
            aria-pressed={voiceMode}
            title={voiceMode ? 'Close Voice Mode' : 'Voice Tutor Mode (Speak question)'}
            onClick={() => setVoiceMode((v) => !v)}
          >
            <i className={`bi ${voiceMode ? 'bi-mic-fill' : 'bi-mic'}`} aria-hidden="true"></i>
          </button>
          <button
            type="submit"
            className="op-btn op-btn-primary op-btn-sm op-tr-send-btn"
            aria-label="Send translation request"
            disabled={loading || (!selectedSnippet && !draftInput.trim())}
          >
            <i className="bi bi-send-fill" aria-hidden="true"></i>
          </button>
        </form>
      </div>
    </aside>
  );
}
