/**
 * Sanitizes educational text before browser SpeechSynthesis so Read Aloud
 * speaks only clean study content and never reads HTML, JSON, timestamps, URLs, or UI metadata.
 */

export function cleanSpeechText(raw) {
  if (!raw || typeof raw !== 'string') return '';

  let text = raw.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  // If raw accidentally starts as a JSON object/array, skip structural reading cleanly
  const trimmed = text.trim();
  if ((trimmed.startsWith('{') && trimmed.endsWith('}')) || (trimmed.startsWith('[') && trimmed.endsWith(']'))) {
    try {
      const parsed = JSON.parse(trimmed);
      text = parsed.answer || parsed.transcriptText || parsed.translatedOrExplainedText || '';
    } catch {
      // Continue text cleanup
    }
  }

  // Remove HTML tags
  text = text.replace(/<[^>]+>/g, ' ');

  // Remove WEBVTT headers, cue numbers, and SRT/VTT cue timestamp lines
  text = text
    .split('\n')
    .filter((line) => {
      const l = line.trim();
      if (!l || l === 'WEBVTT' || /^\d+$/.test(l)) return false;
      if (/^(?:\d{1,2}:)?\d{2}:\d{2}[.,]\d{3}\s*-->\s*(?:\d{1,2}:)?\d{2}:\d{2}[.,]\d{3}/.test(l)) return false;
      // Drop explicit metadata prefixes if present accidentally
      if (/^(Resource\s*ID|Topic|Difficulty|License|Content\s*License|Accessibility\s*Checklist|File\s*Name)\s*:/i.test(l)) return false;
      return true;
    })
    .map((line) => line.trim().replace(/^\[?(?:\d{1,2}:)?\d{2}:\d{2}\]?\s*(?:[–—\-:]\s*|\s+)?/, ''))
    .join('\n');

  // Strip raw URLs and markdown punctuation while preserving readable words and numbers
  text = text
    .replace(/https?:\/\/\S+/gi, ' link ')
    .replace(/```[a-zA-Z]*\n?/g, '\n')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s*[-*•]\s+/gm, '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{2,}/g, '. ')
    .replace(/\n/g, ' ')
    .replace(/\s+([.,!?;:])/g, '$1')
    .trim();

  return text;
}

export function splitIntoSentences(cleanText) {
  if (!cleanText) return [];
  const rawParts = cleanText
    .split(/(?<=[.!?।॥])\s+|\s*\n+\s*/)
    .map((s) => s.trim())
    .filter(Boolean);

  // Merge tiny fragments and split overly long run-on chunks cleanly for Chrome speechSynthesis stability
  const chunks = [];
  for (const part of rawParts) {
    if (part.length <= 220) {
      chunks.push(part);
    } else {
      const words = part.split(/\s+/);
      let cur = '';
      for (const w of words) {
        if ((cur + ' ' + w).trim().length > 200) {
          if (cur.trim()) chunks.push(cur.trim());
          cur = w;
        } else {
          cur = cur ? `${cur} ${w}` : w;
        }
      }
      if (cur.trim()) chunks.push(cur.trim());
    }
  }
  return chunks;
}

export function languageToBcp47(lang) {
  const lower = (lang || 'English').trim().toLowerCase();
  if (lower.startsWith('te')) return 'te';
  if (lower.startsWith('hi')) return 'hi';
  if (lower.startsWith('ta')) return 'ta';
  if (lower.startsWith('kn')) return 'kn';
  if (lower.startsWith('ml')) return 'ml';
  if (lower.startsWith('mr')) return 'mr';
  if (lower.startsWith('bn')) return 'bn';
  return 'en';
}
