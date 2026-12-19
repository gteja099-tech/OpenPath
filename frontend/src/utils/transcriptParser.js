/**
 * Client-side helpers to parse .vtt, .srt, and timestamped .txt transcripts
 * into uniform segments and detect embeddable video sources.
 */

export function getYouTubeVideoId(url) {
  if (!url) return null;
  try {
    const parsed = new URL(url.trim());
    const host = parsed.hostname.toLowerCase();
    if (host === 'youtu.be') {
      const id = parsed.pathname.replace(/^\/+/, '').split('/')[0];
      return id || null;
    }
    if (host.endsWith('youtube.com') || host.endsWith('youtube-nocookie.com')) {
      const v = parsed.searchParams.get('v');
      if (v) return v;
      const parts = parsed.pathname.split('/').filter(Boolean);
      if ((parts[0] === 'embed' || parts[0] === 'shorts') && parts[1]) {
        return parts[1];
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function isDirectVideoFile(url) {
  if (!url) return false;
  return /\.(mp4|webm|ogg)(\?.*)?$/i.test(url.trim());
}

export function parseTimeToSeconds(raw) {
  if (!raw) return null;
  const cleaned = raw.trim().replace(',', '.');
  const parts = cleaned.split(':').map(Number);
  if (parts.some((n) => Number.isNaN(n))) return null;
  if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  }
  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  return null;
}

export function formatSecondsLabel(seconds) {
  if (seconds == null || Number.isNaN(seconds)) return '';
  const whole = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(whole / 3600);
  const mins = Math.floor((whole % 3600) / 60);
  const secs = whole % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return hrs > 0 ? `${pad(hrs)}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}

/**
 * Parses VTT, SRT, or plain/timestamped TXT into { hasTimestamps, segments }.
 */
export function parseTranscriptSegments(content, format = 'TXT') {
  if (!content || !content.trim()) {
    return { hasTimestamps: false, segments: [] };
  }

  const normalized = content.replace(/\uFEFF/g, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
  const lines = normalized.split('\n');
  const cueRangeRegex = /^\s*((?:\d{1,2}:)?\d{2}:\d{2}[.,]\d{3})\s*-->\s*((?:\d{1,2}:)?\d{2}:\d{2}[.,]\d{3})/;
  const prefixTimestampRegex = /^\[?(\d{1,2}:\d{2}(?::\d{2})?)\]?\s*(?:[–—\-:]\s*|\s+)(.+)$/;

  // Try SRT / VTT cue blocks first
  const cueSegments = [];
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].trim();
    if (!line || line === 'WEBVTT' || /^\d+$/.test(line)) {
      continue;
    }
    const match = cueRangeRegex.exec(line);
    if (match) {
      const startSeconds = parseTimeToSeconds(match[1]);
      const endSeconds = parseTimeToSeconds(match[2]);
      const textLines = [];
      let j = i + 1;
      while (j < lines.length && lines[j].trim() !== '') {
        textLines.push(lines[j].trim());
        j += 1;
      }
      i = j;
      if (textLines.length > 0 && startSeconds != null) {
        cueSegments.push({
          index: cueSegments.length,
          startSeconds,
          endSeconds,
          timestampLabel: formatSecondsLabel(startSeconds),
          text: textLines.join(' '),
        });
      }
    }
  }

  if (cueSegments.length > 0) {
    return { hasTimestamps: true, segments: cueSegments };
  }

  // Try timestamped TXT lines like "00:30 – What is an array?"
  const txtTimed = [];
  const plainParagraphs = [];

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].trim();
    if (!line) continue;
    const m = prefixTimestampRegex.exec(line);
    if (m) {
      const startSeconds = parseTimeToSeconds(m[1]);
      if (startSeconds != null) {
        txtTimed.push({
          index: txtTimed.length,
          startSeconds,
          endSeconds: null,
          timestampLabel: formatSecondsLabel(startSeconds),
          text: m[2].trim(),
        });
        continue;
      }
    }
    plainParagraphs.push({
      index: plainParagraphs.length,
      startSeconds: null,
      endSeconds: null,
      timestampLabel: null,
      text: line,
    });
  }

  if (txtTimed.length > 0) {
    // Merge any un-timestamped plain lines if mixed cleanly, or return timed segments
    if (plainParagraphs.length > 0 && format === 'TXT') {
      const combined = [];
      for (let i = 0; i < lines.length; i += 1) {
        const line = lines[i].trim();
        if (!line) continue;
        const m = prefixTimestampRegex.exec(line);
        const startSeconds = m ? parseTimeToSeconds(m[1]) : null;
        combined.push({
          index: combined.length,
          startSeconds,
          endSeconds: null,
          timestampLabel: startSeconds != null ? formatSecondsLabel(startSeconds) : null,
          text: m ? m[2].trim() : line,
        });
      }
      return { hasTimestamps: true, segments: combined };
    }
    return { hasTimestamps: true, segments: txtTimed };
  }

  return { hasTimestamps: false, segments: plainParagraphs };
}

export function extractPlainTranscriptText(content, format = 'TXT') {
  const { segments } = parseTranscriptSegments(content, format);
  if (segments.length === 0) return content || '';
  return segments.map((s) => s.text).join('\n');
}
