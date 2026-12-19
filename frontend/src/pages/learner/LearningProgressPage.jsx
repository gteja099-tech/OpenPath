import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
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
import { EmptyActivityIllustration } from '../../components/Illustrations';
import { getMyEnrollments, updateStepProgress } from '../../api/learningPathApi';
import { getLearnerDashboardAnalytics } from '../../api/studyPlannerApi';
import { getApiErrorMessage } from '../../utils/apiError';

const DONUT_COLORS = ['#0E4F4A', '#A8DAC5', '#DCCBFA', '#FFB74D'];

const TABS = [
  { id: 'trends', label: 'Weekly & 14-Day Trends' },
  { id: 'categories', label: 'Categories & Monthly' },
  { id: 'paths', label: 'Paths & Heatmap' },
];

export default function LearningProgressPage() {
  const [enrollments, setEnrollments] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [activeTab, setActiveTab] = useState('trends');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadData() {
    setLoading(true);
    setError('');
    try {
      const [enrollmentData, analyticsData] = await Promise.all([
        getMyEnrollments(),
        getLearnerDashboardAnalytics(),
      ]);
      setEnrollments(enrollmentData || []);
      setAnalytics(analyticsData);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not load your learning progress and analytics.'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleToggleStep(enrollmentId, item) {
    setError('');
    try {
      const updated = await updateStepProgress(enrollmentId, item.pathItemId, !item.completed);
      setEnrollments((prev) => prev.map((e) => (e.id === enrollmentId ? updated : e)));
      const refreshedAnalytics = await getLearnerDashboardAnalytics();
      setAnalytics(refreshedAnalytics);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not update step progress.'));
    }
  }

  const pathChartData = enrollments.map((e) => ({
    name: e.learningPathTitle.length > 22 ? `${e.learningPathTitle.slice(0, 22)}...` : e.learningPathTitle,
    progress: e.progressPercentage,
  }));

  const hasWeeklyOrTrend = Boolean(
    analytics?.weeklyPlannedVsActual?.some((d) => d.plannedMinutes > 0 || d.actualMinutes > 0)
    || analytics?.dailyActivity14Days?.some((d) => d.actualMinutes > 0)
  );

  const hasCategoryData = Boolean(
    analytics?.categoryDistribution?.some((c) => c.plannedMinutes > 0 || c.actualMinutes > 0)
  );

  const hasMonthlyTasks = Boolean(
    analytics?.monthlyCompletion?.some((w) => w.completedTasks > 0 || w.pendingTasks > 0 || w.missedTasks > 0)
  );

  const totalCompletedTasksAll = analytics?.monthlyCompletion?.reduce(
    (sum, w) => sum + (w.completedTasks || 0),
    0
  ) || 0;

  return (
    <WorkspaceLayout
      eyebrow="My Learning"
      title="My Progress & Analytics"
      subtitle="Track learning-path steps, planned vs actual study hours, and long-term consistency."
      actions={<Link to="/learner/paths" className="op-btn op-btn-outline op-btn-sm">Browse Paths</Link>}
    >
      {error && <div className="op-alert op-alert-danger" role="alert">{error}</div>}
      {loading && <div className="op-card"><p className="op-muted">Loading progress and analytics...</p></div>}

      {!loading && analytics && (
        <div className="op-dash-flow">
          {/* Summary Strip */}
          <section className="op-card op-summary-strip op-summary-strip-4" aria-label="Study summary">
            <div className="op-summary-cell">
              <span className="op-summary-label">Total study hours</span>
              <strong className="op-summary-val">{analytics.totalActualHours}h</strong>
              <span className="op-summary-sub">{analytics.actualHoursThisWeek}h this week</span>
            </div>
            <div className="op-summary-cell">
              <span className="op-summary-label">Learning streak</span>
              <strong className="op-summary-val">
                {analytics.learningStreakDays} {analytics.learningStreakDays === 1 ? 'day' : 'days'}
              </strong>
              <span className="op-summary-sub">Consecutive study days</span>
            </div>
            <div className="op-summary-cell">
              <span className="op-summary-label">Task completion</span>
              <strong className="op-summary-val">{analytics.dailyCompletionPercentage}%</strong>
              <span className="op-summary-sub">{totalCompletedTasksAll} completed this month</span>
            </div>
            <div className="op-summary-cell">
              <span className="op-summary-label">Path progress</span>
              <strong className="op-summary-val">{analytics.averagePathProgressPercentage}%</strong>
              <span className="op-summary-sub">{enrollments.length} enrolled roadmaps</span>
            </div>
          </section>

          {/* Enrolled Roadmaps */}
          <section className="op-dash-section" aria-label="Enrolled learning paths">
            <div className="op-section-bar">
              <h2>Enrolled Learning Paths</h2>
              <Link to="/learner/paths" className="op-link-clean">Discover paths →</Link>
            </div>

            {enrollments.length === 0 ? (
              <div className="op-card op-calm-empty">
                <p className="op-muted">You have not enrolled in any learning paths yet.</p>
                <Link to="/learner/paths" className="op-link-clean">Browse structured learning paths →</Link>
              </div>
            ) : (
              <div className="op-stack">
                {enrollments.map((enr) => (
                  <article key={enr.id} className="op-card">
                    <div className="op-panel-head">
                      <div>
                        <h3>{enr.learningPathTitle}</h3>
                        <p className="op-muted-sm">
                          {enr.topic} · {enr.language} · {enr.completedSteps} of {enr.totalSteps} steps completed
                        </p>
                      </div>
                      <span className={`op-badge ${enr.status === 'COMPLETED' ? 'op-badge-success' : 'op-badge-teal'}`}>
                        {enr.status} · {enr.progressPercentage}%
                      </span>
                    </div>

                    <div className="op-progress-track" aria-label={`Progress ${enr.progressPercentage}%`}>
                      <div className="op-progress-fill" style={{ width: `${enr.progressPercentage}%` }}></div>
                    </div>

                    {enr.status === 'COMPLETED' && enr.items.length > 0 && (
                      <div className="op-btn-row" style={{ marginTop: 10 }}>
                        <Link
                          to={`/learner/resources/${enr.items[0].resourceId}?revise=1&enrollmentId=${enr.id}&itemId=${enr.items[0].pathItemId}`}
                          className="op-btn op-btn-outline op-btn-xs"
                        >
                          <i className="bi bi-arrow-repeat" aria-hidden="true"></i>
                          Reopen Completed Path for Revision
                        </Link>
                      </div>
                    )}

                    <ul className="op-task-check-list">
                      {enr.items.map((item) => {
                        const isLocked = item.stepStatus === 'LOCKED';
                        const badgeClass =
                          item.stepStatus === 'COMPLETED'
                            ? 'op-badge-success'
                            : item.stepStatus === 'LOCKED'
                              ? 'op-badge-warning'
                              : item.stepStatus === 'IN_PROGRESS'
                                ? 'op-badge-teal'
                                : 'op-badge-neutral';
                        return (
                          <li key={item.pathItemId} className="op-task-check-item">
                            <div>
                              <label className="op-check-label">
                                <input
                                  type="checkbox"
                                  checked={item.completed}
                                  disabled={isLocked}
                                  onChange={() => handleToggleStep(enr.id, item)}
                                />
                                <span>
                                  <strong>Step {item.stepOrder}:</strong>{' '}
                                  <Link to={`/learner/resources/${item.resourceId}`}>{item.resourceTitle}</Link>{' '}
                                  <span className="op-muted-sm">
                                    ({item.estimatedDurationMinutes} min)
                                    {item.prerequisiteTitle && ` · Requires: ${item.prerequisiteTitle}`}
                                  </span>
                                </span>
                              </label>
                              {isLocked && item.lockedReason && (
                                <p className="op-muted-xs" style={{ marginLeft: 26, marginTop: 2 }}>
                                  Locked: {item.lockedReason}
                                </p>
                              )}
                            </div>
                            <div className="op-btn-row">
                              <span className={`op-badge ${badgeClass}`}>
                                {item.stepStatus || (item.completed ? 'COMPLETED' : 'AVAILABLE')}
                              </span>
                              {item.revisionCount > 0 && (
                                <span className="op-badge op-badge-cream">
                                  Revised {item.revisionCount}x
                                </span>
                              )}
                              {item.completed && (
                                <Link
                                  to={`/learner/resources/${item.resourceId}?revise=1&enrollmentId=${enr.id}&itemId=${item.pathItemId}`}
                                  className="op-btn op-btn-outline op-btn-xs"
                                >
                                  Revise topic
                                </Link>
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Organised Tabbed Detailed Analytics */}
          <section className="op-dash-section" aria-label="Detailed analytics">
            <div className="op-section-bar">
              <h2>Study Analytics</h2>
              <div className="op-seg-tabs" role="tablist" aria-label="Analytics categories">
                {TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={activeTab === tab.id}
                    className={`op-seg-tab ${activeTab === tab.id ? 'op-seg-tab-active' : ''}`}
                    onClick={() => setActiveTab(tab.id)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {activeTab === 'trends' && (
              !hasWeeklyOrTrend ? (
                <div className="op-card op-friendly-empty">
                  <EmptyActivityIllustration />
                  <div className="op-friendly-empty-copy">
                    <strong>No study hours or tasks recorded yet</strong>
                    <p className="op-muted">Schedule a task or log your first study session to see planned vs actual trends.</p>
                  </div>
                  <Link to="/learner/tasks" className="op-btn op-btn-outline op-btn-sm">Open Task Manager</Link>
                </div>
              ) : (
                <div className="op-grid-2">
                  <article className="op-card op-dash-panel">
                    <div>
                      <h3>Planned vs Actual Study Time (Week)</h3>
                      <p className="op-muted-sm">Daily planned task minutes compared against actual recorded sessions.</p>
                    </div>
                    <div className="op-chart-wrap">
                      <ResponsiveContainer width="100%" height={240}>
                        <BarChart data={analytics.weeklyPlannedVsActual}>
                          <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#EFEFEA" />
                          <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#626966' }} />
                          <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#626966' }} />
                          <Tooltip />
                          <Legend />
                          <Bar dataKey="plannedMinutes" name="Planned (min)" fill="#A8DAC5" radius={[8, 8, 8, 8]} />
                          <Bar dataKey="actualMinutes" name="Actual (min)" fill="#00695C" radius={[8, 8, 8, 8]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </article>

                  <article className="op-card op-dash-panel">
                    <div>
                      <h3>14-Day Study Trend</h3>
                      <p className="op-muted-sm">Recorded actual minutes per day across the past two weeks.</p>
                    </div>
                    <div className="op-chart-wrap">
                      <ResponsiveContainer width="100%" height={240}>
                        <AreaChart data={analytics.dailyActivity14Days}>
                          <defs>
                            <linearGradient id="opTrendFill" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#0E4F4A" stopOpacity={0.22} />
                              <stop offset="95%" stopColor="#0E4F4A" stopOpacity={0.0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#EFEFEA" />
                          <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#626966' }} />
                          <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#626966' }} />
                          <Tooltip />
                          <Area
                            type="monotone"
                            dataKey="actualMinutes"
                            name="Actual Minutes"
                            stroke="#0E4F4A"
                            strokeWidth={2.5}
                            fillOpacity={1}
                            fill="url(#opTrendFill)"
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </article>
                </div>
              )
            )}

            {activeTab === 'categories' && (
              !hasCategoryData && !hasMonthlyTasks ? (
                <div className="op-card op-friendly-empty">
                  <EmptyActivityIllustration />
                  <div className="op-friendly-empty-copy">
                    <strong>No tasks or category logs yet</strong>
                    <p className="op-muted">Create Tutorial, Practice, Project, or Revision tasks to track category distribution.</p>
                  </div>
                  <Link to="/learner/tasks" className="op-btn op-btn-outline op-btn-sm">Add Tasks</Link>
                </div>
              ) : (
                <div className="op-grid-2">
                  <article className="op-card op-dash-panel">
                    <div>
                      <h3>Category Time Split</h3>
                      <p className="op-muted-sm">Distribution across Tutorial, Practice, Project, and Revision.</p>
                    </div>
                    {!hasCategoryData ? (
                      <p className="op-muted-sm">No category minutes logged yet.</p>
                    ) : (
                      <div className="op-chart-wrap">
                        <ResponsiveContainer width="100%" height={240}>
                          <PieChart>
                            <Pie
                              data={analytics.categoryDistribution}
                              dataKey="plannedMinutes"
                              nameKey="category"
                              cx="50%"
                              cy="50%"
                              innerRadius={56}
                              outerRadius={84}
                              paddingAngle={3}
                            >
                              {analytics.categoryDistribution.map((entry, idx) => (
                                <Cell key={entry.category} fill={DONUT_COLORS[idx % DONUT_COLORS.length]} />
                              ))}
                            </Pie>
                            <Tooltip />
                            <Legend />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                    )}
                  </article>

                  <article className="op-card op-dash-panel">
                    <div>
                      <h3>Monthly Task Statistics</h3>
                      <p className="op-muted-sm">Completed, pending, and missed tasks across the past 4 weeks.</p>
                    </div>
                    {!hasMonthlyTasks ? (
                      <p className="op-muted-sm">No scheduled tasks recorded in the past 4 weeks.</p>
                    ) : (
                      <div className="op-chart-wrap">
                        <ResponsiveContainer width="100%" height={240}>
                          <BarChart data={analytics.monthlyCompletion}>
                            <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#EFEFEA" />
                            <XAxis dataKey="weekLabel" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#626966' }} />
                            <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#626966' }} />
                            <Tooltip />
                            <Legend />
                            <Bar dataKey="completedTasks" name="Completed" stackId="a" fill="#00695C" radius={[6, 6, 0, 0]} />
                            <Bar dataKey="pendingTasks" name="Pending" stackId="a" fill="#A8DAC5" />
                            <Bar dataKey="missedTasks" name="Missed" stackId="a" fill="#FFB74D" />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    )}
                  </article>
                </div>
              )
            )}

            {activeTab === 'paths' && (
              <div className="op-grid-2">
                <article className="op-card op-dash-panel">
                  <div>
                    <h3>Learning-Path Progress</h3>
                    <p className="op-muted-sm">Completion percentage for each enrolled roadmap.</p>
                  </div>
                  {pathChartData.length === 0 ? (
                    <div className="op-calm-empty">
                      <p className="op-muted-sm">Enroll in a learning path to track roadmap completion here.</p>
                      <Link to="/learner/paths" className="op-link-clean">Explore learning paths →</Link>
                    </div>
                  ) : (
                    <div className="op-chart-wrap">
                      <ResponsiveContainer width="100%" height={230}>
                        <BarChart data={pathChartData} layout="vertical">
                          <CartesianGrid horizontal={false} strokeDasharray="3 3" stroke="#EFEFEA" />
                          <XAxis type="number" domain={[0, 100]} axisLine={false} tickLine={false} />
                          <YAxis type="category" dataKey="name" width={135} axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#191919' }} />
                          <Tooltip />
                          <Bar dataKey="progress" name="Progress %" fill="#0E4F4A" radius={[0, 8, 8, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </article>

                <article className="op-card op-dash-panel">
                  <div className="op-section-bar">
                    <div>
                      <h3>30-Day Activity Heatmap</h3>
                      <p className="op-muted-sm">Darker tiles reflect days with more recorded study minutes.</p>
                    </div>
                    <Link to="/learner/calendar" className="op-link-clean">Calendar →</Link>
                  </div>
                  <div className="op-heatmap-grid" role="list" aria-label="30-day study consistency heatmap">
                    {analytics.calendarHeatmap30Days.map((day) => (
                      <div
                        key={day.date}
                        role="listitem"
                        className={`op-heat-cell op-heat-${day.intensity}`}
                        title={`${day.date}: ${day.actualMinutes} min studied, ${day.completedTasks} tasks completed`}
                        aria-label={`${day.date}: ${day.actualMinutes} minutes, ${day.completedTasks} tasks completed`}
                      >
                        <span>{day.date.slice(8)}</span>
                      </div>
                    ))}
                  </div>
                </article>
              </div>
            )}
          </section>
        </div>
      )}
    </WorkspaceLayout>
  );
}
