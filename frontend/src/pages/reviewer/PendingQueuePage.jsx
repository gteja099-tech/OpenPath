import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import WorkspaceLayout from '../../components/WorkspaceLayout';
import { getReviewQueue } from '../../api/reviewerApi';
import { getApiErrorMessage } from '../../utils/apiError';

export default function PendingQueuePage() {
  const [statusFilter, setStatusFilter] = useState('PENDING_REVIEW');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadQueue(status = statusFilter) {
    setLoading(true);
    setError('');
    try {
      const data = await getReviewQueue(status || undefined);
      setItems(data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not load review queue.'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadQueue(statusFilter);
  }, [statusFilter]);

  return (
    <WorkspaceLayout
      eyebrow="Quality Gate"
      title="Resource Review Queue"
      subtitle="Inspect contributor-reported metadata and perform an independent accessibility check."
    >
      {error && <div className="op-alert op-alert-danger" role="alert">{error}</div>}

      <div className="op-panel op-btn-row">
        {['PENDING_REVIEW', 'CHANGES_REQUESTED', 'APPROVED', 'REJECTED'].map((s) => (
          <button
            key={s}
            type="button"
            className={`op-btn op-btn-xs ${statusFilter === s ? 'op-btn-primary' : 'op-btn-outline'}`}
            onClick={() => setStatusFilter(s)}
          >
            {s.replace('_', ' ')}
          </button>
        ))}
      </div>

      {loading && <div className="op-panel"><p className="op-muted-sm">Loading queue...</p></div>}

      {!loading && items.length === 0 && (
        <div className="op-empty-box"><span>No resources with status {statusFilter.replace('_', ' ')}.</span></div>
      )}

      <div className="op-stack">
        {items.map((r) => (
          <article key={r.id} className="op-panel">
            <div className="op-panel-head">
              <div>
                <div className="op-badge-row">
                  <span className={`op-badge op-status-${r.status.toLowerCase()}`}>{r.status}</span>
                  <span className="op-badge op-badge-teal">{r.format.replace('_', ' ')}</span>
                  <span className="op-badge op-badge-cream">{r.language}</span>
                  {r.handwritten && (
                    <span className="op-badge op-badge-warning">Handwritten Notes</span>
                  )}
                  {r.submissionMethod === 'FILE_UPLOAD' && (
                    <span className="op-badge op-badge-teal">Uploaded PDF{r.pageCount ? ` · ${r.pageCount}p` : ''}</span>
                  )}
                  {r.resubmissionCount > 0 && (
                    <span className="op-badge op-badge-warning">Resubmitted ({r.resubmissionCount}x)</span>
                  )}
                </div>
                <h2>{r.title}</h2>
                <p className="op-muted-sm">
                  Topic: {r.topic} · Level: {r.difficultyLevel} · Submitted by {r.contributorName}
                </p>
              </div>
              <Link to={`/reviewer/review/${r.id}`} className="op-btn op-btn-primary op-btn-sm">
                Inspect & Verify
              </Link>
            </div>
            <p className="op-muted-sm">{r.description}</p>
          </article>
        ))}
      </div>
    </WorkspaceLayout>
  );
}
