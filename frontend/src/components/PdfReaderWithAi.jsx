import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { assistWithPdf, savePersonalNote } from '../api/aiApi';
import apiClient from '../api/axiosClient';
import {
  cachePdfPageText,
  downloadUploadedPdfBlob,
  getCachedPdfPages,
} from '../api/resourceApi';
import { useAccessibility } from '../context/AccessibilityContext';
import { useAuth } from '../context/AuthContext';
import { useTranslationAssistant } from '../context/TranslationAssistantContext';
import { getApiErrorMessage } from '../utils/apiError';
import { cleanSpeechText } from '../utils/speechCleaner';
import PdfFloatingChatbot from './PdfFloatingChatbot';
import ReadAloudControls from './ReadAloudControls';

pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

function resolvePdfSource(resource) {
  if (!resource) return { isPdf: false, url: '', isUploaded: false };
  const rawUrl = (resource.resourceUrl || '').trim();
  const isUploaded = resource.submissionMethod === 'FILE_UPLOAD' || /^\/api\/resources\/\d+\/file/.test(rawUrl);
  const isBundledPdf = (rawUrl.startsWith('/samples/') || rawUrl.startsWith('/courses/')) && rawUrl.toLowerCase().endsWith('.pdf');
  const isPdf = resource.format === 'PDF' || isUploaded || isBundledPdf;
  if (!isPdf) return { isPdf: false, url: rawUrl, isUploaded: false };

  if (isUploaded) {
    const base = (apiClient.defaults.baseURL || 'http://localhost:8080/api').replace(/\/api\/?$/, '');
    return {
      isPdf: true,
      url: rawUrl.startsWith('http') ? rawUrl : `${base}${rawUrl}`,
      isUploaded: true,
    };
  }
  return { isPdf: true, url: rawUrl, isUploaded: false };
}

/**
 * Professional distraction-free built-in PDF.js Reader + 58px Floating Circular AI Chatbot
 * supporting handwritten scanned PDFs (Gemini multimodal OCR + rectangular region selection)
 * and clean SpeechSynthesis Read Aloud. Also handles verified external resource display cleanly.
 */
