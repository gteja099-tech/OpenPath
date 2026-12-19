import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import WorkspaceLayout from '../../components/WorkspaceLayout';
import PdfReaderWithAi from '../../components/PdfReaderWithAi';
import CourseVideoWorkspace from '../../components/CourseVideoWorkspace';
import {
  addBookmark,
  getResourceDetail,
  getResourceRatings,
  rateResource,
  removeBookmark,
} from '../../api/resourceApi';
import { askAiCompanion, savePersonalNote } from '../../api/aiApi';
import { recordStepRevision } from '../../api/learningPathApi';
import { submitContentReport } from '../../api/communityApi';
import { useAuth } from '../../context/AuthContext';
import { useAccessibility } from '../../context/AccessibilityContext';
import { getApiErrorMessage } from '../../utils/apiError';
import { extractPlainTranscriptText } from '../../utils/transcriptParser';

const REPORT_CATEGORIES = [
  { value: 'BROKEN_LINK', label: 'Broken link' },
  { value: 'INCORRECT_INFORMATION', label: 'Incorrect information' },
  { value: 'MISSING_TRANSCRIPT', label: 'Missing transcript' },
  { value: 'MISSING_CAPTIONS', label: 'Missing captions' },
  { value: 'ACCESSIBILITY_ISSUE', label: 'Accessibility issue' },
  { value: 'INAPPROPRIATE_CONTENT', label: 'Inappropriate content' },
  { value: 'COPYRIGHT_CONCERN', label: 'Copyright concern' },
];

