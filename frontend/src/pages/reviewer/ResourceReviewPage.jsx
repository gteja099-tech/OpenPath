import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import WorkspaceLayout from '../../components/WorkspaceLayout';
import VideoTranscriptPlayer from '../../components/VideoTranscriptPlayer';
import PdfReaderWithAi from '../../components/PdfReaderWithAi';
import { getResourceDetail, verifySavedResourceLink } from '../../api/resourceApi';
import { getReviewHistory, submitAccessibilityReview } from '../../api/reviewerApi';
import { getApiErrorMessage } from '../../utils/apiError';
import { useAuth } from '../../context/AuthContext';

const CHECK_OPTIONS = [
  { value: 'YES', label: 'Verified' },
  { value: 'NO', label: 'Not satisfied' },
  { value: 'NOT_APPLICABLE', label: 'Not applicable' },
  { value: 'UNKNOWN', label: 'Unknown' },
];

export default function ResourceReviewPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [resource, setResource] = useState(null);
  const [transcripts, setTranscripts] = useState([]);
  const [captions, setCaptions] = useState([]);
  const [history, setHistory] = useState([]);
  const [linkProbe, setLinkProbe] = useState(null);
  const [probingLink, setProbingLink] = useState(false);

  const [form, setForm] = useState({
    metadataComplete: true,
    captionsStatus: 'NOT_APPLICABLE',
    transcriptsStatus: 'NOT_APPLICABLE',
    keyboardNavigationStatus: 'YES',
    altTextStatus: 'YES',
    colorContrastStatus: 'YES',
    accessibleFormatStatus: 'YES',
    linkValidityStatus: 'YES',
    languageAccuracyStatus: 'YES',
    licenseInfoStatus: 'YES',
    lowBandwidthStatus: 'YES',
    decision: 'APPROVED',
    feedback: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const [detail, revHistory] = await Promise.all([
          getResourceDetail(id),
          getReviewHistory(id),
        ]);
        const r = detail.resource;
        setResource(r);
        setTranscripts(detail.transcripts || []);
        setCaptions(detail.captions || []);
        setHistory(revHistory);
        const isAv = r.format === 'VIDEO' || r.format === 'AUDIO';
        setForm((prev) => ({
          ...prev,
          captionsStatus: isAv ? (r.hasCaptions ? 'YES' : 'NO') : 'NOT_APPLICABLE',
          transcriptsStatus: isAv ? (r.hasTranscript ? 'YES' : 'NO') : (r.hasTranscript ? 'YES' : 'NOT_APPLICABLE'),
          keyboardNavigationStatus: r.keyboardNavigable ? 'YES' : 'UNKNOWN',
          altTextStatus: r.altTextProvided ? 'YES' : 'UNKNOWN',
          colorContrastStatus: r.readableContrast ? 'YES' : 'UNKNOWN',
          accessibleFormatStatus: r.accessibleFormat ? 'YES' : 'NO',
          linkValidityStatus: r.linkCheckStatus === 'REACHABLE' ? 'YES' : (r.linkCheckStatus === 'UNREACHABLE' ? 'NO' : 'UNKNOWN'),
          languageAccuracyStatus: 'YES',
          licenseInfoStatus: r.contentLicense ? 'YES' : 'UNKNOWN',
          lowBandwidthStatus: r.lowBandwidthFriendly ? 'YES' : 'NO',
        }));
      } catch (err) {
        setError(getApiErrorMessage(err, 'Could not load resource for review.'));
      }
    }
    load();
  }, [id]);

  async function handleVerifyLink() {
    setProbingLink(true);
    setError('');
    try {
      const result = await verifySavedResourceLink(id, true);
      setLinkProbe(result);
      const isReachable = Boolean(result.safe && result.status === 'REACHABLE');
      setForm((prev) => ({
        ...prev,
        linkValidityStatus: isReachable ? 'YES' : 'NO',
      }));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not run link check.'));
    } finally {
      setProbingLink(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await submitAccessibilityReview(id, form);
      navigate('/reviewer/queue');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not submit review decision.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <WorkspaceLayout
      eyebrow="Independent Accessibility Audit"
      title={resource ? `Review: ${resource.title}` : 'Loading resource...'}
      subtitle="Inspect the actual resource preview, verify contributor claims independently, and record publication eligibility."
    >
      {error && <div className="op-alert op-alert-danger" role="alert">{error}</div>}

      {resource && (
        <div className="op-stack">
          {/* Live Media / Document Inspection Panel */}
          {resource.format === 'VIDEO' && (
            <section className="op-panel" aria-label="Video and transcript inspector">
              <h2>Video, Transcript & Caption Preview</h2>
              <VideoTranscriptPlayer
                resource={resource}
                transcripts={transcripts}
                captions={captions}
                reviewerMode
              />
            </section>
          )}

          {resource.format === 'PDF' && (
            <section className="op-panel" aria-label="PDF document inspector">
              <div className="op-panel-head">
                <div>
                  <h2>PDF &amp; Handwriting Readability Preview</h2>
                  <p className="op-muted-sm">
                    {resource.handwritten ? 'Handwritten Notes' : 'Digital PDF'}
                    {resource.pageCount ? ` · ${resource.pageCount} page(s)` : ''}
                    {resource.fileSizeKb ? ` · ${resource.fileSizeKb} KB` : ''}
                    {' · '}Ownership Confirmed: <strong>{resource.ownershipConfirmed ? 'Yes' : 'No'}</strong>
                  </p>
                </div>
              </div>
              <PdfReaderWithAi resource={resource} reviewerMode />
            </section>
          )}

          <div className="op-two-col">
            {/* Contributor-Reported Metadata */}
            <section className="op-panel">
              <h2>Contributor Declarations</h2>
              <p className="op-muted-sm">
                Submitted by <strong>{resource.contributorName}</strong> · Current status: <strong>{resource.status}</strong>
                {resource.resubmissionCount > 0 ? ` · Resubmitted ${resource.resubmissionCount} time(s)` : ''}
              </p>
              <ul className="op-simple-list">
                <li><strong>Description:</strong> {resource.description}</li>
                <li><strong>Topic / Subject / Language / Level:</strong> {resource.topic} ({resource.subject || resource.topic}) · {resource.language} · {resource.difficultyLevel}</li>
                <li><strong>Format &amp; Method:</strong> {resource.format.replace('_', ' ')} ({resource.submissionMethod === 'FILE_UPLOAD' ? 'Uploaded PDF' : 'External Link'}) · {resource.estimatedDurationMinutes} min</li>
                <li><strong>Handwritten / Category:</strong> {resource.handwritten ? 'Yes — Handwritten Notes' : 'Digital'} · {resource.resourceCategory || 'Standard'}</li>
                <li><strong>Ownership Declaration:</strong> {resource.ownershipConfirmed ? 'Confirmed by Contributor' : 'External OER Link / Reference'}</li>
                <li><strong>File size &amp; Pages:</strong> {resource.fileSizeKb ? `${resource.fileSizeKb} KB` : 'Not specified'}{resource.pageCount ? ` · ${resource.pageCount} pages` : ''}</li>
                <li><strong>Low-bandwidth claim:</strong> {resource.lowBandwidthFriendly ? 'Yes' : 'No'}</li>
                <li><strong>License:</strong> {resource.contentLicense || 'Not provided'}</li>
                <li>
                  <strong>Resource URL:</strong>{' '}
                  <a href={resource.resourceUrl} target="_blank" rel="noopener noreferrer">{resource.resourceUrl}</a>
                  <div className="op-btn-row" style={{ marginTop: 6 }}>
                    <button
                      type="button"
                      className="op-btn op-btn-outline op-btn-xs"
                      onClick={handleVerifyLink}
                      disabled={probingLink}
                    >
                      {probingLink ? 'Checking URL...' : 'Verify Resource Link'}
                    </button>
                    {linkProbe ? (
                      <span className={`op-badge ${linkProbe.safe && linkProbe.status === 'REACHABLE' ? 'op-badge-success' : 'op-badge-danger'}`}>
                        {linkProbe.safe && linkProbe.status === 'REACHABLE' ? `Reachable (${linkProbe.httpStatus})` : linkProbe.status}: {linkProbe.message}
                      </span>
                    ) : (
                      <span className="op-muted-xs">Last status: {resource.linkCheckStatus || 'UNCHECKED'}</span>
                    )}
                  </div>
                </li>
                <li>
                  <strong>Transcript inside OpenPath:</strong>{' '}
                  {transcripts.length > 0 ? `${transcripts.length} track(s) (${transcripts.map((t) => t.language).join(', ')})` : 'None uploaded'}
                </li>
                <li>
                  <strong>Captions inside OpenPath:</strong>{' '}
                  {captions.length > 0 ? `${captions.length} track(s) (${captions.map((c) => c.language).join(', ')})` : 'None uploaded'}
                </li>
                <li><strong>Claimed Captions:</strong> {resource.hasCaptions ? 'Yes' : 'No'}</li>
                <li><strong>Claimed Transcript:</strong> {resource.hasTranscript ? 'Yes' : 'No'}</li>
                <li><strong>Claimed Keyboard Navigable:</strong> {resource.keyboardNavigable ? 'Yes' : 'No'}</li>
                <li><strong>Claimed Alt Text:</strong> {resource.altTextProvided ? 'Yes' : 'No'}</li>
                <li><strong>Claimed Readable Contrast:</strong> {resource.readableContrast ? 'Yes' : 'No'}</li>
                <li><strong>Claimed Accessible Format:</strong> {resource.accessibleFormat ? 'Yes' : 'No'}</li>
                {resource.accessibilityNotes && <li><strong>Contributor Notes:</strong> {resource.accessibilityNotes}</li>}
              </ul>

              {history.length > 0 && (
                <>
                  <h3 className="op-subhead">Previous Reviews ({history.length})</h3>
                  <ul className="op-simple-list">
                    {history.map((h) => (
                      <li key={h.id}>
                        <strong>{h.decision}</strong> by {h.reviewerName} — {h.feedback}
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </section>

            {/* Reviewer Verification Form */}
            <form className="op-panel" onSubmit={handleSubmit}>
              <h2>Reviewer-Checked Verification (10 Criteria)</h2>

              {user?.id && resource?.contributorId === user.id && (
                <div className="op-alert op-alert-danger" role="alert">
                  <i className="bi bi-shield-lock-fill" aria-hidden="true"></i>
                  <span>
                    You submitted this resource as a Contributor. Even with both Contributor and Reviewer roles, you cannot review or approve your own submission.
                  </span>
                </div>
              )}

              <label className="op-check-label">
                <input
                  type="checkbox"
                  checked={form.metadataComplete}
                  onChange={(e) => setForm({ ...form, metadataComplete: e.target.checked })}
                />
                <span>All required metadata (title, topic, language, level, URL, duration) is complete & accurate</span>
              </label>

              <div className="op-filter-grid">
                {[
                  ['captionsStatus', 'Captions'],
                  ['transcriptsStatus', 'Transcripts'],
                  ['keyboardNavigationStatus', 'Keyboard accessibility'],
                  ['altTextStatus', 'Alternative text for images'],
                  ['colorContrastStatus', 'Readable colour contrast'],
                  ['accessibleFormatStatus', 'Accessible document format'],
                  ['linkValidityStatus', 'Resource link validity'],
                  ['languageAccuracyStatus', 'Language accuracy'],
                  ['licenseInfoStatus', 'Content licence information'],
                  ['lowBandwidthStatus', 'Low-bandwidth suitability'],
                ].map(([field, label]) => (
                  <div className="op-field" key={field}>
                    <label htmlFor={`rev-${field}`}>{label}</label>
                    <select
                      id={`rev-${field}`}
                      className="op-input op-select"
                      value={form[field]}
                      onChange={(e) => setForm({ ...form, [field]: e.target.value })}
                    >
                      {CHECK_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>

              <div className="op-field">
                <label htmlFor="rev-decision">Review decision & publication eligibility</label>
                <select
                  id="rev-decision"
                  className="op-input op-select"
                  value={form.decision}
                  onChange={(e) => setForm({ ...form, decision: e.target.value })}
                >
                  <option value="APPROVED">Approve & Publish</option>
                  <option value="CHANGES_REQUESTED">Request Corrections (Do Not Publish)</option>
                  <option value="REJECTED">Reject Submission</option>
                </select>
              </div>

              <div className="op-field">
                <label htmlFor="rev-feedback">Reviewer feedback (required for corrections/rejection)</label>
                <textarea
                  id="rev-feedback"
                  rows={3}
                  className="op-input"
                  placeholder="Explain what passed or what needs to be fixed..."
                  value={form.feedback}
                  onChange={(e) => setForm({ ...form, feedback: e.target.value })}
                />
              </div>

              <button
                type="submit"
                className="op-btn op-btn-primary op-btn-sm"
                disabled={submitting || (user?.id && resource?.contributorId === user.id)}
              >
                {submitting ? 'Saving review...' : 'Submit Verification Decision'}
              </button>
            </form>
          </div>
        </div>
      )}
    </WorkspaceLayout>
  );
}
