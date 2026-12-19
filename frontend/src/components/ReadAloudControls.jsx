import { useEffect, useMemo, useRef, useState } from 'react';
import { cleanSpeechText, languageToBcp47, splitIntoSentences } from '../utils/speechCleaner';

const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5];

/**
 * Clean, sentence-queued Web Speech API Read Aloud controls:
 * - Cleans HTML, JSON, URLs, timestamps, and metadata before speaking
 * - Avoids overlapping playback & false "canceled/interrupted" error banners
 * - Highlights the active sentence as it is spoken
 */
export default function ReadAloudControls({
  text = '',
  selectedText = '',
  title = 'Read Aloud',
  preferredLanguage = 'English',
  externalSpeakRequest = null, // { text, language, nonce }
}) {
  const supported = typeof window !== 'undefined'
    && 'speechSynthesis' in window
    && typeof SpeechSynthesisUtterance !== 'undefined';

  const [voices, setVoices] = useState([]);
  const [selectedVoiceUri, setSelectedVoiceUri] = useState('');
  const [rate, setRate] = useState(1);
  const [mode, setMode] = useState('MAIN');
  const [status, setStatus] = useState('idle'); // idle | playing | paused
  const [activeIdx, setActiveIdx] = useState(-1);
  const [notice, setNotice] = useState('');
  const [activeCustomText, setActiveCustomText] = useState('');
  const [activeLang, setActiveLang] = useState(preferredLanguage);

  const runTokenRef = useRef(0);
  const sentencesRef = useRef([]);

  useEffect(() => {
    setActiveLang(preferredLanguage);
  }, [preferredLanguage]);

  useEffect(() => {
    if (!supported) return undefined;

    function pickBestVoice(list, lang) {
      if (!list.length) return;
      const prefix = languageToBcp47(lang);
      const exact = list.find((v) => (v.lang || '').toLowerCase().startsWith(prefix));
      const fallbackEn = list.find((v) => (v.lang || '').toLowerCase().startsWith('en'));
      const chosen = exact || fallbackEn || list[0];
      if (chosen) setSelectedVoiceUri(chosen.voiceURI);
    }

    function loadVoices() {
      const list = window.speechSynthesis.getVoices() || [];
      setVoices(list);
      pickBestVoice(list, activeLang);
    }

    loadVoices();
    window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
    return () => {
      runTokenRef.current += 1;
      window.speechSynthesis.removeEventListener('voiceschanged', loadVoices);
      window.speechSynthesis.cancel();
    };
  }, [supported, activeLang]);

  const prioritizedVoices = useMemo(() => {
    const relevant = voices.filter((v) => {
      const l = (v.lang || '').toLowerCase();
      return ['en', 'te', 'hi', 'ta', 'kn', 'ml'].some((p) => l.startsWith(p));
    });
    return relevant.length > 0 ? relevant : voices.slice(0, 18);
  }, [voices]);

  const rawContent = useMemo(() => {
    if (activeCustomText) return activeCustomText;
    if (mode === 'SELECTED' && selectedText?.trim()) return selectedText.trim();
    return text || '';
  }, [activeCustomText, mode, selectedText, text]);

  const cleanedText = useMemo(() => cleanSpeechText(rawContent), [rawContent]);
  const sentences = useMemo(() => splitIntoSentences(cleanedText), [cleanedText]);

  function stopPlayback() {
    runTokenRef.current += 1;
    if (supported) {
      window.speechSynthesis.cancel();
    }
    setStatus('idle');
    setActiveIdx(-1);
    setActiveCustomText('');
  }

  function speakQueue(queue, startIdx, langToUse, customVoiceUri = null) {
    if (!supported || queue.length === 0) return;

    runTokenRef.current += 1;
    const myRun = runTokenRef.current;
    window.speechSynthesis.cancel();
    sentencesRef.current = queue;

    const prefix = languageToBcp47(langToUse);
    const desiredVoice = voices.find((v) => v.voiceURI === (customVoiceUri || selectedVoiceUri))
      || voices.find((v) => (v.lang || '').toLowerCase().startsWith(prefix))
      || voices.find((v) => (v.lang || '').toLowerCase().startsWith('en'));

    if (prefix !== 'en' && !voices.some((v) => (v.lang || '').toLowerCase().startsWith(prefix))) {
      setNotice(`No native ${langToUse} TTS voice is installed on this device; speaking with browser fallback voice.`);
    }

    function next(idx) {
      if (runTokenRef.current !== myRun) return;
      if (idx >= queue.length) {
        setStatus('idle');
        setActiveIdx(-1);
        return;
      }

      setActiveIdx(idx);
      setStatus('playing');
      const utt = new SpeechSynthesisUtterance(queue[idx]);
      utt.rate = rate;
      utt.lang = desiredVoice?.lang || (prefix === 'en' ? 'en-IN' : `${prefix}-IN`);
      if (desiredVoice) utt.voice = desiredVoice;

      utt.onend = () => {
        if (runTokenRef.current !== myRun) return;
        next(idx + 1);
      };
      utt.onerror = (evt) => {
        if (runTokenRef.current !== myRun) return;
        const errCode = evt?.error || '';
        if (errCode === 'canceled' || errCode === 'interrupted') {
          return;
        }
        setStatus('idle');
        setActiveIdx(-1);
        setNotice('Could not play audio for this segment with the current browser voice.');
      };

      window.speechSynthesis.speak(utt);
    }

    next(startIdx);
  }

  // Allow chatbot/selection triggers to speak specific explanations cleanly via the same engine
  useEffect(() => {
    if (!externalSpeakRequest?.text) return;
    setNotice('');
    const reqLang = externalSpeakRequest.language || preferredLanguage;
    setActiveLang(reqLang);
    const cleaned = cleanSpeechText(externalSpeakRequest.text);
    const q = splitIntoSentences(cleaned);
    setActiveCustomText(cleaned);
    if (q.length === 0) {
      setNotice('No readable educational text was found in this item.');
      return;
    }
    speakQueue(q, 0, reqLang);
  }, [externalSpeakRequest?.nonce]);

  function handlePlay() {
    setNotice('');
    setActiveCustomText('');
    if (!supported) {
      setNotice('Read Aloud is not supported by this browser.');
      return;
    }
    const targetRaw = mode === 'SELECTED' && selectedText?.trim() ? selectedText.trim() : text;
    const clean = cleanSpeechText(targetRaw);
    const q = splitIntoSentences(clean);
    if (q.length === 0) {
      setNotice(
        mode === 'SELECTED'
          ? 'Select a readable sentence first, or switch to Full Page Content.'
          : 'No readable educational text is available on this page yet (scanned handwritten pages need Convert to Text first).'
      );
      return;
    }
    speakQueue(q, 0, activeLang);
  }

  function handlePause() {
    if (!supported) return;
    window.speechSynthesis.pause();
    setStatus('paused');
  }

  function handleResume() {
    if (!supported) return;
    window.speechSynthesis.resume();
    setStatus('playing');
  }

  if (!supported) {
    return (
      <div className="op-tts-bar" aria-label="Read aloud status">
        <span className="op-muted-sm">
          <i className="bi bi-volume-mute" aria-hidden="true"></i> Read Aloud is unavailable in this browser.
        </span>
      </div>
    );
  }

  const activeSentence = activeIdx >= 0 && activeIdx < sentences.length ? sentences[activeIdx] : '';

  return (
    <div className="op-tts-bar" role="region" aria-label={title}>
      <div className="op-tts-head">
        <strong>
          <i className="bi bi-volume-up" aria-hidden="true"></i> {title}
        </strong>
        <div className="op-tts-controls">
          {selectedText?.trim() && (
            <select
              aria-label="Read aloud scope"
              className="op-input op-select op-input-xs"
              value={mode}
              onChange={(e) => {
                setActiveCustomText('');
                setMode(e.target.value);
              }}
            >
              <option value="MAIN">Full Page Text</option>
              <option value="SELECTED">Selected Text</option>
            </select>
          )}

          <select
            aria-label="Select read aloud voice"
            className="op-input op-select op-input-xs op-tts-select"
            value={selectedVoiceUri}
            onChange={(e) => setSelectedVoiceUri(e.target.value)}
          >
            {prioritizedVoices.length === 0 ? (
              <option value="">Default browser voice</option>
            ) : (
              prioritizedVoices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name} ({v.lang})
                </option>
              ))
            )}
          </select>

          <select
            aria-label="Reading speed"
            className="op-input op-select op-input-xs op-tts-speed"
            value={rate}
            onChange={(e) => setRate(Number(e.target.value))}
          >
            {SPEED_OPTIONS.map((s) => (
              <option key={s} value={s}>{s}x</option>
            ))}
          </select>

          {status === 'idle' && (
            <button type="button" className="op-btn op-btn-primary op-btn-xs" onClick={handlePlay}>
              <i className="bi bi-play-fill" aria-hidden="true"></i> Play
            </button>
          )}
          {status === 'playing' && (
            <button type="button" className="op-btn op-btn-outline op-btn-xs" onClick={handlePause}>
              <i className="bi bi-pause-fill" aria-hidden="true"></i> Pause
            </button>
          )}
          {status === 'paused' && (
            <button type="button" className="op-btn op-btn-primary op-btn-xs" onClick={handleResume}>
              <i className="bi bi-play-fill" aria-hidden="true"></i> Resume
            </button>
          )}
          {status !== 'idle' && (
            <button type="button" className="op-btn op-btn-ghost op-btn-xs" onClick={stopPlayback}>
              <i className="bi bi-stop-fill" aria-hidden="true"></i> Stop
            </button>
          )}
        </div>
      </div>

      {activeSentence && (
        <div className="op-tts-active-sentence" aria-live="polite">
          <span className="op-badge op-badge-teal">Speaking {activeIdx + 1}/{sentences.length}</span>{' '}
          <span>{activeSentence}</span>
        </div>
      )}

      {notice && (
        <p className="op-muted-xs" role="status">
          <i className="bi bi-info-circle" aria-hidden="true"></i> {notice}
        </p>
      )}
    </div>
  );
}
