import { useCallback, useEffect, useRef, useState } from 'react';

const SPEECH_LANG_CODES = {
  English: 'en-IN',
  Telugu: 'te-IN',
  Hindi: 'hi-IN',
  Tamil: 'ta-IN',
  Kannada: 'kn-IN',
  Malayalam: 'ml-IN',
};

/**
 * Safe Web Speech API recognition hook with explicit microphone permission check,
 * echo/loop prevention (blocked while muted or TTS speaking), and duplicate-send guard.
 */
export default function useSpeechRecognition({
  spokenLanguage = 'English',
  muted = false,
  blockedBySpeaking = false,
  onFinalTranscript = null,
} = {}) {
  const SpeechRec = typeof window !== 'undefined'
    ? (window.SpeechRecognition || window.webkitSpeechRecognition || null)
    : null;
  const supported = Boolean(SpeechRec);

  const [listening, setListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [micPermission, setMicPermission] = useState(supported ? 'unknown' : 'unsupported'); // unknown | granted | denied | unsupported
  const [error, setError] = useState('');

  const recRef = useRef(null);
  const finalBufferRef = useRef('');
  const deliveredRef = useRef(false);
  const onFinalRef = useRef(onFinalTranscript);
  onFinalRef.current = onFinalTranscript;

  const stopListening = useCallback(() => {
    try {
      recRef.current?.stop?.();
    } catch {
      // Ignore already stopped recognizer
    }
    setListening(false);
  }, []);

  const abortListening = useCallback(() => {
    try {
      recRef.current?.abort?.();
    } catch {
      // Ignore abort errors
    }
    recRef.current = null;
    finalBufferRef.current = '';
    setInterimTranscript('');
    setListening(false);
  }, []);

  useEffect(() => {
    if (muted || blockedBySpeaking) {
      abortListening();
    }
  }, [muted, blockedBySpeaking, abortListening]);

  useEffect(() => () => {
    abortListening();
  }, [abortListening]);

  const startListening = useCallback(async () => {
    setError('');
    if (!SpeechRec) {
      setMicPermission('unsupported');
      setError('Voice input is not supported in this browser. Type your question below instead.');
      return false;
    }
    if (muted) {
      setError('Microphone is muted. Unmute to speak.');
      return false;
    }
    if (blockedBySpeaking) {
      return false;
    }

    // Explicitly check microphone permission only inside Voice Mode and release stream right away
    if (navigator?.mediaDevices?.getUserMedia && micPermission !== 'granted') {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((track) => track.stop());
        setMicPermission('granted');
      } catch (permErr) {
        const denied = permErr?.name === 'NotAllowedError' || permErr?.name === 'PermissionDeniedError';
        setMicPermission(denied ? 'denied' : 'unsupported');
        setError(
          denied
            ? 'Microphone permission was denied. Enable mic access in browser settings or type below.'
            : 'Could not access microphone on this device. You can type your question below.'
        );
        return false;
      }
    }

    abortListening();

    try {
      const recognition = new SpeechRec();
      recognition.lang = SPEECH_LANG_CODES[spokenLanguage] || 'en-IN';
      recognition.interimResults = true;
      recognition.continuous = false;
      recognition.maxAlternatives = 1;

      finalBufferRef.current = '';
      deliveredRef.current = false;

      recognition.onstart = () => {
        setListening(true);
        setInterimTranscript('');
        setError('');
      };

      recognition.onresult = (event) => {
        let interim = '';
        let collectedFinal = finalBufferRef.current;
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const piece = event.results[i]?.[0]?.transcript || '';
          if (event.results[i].isFinal) {
            collectedFinal = `${collectedFinal} ${piece}`.trim();
          } else {
            interim += `${piece} `;
          }
        }
        finalBufferRef.current = collectedFinal;
        setInterimTranscript(`${collectedFinal} ${interim}`.trim());
      };

      recognition.onerror = (event) => {
        const code = event?.error || '';
        setListening(false);
        if (code === 'aborted') {
          return;
        }
        if (code === 'not-allowed' || code === 'service-not-allowed') {
          setMicPermission('denied');
          setError('Microphone permission is blocked. Allow access or type below.');
        } else if (code === 'no-speech') {
          setError('No speech detected. Tap the mic and speak clearly.');
        } else if (code === 'network') {
          setError('Speech recognition network error. Check connectivity or type your question.');
        } else {
          setError('Speech recognition could not capture audio. Please try again or type below.');
        }
      };

      recognition.onend = () => {
        setListening(false);
        const text = finalBufferRef.current.trim();
        finalBufferRef.current = '';
        if (text && !deliveredRef.current) {
          deliveredRef.current = true;
          setInterimTranscript('');
          onFinalRef.current?.(text);
        }
      };

      recRef.current = recognition;
      recognition.start();
      return true;
    } catch {
      setListening(false);
      setError('Could not start voice recognition. Type your question below.');
      return false;
    }
  }, [SpeechRec, spokenLanguage, muted, blockedBySpeaking, micPermission, abortListening]);

  return {
    supported,
    listening,
    interimTranscript,
    micPermission,
    error,
    setError,
    startListening,
    stopListening,
    abortListening,
  };
}
