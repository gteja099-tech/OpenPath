import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { assistWithVideo, deletePersonalNote, getPersonalNotes, savePersonalNote } from '../api/aiApi';
import { getVideoWorkspace, saveVideoProgress } from '../api/resourceApi';
import { useAuth } from '../context/AuthContext';
import { useTranslationAssistant } from '../context/TranslationAssistantContext';
import { getApiErrorMessage } from '../utils/apiError';
import { getYouTubeVideoId, isDirectVideoFile } from '../utils/transcriptParser';
import ReadAloudControls from './ReadAloudControls';
import VideoFloatingChatbot from './VideoFloatingChatbot';
import VideoTranscriptPlayer from './VideoTranscriptPlayer';

let ytApiPromise = null;
function loadYouTubeApi() {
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

function formatDurationClock(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5, 2];

/**
 * Integrated OpenPath Video Learning Workspace:
 * - Left: 16:9 embedded YouTube / HTML5 video player (never redirects out externally),
 *   resume from last watched position, speed selector, prev/next lecture, mark completed,
 *   5 tabbed workspaces (Overview, Transcript, Handwritten Notes, Personal Notes, Practice).
 * - Right: Course Curriculum with chapters, completed checkmarks, resume timestamps, progress.
 * - Floating 58px circular Gemini AI chatbot at bottom-right.
 */
export default function CourseVideoWorkspace({
  resource,
  transcripts = [],
  captions = [],
  bookmarked = false,
  onBookmarkToggle = null,
  onReportBrokenLink = null,
}) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { setPdfChatbotMounted } = useTranslationAssistant();

  const [workspace, setWorkspace] = useState(null);
  const [wsLoading, setWsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview'); // overview | transcript | notes | personal | practice
  const [lowBandwidthOnly, setLowBandwidthOnly] = useState(false);

  const youtubeId = getYouTubeVideoId(resource?.resourceUrl);
  const directVideo = isDirectVideoFile(resource?.resourceUrl);

  const ytWrapRef = useRef(null);
  const ytPlayerRef = useRef(null);
  const htmlVideoRef = useRef(null);

  const [playerError, setPlayerError] = useState('');
  const [currentTime, setCurrentTime] = useState(0);
  const [durationSec, setDurationSec] = useState(0);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [resumedFromSec, setResumedFromSec] = useState(0);
  const [manuallyCompleted, setManuallyCompleted] = useState(false);
  const [savingProgress, setSavingProgress] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  // Personal notes state
  const [personalNotes, setPersonalNotes] = useState([]);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  // Floating AI Video Chatbot state (CLOSED by default)
  const [chatOpen, setChatOpen] = useState(false);
  const [chatMinimised, setChatMinimised] = useState(false);
  const [targetLanguage, setTargetLanguage] = useState(user?.preferredLanguage || 'English');
  const [consentGranted, setConsentGranted] = useState(() => sessionStorage.getItem('openpath_vid_ai_consent') === '1');
  const [selectedText, setSelectedText] = useState('');
  const [chatMessages, setChatMessages] = useState([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState('');
  const [speakRequest, setSpeakRequest] = useState(null);
  const [showNotesReadAloud, setShowNotesReadAloud] = useState(false);
  const msgSeq = useRef(0);

  useEffect(() => {
    setPdfChatbotMounted(true);
    return () => setPdfChatbotMounted(false);
  }, [setPdfChatbotMounted]);

  const loadWorkspaceData = useCallback(async () => {
    if (!resource?.id) return;
    setWsLoading(true);
    setPlayerError('');
    try {
      const [wsData, notesList] = await Promise.all([
        getVideoWorkspace(resource.id),
        getPersonalNotes(resource.id),
      ]);
      setWorkspace(wsData);
      setPersonalNotes(Array.isArray(notesList) ? notesList : []);
      const savedPos = wsData?.watchProgress?.lastPositionSeconds || 0;
      const savedDur = wsData?.watchProgress?.durationSeconds || (resource.estimatedDurationMinutes || 0) * 60;
      setResumedFromSec(savedPos);
      setCurrentTime(savedPos);
      setDurationSec(savedDur);
      setManuallyCompleted(Boolean(wsData?.watchProgress?.manuallyCompleted));
    } catch {
      // Optional enrichment keeps base player working smoothly
    } finally {
      setWsLoading(false);
    }
  }, [resource?.id, resource?.estimatedDurationMinutes]);

  useEffect(() => {
    loadWorkspaceData();
  }, [loadWorkspaceData]);

  // Persist playback position cleanly (throttled, WITHOUT marking lecture complete automatically)
  const persistTimestamp = useCallback(async (posSec, durSec) => {
    if (!resource?.id || posSec < 2) return;
    try {
      await saveVideoProgress(resource.id, {
        lastPositionSeconds: Math.floor(posSec),
        durationSeconds: Math.max(0, Math.floor(durSec || 0)),
      });
    } catch {
      // Background checkpoint errors are non-blocking
    }
  }, [resource?.id]);

  // Initialize official YouTube IFrame Player with resume position & error recovery
  useEffect(() => {
    if (!youtubeId || lowBandwidthOnly || wsLoading) return undefined;
    let cancelled = false;
    let pollTimer = null;
    let lastPersisted = resumedFromSec;

    async function initPlayer() {
      const YT = await loadYouTubeApi();
      if (cancelled || !YT?.Player || !ytWrapRef.current) return;

      ytWrapRef.current.innerHTML = '';
      const mountEl = document.createElement('div');
      ytWrapRef.current.appendChild(mountEl);

      try {
        ytPlayerRef.current = new YT.Player(mountEl, {
          videoId: youtubeId,
          width: '100%',
          height: '100%',
          playerVars: {
            rel: 0,
            modestbranding: 1,
            playsinline: 1,
            enablejsapi: 1,
            start: resumedFromSec > 3 ? Math.floor(resumedFromSec) : 0,
            origin: window.location.origin,
          },
          events: {
            onReady: (e) => {
              if (cancelled) return;
              try {
                if (playbackSpeed !== 1) e.target.setPlaybackRate(playbackSpeed);
                const d = e.target.getDuration?.();
                if (d > 0) setDurationSec(d);
              } catch {
                // Ignore optional player property read
              }
            },
            onStateChange: (e) => {
              if (cancelled) return;
              // Save checkpoint cleanly when paused (2) or ended (0)
              if (e.data === 2 || e.data === 0) {
                const t = e.target.getCurrentTime?.() || 0;
                const d = e.target.getDuration?.() || durationSec;
                persistTimestamp(t, d);
              }
            },
            onError: (e) => {
              if (cancelled) return;
              const code = e?.data;
              if (code === 101 || code === 150) {
                setPlayerError('This educator disabled third-party embed for this specific clip. Choose another verified curriculum lecture on the right or open directly below.');
              } else {
                setPlayerError('Video stream could not load inside the player right now. Try refreshing or pick the next curriculum lecture.');
              }
            },
          },
        });

        pollTimer = setInterval(() => {
          const p = ytPlayerRef.current;
          if (!p || typeof p.getCurrentTime !== 'function') return;
          const t = p.getCurrentTime();
          const d = typeof p.getDuration === 'function' ? p.getDuration() : durationSec;
          if (typeof t === 'number' && !Number.isNaN(t)) {
            setCurrentTime(t);
            if (Math.abs(t - lastPersisted) >= 8) {
              lastPersisted = t;
              persistTimestamp(t, d);
            }
          }
          if (typeof d === 'number' && d > 0) {
            setDurationSec(d);
          }
        }, 1000);
      } catch {
        if (!cancelled) {
          setPlayerError('Unable to initialize embedded YouTube player.');
        }
      }
    }

    initPlayer();
    return () => {
      cancelled = true;
      if (pollTimer) clearInterval(pollTimer);
      try {
        const finalTime = ytPlayerRef.current?.getCurrentTime?.();
        if (typeof finalTime === 'number' && finalTime > 3) {
          persistTimestamp(finalTime, durationSec);
        }
        ytPlayerRef.current?.destroy?.();
      } catch {
        // Ignore teardown issues
      }
      ytPlayerRef.current = null;
    };
  }, [youtubeId, lowBandwidthOnly, wsLoading]);

  function handleSpeedChange(rate) {
    setPlaybackSpeed(rate);
    try {
      if (ytPlayerRef.current && typeof ytPlayerRef.current.setPlaybackRate === 'function') {
        ytPlayerRef.current.setPlaybackRate(rate);
      }
      if (htmlVideoRef.current) {
        htmlVideoRef.current.playbackRate = rate;
      }
    } catch {
      // Ignore if player doesn't support custom speed yet
    }
  }

  async function handleToggleComplete() {
    if (!resource?.id || savingProgress) return;
    setSavingProgress(true);
    setStatusMessage('');
    const nextCompleted = !manuallyCompleted;
    try {
      await saveVideoProgress(resource.id, {
        lastPositionSeconds: Math.floor(currentTime),
        durationSeconds: Math.max(0, Math.floor(durationSec || 0)),
        manuallyCompleted: nextCompleted,
      });
      setManuallyCompleted(nextCompleted);
      setStatusMessage(nextCompleted ? 'Lecture marked as completed!' : 'Marked as in progress.');
      const refreshed = await getVideoWorkspace(resource.id);
      setWorkspace(refreshed);
    } catch (err) {
      setStatusMessage(getApiErrorMessage(err, 'Could not update lecture completion.'));
    } finally {
      setSavingProgress(false);
    }
  }

  async function handleCreatePersonalNote(e) {
    e.preventDefault();
    if (!noteBody.trim()) return;
    setSavingNote(true);
    try {
      await savePersonalNote({
        resourceId: resource.id,
        pageNumber: resource.pdfPageStart || 1,
        title: noteTitle.trim() || `${resource.title} (${formatDurationClock(currentTime)})`,
        content: noteBody.trim(),
        aiGenerated: false,
      });
      setNoteTitle('');
      setNoteBody('');
      const updated = await getPersonalNotes(resource.id);
      setPersonalNotes(Array.isArray(updated) ? updated : []);
      setStatusMessage('Note saved to Personal Notes.');
    } catch (err) {
      setStatusMessage(getApiErrorMessage(err, 'Could not save personal note.'));
    } finally {
      setSavingNote(false);
    }
  }

  async function handleDeletePersonalNote(id) {
    try {
      await deletePersonalNote(id);
      setPersonalNotes((prev) => prev.filter((n) => n.id !== id));
    } catch (err) {
      setStatusMessage(getApiErrorMessage(err, 'Could not delete note.'));
    }
  }

  async function handleSendVideoAi(actionType, promptText) {
    if (!resource?.id) return;
    if (!consentGranted) {
      setChatError('Click "Enable Lecture AI Assistant" above before sending questions.');
      return;
    }
    setChatError('');
    setChatLoading(true);

    const userMsg = {
      id: `v-u-${++msgSeq.current}`,
      role: 'user',
      content: promptText,
      timestampSec: currentTime,
      targetLanguage,
    };
    setChatMessages((prev) => [...prev, userMsg]);

    try {
      const history = chatMessages.slice(-6).map((m) => ({
        role: m.role === 'user' ? 'user' : 'assistant',
        content: m.content,
      }));
      const resp = await assistWithVideo({
        resourceId: resource.id,
        currentTimeSeconds: Math.floor(currentTime),
        actionType,
        targetLanguage,
        selectedText,
        question: promptText,
        consentGranted: true,
        history,
      });
      setChatMessages((prev) => [
        ...prev,
        {
          id: `v-a-${++msgSeq.current}`,
          role: 'ai',
          content: resp.answer || resp.disclaimer || 'No response generated.',
          targetLanguage: resp.targetLanguage || targetLanguage,
          liveAi: resp.liveAi,
          modeLabel: resp.modeLabel,
          disclaimer: resp.disclaimer,
          timestampSec: currentTime,
        },
      ]);
    } catch (err) {
      setChatError(getApiErrorMessage(err, 'Video AI assistant could not respond.'));
    } finally {
      setChatLoading(false);
    }
  }

  async function handleSaveAiNote(titleSuffix, content) {
    try {
      await savePersonalNote({
        resourceId: resource.id,
        pageNumber: resource.pdfPageStart || 1,
        title: `${resource.title} — ${titleSuffix}`,
        content,
        aiGenerated: true,
      });
      const updated = await getPersonalNotes(resource.id);
      setPersonalNotes(Array.isArray(updated) ? updated : []);
      return true;
    } catch {
      return false;
    }
  }

  const groupedChapters = useMemo(() => {
    const list = workspace?.curriculum || [];
    const map = new Map();
    for (const item of list) {
      const ch = item.chapterNumber || 1;
      if (!map.has(ch)) {
        map.set(ch, {
          chapterNumber: ch,
          chapterTitle: item.chapterTitle || `Chapter ${ch}`,
          items: [],
        });
      }
      map.get(ch).items.push(item);
    }
    return Array.from(map.values()).sort((a, b) => a.chapterNumber - b.chapterNumber);
  }, [workspace]);

  const chapterNotesCombinedText = useMemo(() => {
    const pages = workspace?.chapterNotesPages || [];
    return pages.map((p) => `Page ${p.pageNumber}\n${p.extractedText || ''}`).join('\n\n');
  }, [workspace]);

  const openNotesPath = workspace?.notesResourceId
    ? `/learner/resources/${workspace.notesResourceId}${resource?.pdfPageStart ? `?page=${resource.pdfPageStart}` : ''}`
    : null;

  return (
    <div className={`op-video-classroom ${chatOpen && !chatMinimised ? 'op-video-classroom-with-chat' : ''}`}>
      {/* LEFT MAIN PLAYER + HEADER + 5 TABS */}
      <div className="op-video-stage-col">
        <div className="op-video-topbar-row">
          <div className="op-video-badges">
            {workspace?.courseTitle && (
              <span className="op-badge op-badge-teal">{workspace.courseTitle}</span>
            )}
            {resource?.chapterNumber && (
              <span className="op-badge op-badge-cream">
                Chapter {resource.chapterNumber}{resource.chapterTitle ? `: ${resource.chapterTitle}` : ''}
              </span>
            )}
            {resource?.educatorName && (
              <span className="op-badge op-badge-neutral">Educator: {resource.educatorName}</span>
            )}
          </div>

          <label className="op-check-label op-muted-xs">
            <input
              type="checkbox"
              checked={lowBandwidthOnly}
              onChange={(e) => setLowBandwidthOnly(e.target.checked)}
            />
            <span>Low-bandwidth study notes only</span>
          </label>
        </div>

        {/* 16:9 Embedded Player Box */}
        {lowBandwidthOnly ? (
          <div className="op-panel">
            <h3>Low-Bandwidth Mode Active</h3>
            <p className="op-muted-sm">
              Video embed paused to save data. Open the Handwritten Notes tab below or read the 50-page lightweight course handbook (under 265 KB).
            </p>
            <div className="op-btn-row">
              <button type="button" className="op-btn op-btn-primary op-btn-sm" onClick={() => setActiveTab('notes')}>
                Read Chapter Handwritten-Style Notes
              </button>
              <button type="button" className="op-btn op-btn-outline op-btn-sm" onClick={() => setLowBandwidthOnly(false)}>
                Resume Video Player
              </button>
            </div>
          </div>
        ) : directVideo ? (
          <div className="op-video-16x9">
            <video
              ref={htmlVideoRef}
              controls
              preload="metadata"
              src={resource.resourceUrl}
              onLoadedMetadata={(e) => {
                if (resumedFromSec > 3) e.currentTarget.currentTime = resumedFromSec;
                setDurationSec(e.currentTarget.duration || 0);
              }}
              onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
              onPause={(e) => persistTimestamp(e.currentTarget.currentTime, e.currentTarget.duration)}
            />
          </div>
        ) : youtubeId ? (
          <div className="op-video-16x9" aria-label={`Embedded YouTube player for ${resource?.title}`}>
            <div ref={ytWrapRef} className="op-yt-embed-fill" />
          </div>
        ) : (
          <div className="op-panel">
            <h3>Video Unavailable for Inline Embedding</h3>
            <p className="op-muted-sm">This provider requires external viewing.</p>
            <a href={resource?.resourceUrl} target="_blank" rel="noopener noreferrer" className="op-btn op-btn-outline op-btn-sm">
              Open Original Source
            </a>
          </div>
        )}

        {playerError && (
          <div className="op-alert op-alert-warning" role="alert">
            <span>{playerError}</span>
            {workspace?.nextLectureId && (
              <button
                type="button"
                className="op-btn op-btn-outline op-btn-xs"
                onClick={() => navigate(`/learner/resources/${workspace.nextLectureId}`)}
              >
                Jump to Next Lecture
              </button>
            )}
          </div>
        )}

        {/* Playback Controls Strip (Resume Indicator, Speed, Prev/Next, Complete, Bookmark) */}
        <div className="op-video-controls-bar">
          <div className="op-video-controls-left">
            <span className="op-muted-xs">
              <strong>Position:</strong> {formatDurationClock(currentTime)}
              {durationSec > 0 ? ` / ${formatDurationClock(durationSec)}` : ''}
            </span>
            {resumedFromSec > 5 && (
              <span className="op-badge op-badge-cream">Resumed from {formatDurationClock(resumedFromSec)}</span>
            )}
            <div className="op-speed-pills" role="group" aria-label="Playback speed">
              <span className="op-muted-xs">Speed:</span>
              {SPEED_OPTIONS.map((spd) => (
                <button
                  key={spd}
                  type="button"
                  className={`op-filter-chip ${playbackSpeed === spd ? 'op-filter-chip-active' : ''}`}
                  onClick={() => handleSpeedChange(spd)}
                >
                  {spd}x
                </button>
              ))}
            </div>
          </div>

          <div className="op-video-controls-right">
            <button
              type="button"
              className="op-btn op-btn-outline op-btn-xs"
              disabled={!workspace?.previousLectureId}
              onClick={() => workspace?.previousLectureId && navigate(`/learner/resources/${workspace.previousLectureId}`)}
            >
              ← Prev Lecture
            </button>
            <button
              type="button"
              className="op-btn op-btn-outline op-btn-xs"
              disabled={!workspace?.nextLectureId}
              onClick={() => workspace?.nextLectureId && navigate(`/learner/resources/${workspace.nextLectureId}`)}
            >
              Next Lecture →
            </button>
            <button
              type="button"
              className={`op-btn op-btn-xs ${manuallyCompleted ? 'op-btn-primary' : 'op-btn-outline'}`}
              disabled={savingProgress}
              onClick={handleToggleComplete}
            >
              <i className={`bi ${manuallyCompleted ? 'bi-check-circle-fill' : 'bi-check-circle'}`} aria-hidden="true"></i>
              {manuallyCompleted ? 'Completed' : 'Mark as Completed'}
            </button>
            {onBookmarkToggle && (
              <button type="button" className="op-btn op-btn-outline op-btn-xs" onClick={onBookmarkToggle}>
                <i className={`bi ${bookmarked ? 'bi-bookmark-fill' : 'bi-bookmark'}`} aria-hidden="true"></i>
                {bookmarked ? 'Bookmarked' : 'Bookmark'}
              </button>
            )}
          </div>
        </div>

        {statusMessage && <div className="op-alert op-alert-success" role="status">{statusMessage}</div>}

        {/* 5 Tabs Below Player */}
        <section className="op-panel" aria-label="Video learning workspace tabs">
          <div className="op-seg-tabs op-video-tabs-row" role="tablist">
            {[
              ['overview', 'Overview'],
              ['transcript', 'Transcript'],
              ['notes', `Handwritten Notes${resource?.pdfPageStart ? ` (pp. ${resource.pdfPageStart}-${resource.pdfPageEnd})` : ''}`],
              ['personal', `Personal Notes (${personalNotes.length})`],
              ['practice', 'Practice Questions'],
            ].map(([tabId, label]) => (
              <button
                key={tabId}
                type="button"
                role="tab"
                aria-selected={activeTab === tabId}
                className={`op-seg-tab ${activeTab === tabId ? 'op-seg-tab-active' : ''}`}
                onClick={() => setActiveTab(tabId)}
              >
                {label}
              </button>
            ))}
          </div>

          {activeTab === 'overview' && (
            <div className="op-video-tab-body">
              <h2>{resource?.title}</h2>
              <p>{resource?.description}</p>
              <div className="op-btn-row" style={{ marginTop: 12 }}>
                {openNotesPath && (
                  <Link to={openNotesPath} className="op-btn op-btn-primary op-btn-sm">
                    <i className="bi bi-file-earmark-pdf" aria-hidden="true"></i>
                    Open Chapter PDF Notes (Page {resource?.pdfPageStart || 1})
                  </Link>
                )}
                {workspace?.learningPathId && (
                  <Link to="/learner/paths" className="op-btn op-btn-outline op-btn-sm">
                    View Full Course Learning Path
                  </Link>
                )}
                <a
                  href={resource?.resourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="op-btn op-btn-ghost op-btn-sm"
                >
                  Original YouTube Attribution ↗
                </a>
                {onReportBrokenLink && (
                  <button type="button" className="op-btn op-btn-ghost op-btn-sm" onClick={onReportBrokenLink}>
                    <i className="bi bi-flag" aria-hidden="true"></i> Report Issue
                  </button>
                )}
              </div>
            </div>
          )}

          {activeTab === 'transcript' && (
            <div className="op-video-tab-body">
              {transcripts.length > 0 ? (
                <VideoTranscriptPlayer resource={resource} transcripts={transcripts} captions={captions} />
              ) : (
                <div className="op-subcard">
                  <h3>Course Study Notes &amp; Transcript Status</h3>
                  <p className="op-muted-sm">
                    This third-party YouTube lecture does not host a verbatim OpenPath transcript inside our database (OpenPath never scrapes restricted third-party captions).
                    Use the separately authored OpenPath handwritten-style chapter notes below or turn on Closed Captions (`CC`) inside the embedded YouTube player controls above.
                  </p>
                  {workspace?.chapterNotesPages?.length > 0 && (
                    <button type="button" className="op-btn op-btn-outline op-btn-xs" onClick={() => setActiveTab('notes')}>
                      Open Chapter Study Notes (Pages {resource?.pdfPageStart}–{resource?.pdfPageEnd})
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {activeTab === 'notes' && (
            <div className="op-video-tab-body">
              <div className="op-inline-between" style={{ marginBottom: 12 }}>
                <div>
                  <h3>{workspace?.notesResourceTitle || 'Course Handwritten-Style PDF Notes'}</h3>
                  <p className="op-muted-xs">
                    Original OpenPath handwritten-style notebook pages matching Chapter {resource?.chapterNumber || 1} (Pages {resource?.pdfPageStart || 1}–{resource?.pdfPageEnd || 5}).
                  </p>
                </div>
                <div className="op-btn-row">
                  <button
                    type="button"
                    className={`op-btn op-btn-xs ${showNotesReadAloud ? 'op-btn-primary' : 'op-btn-outline'}`}
                    onClick={() => setShowNotesReadAloud((v) => !v)}
                  >
                    <i className="bi bi-volume-up" aria-hidden="true"></i> Read Notes Aloud
                  </button>
                  {openNotesPath && (
                    <Link to={openNotesPath} className="op-btn op-btn-primary op-btn-xs">
                      Open Full 50-Page PDF at Page {resource?.pdfPageStart || 1}
                    </Link>
                  )}
                </div>
              </div>

              {showNotesReadAloud && chapterNotesCombinedText && (
                <ReadAloudControls
                  text={chapterNotesCombinedText}
                  selectedText={selectedText}
                  title={`Read Aloud (Chapter ${resource?.chapterNumber || 1} Study Notes)`}
                  preferredLanguage={user?.preferredLanguage || 'English'}
                  externalSpeakRequest={speakRequest}
                />
              )}

              {(workspace?.chapterNotesPages || []).length === 0 ? (
                <p className="op-muted-sm">Open the full PDF handbook to read all 50 pages.</p>
              ) : (
                <div className="op-stack" style={{ marginTop: 10 }}>
                  {workspace.chapterNotesPages.map((pg) => (
                    <article
                      key={pg.pageNumber}
                      className="op-subcard"
                      onMouseUp={() => {
                        const sel = window.getSelection()?.toString()?.trim();
                        if (sel) setSelectedText(sel);
                      }}
                    >
                      <div className="op-inline-between">
                        <strong>Page {pg.pageNumber} of {workspace?.notesPageCount || 50}</strong>
                        <button
                          type="button"
                          className="op-btn op-btn-ghost op-btn-xs"
                          onClick={() => {
                            setSelectedText(pg.extractedText || '');
                            setChatOpen(true);
                            setChatMinimised(false);
                          }}
                        >
                          Ask AI about Page {pg.pageNumber}
                        </button>
                      </div>
                      <pre className="op-note-pre">{pg.extractedText}</pre>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'personal' && (
            <div className="op-video-tab-body">
              <form className="op-subcard" onSubmit={handleCreatePersonalNote} style={{ marginBottom: 14 }}>
                <div className="op-field">
                  <label htmlFor="vid-note-title">Note title (optional)</label>
                  <input
                    id="vid-note-title"
                    className="op-input op-input-sm"
                    placeholder={`e.g. Key takeaway at ${formatDurationClock(currentTime)}`}
                    value={noteTitle}
                    onChange={(e) => setNoteTitle(e.target.value)}
                  />
                </div>
                <div className="op-field">
                  <label htmlFor="vid-note-body">Study note</label>
                  <textarea
                    id="vid-note-body"
                    rows={3}
                    className="op-input"
                    placeholder="Write concepts, code examples, or doubts from this lecture..."
                    value={noteBody}
                    onChange={(e) => setNoteBody(e.target.value)}
                    required
                  />
                </div>
                <button type="submit" className="op-btn op-btn-primary op-btn-xs" disabled={savingNote}>
                  {savingNote ? 'Saving...' : 'Save Personal Note'}
                </button>
              </form>

              {personalNotes.length === 0 ? (
                <p className="op-muted-sm">No personal notes saved for this lecture yet.</p>
              ) : (
                <div className="op-stack">
                  {personalNotes.map((n) => (
                    <article key={n.id} className="op-subcard">
                      <div className="op-inline-between">
                        <strong>{n.title}</strong>
                        <button type="button" className="op-btn op-btn-ghost op-btn-xs" onClick={() => handleDeletePersonalNote(n.id)}>
                          Delete
                        </button>
                      </div>
                      <pre className="op-note-pre">{n.content}</pre>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'practice' && (
            <div className="op-video-tab-body">
              <h3>Chapter {resource?.chapterNumber || 1} Practice &amp; Interview Check</h3>
              <p className="op-muted-sm">
                Reinforce this lecture using the practice exercises included inside your chapter notebook pages ({resource?.pdfPageStart || 1}–{resource?.pdfPageEnd || 5}) or generate custom practice problems with the AI Assistant.
              </p>
              <div className="op-btn-row">
                <button
                  type="button"
                  className="op-btn op-btn-primary op-btn-sm"
                  onClick={() => {
                    setChatOpen(true);
                    setChatMinimised(false);
                    if (consentGranted) {
                      handleSendVideoAi('PRACTICE_QUESTIONS', `Generate 3 hands-on coding & viva practice questions for Chapter ${resource?.chapterNumber || 1}: ${resource?.chapterTitle || resource?.title}.`);
                    }
                  }}
                >
                  Generate AI Practice Questions
                </button>
                {workspace?.practiceResourceUrl && (
                  <a
                    href={workspace.practiceResourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="op-btn op-btn-outline op-btn-sm"
                  >
                    Open {workspace.practiceResourceTitle || 'Official Practice Reference'} ↗
                  </a>
                )}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* RIGHT CURRICULUM SIDEBAR */}
      <aside className="op-video-curriculum-col" aria-label="Course curriculum">
        <div className="op-panel">
          <div className="op-inline-between">
            <h2 style={{ margin: 0, fontSize: '1.05rem' }}>Course Curriculum</h2>
            <span className="op-badge op-badge-teal">{workspace?.progressPercentage ?? 0}%</span>
          </div>
          <div className="op-progress-track" style={{ margin: '10px 0' }}>
            <div className="op-progress-fill" style={{ width: `${workspace?.progressPercentage ?? 0}%` }} />
          </div>

          {openNotesPath && (
            <Link to={openNotesPath} className="op-btn op-btn-outline op-btn-xs" style={{ width: '100%', justifyContent: 'center', marginBottom: 12 }}>
              <i className="bi bi-journal-richtext" aria-hidden="true"></i>
              Open 50-Page Course PDF Notes
            </Link>
          )}

          {wsLoading && <p className="op-muted-sm">Loading lectures...</p>}

          <div className="op-curriculum-list">
            {groupedChapters.map((ch) => (
              <div key={ch.chapterNumber} className="op-curriculum-chapter">
                <div className="op-curriculum-ch-title">
                  Chapter {ch.chapterNumber}: {ch.chapterTitle}
                </div>
                {ch.items.map((item) => {
                  const active = item.resourceId === resource?.id;
                  return (
                    <Link
                      key={item.resourceId}
                      to={`/learner/resources/${item.resourceId}`}
                      className={`op-curriculum-item ${active ? 'op-curriculum-item-active' : ''}`}
                    >
                      <i
                        className={`bi ${item.completed ? 'bi-check-circle-fill op-icon-done' : (active ? 'bi-play-circle-fill' : 'bi-play-circle')}`}
                        aria-hidden="true"
                      ></i>
                      <div className="op-curriculum-item-meta">
                        <strong>{item.title}</strong>
                        <span className="op-muted-xs">
                          {item.educatorName} · {item.language} · {item.estimatedDurationMinutes}m
                          {item.lastPositionSeconds > 5 && !item.completed ? ` · ${formatDurationClock(item.lastPositionSeconds)}` : ''}
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </aside>

      {/* FLOATING 58PX VIDEO AI ASSISTANT */}
      <VideoFloatingChatbot
        resource={resource}
        currentTimeSeconds={currentTime}
        open={chatOpen}
        onOpenChange={setChatOpen}
        minimised={chatMinimised}
        onMinimisedChange={setChatMinimised}
        targetLanguage={targetLanguage}
        onTargetLanguageChange={setTargetLanguage}
        consentGranted={consentGranted}
        onGrantConsent={() => {
          sessionStorage.setItem('openpath_vid_ai_consent', '1');
          setConsentGranted(true);
          setChatError('');
        }}
        selectedText={selectedText}
        onSelectedTextChange={setSelectedText}
        messages={chatMessages}
        loading={chatLoading}
        error={chatError}
        onSendAction={handleSendVideoAi}
        onVoiceExchangeComplete={({ question, response }) => {
          setChatMessages((prev) => [
            ...prev,
            {
              id: `v-u-${++msgSeq.current}`,
              role: 'user',
              content: question,
              timestampSec: currentTime,
              targetLanguage: response.responseLanguage || targetLanguage,
            },
            {
              id: `v-a-${++msgSeq.current}`,
              role: 'ai',
              content: response.visualAnswer || response.spokenAnswer,
              targetLanguage: response.responseLanguage || targetLanguage,
              liveAi: Boolean(response.liveAi),
              modeLabel: response.modeLabel,
              disclaimer: response.disclaimer,
              timestampSec: currentTime,
            },
          ]);
        }}
        onPauseVideo={() => {
          try {
            if (ytPlayerRef.current && typeof ytPlayerRef.current.pauseVideo === 'function') {
              ytPlayerRef.current.pauseVideo();
              return true;
            }
            if (htmlVideoRef.current && !htmlVideoRef.current.paused) {
              htmlVideoRef.current.pause();
              return true;
            }
          } catch {
            // Ignore player pause issues
          }
          return false;
        }}
        onResumeVideo={() => {
          try {
            if (ytPlayerRef.current && typeof ytPlayerRef.current.playVideo === 'function') {
              ytPlayerRef.current.playVideo();
            }
            if (htmlVideoRef.current) {
              htmlVideoRef.current.play().catch(() => {});
            }
          } catch {
            // Ignore player resume issues
          }
        }}
        onClearConversation={() => setChatMessages([])}
        onSpeakText={(txt, lang) => {
          setActiveTab('notes');
          setShowNotesReadAloud(true);
          setSpeakRequest({ id: Date.now(), text: txt, language: lang });
        }}
        onSaveToNotes={handleSaveAiNote}
      />
    </div>
  );
}
