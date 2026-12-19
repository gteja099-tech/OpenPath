import { useEffect, useRef, useState } from 'react';
import { TRANSLATION_LANGUAGES } from '../context/TranslationAssistantContext';
import VoiceModePanel from './VoiceModePanel';

const PDF_QUICK_ACTIONS = [
  { id: 'EXPLAIN_PAGE', label: 'Explain this page', question: 'Explain the concepts on this page clearly.' },
  { id: 'OCR_TRANSCRIBE', label: 'Convert handwriting to text', question: 'Convert the handwritten notes on this page into readable digital text.' },
  { id: 'SUMMARIZE', label: 'Summarise this page', question: 'Summarise the main points of this page concisely.' },
  { id: 'TRANSLATE', label: 'Translate this page', question: 'Translate the educational content on this page into the selected language.' },
  { id: 'EXPLAIN_SIMPLE', label: 'Explain in simple words', question: 'Explain this concept in very simple beginner-friendly words.' },
  { id: 'EXAMPLE', label: 'Explain with an example', question: 'Explain this concept using a practical real-life example.' },
  { id: 'EXPLAIN_DIAGRAM', label: 'Explain a diagram', question: 'Explain the diagram, flowchart, or visual notes on this page.' },
  { id: 'EXPLAIN_CODE', label: 'Explain programming code', question: 'Explain the programming code snippet on this page line by line.' },
  { id: 'PRACTICE_QUESTIONS', label: 'Generate practice questions', question: 'Create 3 practice questions based on these notes.' },
  { id: 'EXAM_POINTS', label: 'Important exam points', question: 'List the most important key points for exam revision from this page.' },
];

/**
 * Floating 58px circular #0E4F4A AI chatbot & sliding right-side PDF study panel
 * (Transcript tab, Current Page / Selection / Entire Document scopes, Source Page links, Notes saving).
 */
