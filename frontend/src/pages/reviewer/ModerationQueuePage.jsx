import { useEffect, useState } from 'react';
import WorkspaceLayout from '../../components/WorkspaceLayout';
import { getModerationReports, resolveModerationReport } from '../../api/reviewerApi';
import { getApiErrorMessage } from '../../utils/apiError';

export default function ModerationQueuePage() {
  const [reports, setReports] = useState([]);
  const [statusFilter, setStatusFilter] = useState('OPEN');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function loadReports(status = statusFilter) {
    setError('');
    try {
      const data = await getModerationReports(status || undefined);
      setReports(data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not load moderation queue.'));
    }
  }

  useEffect(() => {
    loadReports(statusFilter);
  }, [statusFilter]);

  async function handleResolve(reportId, status, hideTargetContent) {
    setError('');
    setMessage('');
    const note = window.prompt('Resolution note:', hideTargetContent ? 'Content hidden due to policy report.' : 'Reviewed and dismissed.');
    try {
      await resolveModerationReport(reportId, {
        status,
        hideTargetContent,
        resolutionNote: note || '',
      });
      setMessage(`Report #${reportId} updated to ${status}.`);
      await loadReports(statusFilter);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not resolve report.'));
    }
  }

  return (
    <WorkspaceLayout
      eyebrow="Community Safety"
      title="Reported Content Moderation"
      subtitle="Inspect reported ratings, community experiences, or resources and dismiss or hide policy-violating items."
    >
      {error && <div className="op-alert op-alert-danger" role="alert">{error}</div>}
      {message && <div className="op-alert op-alert-success" role="status">{message}</div>}

      <div className="op-panel op-btn-row">
        {['OPEN', 'ACTION_TAKEN', 'DISMISSED', ''].map((s) => (
          <button
            key={s || 'ALL'}
            type="button"
            className={`op-btn op-btn-xs ${statusFilter === s ? 'op-btn-primary' : 'op-btn-outline'}`}
            onClick={() => setStatusFilter(s)}
          >
            {s ? s.replace('_', ' ') : 'All Reports'}
          </button>
        ))}
      </div>

      {reports.length === 0 ? (
        <div className="op-empty-box"><span>No moderation reports in this view.</span></div>
      ) : (
        <div className="op-stack">
          {reports.map((rep) => (
            <article key={rep.id} className="op-panel">
              <div className="op-panel-head">
                <div>
                  <span className="op-badge op-badge-cream">{rep.targetType}</span>{' '}
                  {rep.category && (
                    <>
                      <span className="op-badge op-badge-warning">{rep.category.replace(/_/g, ' ')}</span>{' '}
                    </>
                  )}
                  <span className="op-badge op-badge-neutral">{rep.status}</span>
                  <h2>{rep.targetSummary}</h2>
                  <p className="op-muted-sm">Reported by {rep.reporterName}: &ldquo;{rep.reason}&rdquo;</p>
                  {rep.resolutionNote && <p className="op-muted-sm">Resolution: {rep.resolutionNote}</p>}
                </div>

                {rep.status === 'OPEN' && (
                  <div className="op-btn-row">
                    <button
                      type="button"
                      className="op-btn op-btn-primary op-btn-xs"
                      onClick={() => handleResolve(rep.id, 'ACTION_TAKEN', true)}
                    >
                      Hide Content & Resolve
                    </button>
                    <button
                      type="button"
                      className="op-btn op-btn-outline op-btn-xs"
                      onClick={() => handleResolve(rep.id, 'DISMISSED', false)}
                    >
                      Dismiss Report
                    </button>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </WorkspaceLayout>
  );
}
