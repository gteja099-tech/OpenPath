import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import WorkspaceLayout from '../../components/WorkspaceLayout';
import {
  downloadAccessibilityCsv,
  downloadAccessibilityPdf,
  getAccessibilityReport,
} from '../../api/reviewerApi';
import { getApiErrorMessage } from '../../utils/apiError';

const PIE_COLORS = ['#0E4F4A', '#2B7A73', '#68B0A5', '#A8DAC5', '#D6B87B', '#DCCBFA'];

function formatCoverage(value) {
  if (value === null || value === undefined) return 'Not applicable';
  return `${Number(value).toFixed(1)}%`;
}

export default function ReviewerAnalyticsPage() {
  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
    status: '',
    topic: '',
    language: '',
    format: '',
    difficulty: '',
    accessibilityStatus: '',
    lowBandwidth: '',
  });
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState('');

  function buildParams(current = filters) {
    const params = {};
    if (current.startDate) params.startDate = current.startDate;
    if (current.endDate) params.endDate = current.endDate;
    if (current.status) params.status = current.status;
    if (current.topic.trim()) params.topic = current.topic.trim();
    if (current.language.trim()) params.language = current.language.trim();
    if (current.format) params.format = current.format;
    if (current.difficulty) params.difficulty = current.difficulty;
    if (current.accessibilityStatus) params.accessibilityStatus = current.accessibilityStatus;
    if (current.lowBandwidth !== '') params.lowBandwidth = current.lowBandwidth;
    return params;
  }

  async function loadReport(current = filters) {
    setError('');
    try {
      const data = await getAccessibilityReport(buildParams(current));
      setReport(data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not load accessibility analytics.'));
    }
  }

  useEffect(() => {
    loadReport(filters);
  }, []);

  async function handleExportCsv() {
    setExporting('csv');
    setError('');
    try {
      const blob = await downloadAccessibilityCsv(buildParams());
      const url = window.URL.createObjectURL(new Blob([blob], { type: 'text/csv;charset=utf-8;' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'openpath-accessibility-report.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not export CSV report.'));
    } finally {
      setExporting('');
    }
  }

  async function handleExportPdf() {
    setExporting('pdf');
    setError('');
    try {
      const blob = await downloadAccessibilityPdf(buildParams());
      const url = window.URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'openpath-accessibility-report.pdf');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not export PDF report.'));
    } finally {
      setExporting('');
    }
  }

  const accessibilityData = report ? [
    { name: 'Low Bandwidth', count: report.lowBandwidthApprovedResources },
    { name: 'Captions', count: report.captionsCoveredResources },
    { name: 'Transcripts', count: report.transcriptsCoveredResources },
    { name: 'Keyboard Nav', count: report.keyboardNavigableResources },
    { name: 'Alt Text', count: report.altTextCoveredResources },
    { name: 'Contrast', count: report.readableContrastResources },
    { name: 'Accessible Fmt', count: report.accessibleFormatResources },
  ] : [];

  const funnelData = report ? [
    { stage: 'Resource Views', count: report.totalResourceViews },
    { stage: 'Unique Learners', count: report.uniqueLearners },
    { stage: 'Enrollments', count: report.totalLearningPathEnrollments },
    { stage: 'Paths Started', count: report.learningPathsStarted },
    { stage: 'Steps Done', count: report.totalLearningStepsCompleted },
    { stage: 'Paths Done', count: report.learningPathsCompleted },
  ] : [];

  return (
    <WorkspaceLayout
      eyebrow="SDG 4 & SDG 10 Reporting"
      title="Accessibility Analytics & Reports"
      subtitle="Live database metrics separating resource views from enrollments and explicit step completions."
      actions={(
        <div className="op-btn-row">
          <button type="button" className="op-btn op-btn-outline op-btn-sm" onClick={handleExportCsv} disabled={exporting === 'csv'}>
            <i className="bi bi-filetype-csv" aria-hidden="true"></i>
            {exporting === 'csv' ? 'Exporting CSV...' : 'Export CSV'}
          </button>
          <button type="button" className="op-btn op-btn-primary op-btn-sm" onClick={handleExportPdf} disabled={exporting === 'pdf'}>
            <i className="bi bi-file-earmark-pdf" aria-hidden="true"></i>
            {exporting === 'pdf' ? 'Exporting PDF...' : 'Export PDF'}
          </button>
        </div>
      )}
    >
      {error && <div className="op-alert op-alert-danger" role="alert">{error}</div>}

      <form
        className="op-panel op-filter-grid"
        onSubmit={(e) => {
          e.preventDefault();
          loadReport(filters);
        }}
      >
        <div className="op-field">
          <label htmlFor="rep-start">Start date</label>
          <input id="rep-start" type="date" className="op-input" value={filters.startDate} onChange={(e) => setFilters({ ...filters, startDate: e.target.value })} />
        </div>
        <div className="op-field">
          <label htmlFor="rep-end">End date</label>
          <input id="rep-end" type="date" className="op-input" value={filters.endDate} onChange={(e) => setFilters({ ...filters, endDate: e.target.value })} />
        </div>
        <div className="op-field">
          <label htmlFor="rep-status">Publication status</label>
          <select id="rep-status" className="op-input op-select" value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
            <option value="">All statuses</option>
            <option value="PENDING_REVIEW">PENDING REVIEW</option>
            <option value="CHANGES_REQUESTED">CHANGES REQUESTED</option>
            <option value="APPROVED">APPROVED</option>
            <option value="REJECTED">REJECTED</option>
          </select>
        </div>
        <div className="op-field">
          <label htmlFor="rep-topic">Topic</label>
          <input id="rep-topic" className="op-input" placeholder="e.g. Java" value={filters.topic} onChange={(e) => setFilters({ ...filters, topic: e.target.value })} />
        </div>
        <div className="op-field">
          <label htmlFor="rep-language">Language</label>
          <input id="rep-language" className="op-input" placeholder="e.g. English, Telugu" value={filters.language} onChange={(e) => setFilters({ ...filters, language: e.target.value })} />
        </div>
        <div className="op-field">
          <label htmlFor="rep-format">Format</label>
          <select id="rep-format" className="op-input op-select" value={filters.format} onChange={(e) => setFilters({ ...filters, format: e.target.value })}>
            <option value="">All formats</option>
            {['VIDEO', 'TEXT_TUTORIAL', 'PDF', 'BOOK', 'ARTICLE', 'AUDIO', 'WEBSITE', 'PRACTICE'].map((f) => (
              <option key={f} value={f}>{f.replace(/_/g, ' ')}</option>
            ))}
          </select>
        </div>
        <div className="op-field">
          <label htmlFor="rep-diff">Difficulty level</label>
          <select id="rep-diff" className="op-input op-select" value={filters.difficulty} onChange={(e) => setFilters({ ...filters, difficulty: e.target.value })}>
            <option value="">All levels</option>
            <option value="BEGINNER">BEGINNER</option>
            <option value="INTERMEDIATE">INTERMEDIATE</option>
            <option value="ADVANCED">ADVANCED</option>
          </select>
        </div>
        <div className="op-field">
          <label htmlFor="rep-a11y">Accessibility feature</label>
          <select id="rep-a11y" className="op-input op-select" value={filters.accessibilityStatus} onChange={(e) => setFilters({ ...filters, accessibilityStatus: e.target.value })}>
            <option value="">Any</option>
            <option value="CAPTIONS">Has captions</option>
            <option value="TRANSCRIPTS">Has transcript</option>
            <option value="KEYBOARD">Keyboard navigable</option>
            <option value="REVIEWED">Accessibility reviewed</option>
          </select>
        </div>
        <div className="op-field">
          <label htmlFor="rep-lowbw">Low-bandwidth filter</label>
          <select id="rep-lowbw" className="op-input op-select" value={filters.lowBandwidth} onChange={(e) => setFilters({ ...filters, lowBandwidth: e.target.value })}>
            <option value="">Any connectivity</option>
            <option value="true">Low-bandwidth only</option>
            <option value="false">Standard bandwidth</option>
          </select>
        </div>
        <div className="op-btn-row" style={{ alignSelf: 'end' }}>
          <button type="submit" className="op-btn op-btn-primary op-btn-sm">Apply Filters</button>
          <button
            type="button"
            className="op-btn op-btn-outline op-btn-sm"
            onClick={() => {
              const reset = {
                startDate: '', endDate: '', status: '', topic: '',
                language: '', format: '', difficulty: '', accessibilityStatus: '', lowBandwidth: '',
              };
              setFilters(reset);
              loadReport(reset);
            }}
          >
            Clear
          </button>
        </div>
      </form>

      {report && (
        <>
          <div className="op-kpi-grid">
            <div className="op-kpi-card">
              <span className="op-kpi-label">Submitted / Reviewed</span>
              <strong className="op-kpi-val">{report.totalSubmittedResources} / {report.totalReviewedResources}</strong>
              <span className="op-muted-xs">{report.approvedAndPublishedResources} published</span>
            </div>
            <div className="op-kpi-card">
              <span className="op-kpi-label">Resource Views (Unique Learners)</span>
              <strong className="op-kpi-val">{report.totalResourceViews} ({report.uniqueLearners})</strong>
              <span className="op-muted-xs">Separate from completion</span>
            </div>
            <div className="op-kpi-card">
              <span className="op-kpi-label">Video Transcript / Captions</span>
              <strong className="op-kpi-val">{formatCoverage(report.transcriptCoveragePct)} / {formatCoverage(report.captionCoveragePct)}</strong>
              <span className="op-muted-xs">Over published A/V</span>
            </div>
            <div className="op-kpi-card">
              <span className="op-kpi-label">Low-Bandwidth / A11y Verified</span>
              <strong className="op-kpi-val">{formatCoverage(report.lowBandwidthCoveragePct)} / {formatCoverage(report.accessibilityVerificationCoveragePct)}</strong>
              <span className="op-muted-xs">{report.totalLearningStepsCompleted} steps · {report.learningPathsCompleted} paths done ({formatCoverage(report.learningPathCompletionRatePct)})</span>
            </div>
          </div>

          <div className="op-chart-grid">
            <article className="op-panel">
              <h2>Resources by Language (Donut)</h2>
              <div className="op-chart-wrap">
                <ResponsiveContainer width="100%" height={240}>
                  <PieChart>
                    <Pie
                      data={report.resourcesByLanguage}
                      dataKey="count"
                      nameKey="label"
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={82}
                      paddingAngle={2}
                    >
                      {(report.resourcesByLanguage || []).map((entry, idx) => (
                        <Cell key={entry.label} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </article>

            <article className="op-panel">
              <h2>Resources by Format (Horizontal Bar)</h2>
              <div className="op-chart-wrap">
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={report.resourcesByFormat} layout="vertical" margin={{ left: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8E5" />
                    <XAxis type="number" allowDecimals={false} />
                    <YAxis type="category" dataKey="label" width={115} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#247B73" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </article>

            <article className="op-panel">
              <h2>Accessibility Coverage (Published)</h2>
              <div className="op-chart-wrap">
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={accessibilityData} layout="vertical" margin={{ left: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8E5" />
                    <XAxis type="number" allowDecimals={false} />
                    <YAxis type="category" dataKey="name" width={105} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#0E4F4A" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </article>

            <article className="op-panel">
              <h2>Views vs Enrollments vs Completions</h2>
              <div className="op-chart-wrap">
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={funnelData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8E5" />
                    <XAxis dataKey="stage" tick={{ fontSize: 10 }} />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#5AA39B" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </article>
          </div>

          {report.resourcesByDifficulty && report.resourcesByDifficulty.length > 0 && (
            <article className="op-panel">
              <h2>Resources by Difficulty Level</h2>
              <div className="op-chart-wrap">
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={report.resourcesByDifficulty}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8E5" />
                    <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#0E4F4A" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </article>
          )}

          {/* SDG 4 & SDG 10 Alignment Report Section */}
          <section className="op-panel" aria-label="UN SDG 4 and SDG 10 Alignment">
            <h2>UN SDG 4 &amp; SDG 10 Alignment Summary</h2>
            <p className="op-muted-sm">{report.sdgNote}</p>
            <div className="op-two-col">
              <div className="op-subcard">
                <h3>SDG 4 — Quality Education</h3>
                <p className="op-muted-sm">
                  Published resources: <strong>{report.approvedAndPublishedResources}</strong> across {report.resourcesByLanguage?.length || 0} language(s), with reviewer-verified transcripts ({formatCoverage(report.transcriptCoveragePct)}) and structured learning paths ({report.learningPathsCompleted} completed, {formatCoverage(report.learningPathCompletionRatePct)} completion rate).
                </p>
              </div>
              <div className="op-subcard">
                <h3>SDG 10 — Reduced Inequalities</h3>
                <p className="op-muted-sm">
                  Low-bandwidth friendly coverage: <strong>{formatCoverage(report.lowBandwidthCoveragePct)}</strong>; accessibility verification coverage: <strong>{formatCoverage(report.accessibilityVerificationCoveragePct)}</strong>; captions coverage: <strong>{formatCoverage(report.captionCoveragePct)}</strong>.
                </p>
              </div>
            </div>
          </section>

          <section className="op-panel" aria-label="Metric Definitions">
            <h2>Dashboard Metric Definitions</h2>
            <div className="op-table-wrap">
              <table className="op-table">
                <thead>
                  <tr>
                    <th>Metric</th>
                    <th>Exact Database Definition</th>
                  </tr>
                </thead>
                <tbody>
                  <tr><td>Submitted Resources</td><td>All resources submitted by Contributors matching active filters.</td></tr>
                  <tr><td>Total Accessibility Reviews</td><td>Reviewer audits recorded in <code>accessibility_reviews</code>.</td></tr>
                  <tr><td>Approved &amp; Published</td><td>Resources with status <code>APPROVED</code> and <code>published = true</code>.</td></tr>
                  <tr><td>Coverage Percentages</td><td>Calculated directly from published records; returns Not applicable when the denominator is zero.</td></tr>
                  <tr><td>Resource Views (Unique)</td><td>Page-open events and distinct viewers in <code>resource_views</code> (never counted as step completions).</td></tr>
                  <tr><td>Steps / Paths Completed</td><td>Explicit learner-checked steps in <code>progress_records</code> and 100% finished paths in <code>enrollments</code>.</td></tr>
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </WorkspaceLayout>
  );
}