export default function PdfFloatingChatbot({
  resource,
  pageNumber,
  numPages,
  open,
  onOpenChange,
  minimised,
  onMinimisedChange,
  expanded,
  onExpandedChange,
  scopeMode,
  onScopeModeChange,
  targetLanguage,
  onTargetLanguageChange,
  consentGranted,
  onGrantConsent,
  selectedText,
  selectedImageDataUrl,
  onClearSelection,
  messages,
  loading,
  error,
  pageTranscript,
  translatedTranscript,
  currentPageText = '',
  onJumpToPage,
  onSendAction,
  onVoiceExchangeComplete,
  onClearConversation,
  onSpeakText,
  onSaveToNotes,
  onDownloadTranscript,
}) {
  const [activeTab, setActiveTab] = useState('chat'); // chat | transcript
  const [voiceMode, setVoiceMode] = useState(false);
  const [question, setQuestion] = useState('');
  const [copiedKey, setCopiedKey] = useState('');
  const [noteSavedKey, setNoteSavedKey] = useState('');
  const [langPickerId, setLangPickerId] = useState(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (!open) setVoiceMode(false);
  }, [open]);

  useEffect(() => {
    if (open && !minimised && activeTab === 'chat' && typeof messagesEndRef.current?.scrollIntoView === 'function') {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [messages, loading, open, minimised, activeTab]);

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

  // Closed by default: small 58px circular #0E4F4A button at bottom-right
  if (!open) {
    return (
      <button
        type="button"
        className="op-pdf-fab"
        title="Ask AI about this PDF"
        aria-label="Ask AI about this PDF"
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
      <div className="op-tr-minbar" role="region" aria-label="Minimised PDF AI Assistant">
        <button
          type="button"
          className="op-tr-minbar-restore"
          onClick={() => onMinimisedChange(false)}
        >
          <i className="bi bi-stars" aria-hidden="true"></i>
          <span>OpenPath AI · Page {pageNumber}{numPages ? ` of ${numPages}` : ''}</span>
        </button>
        <button
          type="button"
          className="op-tr-icon-btn"
          aria-label="Close AI assistant"
          onClick={() => onOpenChange(false)}
        >
          <i className="bi bi-x-lg" aria-hidden="true"></i>
        </button>
      </div>
    );
  }

  return (
    <aside
      className={`op-pdf-chat-panel ${expanded ? 'op-pdf-chat-expanded' : ''}`}
      data-translation-panel="true"
      role="dialog"
      aria-label="OpenPath AI PDF Study Assistant"
    >
      {/* Header */}
      <div className="op-tr-header">
        <div className="op-tr-brand">
          <div className="op-tr-avatar" aria-hidden="true">
            <i className="bi bi-stars"></i>
          </div>
          <div>
            <h2>OpenPath AI</h2>
            <p>Your PDF Study Assistant</p>
          </div>
        </div>
        <div className="op-tr-head-actions">
          <button
            type="button"
            className="op-tr-icon-btn"
            title={expanded ? 'Collapse width' : 'Expand width'}
            aria-label={expanded ? 'Collapse panel width' : 'Expand panel width'}
            onClick={() => onExpandedChange(!expanded)}
          >
            <i className={`bi ${expanded ? 'bi-arrows-angle-contract' : 'bi-arrows-angle-expand'}`} aria-hidden="true"></i>
          </button>
          <button
            type="button"
            className="op-tr-icon-btn"
            title="New chat / Clear conversation"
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

      {/* Document & Page Context Strip */}
      <div className="op-pdf-chat-docbar">
        <div className="op-pdf-chat-doctitle">
          <strong>{resource?.title}</strong>
          <span className="op-muted-xs">
            Currently reading Page {pageNumber}{numPages ? ` of ${numPages}` : ''}
            {resource?.handwritten ? ' · Handwritten Notes' : ''}
          </span>
        </div>

        <div className="op-pdf-chat-controls-row">
          <div className="op-seg-tabs" role="tablist" aria-label="Chatbot view">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'chat'}
              className={`op-seg-tab ${activeTab === 'chat' ? 'op-seg-tab-active' : ''}`}
              onClick={() => setActiveTab('chat')}
            >
              Study Chat
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'transcript'}
              className={`op-seg-tab ${activeTab === 'transcript' ? 'op-seg-tab-active' : ''}`}
              onClick={() => setActiveTab('transcript')}
            >
              Transcript
            </button>
          </div>

          <label htmlFor="op-pdf-lang" className="visually-hidden">Response language</label>
          <select
            id="op-pdf-lang"
            className="op-input op-select op-input-xs"
            style={{ width: 'auto' }}
            value={targetLanguage}
            onChange={(e) => onTargetLanguageChange(e.target.value)}
          >
            {TRANSLATION_LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}
          </select>
        </div>

        {/* Scope Selector: Page / Selection / Entire Document */}
        <div className="op-pdf-scope-row" role="group" aria-label="Question context scope">
          {[
            ['PAGE', 'Current Page'],
            ['SELECTION', 'Selected Area'],
            ['DOCUMENT', 'Entire Document'],
          ].map(([val, lbl]) => (
            <button
              key={val}
              type="button"
              className={`op-tr-quick-btn ${scopeMode === val ? 'op-filter-chip-active' : ''}`}
              onClick={() => onScopeModeChange(val)}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {/* Explicit Consent Notice Before Sending Document Snippets/Images Externally */}
      {!consentGranted && (
        <div className="op-pdf-consent-box" role="region" aria-label="Document AI privacy consent">
          <p className="op-muted-xs">
            <strong>Privacy consent:</strong> To read handwritten pages or answer document doubts, OpenPath sends only the requested page text or cropped region privately to the backend Gemini service.
          </p>
          <button type="button" className="op-btn op-btn-primary op-btn-xs" onClick={onGrantConsent}>
            Allow Private Document AI Analysis
          </button>
        </div>
      )}

      {activeTab === 'transcript' ? (
        <div className="op-tr-body">
          <div className="op-subcard">
            <div className="op-inline-between">
              <strong>Page {pageNumber} Digital / OCR Transcript</strong>
              <button
                type="button"
                className="op-btn op-btn-primary op-btn-xs"
                disabled={loading}
                onClick={() => onSendAction('OCR_TRANSCRIBE', 'Convert this entire page handwriting into digital text.', 'PAGE')}
              >
                {loading ? 'Converting...' : 'Convert Page to Text'}
              </button>
            </div>
            {pageTranscript ? (
              <>
                <div className="op-tr-text-pre" style={{ marginTop: 8 }}>{pageTranscript}</div>
                <div className="op-tr-actions">
                  <button type="button" className="op-tr-chip-btn" onClick={() => copyWithBadge('tr-orig', pageTranscript)}>
                    <i className="bi bi-clipboard" aria-hidden="true"></i>
                    {copiedKey === 'tr-orig' ? 'Copied' : 'Copy text'}
                  </button>
                  <button type="button" className="op-tr-chip-btn" onClick={() => onSpeakText(pageTranscript, 'English')}>
                    <i className="bi bi-volume-up" aria-hidden="true"></i> Read aloud
                  </button>
                  <button type="button" className="op-tr-chip-btn" onClick={() => onDownloadTranscript(pageTranscript)}>
                    <i className="bi bi-download" aria-hidden="true"></i> Download
                  </button>
                  <button type="button" className="op-tr-chip-btn" onClick={() => saveWithBadge('tr-note', `Page ${pageNumber} Transcript`, pageTranscript)}>
                    <i className="bi bi-journal-plus" aria-hidden="true"></i>
                    {noteSavedKey === 'tr-note' ? 'Saved' : 'Save to notes'}
                  </button>
                  <button
                    type="button"
                    className="op-tr-chip-btn"
                    onClick={() => onSendAction('TRANSLATE', `Translate the Page ${pageNumber} transcript into ${targetLanguage}.`, 'PAGE')}
                  >
                    Translate to {targetLanguage}
                  </button>
                </div>
              </>
            ) : (
              <p className="op-muted-xs" style={{ marginTop: 8 }}>
                No digital or OCR transcript extracted for Page {pageNumber} yet. Click <strong>Convert Page to Text</strong> to transcribe handwritten notes accurately.
              </p>
            )}
          </div>

          {translatedTranscript && (
            <div className="op-subcard">
              <div className="op-inline-between">
                <strong>Translated Transcript ({targetLanguage})</strong>
                <span className="op-badge op-badge-cream">AI-generated · Unverified</span>
              </div>
              <div className="op-tr-text-pre" style={{ marginTop: 8 }}>{translatedTranscript}</div>
              <div className="op-tr-actions">
                <button type="button" className="op-tr-chip-btn" onClick={() => copyWithBadge('tr-trans', translatedTranscript)}>
                  {copiedKey === 'tr-trans' ? 'Copied' : 'Copy'}
                </button>
                <button type="button" className="op-tr-chip-btn" onClick={() => onSpeakText(translatedTranscript, targetLanguage)}>
                  <i className="bi bi-volume-up" aria-hidden="true"></i> Read aloud
                </button>
                <button type="button" className="op-tr-chip-btn" onClick={() => saveWithBadge('tr-trans-note', `Page ${pageNumber} (${targetLanguage})`, translatedTranscript)}>
                  {noteSavedKey === 'tr-trans-note' ? 'Saved' : 'Save to notes'}
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="op-tr-body">
          {messages.length === 0 ? (
            <div className="op-tr-bubble op-tr-bubble-ai">
              <p style={{ margin: 0 }}>
                <strong>Hi! I&apos;m your AI study assistant. Ask me anything about these notes.</strong>
              </p>
              <p className="op-muted-xs" style={{ marginTop: 6 }}>
                Use quick actions below, drag a rectangular selection over handwritten notes/diagrams, or type doubts across Page {pageNumber} or the full document.
              </p>
            </div>
          ) : (
            messages.map((msg) => (
              <div key={msg.id} className={`op-tr-msg ${msg.role === 'user' ? 'op-tr-msg-user' : 'op-tr-msg-ai'}`}>
                {msg.role === 'user' ? (
                  <div className="op-tr-bubble op-tr-bubble-user">
                    <span className="op-tr-meta">Page {msg.pageNumber} · {msg.scopeMode}</span>
                    <div className="op-tr-text-pre">{msg.content}</div>
                  </div>
                ) : (
                  <div className="op-tr-bubble op-tr-bubble-ai">
                    <div className="op-tr-ai-top">
                      <span className={`op-badge ${msg.liveAi ? 'op-badge-success' : 'op-badge-warning'}`}>
                        {msg.modeLabel || 'Study Assistant'}
                      </span>
                      {msg.citedPages?.length > 0 && (
                        <div className="op-btn-row">
                          {msg.citedPages.map((p) => (
                            <button
                              key={p}
                              type="button"
                              className="op-source-page-btn"
                              onClick={() => onJumpToPage(p)}
                            >
                              Source: Page {p}
                            </button>
                          ))}
                        </div>
                      )}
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
                      <button type="button" className="op-tr-chip-btn" onClick={() => setLangPickerId(langPickerId === msg.id ? null : msg.id)}>
                        Translate
                      </button>
                      <button
                        type="button"
                        className="op-tr-chip-btn"
                        onClick={() => saveWithBadge(`save-${msg.id}`, `Page ${msg.primaryPage || pageNumber} Note`, msg.content)}
                      >
                        <i className="bi bi-journal-plus" aria-hidden="true"></i>
                        {noteSavedKey === `save-${msg.id}` ? 'Saved' : 'Save note'}
                      </button>
                    </div>

                    {langPickerId === msg.id && (
                      <div className="op-tr-retranslate-row">
                        <span className="op-muted-xs">Translate to:</span>
                        <select
                          className="op-input op-select op-input-xs"
                          value={targetLanguage}
                          onChange={(e) => {
                            const lang = e.target.value;
                            onTargetLanguageChange(lang);
                            setLangPickerId(null);
                            onSendAction('TRANSLATE', `Translate this answer accurately into ${lang}: ${msg.content}`, msg.scopeMode || 'PAGE');
                          }}
                        >
                          {TRANSLATION_LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}
                        </select>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))
          )}

          {error && (
            <div className="op-alert op-alert-danger" role="alert">{error}</div>
          )}

          {loading && (
            <div className="op-tr-msg op-tr-msg-ai" role="status" aria-live="polite">
              <div className="op-tr-bubble op-tr-bubble-ai">
                <span className="op-muted-sm">Analysing Page {pageNumber} in {targetLanguage}...</span>
              </div>
            </div>
          )}

          {voiceMode && (
            <VoiceModePanel
              activeSubjectLabel={resource?.subject || resource?.topic || resource?.title || 'PDF Study Notes'}
              contextType="PDF"
              resourceId={resource?.id || null}
              pageNumber={pageNumber}
              currentPageText={currentPageText}
              selectedText={selectedText}
              responseLanguage={targetLanguage}
              onResponseLanguageChange={onTargetLanguageChange}
              consentGranted={consentGranted}
              onGrantConsent={onGrantConsent}
              conversationHistory={(messages || []).filter((m) => m.content).slice(-8).map((m) => ({
                role: m.role === 'assistant' ? 'assistant' : 'user',
                content: m.content,
              }))}
              onExchangeComplete={onVoiceExchangeComplete}
              onCloseVoiceMode={() => setVoiceMode(false)}
            />
          )}
          <div ref={messagesEndRef} />
        </div>
      )}

      {/* Footer Quick Actions & Question Box */}
      <div className="op-tr-footer">
        <div className="op-tr-quick-row op-pdf-quick-scroll" aria-label="PDF study quick actions">
          {PDF_QUICK_ACTIONS.map((qa) => (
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

        {(selectedText || selectedImageDataUrl) && (
          <div className="op-tr-snippet-pill">
            <span>
              {selectedImageDataUrl ? 'Selected PDF region ready' : `Selected: "${selectedText.slice(0, 60)}${selectedText.length > 60 ? '...' : ''}"`}
            </span>
            <button type="button" className="op-tr-snippet-clear" aria-label="Clear selected PDF content" onClick={onClearSelection}>
              <i className="bi bi-x" aria-hidden="true"></i>
            </button>
          </div>
        )}

        <form
          className="op-tr-composer"
          onSubmit={(e) => {
            e.preventDefault();
            if (!question.trim()) return;
            const q = question.trim();
            setQuestion('');
            onSendAction('CHAT', q);
          }}
        >
          <label htmlFor="op-pdf-q" className="visually-hidden">Ask a question about these notes</label>
          <textarea
            id="op-pdf-q"
            rows={2}
            className="op-input op-tr-textarea"
            placeholder="Ask a question about these notes..."
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                if (!question.trim() || loading) return;
                const q = question.trim();
                setQuestion('');
                onSendAction('CHAT', q);
              }
            }}
          />
          <button
            type="button"
            className={`op-btn op-btn-sm op-voice-toggle-btn ${voiceMode ? 'op-btn-primary' : 'op-btn-outline'}`}
            aria-label="Toggle Voice Tutor Mode"
            aria-pressed={voiceMode}
            title={voiceMode ? 'Close Voice Mode' : 'Voice Tutor Mode (Speak question)'}
            onClick={() => {
              setActiveTab('chat');
              setVoiceMode((v) => !v);
            }}
          >
            <i className={`bi ${voiceMode ? 'bi-mic-fill' : 'bi-mic'}`} aria-hidden="true"></i>
          </button>
          <button
            type="submit"
            className="op-btn op-btn-primary op-btn-sm op-tr-send-btn"
            aria-label="Send PDF study question"
            disabled={loading || !question.trim()}
          >
            <i className="bi bi-send-fill" aria-hidden="true"></i>
          </button>
        </form>
      </div>
    </aside>
  );
}
