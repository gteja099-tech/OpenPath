import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import * as pdfjsLib from 'pdfjs-dist';
import WorkspaceLayout from '../../components/WorkspaceLayout';
import {
  checkDuplicateUrl,
  checkExternalUrl,
  deleteCaption,
  deleteTranscript,
  getResourceDetail,
  submitResource,
  updateAndResubmitResource,
  uploadCaptionFile,
  uploadPdfResource,
  uploadTranscriptFile,
} from '../../api/resourceApi';
import { getApiErrorMessage, getApiFieldErrors } from '../../utils/apiError';
import { parseTranscriptSegments } from '../../utils/transcriptParser';

pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

const FORMATS = ['PDF', 'TEXT_TUTORIAL', 'VIDEO', 'BOOK', 'ARTICLE', 'AUDIO', 'WEBSITE', 'PRACTICE'];
const LEVELS = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'];
const LANGUAGES = ['English', 'Telugu', 'Hindi', 'Tamil', 'Kannada', 'Malayalam', 'Marathi', 'Bengali'];
const PDF_CATEGORIES = [
  'Handwritten Classroom Notes',
  'Scanned Lecture Notes',
  'Digital Educational PDF',
  'Programming Notes',
  'Revision Notes',
  'Diagram & Flowchart Notes',
];

