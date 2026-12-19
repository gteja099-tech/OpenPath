import { useEffect, useRef, useState } from 'react';
import { TRANSLATION_LANGUAGES } from '../context/TranslationAssistantContext';
import VoiceModePanel from './VoiceModePanel';

const VIDEO_QUICK_ACTIONS = [
  { id: 'EXPLAIN_TOPIC', label: 'Explain current topic', question: 'Explain this lecture topic clearly for a B.Tech student.' },
  { id: 'EXPLAIN_TIMESTAMP', label: 'Explain this timestamp', question: 'What is the teacher explaining around this current playback timestamp?' },
  { id: 'SUMMARISE', label: 'Summarise transcript', question: 'Summarise the main takeaways from the available transcript or chapter study notes.' },
  { id: 'TRANSLATE', label: 'Translate into preferred language', question: 'Translate and explain the current chapter concept into the selected language.' },
  { id: 'EXAMPLE', label: 'Real-life example', question: 'Explain this lecture concept with a practical real-life analogy and sample code.' },
  { id: 'PRACTICE_QUESTIONS', label: 'Generate practice questions', question: 'Generate 3 practice questions with short answers for this lecture.' },
  { id: 'EXPLAIN_CODE', label: 'Explain programming code', question: 'Explain the key programming code pattern taught in this chapter line by line.' },
];

