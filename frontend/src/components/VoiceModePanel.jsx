import { useCallback, useEffect, useRef, useState } from 'react';
import { askVoiceTutor } from '../api/aiApi';
import { TRANSLATION_LANGUAGES } from '../context/TranslationAssistantContext';
import useSpeechRecognition from '../hooks/useSpeechRecognition';
import useSpeechSynthesis from '../hooks/useSpeechSynthesis';
import { getApiErrorMessage } from '../utils/apiError';

const STATE_LABELS = {
  idle: 'Ready',
  listening: 'Listening...',
  processing: 'Thinking...',
  speaking: 'Speaking...',
  paused: 'Muted / Paused',
  error: 'Needs attention',
};

/**
 * Reusable Subject-Restricted Conversational AI Voice Tutor panel embedded cleanly
 * inside existing OpenPath chatbots (PDF, Video Classroom, Translation Assistant).
 * Manages Idle / Listening / Processing / Speaking / Paused / Error conversation states,
 * feedback-loop suppression, Video auto-pause, and typed fallback if mic is unavailable.
 */
export default function VoiceModePanel({
  activeSubjectLabel = 'OpenPath Studies',
  contextType = 'GENERAL', // PDF | VIDEO | TRANSLATION | GENERAL
  resourceId = null,
  learningPathId = null,
  pageNumber = null,
  currentTimeSeconds = null,
  currentPageText = '',
  selectedText = '',
  responseLanguage = 'English',
  onResponseLanguageChange = null,
  consentGranted = true,
  onGrantConsent = null,
  conversationHistory = [],
  onExchangeComplete = null, // ({ question, response })
  onPauseVideo = null,
  onResumeVideo = null,
  onCloseVoiceMode = null,
}) {
  const [spokenLanguage, setSpokenLanguage] = useState(responseLanguage || 'English');
  const [muted, setMuted] = useState(false);
  const [continuousMode, setContinuousMode] = useState(false);
  const [conciseMode, setConciseMode] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [panelError, setPanelError] = useState('');
  const [typedDraft, setTypedDraft] = useState('');
  const [verifiedSubject, setVerifiedSubject] = useState(activeSubjectLabel);
  const [videoPausedByVoice, setVideoPausedByVoice] = useState(false);

  const continuousRef = useRef(continuousMode);
  continuousRef.current = continuousMode;
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const activeVoiceOpenRef = useRef(true);

  useEffect(() => {
    setVerifiedSubject(activeSubjectLabel);
  }, [activeSubjectLabel]);

  const startAfterSpeakRef = useRef(null);

  const tts = useSpeechSynthesis({
    onSpeakEnd: () => {
      if (activeVoiceOpenRef.current && continuousRef.current && !mutedRef.current) {
        setTimeout(() => {
          startAfterSpeakRef.current?.();
        }, 250);
      }
    },
  });

  const handleUserQuestion = useCallback(async (rawQuestion) => {
    const q = (rawQuestion || '').trim();
    if (!q || processing) return;

    if (!consentGranted) {
      onGrantConsent?.();
    }

    tts.stop();
    setProcessing(true);
    setPanelError('');

    try {
      const payload = {
        resourceId,
        learningPathId,
        subjectHint: activeSubjectLabel,
        question: q,
        spokenLanguage,
        responseLanguage,
        contextType,
        pageNumber,
        currentTimeSeconds,
        currentPageText: currentPageText ? currentPageText.slice(0, 5800) : '',
        selectedText: selectedText ? selectedText.slice(0, 3800) : '',
        conciseMode,
        consentGranted: true,
        history: (conversationHistory || []).slice(-8),
      };

      const data = await askVoiceTutor(payload);
      if (data.activeSubject) {
        setVerifiedSubject(data.activeSubject);
      }

      onExchangeComplete?.({
        question: q,
        response: data,
      });

      const spokenText = data.spokenAnswer || data.visualAnswer || '';
      if (spokenText) {
        tts.speak(spokenText, data.responseLanguage || responseLanguage);
      }
    } catch (err) {
      setPanelError(getApiErrorMessage(err, 'Voice Tutor could not respond right now. Please retry or use text chat.'));
    } finally {
      setProcessing(false);
    }
  }, [
    processing,
    consentGranted,
    onGrantConsent,
    tts,
    resourceId,
    learningPathId,
    activeSubjectLabel,
    spokenLanguage,
    responseLanguage,
    contextType,
    pageNumber,
    currentTimeSeconds,
    currentPageText,
    selectedText,
    conciseMode,
    conversationHistory,
    onExchangeComplete,
  ]);

  const stt = useSpeechRecognition({
    spokenLanguage,
    muted,
    blockedBySpeaking: tts.speaking || processing,
    onFinalTranscript: handleUserQuestion,
  });

  startAfterSpeakRef.current = stt.startListening;

  useEffect(() => {
    activeVoiceOpenRef.current = true;
    return () => {
      activeVoiceOpenRef.current = false;
      stt.abortListening();
      tts.stop();
    };
  }, []);

  async function handleMicButtonClick() {
    if (tts.speaking) {
      tts.stop();
    }
    if (stt.listening) {
      stt.stopListening();
      return;
    }
    if (contextType === 'VIDEO' && onPauseVideo) {
      const paused = onPauseVideo();
      if (paused) setVideoPausedByVoice(true);
    }
    await stt.startListening();
  }

  function handleEndVoiceMode() {
    activeVoiceOpenRef.current = false;
    stt.abortListening();
    tts.stop();
    onCloseVoiceMode?.();
  }

  const currentVoiceState = (panelError || stt.error)
    ? 'error'
    : stt.listening
      ? 'listening'
      : processing
        ? 'processing'
        : tts.speaking
          ? 'speaking'
          : muted
            ? 'paused'
            : 'idle';

  const nativeVoiceAvailable = tts.checkVoiceAvailable(responseLanguage);

  return (
    <section className="op-voice-panel" aria-label="Subject-Restricted Voice Tutor Mode">
      <div className="op-voice-top">
        <div className="op-voice-subject-row">
          <span className="op-badge op-badge-teal">
            <i className="bi bi-mortarboard-fill" aria-hidden="true"></i>
            Subject: {verifiedSubject}
          </span>
          <span className={`op-voice-status op-voice-status-${currentVoiceState}`} role="status" aria-live="polite">
            <span className="op-voice-dot" aria-hidden="true"></span>
            {STATE_LABELS[currentVoiceState]}
          </span>
        </div>

        <button
          type="button"
          className="op-btn op-btn-ghost op-btn-xs"
          onClick={handleEndVoiceMode}
        >
          End voice &amp; return to text
        </button>
      </div>

      {/* Separate Input Speech Language vs AI Response Language */}
      <div className="op-voice-lang-grid">
        <div className="op-voice-lang-field">
          <label htmlFor="op-voice-in-lang">Speak in</label>
          <select
            id="op-voice-in-lang"
            className="op-input op-select op-input-xs"
            value={spokenLanguage}
            onChange={(e) => setSpokenLanguage(e.target.value)}
            disabled={stt.listening || processing}
          >
            {TRANSLATION_LANGUAGES.map((lang) => (
              <option key={lang} value={lang}>{lang}</option>
            ))}
          </select>
        </div>

        <div className="op-voice-lang-field">
          <label htmlFor="op-voice-out-lang">AI responds in</label>
          <select
            id="op-voice-out-lang"
            className="op-input op-select op-input-xs"
            value={responseLanguage}
            onChange={(e) => onResponseLanguageChange?.(e.target.value)}
            disabled={processing}
          >
            {TRANSLATION_LANGUAGES.map((lang) => (
              <option key={lang} value={lang}>{lang}</option>
            ))}
          </select>
        </div>
      </div>

      {!nativeVoiceAvailable && tts.supported && (
        <p className="op-muted-xs op-voice-notice">
          No native {responseLanguage} voice is installed on this browser/OS; {responseLanguage} answers will still display in text with available fallback speech.
        </p>
      )}
      {tts.voiceNotice && <p className="op-muted-xs op-voice-notice">{tts.voiceNotice}</p>}

      {/* Circular Animated Mic + Subtle Audio Waveform */}
      <div className="op-voice-stage">
        <button
          type="button"
          className={`op-voice-mic-circle ${stt.listening ? 'op-voice-mic-active' : ''} ${tts.speaking ? 'op-voice-mic-interrupt' : ''}`}
          aria-label={stt.listening ? 'Finish speaking' : tts.speaking ? 'Interrupt and ask follow-up' : 'Tap to speak to Voice Tutor'}
          disabled={muted || processing}
          onClick={handleMicButtonClick}
        >
          <i className={`bi ${stt.listening ? 'bi-mic-fill' : tts.speaking ? 'bi-mic-mute' : 'bi-mic-fill'}`} aria-hidden="true"></i>
        </button>

        <div className={`op-voice-waveform ${(stt.listening || tts.speaking) ? 'op-waveform-live' : ''}`} aria-hidden="true">
          <span /><span /><span /><span /><span />
        </div>

        <p className="op-voice-prompt-hint">
          {stt.listening
            ? 'Speak naturally; pause or tap mic to send'
            : tts.speaking
              ? 'Tap mic anytime to interrupt & ask follow-up'
              : processing
                ? 'Preparing spoken teacher explanation...'
                : 'Tap microphone to speak (Push-to-talk)'}
        </p>
      </div>

      {stt.interimTranscript && (
        <div className="op-voice-transcript-box" aria-live="polite">
          <strong>Live speech:</strong> {stt.interimTranscript}
        </div>
      )}

      {(panelError || stt.error) && (
        <div className="op-alert op-alert-danger op-voice-error" role="alert">
          {panelError || stt.error}
        </div>
      )}

      {/* Playback & Mic Controls */}
      <div className="op-voice-controls-row">
        <button
          type="button"
          className="op-btn op-btn-outline op-btn-xs"
          onClick={() => {
            if (!muted) stt.abortListening();
            setMuted((m) => !m);
          }}
        >
          <i className={`bi ${muted ? 'bi-mic-mute-fill' : 'bi-mic'}`} aria-hidden="true"></i>
          {muted ? 'Unmute Mic' : 'Mute Mic'}
        </button>

        <button
          type="button"
          className="op-btn op-btn-outline op-btn-xs"
          disabled={!tts.speaking}
          onClick={() => tts.stop()}
        >
          <i className="bi bi-stop-circle" aria-hidden="true"></i>
          Stop Speaking
        </button>

        <button
          type="button"
          className="op-btn op-btn-outline op-btn-xs"
          disabled={!tts.lastSpoken.text || processing}
          onClick={() => tts.replay()}
        >
          <i className="bi bi-arrow-repeat" aria-hidden="true"></i>
          Replay Answer
        </button>

        {contextType === 'VIDEO' && videoPausedByVoice && onResumeVideo && (
          <button
            type="button"
            className="op-btn op-btn-primary op-btn-xs"
            onClick={() => {
              onResumeVideo();
              setVideoPausedByVoice(false);
            }}
          >
            <i className="bi bi-play-fill" aria-hidden="true"></i>
            Resume Video
          </button>
        )}
      </div>

      {/* Mode Toggles */}
      <div className="op-voice-options-row">
        <label className="op-voice-check">
          <input
            type="checkbox"
            checked={continuousMode}
            onChange={(e) => setContinuousMode(e.target.checked)}
          />
          <span>Continuous conversation</span>
        </label>
        <label className="op-voice-check">
          <input
            type="checkbox"
            checked={conciseMode}
            onChange={(e) => setConciseMode(e.target.checked)}
          />
          <span>Concise spoken answers</span>
        </label>
      </div>

      {/* Reliable Text Fallback Inside Voice Mode (also works if mic denied/unsupported) */}
      <form
        className="op-voice-fallback-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!typedDraft.trim() || processing) return;
          const q = typedDraft.trim();
          setTypedDraft('');
          handleUserQuestion(q);
        }}
      >
        <label htmlFor="op-voice-fallback-input" className="visually-hidden">
          Ask Voice Tutor by typing if microphone is unavailable
        </label>
        <input
          id="op-voice-fallback-input"
          type="text"
          className="op-input op-input-xs"
          placeholder={`Ask ${verifiedSubject} question or follow-up...`}
          value={typedDraft}
          onChange={(e) => setTypedDraft(e.target.value)}
        />
        <button
          type="submit"
          className="op-btn op-btn-primary op-btn-xs"
          disabled={!typedDraft.trim() || processing}
        >
          Ask
        </button>
      </form>

      <p className="op-muted-xs op-voice-privacy">
        <i className="bi bi-shield-check" aria-hidden="true"></i> Mic activates only in Voice Mode; audio is never stored permanently.
      </p>
    </section>
  );
}