export default function AddResourcePage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [submissionMethod, setSubmissionMethod] = useState('EXTERNAL_URL'); // EXTERNAL_URL | FILE_UPLOAD

  const [form, setForm] = useState({
    title: '',
    description: '',
    subject: '',
    topic: '',
    resourceCategory: 'Handwritten Classroom Notes',
    handwritten: false,
    ownershipConfirmed: false,
    language: 'English',
    difficultyLevel: 'BEGINNER',
    format: 'TEXT_TUTORIAL',
    estimatedDurationMinutes: 25,
    resourceUrl: '',
    fileSizeKb: '',
    lowBandwidthFriendly: true,
    hasCaptions: false,
    hasTranscript: true,
    keyboardNavigable: true,
    altTextProvided: true,
    readableContrast: true,
    accessibleFormat: true,
    accessibilityNotes: '',
    contentLicense: 'Open Educational Resource / External Link',
    transcriptSourceType: 'NONE',
    captionSourceType: 'NONE',
    transcriptLanguage: 'English',
    transcriptFileFormat: 'TXT',
    transcriptContent: '',
    externalTranscriptUrl: '',
    captionLanguage: 'English',
    captionFileFormat: 'VTT',
    captionContent: '',
    externalCaptionUrl: '',
  });

  // PDF upload state
  const [pdfFile, setPdfFile] = useState(null);
  const [pdfMeta, setPdfMeta] = useState(null); // { name, sizeKb, pageCount }
  const [dragOver, setDragOver] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const pdfInputRef = useRef(null);
  const previewCanvasRef = useRef(null);

  const [savedTranscripts, setSavedTranscripts] = useState([]);
  const [savedCaptions, setSavedCaptions] = useState([]);
  const [transcriptUploadFile, setTranscriptUploadFile] = useState(null);
  const [captionUploadFile, setCaptionUploadFile] = useState(null);
  const [linkCheckResult, setLinkCheckResult] = useState(null);
  const [duplicateResult, setDuplicateResult] = useState(null);
  const [checkingLink, setCheckingLink] = useState(false);

  const [reviewerFeedback, setReviewerFeedback] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [trackStatus, setTrackStatus] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isEdit) return;
    async function loadExisting() {
      try {
        const detail = await getResourceDetail(id);
        const r = detail.resource;
        setReviewerFeedback(r.reviewerFeedback || '');
        setSavedTranscripts(detail.transcripts || []);
        setSavedCaptions(detail.captions || []);
        if (r.submissionMethod === 'FILE_UPLOAD') {
          setSubmissionMethod('FILE_UPLOAD');
          setPdfMeta({
            name: r.originalFilename || 'Uploaded PDF Document',
            sizeKb: r.fileSizeKb || 0,
            pageCount: r.pageCount || null,
          });
        }
        setForm((prev) => ({
          ...prev,
          title: r.title || '',
          description: r.description || '',
          subject: r.subject || r.topic || '',
          topic: r.topic || '',
          resourceCategory: r.resourceCategory || 'Digital Educational PDF',
          handwritten: Boolean(r.handwritten),
          ownershipConfirmed: Boolean(r.ownershipConfirmed),
          language: r.language || 'English',
          difficultyLevel: r.difficultyLevel || 'BEGINNER',
          format: r.format || 'TEXT_TUTORIAL',
          estimatedDurationMinutes: r.estimatedDurationMinutes || 25,
          resourceUrl: r.resourceUrl || '',
          fileSizeKb: r.fileSizeKb ?? '',
          lowBandwidthFriendly: Boolean(r.lowBandwidthFriendly),
          hasCaptions: Boolean(r.hasCaptions),
          hasTranscript: Boolean(r.hasTranscript),
          keyboardNavigable: Boolean(r.keyboardNavigable),
          altTextProvided: Boolean(r.altTextProvided),
          readableContrast: Boolean(r.readableContrast),
          accessibleFormat: Boolean(r.accessibleFormat),
          accessibilityNotes: r.accessibilityNotes || '',
          contentLicense: r.contentLicense || '',
          transcriptSourceType: r.transcriptSourceType || (r.hasTranscript ? 'EXTERNAL_AVAILABLE' : 'NONE'),
          captionSourceType: r.captionSourceType || (r.hasCaptions ? 'EXTERNAL_AVAILABLE' : 'NONE'),
          transcriptLanguage: detail.transcripts?.[0]?.language || r.language || 'English',
          transcriptFileFormat: detail.transcripts?.[0]?.fileFormat || 'TXT',
          transcriptContent: detail.transcripts?.[0]?.content || '',
          externalTranscriptUrl: detail.transcripts?.[0]?.externalUrl || '',
          captionLanguage: detail.captions?.[0]?.language || r.language || 'English',
          captionFileFormat: detail.captions?.[0]?.fileFormat || 'VTT',
          captionContent: detail.captions?.[0]?.content || '',
          externalCaptionUrl: detail.captions?.[0]?.externalUrl || '',
        }));
      } catch (err) {
        setError(getApiErrorMessage(err, 'Could not load existing resource.'));
      }
    }
    loadExisting();
  }, [id, isEdit]);

  const transcriptPreview = useMemo(
    () => parseTranscriptSegments(form.transcriptContent, form.transcriptFileFormat),
    [form.transcriptContent, form.transcriptFileFormat]
  );

  const captionPreview = useMemo(
    () => parseTranscriptSegments(form.captionContent, form.captionFileFormat),
    [form.captionContent, form.captionFileFormat]
  );

  function switchSubmissionMethod(method) {
    setSubmissionMethod(method);
    setError('');
    setFieldErrors({});
    if (method === 'FILE_UPLOAD') {
      setForm((prev) => ({
        ...prev,
        format: 'PDF',
        contentLicense: 'Student-shared educational PDF (OpenPath Permitted Upload)',
      }));
    }
  }

  async function inspectSelectedPdf(file) {
    setError('');
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      setError('Only PDF documents (.pdf) are supported.');
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      setError('PDF exceeds the 20 MB maximum file size.');
      return;
    }
    if (file.size < 100) {
      setError('Uploaded PDF file appears empty.');
      return;
    }

    setPdfFile(file);
    const sizeKb = Math.max(1, Math.round(file.size / 1024));
    let detectedPages = null;

    try {
      const buffer = await file.arrayBuffer();
      const doc = await pdfjsLib.getDocument({ data: buffer }).promise;
      detectedPages = doc.numPages;

      setPdfMeta({ name: file.name, sizeKb, pageCount: detectedPages });
      setForm((prev) => ({
        ...prev,
        format: 'PDF',
        fileSizeKb: sizeKb,
        accessibleFormat: true,
      }));

      // Render Page 1 preview thumbnail
      setTimeout(async () => {
        try {
          const canvas = previewCanvasRef.current;
          if (!canvas) return;
          const page = await doc.getPage(1);
          const vp = page.getViewport({ scale: 0.45 });
          canvas.width = vp.width;
          canvas.height = vp.height;
          await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
        } catch {
          // Non-fatal if canvas preview cannot render
        }
      }, 60);
    } catch {
      setError('The selected file could not be opened as a valid PDF. Check that it is not corrupted or password-locked.');
      setPdfFile(null);
      setPdfMeta(null);
    }
  }

  function clearSelectedPdf() {
    setPdfFile(null);
    setPdfMeta(null);
    setUploadProgress(0);
    if (pdfInputRef.current) {
      pdfInputRef.current.value = '';
    }
  }

  function handleFormatChange(nextFormat) {
    setForm((prev) => ({
      ...prev,
      format: nextFormat,
      hasTranscript: nextFormat === 'VIDEO' ? prev.transcriptSourceType !== 'NONE' : prev.hasTranscript,
      hasCaptions: nextFormat === 'VIDEO' ? prev.captionSourceType !== 'NONE' : prev.hasCaptions,
    }));
  }

  function handleTranscriptSourceChange(src) {
    setForm((prev) => ({ ...prev, transcriptSourceType: src, hasTranscript: src !== 'NONE' }));
  }

  function handleCaptionSourceChange(src) {
    setForm((prev) => ({ ...prev, captionSourceType: src, hasCaptions: src !== 'NONE' }));
  }

  function handleFileRead(event, kind) {
    setError('');
    const file = event.target.files?.[0];
    if (!file) return;

    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (kind === 'transcript' && !['txt', 'srt', 'vtt'].includes(ext)) {
      setError('Transcript file must end with .txt, .srt, or .vtt.');
      return;
    }
    if (kind === 'caption' && !['vtt', 'srt'].includes(ext)) {
      setError('Caption file must end with .vtt or .srt.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('File exceeds the 2 MB maximum upload size.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      if (!text.trim()) {
        setError('Uploaded file appears empty.');
        return;
      }
      if (kind === 'transcript') {
        setTranscriptUploadFile(file);
        setForm((prev) => ({
          ...prev,
          transcriptSourceType: 'INSIDE_OPENPATH',
          hasTranscript: true,
          transcriptFileFormat: ext.toUpperCase(),
          transcriptContent: text,
        }));
      } else {
        setCaptionUploadFile(file);
        setForm((prev) => ({
          ...prev,
          captionSourceType: 'INSIDE_OPENPATH',
          hasCaptions: true,
          captionFileFormat: ext.toUpperCase(),
          captionContent: text,
        }));
      }
    };
    reader.readAsText(file);
  }

  async function handleCheckUrlAndDuplicate() {
    if (!form.resourceUrl.trim()) {
      setError('Enter a resource URL first.');
      return;
    }
    setCheckingLink(true);
    setError('');
    try {
      const [urlRes, dupRes] = await Promise.all([
        checkExternalUrl(form.resourceUrl.trim(), true),
        checkDuplicateUrl(form.resourceUrl.trim(), isEdit ? Number(id) : undefined),
      ]);
      setLinkCheckResult(urlRes);
      setDuplicateResult(dupRes);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not verify link.'));
    } finally {
      setCheckingLink(false);
    }
  }

  async function handleImmediateUploadTrack(kind) {
    if (!isEdit) return;
    setError('');
    setTrackStatus('');
    try {
      if (kind === 'transcript' && transcriptUploadFile) {
        await uploadTranscriptFile(id, form.transcriptLanguage, transcriptUploadFile);
        setTranscriptUploadFile(null);
        setTrackStatus('Transcript file uploaded.');
      } else if (kind === 'caption' && captionUploadFile) {
        await uploadCaptionFile(id, form.captionLanguage, captionUploadFile);
        setCaptionUploadFile(null);
        setTrackStatus('Caption file uploaded.');
      }
      const refreshed = await getResourceDetail(id);
      setSavedTranscripts(refreshed.transcripts || []);
      setSavedCaptions(refreshed.captions || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not upload track.'));
    }
  }

  async function handleDeleteSavedTrack(kind, trackId) {
    if (!isEdit) return;
    setError('');
    try {
      if (kind === 'transcript') {
        await deleteTranscript(id, trackId);
      } else {
        await deleteCaption(id, trackId);
      }
      const refreshed = await getResourceDetail(id);
      setSavedTranscripts(refreshed.transcripts || []);
      setSavedCaptions(refreshed.captions || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not remove track.'));
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setFieldErrors({});

    if (submissionMethod === 'FILE_UPLOAD' && !isEdit) {
      if (!pdfFile) {
        setError('Please select or drag-and-drop a PDF file to upload.');
        return;
      }
      if (!form.ownershipConfirmed) {
        setError('Please confirm that these are your own notes or that you have permission to share them.');
        return;
      }

      setSubmitting(true);
      setUploadProgress(5);
      try {
        const fd = new FormData();
        fd.append('file', pdfFile);
        fd.append('title', form.title.trim());
        fd.append('description', form.description.trim());
        fd.append('subject', (form.subject || form.topic).trim());
        fd.append('topic', (form.topic || form.subject).trim());
        fd.append('language', form.language.trim());
        fd.append('difficultyLevel', form.difficultyLevel);
        fd.append('estimatedDurationMinutes', String(Number(form.estimatedDurationMinutes) || 20));
        fd.append('resourceCategory', form.resourceCategory);
        fd.append('handwritten', String(Boolean(form.handwritten)));
        fd.append('ownershipConfirmed', String(Boolean(form.ownershipConfirmed)));
        if (pdfMeta?.pageCount) fd.append('pageCount', String(pdfMeta.pageCount));
        fd.append('lowBandwidthFriendly', String(Boolean(form.lowBandwidthFriendly)));
        fd.append('accessibleFormat', String(Boolean(form.accessibleFormat)));
        fd.append('keyboardNavigable', String(Boolean(form.keyboardNavigable)));
        fd.append('altTextProvided', String(Boolean(form.altTextProvided)));
        fd.append('readableContrast', String(Boolean(form.readableContrast)));
        if (form.accessibilityNotes) fd.append('accessibilityNotes', form.accessibilityNotes);
        if (form.contentLicense) fd.append('contentLicense', form.contentLicense);

        await uploadPdfResource(fd, (evt) => {
          if (evt.total) {
            setUploadProgress(Math.min(99, Math.round((evt.loaded * 100) / evt.total)));
          }
        });
        setUploadProgress(100);
        navigate('/contributor/submissions');
      } catch (err) {
        setError(getApiErrorMessage(err, 'Could not upload PDF document.'));
        setFieldErrors(getApiFieldErrors(err));
        setUploadProgress(0);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (form.format === 'VIDEO') {
      if (form.transcriptSourceType === 'INSIDE_OPENPATH' && !form.transcriptContent.trim() && savedTranscripts.length === 0) {
        setError('Provide transcript text or upload a .txt/.srt/.vtt file before claiming an inside-OpenPath transcript.');
        return;
      }
      if (form.captionSourceType === 'INSIDE_OPENPATH' && !form.captionContent.trim() && savedCaptions.length === 0) {
        setError('Upload or paste valid .vtt/.srt caption cues before claiming inside-OpenPath captions.');
        return;
      }
    }

    setSubmitting(true);

    const payload = {
      ...form,
      estimatedDurationMinutes: Number(form.estimatedDurationMinutes),
      fileSizeKb: form.fileSizeKb ? Number(form.fileSizeKb) : null,
      transcriptContent: form.transcriptSourceType === 'INSIDE_OPENPATH' ? form.transcriptContent : null,
      externalTranscriptUrl: form.transcriptSourceType === 'EXTERNAL_AVAILABLE' ? form.externalTranscriptUrl : null,
      captionContent: form.captionSourceType === 'INSIDE_OPENPATH' ? form.captionContent : null,
      externalCaptionUrl: form.captionSourceType === 'EXTERNAL_AVAILABLE' ? form.externalCaptionUrl : null,
    };

    try {
      let saved;
      if (isEdit) {
        saved = await updateAndResubmitResource(id, payload);
      } else {
        saved = await submitResource(payload);
      }

      if (form.format === 'VIDEO' && saved?.id) {
        if (transcriptUploadFile) {
          await uploadTranscriptFile(saved.id, form.transcriptLanguage, transcriptUploadFile);
        }
        if (captionUploadFile) {
          await uploadCaptionFile(saved.id, form.captionLanguage, captionUploadFile);
        }
      }

      navigate('/contributor/submissions');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not submit resource.'));
      setFieldErrors(getApiFieldErrors(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <WorkspaceLayout
      eyebrow="Resource Catalogue & Handwritten Notes Sharing"
      title={isEdit ? 'Edit & Resubmit Resource' : 'Share Educational Resource or Handwritten Notes'}
      subtitle="Submit a verified external link or upload your own handwritten classroom notes PDF. All submissions pass reviewer audit before learners discover them."
    >
      {error && <div className="op-alert op-alert-danger" role="alert">{error}</div>}
      {trackStatus && <div className="op-alert op-alert-success" role="status">{trackStatus}</div>}
      {reviewerFeedback && (
        <div className="op-alert op-alert-warning" role="status">
          <strong>Reviewer feedback:</strong> {reviewerFeedback}
        </div>
      )}

      {!isEdit && (
        <div className="op-panel op-method-switch" role="tablist" aria-label="Resource submission method">
          <button
            type="button"
            role="tab"
            aria-selected={submissionMethod === 'EXTERNAL_URL'}
            className={`op-method-tab ${submissionMethod === 'EXTERNAL_URL' ? 'op-method-tab-active' : ''}`}
            onClick={() => switchSubmissionMethod('EXTERNAL_URL')}
          >
            <i className="bi bi-link-45deg" aria-hidden="true"></i>
            <div>
              <strong>External Resource URL</strong>
              <span>Share verified Oracle, Dev.java, MDN, Spring, or video links</span>
            </div>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={submissionMethod === 'FILE_UPLOAD'}
            className={`op-method-tab ${submissionMethod === 'FILE_UPLOAD' ? 'op-method-tab-active' : ''}`}
            onClick={() => switchSubmissionMethod('FILE_UPLOAD')}
          >
            <i className="bi bi-file-earmark-arrow-up" aria-hidden="true"></i>
            <div>
              <strong>Upload Educational Material (PDF)</strong>
              <span>Upload handwritten classroom scans, diagrams, or study notes PDFs</span>
            </div>
          </button>
        </div>
      )}

      <form className="op-panel" onSubmit={handleSubmit}>
        <div className="op-form-section">
          <h2>1. Basic Details</h2>
          <div className="op-filter-grid">
            <div className="op-field">
              <label htmlFor="res-title">Resource title</label>
              <input id="res-title" className="op-input" placeholder="e.g. Java Arrays – Handwritten Classroom Notes" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
              {fieldErrors.title && <p className="op-field-error">{fieldErrors.title}</p>}
            </div>
            {submissionMethod === 'FILE_UPLOAD' && (
              <div className="op-field">
                <label htmlFor="res-subject">Subject</label>
                <input id="res-subject" className="op-input" placeholder="e.g. Java Programming, DBMS, Python" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} required />
              </div>
            )}
            <div className="op-field">
              <label htmlFor="res-topic">Topic</label>
              <input id="res-topic" className="op-input" placeholder="e.g. Java Arrays, Loops, SQL Joins" value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })} required />
              {fieldErrors.topic && <p className="op-field-error">{fieldErrors.topic}</p>}
            </div>
            <div className="op-field">
              <label htmlFor="res-lang">Language</label>
              <input id="res-lang" className="op-input" placeholder="e.g. English, Telugu, Hindi" value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value })} required />
            </div>
            <div className="op-field">
              <label htmlFor="res-diff">Difficulty level</label>
              <select id="res-diff" className="op-input op-select" value={form.difficultyLevel} onChange={(e) => setForm({ ...form, difficultyLevel: e.target.value })}>
                {LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
              </select>
            </div>
          </div>

          <div className="op-field">
            <label htmlFor="res-desc">Description</label>
            <textarea id="res-desc" rows={3} className="op-input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required />
            {fieldErrors.description && <p className="op-field-error">{fieldErrors.description}</p>}
          </div>
        </div>

        {submissionMethod === 'FILE_UPLOAD' ? (
          <div className="op-form-section" aria-label="PDF document upload">
            <h2>2. Upload Handwritten or Digital PDF</h2>

            {!isEdit && (
              <div
                className={`op-dropzone ${dragOver ? 'op-dropzone-active' : ''}`}
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  const dropped = e.dataTransfer.files?.[0];
                  if (dropped) inspectSelectedPdf(dropped);
                }}
              >
                <input
                  ref={pdfInputRef}
                  id="res-pdf-file"
                  type="file"
                  accept=".pdf,application/pdf"
                  className="visually-hidden"
                  onChange={(e) => inspectSelectedPdf(e.target.files?.[0])}
                />

                {!pdfFile ? (
                  <div className="op-dropzone-empty">
                    <i className="bi bi-cloud-arrow-up" aria-hidden="true"></i>
                    <p><strong>Drag &amp; drop your scanned or digital PDF here</strong></p>
                    <p className="op-muted-sm">Handwritten notes, scanned notebook pages, diagrams, or revision PDFs (max 20 MB)</p>
                    <button
                      type="button"
                      className="op-btn op-btn-outline op-btn-sm"
                      onClick={() => pdfInputRef.current?.click()}
                    >
                      Browse PDF File
                    </button>
                  </div>
                ) : (
                  <div className="op-pdf-upload-preview">
                    <canvas ref={previewCanvasRef} className="op-pdf-thumb-canvas" aria-label="Uploaded PDF first page preview" />
                    <div className="op-pdf-upload-meta">
                      <p><strong>{pdfMeta?.name}</strong></p>
                      <p className="op-muted-sm">
                        File size: <strong>{pdfMeta?.sizeKb} KB</strong>
                        {pdfMeta?.pageCount ? <> · Pages: <strong>{pdfMeta.pageCount}</strong></> : null}
                      </p>
                      <div className="op-btn-row">
                        <button type="button" className="op-btn op-btn-outline op-btn-xs" onClick={() => pdfInputRef.current?.click()}>
                          Replace File
                        </button>
                        <button type="button" className="op-btn op-btn-ghost op-btn-xs" onClick={clearSelectedPdf}>
                          Remove
                        </button>
                      </div>
                      {uploadProgress > 0 && (
                        <div className="op-progress-wrap" aria-label={`Upload progress ${uploadProgress}%`}>
                          <div className="op-progress-track">
                            <div className="op-progress-fill" style={{ width: `${uploadProgress}%` }} />
                          </div>
                          <span className="op-muted-xs">Uploading: {uploadProgress}%</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {isEdit && pdfMeta && (
              <div className="op-subcard">
                <p><strong>Stored PDF:</strong> {pdfMeta.name} ({pdfMeta.sizeKb} KB{pdfMeta.pageCount ? `, ${pdfMeta.pageCount} pages` : ''})</p>
              </div>
            )}

            <div className="op-filter-grid">
              <div className="op-field">
                <label htmlFor="res-cat">Resource category</label>
                <select id="res-cat" className="op-input op-select" value={form.resourceCategory} onChange={(e) => setForm({ ...form, resourceCategory: e.target.value })}>
                  {PDF_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="op-field">
                <label htmlFor="res-dur-pdf">Estimated study duration (minutes)</label>
                <input id="res-dur-pdf" type="number" min="1" className="op-input" value={form.estimatedDurationMinutes} onChange={(e) => setForm({ ...form, estimatedDurationMinutes: e.target.value })} required />
              </div>
              <div className="op-field">
                <label htmlFor="res-lic-pdf">License / permission note</label>
                <input id="res-lic-pdf" className="op-input" value={form.contentLicense} onChange={(e) => setForm({ ...form, contentLicense: e.target.value })} />
              </div>
            </div>

            <div className="op-subcard">
              <label className="op-check-label">
                <input
                  id="res-handwritten"
                  type="checkbox"
                  checked={form.handwritten}
                  onChange={(e) => setForm({ ...form, handwritten: e.target.checked })}
                />
                <span><strong>Handwritten classroom notes</strong> (enables multimodal Gemini handwriting recognition &amp; Handwritten filter in Explore Resources)</span>
              </label>

              <label className="op-check-label" style={{ marginTop: 10 }}>
                <input
                  id="res-ownership"
                  type="checkbox"
                  checked={form.ownershipConfirmed}
                  onChange={(e) => setForm({ ...form, ownershipConfirmed: e.target.checked })}
                />
                <span><strong>Content ownership confirmation:</strong> I confirm these notes are my own work or permitted for educational sharing, and private personal notes stay private unless explicitly shared here.</span>
              </label>
            </div>
          </div>
        ) : (
          <div className="op-form-section">
            <h2>2. Format, Verified Link &amp; Duplicate / Placeholder Check</h2>
            <div className="op-filter-grid">
              <div className="op-field">
                <label htmlFor="res-fmt">Resource format</label>
                <select id="res-fmt" className="op-input op-select" value={form.format} onChange={(e) => handleFormatChange(e.target.value)}>
                  {FORMATS.map((f) => <option key={f} value={f}>{f.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="op-field">
                <label htmlFor="res-dur">Estimated duration (minutes)</label>
                <input id="res-dur" type="number" min="1" className="op-input" value={form.estimatedDurationMinutes} onChange={(e) => setForm({ ...form, estimatedDurationMinutes: e.target.value })} required />
              </div>
              <div className="op-field">
                <label htmlFor="res-url">
                  {form.format === 'VIDEO' ? 'Video URL (YouTube, Vimeo, or direct .mp4)' : 'Educational Resource URL (Oracle, Dev.java, MDN, Spring, Python, etc.)'}
                </label>
                <input
                  id="res-url"
                  className="op-input"
                  placeholder="https://docs.oracle.com/..."
                  value={form.resourceUrl}
                  onChange={(e) => {
                    setForm({ ...form, resourceUrl: e.target.value });
                    setLinkCheckResult(null);
                    setDuplicateResult(null);
                  }}
                  required
                />
                {fieldErrors.resourceUrl && <p className="op-field-error">{fieldErrors.resourceUrl}</p>}
              </div>
              <div className="op-field">
                <label htmlFor="res-size">File size (KB, optional)</label>
                <input id="res-size" type="number" min="1" className="op-input" placeholder="e.g. 180" value={form.fileSizeKb} onChange={(e) => setForm({ ...form, fileSizeKb: e.target.value })} />
              </div>
            </div>

            <div className="op-inline-actions">
              <button
                type="button"
                className="op-btn op-btn-outline op-btn-sm"
                disabled={checkingLink}
                onClick={handleCheckUrlAndDuplicate}
              >
                {checkingLink ? 'Checking URL...' : 'Verify Link Safety & Check Duplicates'}
              </button>
            </div>

            {linkCheckResult && (
              <div className={`op-alert ${linkCheckResult.safe ? 'op-alert-success' : 'op-alert-danger'}`} role="status">
                <strong>{linkCheckResult.status}:</strong> {linkCheckResult.message}
                {linkCheckResult.videoExternalId && ` (Video ID: ${linkCheckResult.videoExternalId})`}
              </div>
            )}

            {duplicateResult?.duplicateFound && (
              <div className="op-alert op-alert-warning" role="alert">
                <strong>Possible duplicate resource found:</strong>{' '}
                {duplicateResult.matches.map((m) => `"${m.title}" (${m.status})`).join(', ')}. Avoid submitting duplicate external URLs.
              </div>
            )}

            <div className="op-filter-grid">
              <div className="op-field">
                <label htmlFor="res-lic">Content license / permission note</label>
                <input id="res-lic" className="op-input" value={form.contentLicense} onChange={(e) => setForm({ ...form, contentLicense: e.target.value })} />
              </div>
              <div className="op-field">
                <label htmlFor="res-anotes">Accessibility notes</label>
                <input id="res-anotes" className="op-input" value={form.accessibilityNotes} onChange={(e) => setForm({ ...form, accessibilityNotes: e.target.value })} placeholder="Mention captions, headings, screen-reader friendliness..." />
              </div>
            </div>
          </div>
        )}

        {submissionMethod === 'EXTERNAL_URL' && form.format === 'VIDEO' && (
          <div className="op-form-section" aria-label="Video transcripts and captions">
            <h2>3. Video Transcript &amp; Captions (.txt, .srt, .vtt)</h2>
            <p className="op-muted-sm">
              Distinguish clearly between transcripts/captions provided inside OpenPath versus externally available on the host platform.
            </p>

            {isEdit && (savedTranscripts.length > 0 || savedCaptions.length > 0) && (
              <div className="op-subcard">
                <strong>Saved Tracks Currently Attached:</strong>
                <ul className="op-simple-list">
                  {savedTranscripts.map((t) => (
                    <li key={`t-${t.id}`} className="op-inline-between">
                      <span>Transcript · {t.language} ({t.fileFormat}, {t.sourceType}) — {t.reviewStatus}</span>
                      <button type="button" className="op-btn op-btn-ghost op-btn-xs" onClick={() => handleDeleteSavedTrack('transcript', t.id)}>Remove</button>
                    </li>
                  ))}
                  {savedCaptions.map((c) => (
                    <li key={`c-${c.id}`} className="op-inline-between">
                      <span>Captions · {c.language} ({c.fileFormat}, {c.sourceType}) — {c.reviewStatus}</span>
                      <button type="button" className="op-btn op-btn-ghost op-btn-xs" onClick={() => handleDeleteSavedTrack('caption', c.id)}>Remove</button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="op-two-col">
              <div className="op-subcard">
                <h3>Transcript</h3>
                <div className="op-filter-grid">
                  <div className="op-field">
                    <label htmlFor="res-tr-source">Transcript availability</label>
                    <select id="res-tr-source" className="op-input op-select" value={form.transcriptSourceType} onChange={(e) => handleTranscriptSourceChange(e.target.value)}>
                      <option value="NONE">Not provided</option>
                      <option value="INSIDE_OPENPATH">Provided inside OpenPath</option>
                      <option value="EXTERNAL_AVAILABLE">Externally available</option>
                    </select>
                  </div>
                  <div className="op-field">
                    <label htmlFor="res-tr-lang">Transcript language</label>
                    <select id="res-tr-lang" className="op-input op-select" value={form.transcriptLanguage} onChange={(e) => setForm({ ...form, transcriptLanguage: e.target.value })}>
                      {LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}
                    </select>
                  </div>
                </div>

                {form.transcriptSourceType === 'INSIDE_OPENPATH' && (
                  <>
                    <div className="op-filter-grid">
                      <div className="op-field">
                        <label htmlFor="res-tr-fmt">Format</label>
                        <select id="res-tr-fmt" className="op-input op-select" value={form.transcriptFileFormat} onChange={(e) => setForm({ ...form, transcriptFileFormat: e.target.value })}>
                          <option value="TXT">TXT (Plain or Timestamped)</option>
                          <option value="SRT">SRT (SubRip)</option>
                          <option value="VTT">VTT (WebVTT)</option>
                        </select>
                      </div>
                      <div className="op-field">
                        <label htmlFor="res-tr-file">Upload transcript (.txt, .srt, .vtt)</label>
                        <input id="res-tr-file" type="file" accept=".txt,.srt,.vtt" className="op-input" onChange={(e) => handleFileRead(e, 'transcript')} />
                      </div>
                    </div>

                    {isEdit && transcriptUploadFile && (
                      <button type="button" className="op-btn op-btn-outline op-btn-xs" onClick={() => handleImmediateUploadTrack('transcript')}>
                        Upload {transcriptUploadFile.name} now
                      </button>
                    )}

                    <div className="op-field">
                      <label htmlFor="res-tr-text">Enter transcript manually or edit uploaded text</label>
                      <textarea
                        id="res-tr-text"
                        rows={5}
                        className="op-input"
                        placeholder={'Example:\n00:00 – Introduction to Java\n00:30 – What is an array?\n01:15 – Declaring an array'}
                        value={form.transcriptContent}
                        onChange={(e) => setForm({ ...form, transcriptContent: e.target.value })}
                      />
                    </div>

                    {form.transcriptContent.trim() && (
                      <div className="op-preview-box">
                        <strong>Preview ({transcriptPreview.segments.length} segments{transcriptPreview.hasTimestamps ? ', timestamped' : ', plain text'}):</strong>
                        <ul className="op-simple-list">
                          {transcriptPreview.segments.slice(0, 5).map((s, i) => (
                            <li key={i}>{s.timestampLabel && <code>{s.timestampLabel}</code>} {s.text}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </>
                )}

                {form.transcriptSourceType === 'EXTERNAL_AVAILABLE' && (
                  <div className="op-field">
                    <label htmlFor="res-tr-ext">External transcript URL</label>
                    <input id="res-tr-ext" className="op-input" placeholder="https://... (leave blank to reuse video URL)" value={form.externalTranscriptUrl} onChange={(e) => setForm({ ...form, externalTranscriptUrl: e.target.value })} />
                  </div>
                )}
              </div>

              <div className="op-subcard">
                <h3>Captions / Subtitles</h3>
                <div className="op-filter-grid">
                  <div className="op-field">
                    <label htmlFor="res-cap-source">Caption availability</label>
                    <select id="res-cap-source" className="op-input op-select" value={form.captionSourceType} onChange={(e) => handleCaptionSourceChange(e.target.value)}>
                      <option value="NONE">Not provided</option>
                      <option value="INSIDE_OPENPATH">Upload inside OpenPath</option>
                      <option value="EXTERNAL_AVAILABLE">Externally available</option>
                    </select>
                  </div>
                  <div className="op-field">
                    <label htmlFor="res-cap-lang">Caption language</label>
                    <select id="res-cap-lang" className="op-input op-select" value={form.captionLanguage} onChange={(e) => setForm({ ...form, captionLanguage: e.target.value })}>
                      {LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}
                    </select>
                  </div>
                </div>

                {form.captionSourceType === 'INSIDE_OPENPATH' && (
                  <>
                    <div className="op-filter-grid">
                      <div className="op-field">
                        <label htmlFor="res-cap-fmt">Subtitle format</label>
                        <select id="res-cap-fmt" className="op-input op-select" value={form.captionFileFormat} onChange={(e) => setForm({ ...form, captionFileFormat: e.target.value })}>
                          <option value="VTT">VTT (.vtt)</option>
                          <option value="SRT">SRT (.srt)</option>
                        </select>
                      </div>
                      <div className="op-field">
                        <label htmlFor="res-cap-file">Upload subtitle file (.vtt, .srt)</label>
                        <input id="res-cap-file" type="file" accept=".vtt,.srt" className="op-input" onChange={(e) => handleFileRead(e, 'caption')} />
                      </div>
                    </div>

                    {isEdit && captionUploadFile && (
                      <button type="button" className="op-btn op-btn-outline op-btn-xs" onClick={() => handleImmediateUploadTrack('caption')}>
                        Upload {captionUploadFile.name} now
                      </button>
                    )}

                    <div className="op-field">
                      <label htmlFor="res-cap-text">Subtitle cue content (.vtt / .srt)</label>
                      <textarea
                        id="res-cap-text"
                        rows={5}
                        className="op-input"
                        placeholder={'WEBVTT\n\n00:00.000 --> 00:04.000\nWelcome to Java Arrays.'}
                        value={form.captionContent}
                        onChange={(e) => setForm({ ...form, captionContent: e.target.value })}
                      />
                    </div>

                    {form.captionContent.trim() && (
                      <div className="op-preview-box">
                        <strong>Caption Preview ({captionPreview.segments.length} cues):</strong>
                        <ul className="op-simple-list">
                          {captionPreview.segments.slice(0, 4).map((c, i) => (
                            <li key={i}><code>{c.timestampLabel || '--:--'}</code> {c.text}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </>
                )}

                {form.captionSourceType === 'EXTERNAL_AVAILABLE' && (
                  <div className="op-field">
                    <label htmlFor="res-cap-ext">External caption provider URL</label>
                    <input id="res-cap-ext" className="op-input" placeholder="https://... (leave blank to reuse video URL)" value={form.externalCaptionUrl} onChange={(e) => setForm({ ...form, externalCaptionUrl: e.target.value })} />
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="op-form-section">
          <h2>{submissionMethod === 'EXTERNAL_URL' && form.format === 'VIDEO' ? '4.' : '3.'} Accessibility Metadata</h2>
          <p className="op-muted-sm">Self-report what this resource supports before independent reviewer verification.</p>
          <div className="op-checkbox-row">
            <label><input type="checkbox" checked={form.lowBandwidthFriendly} onChange={(e) => setForm({ ...form, lowBandwidthFriendly: e.target.checked })} /> Low-bandwidth suitable</label>
            {submissionMethod !== 'FILE_UPLOAD' && (
              <>
                <label>
                  <input
                    type="checkbox"
                    checked={form.hasCaptions}
                    disabled={form.format === 'VIDEO' && form.captionSourceType === 'INSIDE_OPENPATH'}
                    onChange={(e) => setForm({ ...form, hasCaptions: e.target.checked })}
                  /> Has captions
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={form.hasTranscript}
                    disabled={form.format === 'VIDEO' && form.transcriptSourceType === 'INSIDE_OPENPATH'}
                    onChange={(e) => setForm({ ...form, hasTranscript: e.target.checked })}
                  /> Has transcript
                </label>
              </>
            )}
            <label><input type="checkbox" checked={form.keyboardNavigable} onChange={(e) => setForm({ ...form, keyboardNavigable: e.target.checked })} /> Keyboard navigable</label>
            <label><input type="checkbox" checked={form.altTextProvided} onChange={(e) => setForm({ ...form, altTextProvided: e.target.checked })} /> Alt text for images / diagrams</label>
            <label><input type="checkbox" checked={form.readableContrast} onChange={(e) => setForm({ ...form, readableContrast: e.target.checked })} /> Readable color contrast</label>
            <label><input type="checkbox" checked={form.accessibleFormat} onChange={(e) => setForm({ ...form, accessibleFormat: e.target.checked })} /> Accessible document format</label>
          </div>
        </div>

        <button type="submit" className="op-btn op-btn-primary op-btn-sm" disabled={submitting}>
          {submitting
            ? (submissionMethod === 'FILE_UPLOAD' ? `Uploading PDF (${uploadProgress}%)...` : 'Submitting...')
            : isEdit
              ? 'Save & Resubmit for Review'
              : (submissionMethod === 'FILE_UPLOAD' ? 'Upload PDF for Review' : 'Submit Resource for Review')}
        </button>
      </form>
    </WorkspaceLayout>
  );
}