function formatMmSs(sec) {
  const total = Math.max(0, Math.floor(sec || 0));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/**
 * Floating 58px circular #0E4F4A AI chatbot button + sliding right-side panel
 * built specifically for the Video Learning Workspace.
 */
export default function VideoFloatingChatbot({
  resource,
  currentTimeSeconds,
  open,
  onOpenChange,
  minimised,
  onMinimisedChange,
  targetLanguage,
  onTargetLanguageChange,
  consentGranted,
  onGrantConsent,
  selectedText,
  onSelectedTextChange,
  messages,
  loading,
  error,
  onSendAction,
  onVoiceExchangeComplete,
  onPauseVideo,
  onResumeVideo,
  onClearConversation,
  onSpeakText,
  onSaveToNotes,
}) {
  const [voiceMode, setVoiceMode] = useState(false);
  const [question, setQuestion] = useState('');
  const [copiedKey, setCopiedKey] = useState('');
  const [noteSavedKey, setNoteSavedKey] = useState('');
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (!open) setVoiceMode(false);
  }, [open]);

  useEffect(() => {
    if (open && !minimised && typeof messagesEndRef.current?.scrollIntoView === 'function') {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [messages, loading, open, minimised]);

  useEffect(() => {
    function onKeyDown(e) {
      if (e.key === 'Escape' && open && !minimised) {
        onOpenChange(false);
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, minimised, onOpenChange]);

  function copyWithBadge(key, text) {
    if (!text || !navigator.clipboard) return;
    navigator.clipboard.writeText(text).then(() => {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 1600);
    }).catch(() => {});
  }

  async function saveWithBadge(key, titleSuffix, content) {
    if (!content) return;
    const ok = await onSaveToNotes(titleSuffix, content);
    if (ok) {
      setNoteSavedKey(key);
      setTimeout(() => setNoteSavedKey(''), 2000);
    }
  }

  if (!open) {
    return (
      <button
        type="button"
        className="op-pdf-fab"
        title="Ask AI about this lecture"
        aria-label="Ask AI about this lecture"
        onClick={() => {
          onMinimisedChange(false);
          onOpenChange(true);
        }}
      >
        <i className="bi bi-stars" aria-hidden="true"></i>
      </button>
    );
  }

  if (minimised) {
    return (
      <div className="op-tr-minbar" role="region" aria-label="Minimised video AI assistant">
        <button
          type="button"
          className="op-tr-minbar-restore"
          onClick={() => onMinimisedChange(false)}
        >
          <i className="bi bi-stars" aria-hidden="true"></i>
          <span>Lecture AI · {formatMmSs(currentTimeSeconds)}</span>
        </button>
        <button
          type="button"
          className="op-tr-icon-btn"
          aria-label="Close chatbot"
          onClick={() => onOpenChange(false)}
        >
          <i className="bi bi-x-lg" aria-hidden="true"></i>
        </button>
      </div>
    );
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!question.trim() || loading) return;
    onSendAction('EXPLAIN_TOPIC', question.trim());
    setQuestion('');
  }

  return (
    <aside
      className="op-pdf-chat-panel op-video-chat-fixed"
      role="dialog"
      aria-label="OpenPath AI Video Learning Assistant"
      data-translation-panel="true"
    >
      <div className="op-tr-header">
        <div className="op-tr-brand">
          <div className="op-tr-avatar" aria-hidden="true">
            <i className="bi bi-stars"></i>
          </div>
          <div>
            <h2>OpenPath AI</h2>
            <p>Lecture Companion · {formatMmSs(currentTimeSeconds)}</p>
          </div>
        </div>
        <div className="op-tr-head-actions">
          <button
            type="button"
            className="op-tr-icon-btn"
            title="New chat"
            aria-label="New chat"
            onClick={onClearConversation}
          >
            <i className="bi bi-plus-square" aria-hidden="true"></i>
          </button>
          <button
            type="button"
            className="op-tr-icon-btn"
            title="Minimise"
            aria-label="Minimise chatbot"
            onClick={() => onMinimisedChange(true)}
          >
            <i className="bi bi-dash-lg" aria-hidden="true"></i>
          </button>
          <button
            type="button"
            className="op-tr-icon-btn"
            title="Close"
            aria-label="Close chatbot"
            onClick={() => onOpenChange(false)}
          >
            <i className="bi bi-x-lg" aria-hidden="true"></i>
          </button>
        </div>
      </div>

      <div className="op-pdf-chat-docbar">
        <div className="op-pdf-chat-doctitle">
          <strong>{resource?.title}</strong>
          <span className="op-muted-xs">
            {resource?.educatorName ? `By ${resource.educatorName} · ` : ''}
            Timestamp {formatMmSs(currentTimeSeconds)}
          </span>
        </div>

        <div className="op-pdf-chat-controls-row">
          <span className="op-badge op-badge-teal">
            Chapter {resource?.chapterNumber || 1}
          </span>
          <label htmlFor="op-vid-ai-lang" className="visually-hidden">Response language</label>
          <select
            id="op-vid-ai-lang"
            className="op-input op-select op-input-xs"
            style={{ width: 'auto' }}
            value={targetLanguage}
            onChange={(e) => onTargetLanguageChange(e.target.value)}
          >
            {TRANSLATION_LANGUAGES.map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="op-tr-body">
        {!consentGranted && (
          <div className="op-pdf-consent-box" role="region" aria-label="Video AI consent">
            <p style={{ margin: 0 }}>
              <strong>Study AI Privacy:</strong> Only your question, timestamp, and verified transcript/chapter notes are sent to OpenPath&apos;s backend Gemini assistant.
            </p>
            <button
              type="button"
              className="op-btn op-btn-primary op-btn-xs"
              style={{ marginTop: 8 }}
              onClick={onGrantConsent}
            >
              Enable Lecture AI Assistant
            </button>
          </div>
        )}

        <div className="op-field" style={{ marginBottom: 8 }}>
          <label htmlFor="op-vid-manual-ctx" className="op-muted-xs">
            Optional: Paste caption/code snippet from video frame
          </label>
          <textarea
            id="op-vid-manual-ctx"
            rows={2}
            className="op-input op-input-xs"
            placeholder="Paste a slide, code snippet, or transcript quote to ask directly about it..."
            value={selectedText}
            onChange={(e) => onSelectedTextChange(e.target.value)}
          />
        </div>

        {messages.length === 0 ? (
          <div className="op-tr-bubble op-tr-bubble-ai">
            <p style={{ margin: 0 }}>
              <strong>Ask anything about this lecture without leaving the video.</strong>
            </p>
            <p className="op-muted-xs" style={{ marginTop: 6 }}>
              I can explain concepts from verified chapter study notes, translate explanations into {targetLanguage}, or clarify code you paste above.
            </p>
          </div>
        ) : (
          messages.map((msg) => (
            <div key={msg.id} className={`op-tr-msg ${msg.role === 'user' ? 'op-tr-msg-user' : 'op-tr-msg-ai'}`}>
              {msg.role === 'user' ? (
                <div className="op-tr-bubble op-tr-bubble-user">
                  <span className="op-tr-meta">At {formatMmSs(msg.timestampSec)} · {msg.targetLanguage}</span>
                  <div className="op-tr-text-pre">{msg.content}</div>
                </div>
              ) : (
                <div className="op-tr-bubble op-tr-bubble-ai">
                  <div className="op-tr-ai-top">
                    <span className={`op-badge ${msg.liveAi ? 'op-badge-success' : 'op-badge-warning'}`}>
                      {msg.modeLabel || 'Video Assistant'}
                    </span>
                  </div>
                  <div className="op-tr-text-pre">{msg.content}</div>
                  {msg.disclaimer && <div className="op-muted-xs op-tr-disclaimer">{msg.disclaimer}</div>}

                  <div className="op-tr-actions">
                    <button type="button" className="op-tr-chip-btn" onClick={() => copyWithBadge(msg.id, msg.content)}>
                      <i className="bi bi-clipboard" aria-hidden="true"></i>
                      {copiedKey === msg.id ? 'Copied' : 'Copy'}
                    </button>
                    <button type="button" className="op-tr-chip-btn" onClick={() => onSpeakText(msg.content, msg.targetLanguage || targetLanguage)}>
                      <i className="bi bi-volume-up" aria-hidden="true"></i> Read aloud
                    </button>
                    <button
                      type="button"
                      className="op-tr-chip-btn"
                      onClick={() => saveWithBadge(`save-${msg.id}`, `Lecture (${formatMmSs(msg.timestampSec)})`, msg.content)}
                    >
                      <i className="bi bi-journal-plus" aria-hidden="true"></i>
                      {noteSavedKey === `save-${msg.id}` ? 'Saved' : 'Save note'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))
        )}

        {error && <div className="op-alert op-alert-danger" role="alert">{error}</div>}
        {loading && (
          <div className="op-tr-msg op-tr-msg-ai" role="status" aria-live="polite">
            <div className="op-tr-bubble op-tr-bubble-ai">
              <span className="op-muted-sm">Preparing lecture explanation in {targetLanguage}...</span>
            </div>
          </div>
        )}

        {voiceMode && (
          <VoiceModePanel
            activeSubjectLabel={resource?.subject || resource?.topic || resource?.title || 'Video Lecture'}
            contextType="VIDEO"
            resourceId={resource?.id || null}
            currentTimeSeconds={Math.floor(currentTimeSeconds || 0)}
            selectedText={selectedText}
            responseLanguage={targetLanguage}
            onResponseLanguageChange={onTargetLanguageChange}
            consentGranted={consentGranted}
            onGrantConsent={onGrantConsent}
            conversationHistory={(messages || []).filter((m) => m.content).slice(-8).map((m) => ({
              role: m.role === 'user' ? 'user' : 'assistant',
              content: m.content,
            }))}
            onExchangeComplete={onVoiceExchangeComplete}
            onPauseVideo={onPauseVideo}
            onResumeVideo={onResumeVideo}
            onCloseVoiceMode={() => setVoiceMode(false)}
          />
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="op-tr-footer">
        <div className="op-tr-quick-row op-pdf-quick-scroll" aria-label="Lecture AI quick actions">
          {VIDEO_QUICK_ACTIONS.map((qa) => (
            <button
              key={qa.id}
              type="button"
              className="op-tr-quick-btn"
              disabled={loading}
              onClick={() => onSendAction(qa.id, qa.question)}
            >
              {qa.label}
            </button>
          ))}
        </div>

        <form className="op-tr-composer" onSubmit={handleSubmit}>
          <label htmlFor="op-vid-q" className="visually-hidden">Ask about this lecture</label>
          <textarea
            id="op-vid-q"
            rows={2}
            className="op-input op-tr-textarea"
            placeholder="Ask a doubt about this video lecture..."
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSubmit(e);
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
            disabled={loading || !question.trim()}
            aria-label="Send lecture question"
          >
            <i className="bi bi-send-fill" aria-hidden="true"></i>
          </button>
        </form>
      </div>
    </aside>
  );
}