export default function ResourceDetailPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const { announce } = useAccessibility();

  const reviseMode = searchParams.get('revise') === '1';
  const enrollmentIdParam = searchParams.get('enrollmentId');
  const pathItemIdParam = searchParams.get('itemId');

  const [detail, setDetail] = useState(null);
  const [ratings, setRatings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [revisionInfo, setRevisionInfo] = useState(null);

  const [ratingForm, setRatingForm] = useState({
    overallRating: 5,
    clarityRating: 5,
    beginnerFriendliness: 5,
    practicalUsefulness: 5,
    accessibilityExperience: 5,
    writtenFeedback: '',
  });

  // Report modal state
  const [reportModal, setReportModal] = useState(null); // { targetType, targetId }
  const [reportCategory, setReportCategory] = useState('BROKEN_LINK');
  const [reportReason, setReportReason] = useState('');
  const [reporting, setReporting] = useState(false);

  // Video AI companion quick state
  const [videoQuestion, setVideoQuestion] = useState('');
  const [videoAiReply, setVideoAiReply] = useState(null);
  const [videoAiLoading, setVideoAiLoading] = useState(false);

  async function loadAll(clearPrevious = false) {
    setLoading(true);
    if (clearPrevious) {
      setDetail(null);
    }
    setError('');
    try {
      const [detailData, ratingsData] = await Promise.all([
        getResourceDetail(id),
        getResourceRatings(id),
      ]);
      setDetail(detailData);
      setRatings(ratingsData);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not load resource details.'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const switchingResource = Boolean(detail?.resource?.id && String(detail.resource.id) !== String(id));
    loadAll(switchingResource);
  }, [id]);

  useEffect(() => {
    if (!reviseMode || !enrollmentIdParam || !pathItemIdParam) return;
    async function logRevise() {
      try {
        const updatedEnr = await recordStepRevision(Number(enrollmentIdParam), Number(pathItemIdParam));
        const item = updatedEnr.items?.find((i) => String(i.pathItemId) === String(pathItemIdParam));
        setRevisionInfo({
          pathTitle: updatedEnr.learningPathTitle,
          progressPercentage: updatedEnr.progressPercentage,
          revisionCount: item?.revisionCount || 1,
        });
      } catch {
        // Non-blocking if already handled
      }
    }
    logRevise();
  }, [reviseMode, enrollmentIdParam, pathItemIdParam]);

  async function handleBookmarkToggle() {
    if (!detail) return;
    try {
      if (detail.resource.bookmarked) {
        await removeBookmark(detail.resource.id);
        announce('Bookmark removed.');
      } else {
        await addBookmark(detail.resource.id);
        announce('Resource bookmarked.');
      }
      await loadAll();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not update bookmark.'));
    }
  }

  async function handleRatingSubmit(e) {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      await rateResource(id, ratingForm);
      setMessage('Your rating and review were saved.');
      await loadAll();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not save rating.'));
    }
  }

  async function handleSubmitReport(e) {
    e.preventDefault();
    if (!reportModal || reportReason.trim().length < 5) {
      setError('Please describe the issue using at least 5 characters.');
      return;
    }
    setReporting(true);
    try {
      await submitContentReport({
        targetType: reportModal.targetType,
        targetId: reportModal.targetId,
        category: reportCategory,
        reason: reportReason.trim(),
      });
      setMessage('Report submitted for reviewer moderation.');
      setReportModal(null);
      setReportReason('');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not submit report.'));
    } finally {
      setReporting(false);
    }
  }

  async function handleAskVideoAi(e) {
    e.preventDefault();
    if (!videoQuestion.trim() || !detail?.resource) return;
    setVideoAiLoading(true);
    try {
      const firstTranscript = detail.transcripts?.[0];
      const contextText = firstTranscript?.content
        ? extractPlainTranscriptText(firstTranscript.content, firstTranscript.fileFormat)
        : detail.resource.description;

      const reply = await askAiCompanion({
        resourceId: detail.resource.id,
        pageNumber: 1,
        pageText: contextText.slice(0, 3500),
        selectedText: '',
        question: videoQuestion.trim(),
        actionType: 'EXPLAIN_PAGE',
        preferredLanguage: user?.preferredLanguage || detail.resource.language || 'English',
        history: [],
      });
      setVideoAiReply(reply);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to ask AI Companion.'));
    } finally {
      setVideoAiLoading(false);
    }
  }

  async function handleSaveVideoNote() {
    if (!videoAiReply || !detail?.resource) return;
    try {
      await savePersonalNote({
        resourceId: detail.resource.id,
        pageNumber: 1,
        title: `${detail.resource.title} — Video AI Note`,
        content: videoAiReply.answer,
        aiGenerated: true,
      });
      setMessage('AI explanation saved to Personal Notes.');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not save personal note.'));
    }
  }

  const res = detail?.resource && String(detail.resource.id) === String(id) ? detail.resource : null;
  const review = res ? detail?.latestReview : null;

  return (
    <WorkspaceLayout
      eyebrow={reviseMode ? 'Revision Mode' : 'Resource Reader & Accessibility Details'}
      title={res ? res.title : 'Loading resource...'}
      subtitle={res ? `${res.topic} · ${res.language} · ${res.difficultyLevel} · Contributed by ${res.contributorName}` : ''}
      actions={!loading && res && (
        <>
          <button type="button" className="op-btn op-btn-outline op-btn-sm" onClick={handleBookmarkToggle}>
            <i className={`bi ${res.bookmarked ? 'bi-bookmark-fill' : 'bi-bookmark'}`} aria-hidden="true"></i>
            {res.bookmarked ? 'Bookmarked' : 'Bookmark'}
          </button>
          <button
            type="button"
            className="op-btn op-btn-ghost op-btn-sm"
            onClick={() => {
              setReportCategory('ACCESSIBILITY_ISSUE');
              setReportModal({ targetType: 'RESOURCE', targetId: res.id });
            }}
          >
            Report issue
          </button>
        </>
      )}
    >
      {error && <div className="op-alert op-alert-danger" role="alert">{error}</div>}
      {message && <div className="op-alert op-alert-success" role="status">{message}</div>}

      {reviseMode && (
        <div className="op-alert op-alert-success" role="status">
          <strong>Revision Mode:</strong> You are revisiting a completed learning-path topic.
          {revisionInfo && (
            <> Progress on <strong>{revisionInfo.pathTitle}</strong> remains at <strong>{revisionInfo.progressPercentage}%</strong> (revision #{revisionInfo.revisionCount}).</>
          )}
        </div>
      )}

      {(loading || !res) && !error && <div className="op-panel"><p className="op-muted-sm">Loading resource...</p></div>}

      {!loading && res && (
        <>
          {/* Reviewer-Verified Accessibility Indicators (Module 3D) */}
          {res.accessibilityReviewed && (
            <div className="op-verified-strip" role="region" aria-label="Reviewer-verified accessibility features">
              <span className="op-badge op-badge-success">
                <i className="bi bi-patch-check-fill" aria-hidden="true"></i> Accessibility Reviewed
              </span>
              {res.verifiedCaptions && <span className="op-badge op-badge-teal">Captions Verified</span>}
              {res.verifiedTranscript && <span className="op-badge op-badge-teal">Transcript Verified</span>}
              {res.verifiedKeyboardNav && <span className="op-badge op-badge-teal">Keyboard Accessible</span>}
              {res.verifiedAccessibleFormat && <span className="op-badge op-badge-teal">Accessible Document</span>}
              {res.verifiedLowBandwidth && <span className="op-badge op-badge-cream">Low-Bandwidth Verified</span>}
            </div>
          )}

          {/* Format-Specific Learning Reader */}
          {res.format === 'VIDEO' ? (
            <CourseVideoWorkspace
              key={res.id}
              resource={res}
              transcripts={detail.transcripts || []}
              captions={detail.captions || []}
              bookmarked={Boolean(res.bookmarked)}
              onBookmarkToggle={handleBookmarkToggle}
              onReportBrokenLink={() => {
                setReportCategory('BROKEN_LINK');
                setReportModal({ targetType: 'RESOURCE', targetId: res.id });
              }}
            />
          ) : (
            <PdfReaderWithAi
              key={res.id}
              resource={res}
              initialPage={Number(searchParams.get('page') || 1)}
              bookmarked={Boolean(res.bookmarked)}
              onBookmarkToggle={handleBookmarkToggle}
              onReportBrokenLink={() => {
                setReportCategory('BROKEN_LINK');
                setReportModal({ targetType: 'RESOURCE', targetId: res.id });
              }}
            />
          )}

          {/* Contributor Metadata vs Independent Reviewer Verification */}
          <div className="op-two-col">
            <section className="op-panel">
              <h2>Contributor-Reported Metadata</h2>
              <ul className="op-simple-list">
                <li><strong>Captions:</strong> {res.hasCaptions ? `Yes (${res.captionSourceType})` : 'No'}</li>
                <li><strong>Transcript:</strong> {res.hasTranscript ? `Yes (${res.transcriptSourceType})` : 'No'}</li>
                <li><strong>Keyboard Navigable:</strong> {res.keyboardNavigable ? 'Yes' : 'No'}</li>
                <li><strong>Alt Text Provided:</strong> {res.altTextProvided ? 'Yes' : 'No'}</li>
                <li><strong>Readable Contrast:</strong> {res.readableContrast ? 'Yes' : 'No'}</li>
                <li><strong>Accessible Format:</strong> {res.accessibleFormat ? 'Yes' : 'No'}</li>
                <li><strong>Low-Bandwidth Friendly:</strong> {res.lowBandwidthFriendly ? 'Yes' : 'No'} ({res.fileSizeKb || 'N/A'} KB)</li>
              </ul>
            </section>

            <section className="op-panel">
              <h2>Reviewer-Verified Accessibility Audit</h2>
              {review ? (
                <ul className="op-simple-list">
                  <li><strong>Verified by:</strong> {review.reviewerName} ({review.decision})</li>
                  <li><strong>Metadata Complete:</strong> {review.metadataComplete ? 'Yes' : 'No'}</li>
                  <li><strong>Captions:</strong> {review.captionsStatus}</li>
                  <li><strong>Transcripts:</strong> {review.transcriptsStatus}</li>
                  <li><strong>Keyboard Navigation:</strong> {review.keyboardNavigationStatus}</li>
                  <li><strong>Alt Text:</strong> {review.altTextStatus}</li>
                  <li><strong>Color Contrast:</strong> {review.colorContrastStatus}</li>
                  <li><strong>Accessible Format:</strong> {review.accessibleFormatStatus}</li>
                  <li><strong>Link Validity:</strong> {review.linkValidityStatus || 'UNKNOWN'}</li>
                  <li><strong>Language Accuracy:</strong> {review.languageAccuracyStatus || 'UNKNOWN'}</li>
                  <li><strong>License Info:</strong> {review.licenseInfoStatus || 'UNKNOWN'}</li>
                  <li><strong>Low-Bandwidth Check:</strong> {review.lowBandwidthStatus || 'UNKNOWN'}</li>
                  {review.feedback && <li><strong>Reviewer Note:</strong> {review.feedback}</li>}
                </ul>
              ) : (
                <p className="op-muted-sm">No reviewer audit attached yet.</p>
              )}
            </section>
          </div>

          {/* Alternative Approved Resources on Same Topic */}
          {detail.alternativeResources?.length > 0 && (
            <section className="op-panel">
              <h2>Lightweight &amp; Alternative Resources on {res.topic}</h2>
              <p className="op-muted-sm">Prefer text-based or beginner-friendly formats? Explore reviewed alternatives:</p>
              <div className="op-card-grid op-card-grid-2">
                {detail.alternativeResources.map((alt) => (
                  <article key={alt.id} className="op-subcard">
                    <Link to={`/learner/resources/${alt.id}`}><strong>{alt.title}</strong></Link>
                    <p className="op-muted-sm">
                      {alt.language} · {alt.difficultyLevel} · {alt.format.replace('_', ' ')} · {alt.estimatedDurationMinutes} min
                      {alt.lowBandwidthFriendly ? ' · Low-bandwidth friendly' : ''}
                    </p>
                  </article>
                ))}
              </div>
            </section>
          )}

          {/* Learner Ratings & Reviews */}
          <div className="op-two-col">
            <section className="op-panel">
              <h2>Rate &amp; Review This Resource</h2>
              <p className="op-muted-sm">Community ratings help other learners (separate from official reviewer approval). Submitting again updates your review.</p>
              <form onSubmit={handleRatingSubmit}>
                <div className="op-filter-grid">
                  {[
                    ['overallRating', 'Overall (1-5)'],
                    ['clarityRating', 'Explanation clarity'],
                    ['beginnerFriendliness', 'Beginner friendliness'],
                    ['practicalUsefulness', 'Practical usefulness'],
                    ['accessibilityExperience', 'Accessibility experience'],
                  ].map(([field, label]) => (
                    <div className="op-field" key={field}>
                      <label htmlFor={`rate-${field}`}>{label}</label>
                      <select
                        id={`rate-${field}`}
                        className="op-input op-select"
                        value={ratingForm[field]}
                        onChange={(e) => setRatingForm({ ...ratingForm, [field]: Number(e.target.value) })}
                      >
                        {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} / 5</option>)}
                      </select>
                    </div>
                  ))}
                </div>
                <div className="op-field">
                  <label htmlFor="rate-feedback">Written feedback</label>
                  <textarea
                    id="rate-feedback"
                    rows={3}
                    className="op-input"
                    placeholder="Share how clear, accessible, and helpful this resource was..."
                    value={ratingForm.writtenFeedback}
                    onChange={(e) => setRatingForm({ ...ratingForm, writtenFeedback: e.target.value })}
                  />
                </div>
                <button type="submit" className="op-btn op-btn-primary op-btn-sm">Save Rating</button>
              </form>
            </section>

            <section className="op-panel">
              <h2>Learner Reviews ({res.ratingCount} · Avg {res.averageRating.toFixed(1)}/5)</h2>
              {ratings.length === 0 ? (
                <p className="op-muted-sm">No learner reviews yet. Be the first to share feedback!</p>
              ) : (
                <ul className="op-review-list">
                  {ratings.map((r) => (
                    <li key={r.id} className="op-subcard">
                      <div className="op-panel-head">
                        <strong>{r.learnerName} · {r.overallRating}/5</strong>
                        <button
                          type="button"
                          className="op-btn op-btn-ghost op-btn-xs"
                          onClick={() => {
                            setReportCategory('INAPPROPRIATE_CONTENT');
                            setReportModal({ targetType: 'RATING', targetId: r.id });
                          }}
                        >
                          Report
                        </button>
                      </div>
                      <p className="op-muted-sm">
                        Clarity {r.clarityRating}/5 · Beginner {r.beginnerFriendliness}/5 · Useful {r.practicalUsefulness}/5 · Access {r.accessibilityExperience}/5
                      </p>
                      {r.writtenFeedback && <p>{r.writtenFeedback}</p>}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}

      {reportModal && (
        <div
          className="op-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="op-report-modal-title"
          onClick={() => !reporting && setReportModal(null)}
        >
          <form className="op-modal-card" onSubmit={handleSubmitReport} onClick={(e) => e.stopPropagation()}>
            <div className="op-modal-head">
              <h2 id="op-report-modal-title">Report Resource or Content Issue</h2>
              <button
                type="button"
                className="op-topbar-icon-btn"
                aria-label="Close report dialog"
                onClick={() => !reporting && setReportModal(null)}
              >
                <i className="bi bi-x-lg" aria-hidden="true"></i>
              </button>
            </div>
            <div className="op-field">
              <label htmlFor="report-category">Issue category</label>
              <select
                id="report-category"
                className="op-input op-select"
                value={reportCategory}
                onChange={(e) => setReportCategory(e.target.value)}
              >
                {REPORT_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
            </div>
            <div className="op-field">
              <label htmlFor="report-reason">Details (minimum 5 characters)</label>
              <textarea
                id="report-reason"
                rows={3}
                className="op-input"
                placeholder="Describe what is broken, missing, or inaccessible..."
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                required
              />
            </div>
            <div className="op-modal-actions">
              <button type="button" className="op-btn op-btn-outline op-btn-sm" onClick={() => setReportModal(null)}>
                Cancel
              </button>
              <button type="submit" className="op-btn op-btn-primary op-btn-sm" disabled={reporting}>
                {reporting ? 'Submitting...' : 'Submit Report'}
              </button>
            </div>
          </form>
        </div>
      )}
    </WorkspaceLayout>
  );
}
