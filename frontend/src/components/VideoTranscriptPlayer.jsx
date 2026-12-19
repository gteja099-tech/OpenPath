import { useEffect, useMemo, useRef, useState } from 'react';
import { downloadCaptionText, downloadTranscriptBlob } from '../api/resourceApi';
import { useAccessibility } from '../context/AccessibilityContext';
import { getApiErrorMessage } from '../utils/apiError';
import {
  extractPlainTranscriptText,
  formatSecondsLabel,
  getYouTubeVideoId,
  isDirectVideoFile,
  parseTranscriptSegments,
} from '../utils/transcriptParser';
import ReadAloudControls from './ReadAloudControls';

let ytApiPromise = null;
function loadYouTubeIframeApi() {
  if (typeof window === 'undefined') return Promise.resolve(null);
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise((resolve) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof prev === 'function') prev();
      resolve(window.YT);
    };
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.async = true;
    script.onerror = () => resolve(null);
    document.head.appendChild(script);
    setTimeout(() => resolve(window.YT || null), 5000);
  });
  return ytApiPromise;
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function HighlightedSegmentText({ text, query, isCurrentMatch }) {
  if (!query.trim()) return text;
  const regex = new RegExp(`(${escapeRegExp(query.trim())})`, 'gi');
  const parts = text.split(regex);
  return (
    <>
      {parts.map((part, i) =>
        part.toLowerCase() === query.trim().toLowerCase() ? (
          <mark key={i} className={isCurrentMatch ? 'op-mark-current' : 'op-mark-match'}>
            {part}
          </mark>
        ) : (
          part
        )
      )}
    </>
  );
}

/**
 * Integrated Video Player + Interactive Transcript & Caption Reader.
 * - Desktop: Video left, Transcript right
 * - Mobile: Video top, Expandable Transcript below
 */