export default function PdfReaderWithAi({
  resource,
  initialPage = 1,
  reviewerMode = false,
  bookmarked = false,
  onBookmarkToggle = null,
  onReportBrokenLink = null,
  onNoteSaved = null,
}) {
  const { user } = useAuth();
  const { setPanelOpen: setA11yPanelOpen } = useAccessibility();
  const { setPdfChatbotMounted } = useTranslationAssistant();

  const shellRef = useRef(null);
  const viewerStageWrapRef = useRef(null);
  const canvasRef = useRef(null);
  const textLayerRef = useRef(null);

  const { isPdf, url: pdfUrl, isUploaded } = useMemo(() => resolvePdfSource(resource), [resource]);

  const [pdfDoc, setPdfDoc] = useState(null);
  const [numPages, setNumPages] = useState(0);
  const [pageNumber, setPageNumber] = useState(1);
  const [pageInput, setPageInput] = useState('1');
  const [scale, setScale] = useState(1.25);
  const [pageRendering, setPageRendering] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfError, setPdfError] = useState('');

  const [pageTextMap, setPageTextMap] = useState({}); // { [page]: text }
  const [ocrTranscriptMap, setOcrTranscriptMap] = useState({}); // { [page]: text }
  const [translatedTranscriptMap, setTranslatedTranscriptMap] = useState({});
  const [showReadAloud, setShowReadAloud] = useState(false);
  const [speakRequest, setSpeakRequest] = useState(null);

  // Document-wide search
  const [docQuery, setDocQuery] = useState('');
  const [matchedPages, setMatchedPages] = useState([]);
  const [matchCursor, setMatchCursor] = useState(0);

  // Marquee rectangular area selection (ideal for scanned handwritten paragraphs & diagrams)
  const [regionMode, setRegionMode] = useState(false);
  const [dragBox, setDragBox] = useState(null); // { startX, startY, curX, curY }
  const [croppedSelection, setCroppedSelection] = useState(null); // { rectStyle, dataUrl }
  const [selectedText, setSelectedText] = useState('');

  // Floating 58px circular chatbot state (CLOSED by default)
  const [chatOpen, setChatOpen] = useState(false);
  const [chatMinimised, setChatMinimised] = useState(false);
  const [chatExpanded, setChatExpanded] = useState(false);
  const [scopeMode, setScopeMode] = useState('PAGE');
  const [targetLanguage, setTargetLanguage] = useState(user?.preferredLanguage || 'English');
  const [consentGranted, setConsentGranted] = useState(() => sessionStorage.getItem('openpath_pdf_ai_consent') === '1');
  const [messages, setMessages] = useState([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState('');
  const msgCounter = useRef(0);
  const renderTaskRef = useRef(null);

  // Suppress duplicate global translation launcher while inside PDF reader
  useEffect(() => {
    if (!isPdf || reviewerMode) return undefined;
    setPdfChatbotMounted(true);
    return () => setPdfChatbotMounted(false);
  }, [isPdf, reviewerMode, setPdfChatbotMounted]);

  // Load PDF document via PDF.js (preserving JWT auth header for uploaded PDFs)
  useEffect(() => {
    let cancelled = false;
    const targetPage = Math.max(1, Number(initialPage) || 1);
    setPdfDoc(null);
    setNumPages(0);
    setPageNumber(targetPage);
    setPageInput(String(targetPage));
    setPdfError('');
    setPageTextMap({});
    setOcrTranscriptMap({});
    setTranslatedTranscriptMap({});
    setMessages([]);
    setCroppedSelection(null);
    setSelectedText('');

    if (!isPdf || !pdfUrl) {
      return undefined;
    }

    async function loadPdf() {
      setPdfLoading(true);
      try {
        const token = localStorage.getItem('openpath_token');
        const sourceConfig = isUploaded && token
          ? { url: pdfUrl, httpHeaders: { Authorization: `Bearer ${token}` } }
          : { url: pdfUrl };

        const doc = await pdfjsLib.getDocument(sourceConfig).promise;
        if (!cancelled) {
          if (window.innerWidth < 768) {
            try {
              const firstPage = await doc.getPage(1);
              const baseVp = firstPage.getViewport({ scale: 1 });
              const mobileFit = Math.max(0.32, Math.min(1.15, (window.innerWidth - 64) / baseVp.width));
              setScale(Number(mobileFit.toFixed(2)));
            } catch {
              // Keep default scale if page viewport check fails
            }
          }
          setPdfDoc(doc);
          setNumPages(doc.numPages);
          const clampedInit = Math.min(Math.max(1, Number(initialPage) || 1), doc.numPages);
          setPageNumber(clampedInit);
          setPageInput(String(clampedInit));
        }

        // Load any previously cached extracted/OCR pages from MySQL
        try {
          const cached = await getCachedPdfPages(resource.id);
          if (!cancelled && Array.isArray(cached)) {
            const texts = {};
            const ocrs = {};
            for (const p of cached) {
              if (p.extractedText) texts[p.pageNumber] = p.extractedText;
              if (p.ocrTranscript) ocrs[p.pageNumber] = p.ocrTranscript;
            }
            setPageTextMap((prev) => ({ ...texts, ...prev }));
            setOcrTranscriptMap((prev) => ({ ...ocrs, ...prev }));
          }
        } catch {
          // Cache hydration is optional
        }
      } catch {
        if (!cancelled) {
          setPdfError('Could not render this PDF document inside the built-in viewer. You can still download or report a broken link.');
        }
      } finally {
        if (!cancelled) setPdfLoading(false);
      }
    }

    loadPdf();
    return () => {
      cancelled = true;
    };
  }, [resource?.id, pdfUrl, isPdf, isUploaded]);

  // Extract digital text for all pages lazily in background so document search & DOCUMENT scope work reliably
  useEffect(() => {
    let cancelled = false;
    if (!pdfDoc || numPages <= 0) return undefined;

    async function indexPages() {
      const limit = Math.min(numPages, 25);
      for (let p = 1; p <= limit; p += 1) {
        if (cancelled) return;
        try {
          const page = await pdfDoc.getPage(p);
          const tc = await page.getTextContent();
          const txt = tc.items.map((it) => it.str).join(' ').trim();
          if (!cancelled && txt) {
            setPageTextMap((prev) => (prev[p] ? prev : { ...prev, [p]: txt }));
          }
        } catch {
          // Ignore unreadable page
        }
      }
    }
    indexPages();
    return () => {
      cancelled = true;
    };
  }, [pdfDoc, numPages]);

  // Render active page canvas + aligned text layer cleanly without resetting scroll/zoom
  useEffect(() => {
    let cancelled = false;
    if (!pdfDoc) return undefined;

    async function renderPage() {
      setPageRendering(true);
      setPdfError('');
      try {
        if (renderTaskRef.current) {
          try {
            renderTaskRef.current.cancel();
            await renderTaskRef.current.promise;
          } catch {
            // Expected cancellation error from superseded page render
          }
          renderTaskRef.current = null;
        }
        if (cancelled) return;
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled) return;
        const viewport = page.getViewport({ scale });
        const canvas = canvasRef.current;
        if (canvas && !cancelled) {
          canvas.height = viewport.height;
          canvas.width = viewport.width;
          const ctx = canvas.getContext('2d');
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          const task = page.render({ canvasContext: ctx, viewport });
          renderTaskRef.current = task;
          await task.promise;
          if (renderTaskRef.current === task) {
            renderTaskRef.current = null;
          }
        }
        if (cancelled) return;
        const tc = await page.getTextContent();
        if (textLayerRef.current && !cancelled && typeof pdfjsLib.TextLayer === 'function') {
          const container = textLayerRef.current;
          container.innerHTML = '';
          container.style.setProperty('--total-scale-factor', `${viewport.scale}`);
          container.style.width = `${viewport.width}px`;
          container.style.height = `${viewport.height}px`;
          const layer = new pdfjsLib.TextLayer({
            textContentSource: tc,
            container,
            viewport,
          });
          await layer.render();
        }
        const extracted = tc.items.map((item) => item.str).join(' ').trim();
        if (!cancelled) {
          setPageTextMap((prev) => ({ ...prev, [pageNumber]: extracted }));
          if (extracted && !reviewerMode) {
            cachePdfPageText(resource.id, pageNumber, extracted).catch(() => {});
          }
        }
      } catch (err) {
        if (!cancelled && err?.name !== 'RenderingCancelledException') {
          setPdfError('Could not render this PDF page.');
        }
      } finally {
        if (!cancelled) setPageRendering(false);
      }
    }

    renderPage();
    setPageInput(String(pageNumber));
    setCroppedSelection(null);
    return () => {
      cancelled = true;
      renderTaskRef.current?.cancel?.();
    };
  }, [pdfDoc, pageNumber, scale, resource?.id, reviewerMode]);

  // Search matching pages inside document
  useEffect(() => {
    const q = docQuery.trim().toLowerCase();
    if (!q) {
      setMatchedPages([]);
      setMatchCursor(0);
      return;
    }
    const hits = [];
    for (let p = 1; p <= numPages; p += 1) {
      const combined = `${ocrTranscriptMap[p] || ''} ${pageTextMap[p] || ''}`.toLowerCase();
      if (combined.includes(q)) hits.push(p);
    }
    setMatchedPages(hits);
    setMatchCursor(0);
    if (hits.length > 0 && !hits.includes(pageNumber)) {
      setPageNumber(hits[0]);
    }
  }, [docQuery, pageTextMap, ocrTranscriptMap, numPages]);

  const currentDigitalText = pageTextMap[pageNumber] || '';
  const currentOcrText = ocrTranscriptMap[pageNumber] || '';
  const activePageReadableText = currentOcrText || currentDigitalText;

  const grantConsent = useCallback(() => {
    sessionStorage.setItem('openpath_pdf_ai_consent', '1');
    setConsentGranted(true);
  }, []);

  function fitToWidth() {
    const wrap = viewerStageWrapRef.current;
    if (!wrap || !canvasRef.current) return;
    const available = Math.max(320, wrap.clientWidth - 36);
    const currentWidth = canvasRef.current.width || 800;
    const unscaledWidth = currentWidth / scale;
    const nextScale = Math.max(0.6, Math.min(2.4, Number((available / unscaledWidth).toFixed(2))));
    setScale(nextScale);
  }

  function toggleFullscreen() {
    if (!shellRef.current) return;
    if (!document.fullscreenElement) {
      shellRef.current.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  async function handleDownloadPdf() {
    try {
      if (isUploaded) {
        const blob = await downloadUploadedPdfBlob(resource.id, true);
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = resource.originalFilename || `${resource.title}.pdf`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
      } else if (pdfUrl) {
        const link = document.createElement('a');
        link.href = pdfUrl;
        link.download = `${resource.title || 'document'}.pdf`;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        document.body.appendChild(link);
        link.click();
        link.remove();
      }
    } catch (err) {
      setPdfError(getApiErrorMessage(err, 'Could not download PDF document.'));
    }
  }

  function handleDownloadTranscript(text) {
    if (!text) return;
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${(resource?.title || 'notes').replace(/[^a-z0-9]+/gi, '-')}-page-${pageNumber}-transcript.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  function captureSnapshotDataUrl(rect = null) {
    const canvas = canvasRef.current;
    if (!canvas || canvas.width === 0 || canvas.height === 0) return null;
    try {
      if (!rect) {
        return canvas.toDataURL('image/png');
      }
      const off = document.createElement('canvas');
      const w = Math.max(24, Math.min(canvas.width - rect.x, rect.w));
      const h = Math.max(24, Math.min(canvas.height - rect.y, rect.h));
      off.width = w;
      off.height = h;
      off.getContext('2d').drawImage(canvas, rect.x, rect.y, w, h, 0, 0, w, h);
      return off.toDataURL('image/png');
    } catch {
      return null;
    }
  }

  // Rectangular area selection handlers
  function onStageMouseDown(e) {
    if (!regionMode || !canvasRef.current) return;
    const bounds = canvasRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(bounds.width, e.clientX - bounds.left));
    const y = Math.max(0, Math.min(bounds.height, e.clientY - bounds.top));
    setCroppedSelection(null);
    setDragBox({ startX: x, startY: y, curX: x, curY: y });
  }

  function onStageMouseMove(e) {
    if (!dragBox || !canvasRef.current) return;
    const bounds = canvasRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(bounds.width, e.clientX - bounds.left));
    const y = Math.max(0, Math.min(bounds.height, e.clientY - bounds.top));
    setDragBox((prev) => (prev ? { ...prev, curX: x, curY: y } : null));
  }

  function onStageMouseUp() {
    if (!dragBox || !canvasRef.current) return;
    const bounds = canvasRef.current.getBoundingClientRect();
    const rx = Math.min(dragBox.startX, dragBox.curX);
    const ry = Math.min(dragBox.startY, dragBox.curY);
    const rw = Math.abs(dragBox.curX - dragBox.startX);
    const rh = Math.abs(dragBox.curY - dragBox.startY);
    setDragBox(null);

    if (rw < 18 || rh < 18) return;

    const scaleX = canvasRef.current.width / bounds.width;
    const scaleY = canvasRef.current.height / bounds.height;
    const cropRect = {
      x: Math.round(rx * scaleX),
      y: Math.round(ry * scaleY),
      w: Math.round(rw * scaleX),
      h: Math.round(rh * scaleY),
    };
    const dataUrl = captureSnapshotDataUrl(cropRect);
    if (dataUrl) {
      setCroppedSelection({
        style: { left: rx, top: ry, width: rw, height: rh },
        dataUrl,
      });
      setScopeMode('SELECTION');
    }
  }

  async function handlePdfAiAction(actionType, questionText, forcedScope = null, customImageUrl = null) {
    const effectiveScope = forcedScope || scopeMode;
    const effectiveQuestion = (questionText || '').trim();
    if (!effectiveQuestion && actionType === 'CHAT') return;

    if (!consentGranted) {
      setChatOpen(true);
      setChatMinimised(false);
      setChatError('Click "Allow Private Document AI Analysis" above before sending this page to Gemini.');
      return;
    }

    setChatOpen(true);
    setChatMinimised(false);
    setChatError('');
    setChatLoading(true);

    const turnId = `pdf-msg-${Date.now()}-${++msgCounter.current}`;
    setMessages((prev) => [
      ...prev,
      {
        id: `${turnId}-u`,
        role: 'user',
        content: effectiveQuestion || actionType,
        pageNumber,
        scopeMode: effectiveScope,
      },
    ]);

    const snapshotUrl = customImageUrl
      || croppedSelection?.dataUrl
      || ((actionType === 'OCR_TRANSCRIBE' || actionType === 'EXPLAIN_DIAGRAM' || currentDigitalText.length < 40 || resource?.handwritten)
        ? captureSnapshotDataUrl(null)
        : null);

    const historyPayload = messages
      .filter((m) => m.content)
      .slice(-8)
      .map((m) => ({
        role: m.role === 'assistant' ? 'assistant' : 'user',
        content: m.content.slice(0, 2200),
      }));

    try {
      const res = await assistWithPdf({
        resourceId: resource.id,
        pageNumber,
        scopeMode: effectiveScope,
        actionType,
        targetLanguage,
        question: effectiveQuestion,
        currentPageText: currentDigitalText.slice(0, 7500),
        selectedText: (selectedText || '').slice(0, 2900),
        imageBase64: snapshotUrl || null,
        imageMimeType: 'image/png',
        consentGranted: true,
        history: historyPayload,
      });

      if (res.transcriptText && res.transcriptText.trim()) {
        setOcrTranscriptMap((prev) => ({ ...prev, [pageNumber]: res.transcriptText.trim() }));
      }
      if (actionType === 'TRANSLATE' && res.answer && !res.answer.startsWith('Live multimodal AI')) {
        setTranslatedTranscriptMap((prev) => ({ ...prev, [pageNumber]: res.answer }));
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `${turnId}-a`,
          role: 'assistant',
          content: res.aiConfigured ? res.answer : res.disclaimer,
          primaryPage: res.primaryPage || pageNumber,
          citedPages: res.citedPages || [pageNumber],
          targetLanguage: res.targetLanguage || targetLanguage,
          liveAi: Boolean(res.liveAi),
          modeLabel: res.modeLabel,
          disclaimer: res.disclaimer,
        },
      ]);
    } catch (err) {
      setChatError(getApiErrorMessage(err, 'Unable to reach PDF Study Assistant. Please retry.'));
    } finally {
      setChatLoading(false);
    }
  }

  function handleSpeakCleanText(rawText, lang = 'English') {
    setShowReadAloud(true);
    setSpeakRequest({
      text: cleanSpeechText(rawText),
      language: lang,
      nonce: Date.now(),
    });
  }

  async function handleSaveNoteFromChat(titleSuffix, content) {
    try {
      await savePersonalNote({
        resourceId: resource?.id || null,
        pageNumber,
        title: `${resource?.title || 'PDF Notes'} — ${titleSuffix}`,
        content,
        aiGenerated: true,
      });
      if (onNoteSaved) onNoteSaved();
      return true;
    } catch {
      return false;
    }
  }

  // Non-PDF Educational Resource View (Verified external link + Clean Description Read Aloud + Broken Link reporting)
  if (!isPdf) {
    const cleanDesc = cleanSpeechText(resource?.description || '');
    const isUnsafePlaceholder = /example\.(org|com|net)/i.test(resource?.resourceUrl || '');
    return (
      <section className="op-panel" aria-label="Educational resource reading view">
        <div className="op-panel-head">
          <div>
            <h2>Resource Overview</h2>
            <p className="op-muted-sm">Read carefully and open the verified educational source in a new tab.</p>
          </div>
          <div className="op-btn-row">
            <button
              type="button"
              className="op-btn op-btn-outline op-btn-xs"
              onClick={() => setA11yPanelOpen(true)}
            >
              <i className="bi bi-universal-access-circle" aria-hidden="true"></i> Reading Settings
            </button>
          </div>
        </div>

        <ReadAloudControls
          text={cleanDesc}
          selectedText={selectedText}
          title="Read Description Aloud"
          preferredLanguage={resource?.language || 'English'}
        />

        <div
          className="op-subcard"
          style={{ marginTop: 12 }}
          onMouseUp={() => {
            const sel = window.getSelection()?.toString()?.trim();
            if (sel) setSelectedText(sel);
          }}
        >
          <p style={{ margin: 0 }}>{resource?.description}</p>
        </div>

        {isUnsafePlaceholder ? (
          <div className="op-alert op-alert-danger" style={{ marginTop: 12 }} role="alert">
            <span>
              This legacy external URL uses a placeholder domain ({resource.resourceUrl}) and does not point to real learning content.
            </span>
          </div>
        ) : (
          <div className="op-btn-row" style={{ marginTop: 14 }}>
            <a
              href={resource?.resourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="op-btn op-btn-primary op-btn-sm"
            >
              Open External Resource
              <i className="bi bi-box-arrow-up-right" aria-hidden="true"></i>
            </a>
            {onReportBrokenLink && (
              <button
                type="button"
                className="op-btn op-btn-outline op-btn-sm"
                onClick={onReportBrokenLink}
              >
                <i className="bi bi-flag" aria-hidden="true"></i> Report Broken Link
              </button>
            )}
          </div>
        )}
      </section>
    );
  }

  // Distraction-Free Built-In PDF.js Reader + Optional Sliding Right AI Chatbot
  return (
    <div ref={shellRef} className={`op-pdf-shell ${chatOpen && !chatMinimised ? 'op-pdf-shell-with-chat' : ''}`}>
      <div className="op-pdf-reader-main">
        {/* Clean PDF Reader Toolbar */}
        <div className="op-pdf-toolbar" role="toolbar" aria-label="PDF Reader Controls">
          <div className="op-pdf-toolbar-left">
            <strong className="op-pdf-toolbar-title">{resource?.title}</strong>
            {resource?.handwritten ? (
              <span className="op-badge op-badge-warning">Handwritten Notes</span>
            ) : resource?.resourceCategory === 'Handwritten-Style Course Notes' ? (
              <span className="op-badge op-badge-cream">Handwritten-Style Study Notes</span>
            ) : null}
          </div>

          <div className="op-pdf-toolbar-controls">
            {numPages > 0 && (
              <div className="op-pdf-pager">
                <button
                  type="button"
                  className="op-btn op-btn-outline op-btn-xs"
                  aria-label="Previous PDF page"
                  disabled={pageNumber <= 1}
                  onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
                >
                  Prev
                </button>
                <form
                  className="op-pdf-page-jump"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const parsed = Number(pageInput);
                    if (parsed >= 1 && parsed <= numPages) {
                      setPageNumber(parsed);
                    } else {
                      setPageInput(String(pageNumber));
                    }
                  }}
                >
                  <label htmlFor="pdf-page-num" className="visually-hidden">Page number</label>
                  <input
                    id="pdf-page-num"
                    className="op-input op-input-xs op-pdf-page-input"
                    value={pageInput}
                    onChange={(e) => setPageInput(e.target.value)}
                  />
                  <span className="op-muted-xs">of {numPages}</span>
                </form>
                <button
                  type="button"
                  className="op-btn op-btn-outline op-btn-xs"
                  aria-label="Next PDF page"
                  disabled={pageNumber >= numPages}
                  onClick={() => setPageNumber((p) => Math.min(numPages, p + 1))}
                >
                  Next
                </button>
              </div>
            )}

            {numPages >= 30 && (
              <select
                aria-label="Jump to course chapter"
                className="op-input op-select op-input-xs"
                style={{ width: 'auto', maxWidth: 165 }}
                value={Math.min(10, Math.floor((pageNumber - 1) / 5) + 1)}
                onChange={(e) => {
                  const ch = Number(e.target.value);
                  const target = Math.min(numPages, (ch - 1) * 5 + 1);
                  setPageNumber(target);
                }}
              >
                {Array.from({ length: 10 }, (_, idx) => idx + 1).map((ch) => (
                  <option key={ch} value={ch}>
                    Ch {ch} (pp. {(ch - 1) * 5 + 1}–{ch * 5})
                  </option>
                ))}
              </select>
            )}

            <div className="op-pdf-zoom-group">
              <button
                type="button"
                className="op-btn op-btn-outline op-btn-xs"
                aria-label="Zoom out"
                onClick={() => setScale((s) => Math.max(0.6, Number((s - 0.15).toFixed(2))))}
              >
                -
              </button>
              <span className="op-muted-xs">{Math.round(scale * 100)}%</span>
              <button
                type="button"
                className="op-btn op-btn-outline op-btn-xs"
                aria-label="Zoom in"
                onClick={() => setScale((s) => Math.min(2.4, Number((s + 0.15).toFixed(2))))}
              >
                +
              </button>
              <button type="button" className="op-btn op-btn-outline op-btn-xs" onClick={fitToWidth}>
                Fit Width
              </button>
            </div>

            {!reviewerMode && (
              <>
                <button
                  type="button"
                  aria-pressed={regionMode}
                  className={`op-btn op-btn-xs ${regionMode ? 'op-btn-primary' : 'op-btn-outline'}`}
                  title="Drag a box over handwritten notes or diagrams to ask AI or convert to text"
                  onClick={() => {
                    setRegionMode((m) => !m);
                    setCroppedSelection(null);
                  }}
                >
                  <i className="bi bi-bounding-box-circles" aria-hidden="true"></i> Select Area
                </button>
                <button
                  type="button"
                  aria-pressed={showReadAloud}
                  className={`op-btn op-btn-xs ${showReadAloud ? 'op-btn-primary' : 'op-btn-outline'}`}
                  onClick={() => setShowReadAloud((v) => !v)}
                >
                  <i className="bi bi-volume-up" aria-hidden="true"></i> Read Aloud
                </button>
                {onBookmarkToggle && (
                  <button type="button" className="op-btn op-btn-outline op-btn-xs" onClick={onBookmarkToggle}>
                    <i className={`bi ${bookmarked ? 'bi-bookmark-fill' : 'bi-bookmark'}`} aria-hidden="true"></i>
                    {bookmarked ? 'Saved' : 'Bookmark'}
                  </button>
                )}
              </>
            )}

            <button type="button" className="op-btn op-btn-outline op-btn-xs" onClick={handleDownloadPdf}>
              <i className="bi bi-download" aria-hidden="true"></i> Download
            </button>
            <button type="button" className="op-btn op-btn-outline op-btn-xs" aria-label="Toggle fullscreen" onClick={toggleFullscreen}>
              <i className="bi bi-fullscreen" aria-hidden="true"></i>
            </button>
            <button type="button" className="op-btn op-btn-outline op-btn-xs" aria-label="Reading settings" onClick={() => setA11yPanelOpen(true)}>
              <i className="bi bi-universal-access-circle" aria-hidden="true"></i>
            </button>
          </div>
        </div>

        {/* Search inside PDF pages bar */}
        {numPages > 0 && (
          <div className="op-pdf-searchbar">
            <label htmlFor="op-pdf-search" className="visually-hidden">Search inside PDF document</label>
            <input
              id="op-pdf-search"
              type="search"
              className="op-input op-input-xs"
              placeholder="Search inside document..."
              value={docQuery}
              onChange={(e) => setDocQuery(e.target.value)}
            />
            {docQuery.trim() && (
              <div className="op-btn-row">
                <span className="op-muted-xs">
                  {matchedPages.length > 0 ? `Match on page ${matchedPages[matchCursor]} (${matchCursor + 1}/${matchedPages.length})` : 'No text matches found'}
                </span>
                {matchedPages.length > 1 && (
                  <>
                    <button
                      type="button"
                      className="op-btn op-btn-outline op-btn-xs"
                      onClick={() => {
                        const prevIdx = (matchCursor - 1 + matchedPages.length) % matchedPages.length;
                        setMatchCursor(prevIdx);
                        setPageNumber(matchedPages[prevIdx]);
                      }}
                    >
                      Prev match
                    </button>
                    <button
                      type="button"
                      className="op-btn op-btn-outline op-btn-xs"
                      onClick={() => {
                        const nextIdx = (matchCursor + 1) % matchedPages.length;
                        setMatchCursor(nextIdx);
                        setPageNumber(matchedPages[nextIdx]);
                      }}
                    >
                      Next match
                    </button>
                  </>
                )}
              </div>
            )}
            {regionMode && (
              <span className="op-badge op-badge-teal">
                Drag a rectangle over any handwritten paragraph or diagram below
              </span>
            )}
          </div>
        )}

        {/* Clean Read Aloud Bar (Toggled cleanly, reads ONLY real document content) */}
        {showReadAloud && !reviewerMode && (
          <ReadAloudControls
            text={activePageReadableText}
            selectedText={selectedText}
            title={`Read Aloud (PDF Page ${pageNumber})`}
            preferredLanguage={resource?.language || 'English'}
            externalSpeakRequest={speakRequest}
          />
        )}

        {pdfLoading && <div className="op-panel"><p className="op-muted-sm">Loading PDF document...</p></div>}
        {pdfError && <div className="op-alert op-alert-danger" role="alert">{pdfError}</div>}

        {pdfDoc && !pageRendering && !activePageReadableText && (
          <div className="op-alert op-alert-warning" role="status">
            <div>
              <strong>Scanned / Handwritten Page {pageNumber}:</strong>{' '}
              {reviewerMode
                ? 'Image-based handwritten page detected. Inspect handwriting readability, margins, and diagram clarity below before approving.'
                : <>No digital text layer detected on this page. Click the bottom-right AI chatbot button or use <strong>Select Area</strong> to recognise handwriting with Gemini.</>}
            </div>
          </div>
        )}

        {/* Primary Full-Width PDF Reading Viewport */}
        {pdfDoc && (
          <div ref={viewerStageWrapRef} className="op-pdf-viewport-wrap">

            <div
              className={`op-pdf-stage ${regionMode ? 'op-pdf-stage-select' : ''}`}
              onMouseDown={onStageMouseDown}
              onMouseMove={onStageMouseMove}
              onMouseUp={onStageMouseUp}
            >
              <canvas ref={canvasRef} className="op-pdf-canvas" aria-label={`PDF page ${pageNumber}`} />
              {!regionMode && (
                <div
                  ref={textLayerRef}
                  className="op-pdf-text-layer"
                  aria-label={`Selectable PDF text page ${pageNumber}`}
                  onMouseUp={() => {
                    const s = window.getSelection()?.toString()?.trim();
                    if (s) {
                      setSelectedText(s);
                      setScopeMode('SELECTION');
                    }
                  }}
                />
              )}

              {dragBox && (
                <div
                  className="op-pdf-marquee"
                  style={{
                    left: `${Math.min(dragBox.startX, dragBox.curX)}px`,
                    top: `${Math.min(dragBox.startY, dragBox.curY)}px`,
                    width: `${Math.abs(dragBox.curX - dragBox.startX)}px`,
                    height: `${Math.abs(dragBox.curY - dragBox.startY)}px`,
                  }}
                />
              )}

              {croppedSelection && (
                <div className="op-pdf-marquee-done" style={croppedSelection.style}>
                  <div className="op-selection-popover op-pdf-region-menu" role="toolbar" aria-label="Selected PDF region actions">
                    <button
                      type="button"
                      className="op-selection-btn op-selection-btn-primary"
                      onClick={() => handlePdfAiAction('CHAT', 'Explain the handwritten notes or diagram inside this selected region.', 'SELECTION', croppedSelection.dataUrl)}
                    >
                      Ask AI
                    </button>
                    <button
                      type="button"
                      className="op-selection-btn"
                      onClick={() => handlePdfAiAction('EXPLAIN_SIMPLE', 'Explain this selected area simply.', 'SELECTION', croppedSelection.dataUrl)}
                    >
                      Explain
                    </button>
                    <button
                      type="button"
                      className="op-selection-btn"
                      onClick={() => handlePdfAiAction('TRANSLATE', `Translate this selected content into ${targetLanguage}.`, 'SELECTION', croppedSelection.dataUrl)}
                    >
                      Translate
                    </button>
                    <button
                      type="button"
                      className="op-selection-btn"
                      onClick={() => handlePdfAiAction('OCR_TRANSCRIBE', 'Convert this selected handwriting into readable digital text.', 'SELECTION', croppedSelection.dataUrl)}
                    >
                      Convert to Text
                    </button>
                    <button
                      type="button"
                      className="op-selection-btn"
                      onClick={() => {
                        if (activePageReadableText) {
                          handleSpeakCleanText(activePageReadableText, resource?.language || 'English');
                        } else {
                          handlePdfAiAction('OCR_TRANSCRIBE', 'Convert this selected handwriting into text so I can listen to it.', 'SELECTION', croppedSelection.dataUrl);
                        }
                      }}
                    >
                      Read Aloud
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {pdfDoc && activePageReadableText && (
          <details className="op-extracted-text">
            <summary>Accessible Page Text &amp; OCR Transcript (Page {pageNumber})</summary>
            <p
              onMouseUp={() => {
                const s = window.getSelection()?.toString()?.trim();
                if (s) {
                  setSelectedText(s);
                  setScopeMode('SELECTION');
                }
              }}
            >
              {activePageReadableText}
            </p>
          </details>
        )}
      </div>

      {/* Right Sliding AI Chatbot & 58px Bottom-Right Circular Button (Learners only) */}
      {!reviewerMode && (
        <PdfFloatingChatbot
          resource={resource}
          pageNumber={pageNumber}
          numPages={numPages}
          open={chatOpen}
          onOpenChange={setChatOpen}
          minimised={chatMinimised}
          onMinimisedChange={setChatMinimised}
          expanded={chatExpanded}
          onExpandedChange={setChatExpanded}
          scopeMode={scopeMode}
          onScopeModeChange={setScopeMode}
          targetLanguage={targetLanguage}
          onTargetLanguageChange={setTargetLanguage}
          consentGranted={consentGranted}
          onGrantConsent={grantConsent}
          selectedText={selectedText}
          selectedImageDataUrl={croppedSelection?.dataUrl || null}
          onClearSelection={() => {
            setSelectedText('');
            setCroppedSelection(null);
            setScopeMode('PAGE');
          }}
          messages={messages}
          loading={chatLoading}
          error={chatError}
          pageTranscript={activePageReadableText}
          translatedTranscript={translatedTranscriptMap[pageNumber] || ''}
          currentPageText={activePageReadableText}
          onJumpToPage={(p) => {
            if (p >= 1 && p <= (numPages || 999)) {
              setPageNumber(p);
            }
          }}
          onSendAction={(act, q, scopeOverride) => handlePdfAiAction(act, q, scopeOverride)}
          onVoiceExchangeComplete={({ question, response }) => {
            const turnId = `pdf-voice-${Date.now()}-${++msgCounter.current}`;
            setMessages((prev) => [
              ...prev,
              {
                id: `${turnId}-u`,
                role: 'user',
                content: question,
                pageNumber,
                scopeMode: 'VOICE',
              },
              {
                id: `${turnId}-a`,
                role: 'assistant',
                content: response.visualAnswer || response.spokenAnswer,
                primaryPage: pageNumber,
                citedPages: response.citedPages?.length ? response.citedPages : (response.onTopic ? [pageNumber] : []),
                targetLanguage: response.responseLanguage || targetLanguage,
                liveAi: Boolean(response.liveAi),
                modeLabel: response.modeLabel,
                disclaimer: response.disclaimer,
              },
            ]);
          }}
          onClearConversation={() => {
            setMessages([]);
            setChatError('');
          }}
          onSpeakText={handleSpeakCleanText}
          onSaveToNotes={handleSaveNoteFromChat}
          onDownloadTranscript={handleDownloadTranscript}
        />
      )}
    </div>
  );
}
