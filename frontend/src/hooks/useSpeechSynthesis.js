import { useCallback, useEffect, useRef, useState } from 'react';
import { cleanSpeechText, languageToBcp47, splitIntoSentences } from '../utils/speechCleaner';

/**
 * Natural teacher-style Web Speech API synthesis hook with immediate interruption,
 * language-matched voice honesty check, and replay support.
 */
export default function useSpeechSynthesis({ onSpeakEnd = null } = {}) {
  const supported = typeof window !== 'undefined'
    && 'speechSynthesis' in window
    && typeof SpeechSynthesisUtterance !== 'undefined';

  const [voices, setVoices] = useState([]);
  const [speaking, setSpeaking] = useState(false);
  const [lastSpoken, setLastSpoken] = useState({ text: '', language: 'English' });
  const [voiceNotice, setVoiceNotice] = useState('');

  const runTokenRef = useRef(0);
  const onEndRef = useRef(onSpeakEnd);
  onEndRef.current = onSpeakEnd;

  useEffect(() => {
    if (!supported) return undefined;
    function refreshVoices() {
      setVoices(window.speechSynthesis.getVoices() || []);
    }
    refreshVoices();
    window.speechSynthesis.addEventListener('voiceschanged', refreshVoices);
    return () => {
      runTokenRef.current += 1;
      window.speechSynthesis.removeEventListener('voiceschanged', refreshVoices);
      window.speechSynthesis.cancel();
    };
  }, [supported]);

  const checkVoiceAvailable = useCallback((language) => {
    if (!supported) return false;
    const prefix = languageToBcp47(language);
    return voices.some((v) => (v.lang || '').toLowerCase().startsWith(prefix));
  }, [supported, voices]);

  const stop = useCallback(() => {
    runTokenRef.current += 1;
    if (supported) {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
  }, [supported]);

  const speak = useCallback((rawText, language = 'English') => {
    const cleaned = cleanSpeechText(rawText);
    setVoiceNotice('');
    setLastSpoken({ text: cleaned, language });

    if (!cleaned) {
      setSpeaking(false);
      onEndRef.current?.();
      return;
    }
    if (!supported) {
      setVoiceNotice('Browser speech synthesis is unavailable here; displaying text response instead.');
      setSpeaking(false);
      onEndRef.current?.();
      return;
    }

    runTokenRef.current += 1;
    const myRun = runTokenRef.current;
    window.speechSynthesis.cancel();

    const availableList = voices.length ? voices : (window.speechSynthesis.getVoices() || []);
    const prefix = languageToBcp47(language);
    const matchedVoice = availableList.find((v) => (v.lang || '').toLowerCase().startsWith(prefix))
      || availableList.find((v) => (v.lang || '').toLowerCase().startsWith('en'));

    if (prefix !== 'en' && !availableList.some((v) => (v.lang || '').toLowerCase().startsWith(prefix))) {
      setVoiceNotice(`No native ${language} voice is installed on this device; reading with browser fallback voice.`);
    }

    const sentences = splitIntoSentences(cleaned);
    if (sentences.length === 0) {
      setSpeaking(false);
      onEndRef.current?.();
      return;
    }

    function next(idx) {
      if (runTokenRef.current !== myRun) return;
      if (idx >= sentences.length) {
        setSpeaking(false);
        onEndRef.current?.();
        return;
      }

      setSpeaking(true);
      const utt = new SpeechSynthesisUtterance(sentences[idx]);
      utt.rate = 1;
      utt.lang = matchedVoice?.lang || (prefix === 'en' ? 'en-IN' : `${prefix}-IN`);
      if (matchedVoice) utt.voice = matchedVoice;

      utt.onend = () => {
        if (runTokenRef.current !== myRun) return;
        next(idx + 1);
      };
      utt.onerror = (evt) => {
        if (runTokenRef.current !== myRun) return;
        const code = evt?.error || '';
        if (code === 'canceled' || code === 'interrupted') {
          return;
        }
        setSpeaking(false);
        setVoiceNotice(`Could not play ${language} speech audio on this device; text answer remains visible.`);
        onEndRef.current?.();
      };
      window.speechSynthesis.speak(utt);
    }

    next(0);
  }, [supported, voices]);

  const replay = useCallback(() => {
    if (lastSpoken.text) {
      speak(lastSpoken.text, lastSpoken.language);
    }
  }, [lastSpoken, speak]);

  return {
    supported,
    speaking,
    voiceNotice,
    lastSpoken,
    checkVoiceAvailable,
    speak,
    stop,
    replay,
  };
}