export default function VideoTranscriptPlayer({
  resource,
  transcripts = [],
  captions = [],
  reviewerMode = false,
}) {
  const { announce } = useAccessibility();

  const youtubeId = getYouTubeVideoId(resource?.resourceUrl);
  const directVideo = isDirectVideoFile(resource?.resourceUrl);

  const videoRef = useRef(null);
  const ytContainerRef = useRef(null);
  const ytPlayerRef = useRef(null);
  const segmentRefs = useRef({});

  const [transcriptVisible, setTranscriptVisible] = useState(true);
  const [lowBandwidthTextOnly, setLowBandwidthTextOnly] = useState(false);
  const [selectedLang, setSelectedLang] = useState(() => transcripts[0]?.language || '');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeMatchIdx, setActiveMatchIdx] = useState(0);
  const [transcriptFontPx, setTranscriptFontPx] = useState(15);
  const [autoScroll, setAutoScroll] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [captionsEnabled, setCaptionsEnabled] = useState(captions.length > 0);
  const [selectedCaptionId, setSelectedCaptionId] = useState(() => captions[0]?.id || '');
  const [captionTrackUrl, setCaptionTrackUrl] = useState('');
  const [captionSegments, setCaptionSegments] = useState([]);
  const [copyStatus, setCopyStatus] = useState('');
  const [playerError, setPlayerError] = useState('');
  const [selectedText, setSelectedText] = useState('');

  useEffect(() => {
    if (transcripts.length > 0 && !transcripts.some((t) => t.language === selectedLang)) {
      setSelectedLang(transcripts[0].language);
    }
  }, [transcripts, selectedLang]);

  useEffect(() => {
    if (captions.length > 0 && !captions.some((c) => String(c.id) === String(selectedCaptionId))) {
      setSelectedCaptionId(captions[0].id);
      setCaptionsEnabled(true);
    }
  }, [captions, selectedCaptionId]);

  const activeTranscript = useMemo(() => {
    if (transcripts.length === 0) return null;
    return transcripts.find((t) => t.language === selectedLang) || transcripts[0];
  }, [transcripts, selectedLang]);

  const parsedTranscript = useMemo(() => {
    if (!activeTranscript?.content) {
      return { hasTimestamps: false, segments: [] };
    }
    return parseTranscriptSegments(activeTranscript.content, activeTranscript.fileFormat);
  }, [activeTranscript]);

  // Load VTT caption track securely via authorized endpoint
  useEffect(() => {
    let revokedUrl = null;
    let cancelled = false;

    async function loadCaptionTrack() {
      setCaptionTrackUrl('');
      setCaptionSegments([]);
      if (!captionsEnabled || !selectedCaptionId || !resource?.id) return;

      const selectedCap = captions.find((c) => String(c.id) === String(selectedCaptionId));
      if (!selectedCap || selectedCap.sourceType === 'EXTERNAL_AVAILABLE') {
        return;
      }

      try {
        const vttText = await downloadCaptionText(resource.id, selectedCap.id, true);
        if (cancelled) return;
        const parsed = parseTranscriptSegments(vttText, 'VTT');
        setCaptionSegments(parsed.segments);
        const blob = new Blob([vttText], { type: 'text/vtt;charset=utf-8' });
        revokedUrl = URL.createObjectURL(blob);
        setCaptionTrackUrl(revokedUrl);
      } catch {
        // Fallback to local content if already present on detail response
        if (selectedCap.content) {
          const parsed = parseTranscriptSegments(selectedCap.content, selectedCap.fileFormat);
          setCaptionSegments(parsed.segments);
        }
      }
    }

    loadCaptionTrack();
    return () => {
      cancelled = true;
      if (revokedUrl) URL.revokeObjectURL(revokedUrl);
    };
  }, [captionsEnabled, selectedCaptionId, captions, resource?.id]);

  // Initialize YouTube IFrame API player when embeddable YouTube video is used
  useEffect(() => {
    if (!youtubeId || lowBandwidthTextOnly) {
      return undefined;
    }

    let cancelled = false;
    let pollTimer = null;

    async function initYt() {
      const YT = await loadYouTubeIframeApi();
      if (cancelled || !YT?.Player || !ytContainerRef.current) {
        return;
      }

      try {
        ytPlayerRef.current = new YT.Player(ytContainerRef.current, {
          videoId: youtubeId,
          playerVars: {
            rel: 0,
            modestbranding: 1,
            cc_load_policy: captionsEnabled ? 1 : 0,
            autoplay: 0,
          },
          events: {
            onError: () => {
              if (!cancelled) {
                setPlayerError('Embedded playback is restricted by the video provider. Open the original video link below.');
              }
            },
          },
        });

        pollTimer = setInterval(() => {
          const p = ytPlayerRef.current;
          if (p && typeof p.getCurrentTime === 'function') {
            const t = p.getCurrentTime();
            if (typeof t === 'number' && !Number.isNaN(t)) {
              setCurrentTime(t);
            }
          }
        }, 500);
      } catch {
        if (!cancelled) {
          setPlayerError('Could not initialize embedded player.');
        }
      }
    }

    initYt();
    return () => {
      cancelled = true;
      if (pollTimer) clearInterval(pollTimer);
      if (ytPlayerRef.current && typeof ytPlayerRef.current.destroy === 'function') {
        try {
          ytPlayerRef.current.destroy();
        } catch {
          // Ignore teardown error
        }
        ytPlayerRef.current = null;
      }
    };
  }, [youtubeId, lowBandwidthTextOnly, captionsEnabled]);

  // Compute search matches across segments
  const matchingSegmentIndices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const indices = [];
    parsedTranscript.segments.forEach((seg, idx) => {
      if (seg.text.toLowerCase().includes(q)) {
        indices.push(idx);
      }
    });
    return indices;
  }, [searchQuery, parsedTranscript]);

  useEffect(() => {
    setActiveMatchIdx(0);
  }, [searchQuery, selectedLang]);

  const currentSearchSegmentIndex = matchingSegmentIndices.length > 0
    ? matchingSegmentIndices[activeMatchIdx % matchingSegmentIndices.length]
    : -1;

  // Determine currently playing transcript segment index
  const activePlayingSegmentIndex = useMemo(() => {
    if (!parsedTranscript.hasTimestamps) return -1;
    let current = -1;
    for (let i = 0; i < parsedTranscript.segments.length; i += 1) {
      const seg = parsedTranscript.segments[i];
      if (seg.startSeconds != null && seg.startSeconds <= currentTime + 0.3) {
        current = i;
      }
    }
    return current;
  }, [parsedTranscript, currentTime]);

  useEffect(() => {
    if (!autoScroll || activePlayingSegmentIndex < 0) return;
    const el = segmentRefs.current[activePlayingSegmentIndex];
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [activePlayingSegmentIndex, autoScroll]);

  function handleSeek(seconds) {
    if (seconds == null) return;
    setCurrentTime(seconds);
    if (directVideo && videoRef.current) {
      videoRef.current.currentTime = seconds;
      if (videoRef.current.paused) {
        videoRef.current.play().catch(() => {});
      }
      announce(`Jumped video to ${formatSecondsLabel(seconds)}`);
      return;
    }
    if (youtubeId && ytPlayerRef.current && typeof ytPlayerRef.current.seekTo === 'function') {
      ytPlayerRef.current.seekTo(seconds, true);
      announce(`Jumped video to ${formatSecondsLabel(seconds)}`);
    }
  }

  function handleJumpMatch(delta) {
    if (matchingSegmentIndices.length === 0) return;
    const nextIdx = (activeMatchIdx + delta + matchingSegmentIndices.length) % matchingSegmentIndices.length;
    setActiveMatchIdx(nextIdx);
    const targetSegIdx = matchingSegmentIndices[nextIdx];
    const el = segmentRefs.current[targetSegIdx];
    if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }

  async function handleCopyTranscript() {
    if (!activeTranscript?.content) return;
    try {
      await navigator.clipboard.writeText(activeTranscript.content);
      setCopyStatus('Transcript copied to clipboard.');
      announce('Transcript copied to clipboard.');
      setTimeout(() => setCopyStatus(''), 2500);
    } catch {
      setCopyStatus('Copy blocked by browser; select the text and copy manually.');
    }
  }

  async function handleDownloadTranscript() {
    if (!activeTranscript || !resource?.id) return;
    try {
      const blob = await downloadTranscriptBlob(resource.id, activeTranscript.id);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      const ext = activeTranscript.fileFormat?.toLowerCase() === 'plain' ? 'txt' : (activeTranscript.fileFormat?.toLowerCase() || 'txt');
      link.href = url;
      link.setAttribute('download', `transcript-${activeTranscript.language.toLowerCase()}.${ext}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setCopyStatus(getApiErrorMessage(err, 'Could not download transcript.'));
    }
  }

  const activeCaptionCueText = useMemo(() => {
    if (!captionsEnabled || captionSegments.length === 0) return '';
    const cue = captionSegments.find(
      (c) => c.startSeconds != null
        && c.startSeconds <= currentTime + 0.2
        && (c.endSeconds == null || currentTime <= c.endSeconds)
    );
    return cue?.text || '';
  }, [captionsEnabled, captionSegments, currentTime]);

  const plainReadAloudText = useMemo(() => {
    if (activeTranscript?.content) {
      return extractPlainTranscriptText(activeTranscript.content, activeTranscript.fileFormat);
    }
    return `${resource?.title || ''}. ${resource?.description || ''}`;
  }, [activeTranscript, resource]);

  const canSeekVideo = !lowBandwidthTextOnly && (Boolean(youtubeId) || directVideo);

  return (
    <section className="op-video-workspace" aria-label="Video player and interactive transcript">
      {/* Left / Top: Video Player & Captions Controls */}
      <div className="op-video-col">
        <div className="op-video-topbar">
          <label className="op-check-label">
            <input
              type="checkbox"
              checked={lowBandwidthTextOnly}
              onChange={(e) => setLowBandwidthTextOnly(e.target.checked)}
            />
            <span>Low-bandwidth transcript-only mode (save mobile data)</span>
          </label>

          <button
            type="button"
            className="op-btn op-btn-outline op-btn-xs"
            onClick={() => setTranscriptVisible((v) => !v)}
            aria-expanded={transcriptVisible}
          >
            {transcriptVisible ? 'Hide transcript' : 'Show transcript'}
          </button>
        </div>

        {lowBandwidthTextOnly ? (
          <div className="op-card op-video-lowbw-box">
            <h3>Low-Bandwidth Mode Active</h3>
            <p className="op-muted-sm">
              Video stream paused to conserve data. Read, search, or listen to the transcript on the right, or open the original link when on Wi-Fi.
            </p>
            <a
              href={resource?.resourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="op-btn op-btn-primary op-btn-sm"
            >
              Open Original Video <i className="bi bi-box-arrow-up-right" aria-hidden="true"></i>
            </a>
          </div>
        ) : directVideo ? (
          <div className="op-video-frame-wrap">
            <video
              ref={videoRef}
              controls
              preload="metadata"
              className="op-html5-video"
              src={resource.resourceUrl}
              onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
            >
              {captionsEnabled && captionTrackUrl && (
                <track
                  kind="captions"
                  src={captionTrackUrl}
                  label={captions.find((c) => String(c.id) === String(selectedCaptionId))?.language || 'English'}
                  default
                />
              )}
              Your browser does not support embedded HTML5 video.
            </video>
          </div>
        ) : youtubeId ? (
          <div className="op-video-frame-wrap">
            <div ref={ytContainerRef} className="op-yt-target" aria-label={`Video player for ${resource?.title}`} />
            {playerError && <p className="op-field-error">{playerError}</p>}
            {activeCaptionCueText && (
              <div className="op-caption-overlay" aria-live="off">
                {activeCaptionCueText}
              </div>
            )}
          </div>
        ) : (
          <div className="op-card op-video-fallback">
            <h3>External Video Player</h3>
            <p className="op-muted-sm">
              This external video host cannot be controlled directly inside OpenPath (for example, embed restrictions apply). You can open the original video alongside the transcript below.
            </p>
            <a
              href={resource?.resourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="op-btn op-btn-primary op-btn-sm"
            >
              Open Original Video Resource <i className="bi bi-box-arrow-up-right" aria-hidden="true"></i>
            </a>
          </div>
        )}

        {/* Caption controls bar */}
        <div className="op-caption-bar">
          <div className="op-caption-bar-left">
            <label className="op-check-label">
              <input
                type="checkbox"
                checked={captionsEnabled}
                disabled={captions.length === 0}
                onChange={(e) => setCaptionsEnabled(e.target.checked)}
              />
              <span>
                {captions.length > 0 ? 'Show OpenPath captions' : 'No OpenPath caption track uploaded'}
              </span>
            </label>
          </div>

          {captions.length > 0 && (
            <div className="op-caption-bar-right">
              <label htmlFor="op-caption-lang" className="visually-hidden">Caption language</label>
              <select
                id="op-caption-lang"
                className="op-input op-select op-caption-select"
                value={selectedCaptionId}
                onChange={(e) => setSelectedCaptionId(e.target.value)}
              >
                {captions.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.language} ({c.fileFormat})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <ReadAloudControls
          text={plainReadAloudText}
          selectedText={selectedText}
          title={reviewerMode ? 'Listen to Transcript (Reviewer Check)' : 'Read Transcript Aloud'}
          preferredLanguage={activeTranscript?.language || resource?.language || 'English'}
        />
      </div>

      {/* Right / Bottom: Searchable, Timestamped Transcript Panel */}
      {transcriptVisible && (
        <aside className="op-card op-transcript-panel" aria-label="Interactive video transcript">
          <div className="op-transcript-head">
            <div>
              <h2>Transcript</h2>
              {activeTranscript && (
                <span className="op-muted-xs">
                  {activeTranscript.sourceType === 'EXTERNAL_AVAILABLE'
                    ? 'Externally available link'
                    : `Stored in OpenPath (${activeTranscript.fileFormat})`}
                </span>
              )}
            </div>

            {transcripts.length > 1 && (
              <div>
                <label htmlFor="op-transcript-lang" className="visually-hidden">Transcript language</label>
                <select
                  id="op-transcript-lang"
                  className="op-input op-select op-caption-select"
                  value={selectedLang}
                  onChange={(e) => setSelectedLang(e.target.value)}
                >
                  {transcripts.map((t) => (
                    <option key={t.id} value={t.language}>{t.language}</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {!activeTranscript ? (
            <div className="op-calm-empty">
              <p className="op-muted-sm">
                {resource?.hasTranscript && resource?.transcriptSourceType === 'EXTERNAL_AVAILABLE'
                  ? 'Transcript is marked externally available at the original resource provider.'
                  : 'No transcript has been added inside OpenPath for this video yet.'}
              </p>
              {resource?.resourceUrl && (
                <a
                  href={resource.resourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="op-link-clean"
                >
                  Check original resource →
                </a>
              )}
            </div>
          ) : activeTranscript.sourceType === 'EXTERNAL_AVAILABLE' ? (
            <div className="op-calm-empty">
              <p className="op-muted-sm">
                An external transcript in <strong>{activeTranscript.language}</strong> is linked by the contributor:
              </p>
              <a
                href={activeTranscript.externalUrl || resource.resourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="op-btn op-btn-outline op-btn-sm"
              >
                Open External Transcript <i className="bi bi-box-arrow-up-right" aria-hidden="true"></i>
              </a>
            </div>
          ) : (
            <>
              <div className="op-transcript-tools">
                <div className="op-transcript-search-row">
                  <label htmlFor="op-transcript-search" className="visually-hidden">Search inside transcript</label>
                  <input
                    id="op-transcript-search"
                    type="search"
                    className="op-input"
                    placeholder="Search inside transcript..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                  {searchQuery.trim() && (
                    <div className="op-search-nav">
                      <span className="op-muted-xs">
                        {matchingSegmentIndices.length > 0
                          ? `${activeMatchIdx + 1} of ${matchingSegmentIndices.length}`
                          : '0 matches'}
                      </span>
                      <button
                        type="button"
                        className="op-btn op-btn-outline op-btn-xs"
                        aria-label="Previous search match"
                        disabled={matchingSegmentIndices.length === 0}
                        onClick={() => handleJumpMatch(-1)}
                      >
                        Prev
                      </button>
                      <button
                        type="button"
                        className="op-btn op-btn-outline op-btn-xs"
                        aria-label="Next search match"
                        disabled={matchingSegmentIndices.length === 0}
                        onClick={() => handleJumpMatch(1)}
                      >
                        Next
                      </button>
                    </div>
                  )}
                </div>

                <div className="op-transcript-actions-row">
                  <div className="op-btn-group-inline">
                    <button
                      type="button"
                      className="op-btn op-btn-outline op-btn-xs"
                      aria-label="Decrease transcript font size"
                      onClick={() => setTranscriptFontPx((s) => Math.max(12, s - 2))}
                    >
                      A-
                    </button>
                    <button
                      type="button"
                      className="op-btn op-btn-outline op-btn-xs"
                      aria-label="Increase transcript font size"
                      onClick={() => setTranscriptFontPx((s) => Math.min(24, s + 2))}
                    >
                      A+
                    </button>
                  </div>

                  {parsedTranscript.hasTimestamps && (
                    <label className="op-check-label op-muted-xs">
                      <input
                        type="checkbox"
                        checked={autoScroll}
                        onChange={(e) => setAutoScroll(e.target.checked)}
                      />
                      <span>Auto-scroll</span>
                    </label>
                  )}

                  <button type="button" className="op-btn op-btn-outline op-btn-xs" onClick={handleCopyTranscript}>
                    <i className="bi bi-clipboard" aria-hidden="true"></i> Copy
                  </button>
                  <button type="button" className="op-btn op-btn-outline op-btn-xs" onClick={handleDownloadTranscript}>
                    <i className="bi bi-download" aria-hidden="true"></i> Download
                  </button>
                </div>

                {copyStatus && <p className="op-muted-xs" role="status">{copyStatus}</p>}
              </div>

              <div
                className="op-transcript-body"
                style={{ fontSize: `${transcriptFontPx}px` }}
                onMouseUp={() => {
                  const sel = window.getSelection()?.toString()?.trim();
                  if (sel) setSelectedText(sel);
                }}
              >
                {parsedTranscript.segments.map((seg, idx) => {
                  const isPlaying = idx === activePlayingSegmentIndex;
                  const isCurrentMatch = idx === currentSearchSegmentIndex;
                  return (
                    <div
                      key={idx}
                      ref={(el) => { segmentRefs.current[idx] = el; }}
                      className={`op-transcript-seg ${isPlaying ? 'op-transcript-seg-playing' : ''}`}
                    >
                      {seg.startSeconds != null && (
                        <button
                          type="button"
                          className="op-ts-btn"
                          disabled={!canSeekVideo}
                          title={canSeekVideo ? `Jump to ${seg.timestampLabel}` : 'Timestamp label'}
                          onClick={() => handleSeek(seg.startSeconds)}
                        >
                          {seg.timestampLabel}
                        </button>
                      )}
                      <span className="op-ts-text">
                        <HighlightedSegmentText
                          text={seg.text}
                          query={searchQuery}
                          isCurrentMatch={isCurrentMatch}
                        />
                      </span>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </aside>
      )}
    </section>
  );
}
