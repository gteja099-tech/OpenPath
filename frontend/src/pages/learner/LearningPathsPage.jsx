import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import WorkspaceLayout from '../../components/WorkspaceLayout';
import { enrollInPath, listPublishedPaths } from '../../api/learningPathApi';
import { getApiErrorMessage } from '../../utils/apiError';

export default function LearningPathsPage() {
  const navigate = useNavigate();
  const [paths, setPaths] = useState([]);
  const [topic, setTopic] = useState('');
  const [language, setLanguage] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function loadPaths() {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (topic.trim()) params.topic = topic.trim();
      if (language.trim()) params.language = language.trim();
      const data = await listPublishedPaths(params);
      setPaths(data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not load learning paths.'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPaths();
  }, []);

  async function handleEnroll(pathId) {
    setError('');
    setMessage('');
    try {
      await enrollInPath(pathId);
      setMessage('Enrolled! Opening your learning progress...');
      setTimeout(() => navigate('/learner/progress'), 500);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not enroll in learning path.'));
    }
  }

  return (
    <WorkspaceLayout
      eyebrow="Structured Roadmaps"
      title="Learning Paths"
      subtitle="Follow ordered learning roadmaps with clear prerequisites, then track your progress step by step."
    >
      {error && <div className="op-alert op-alert-danger" role="alert">{error}</div>}
      {message && <div className="op-alert op-alert-success" role="status">{message}</div>}

      <form
        className="op-panel op-inline-form"
        onSubmit={(e) => {
          e.preventDefault();
          loadPaths();
        }}
      >
        <input
          className="op-input"
          placeholder="Filter by topic (e.g. Java)"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
        />
        <input
          className="op-input"
          placeholder="Filter by language (e.g. English)"
          value={language}
          onChange={(e) => setLanguage(e.target.value)}
        />
        <button type="submit" className="op-btn op-btn-primary op-btn-sm">Filter</button>
      </form>

      {loading && <div className="op-panel"><p className="op-muted-sm">Loading learning paths...</p></div>}

      {!loading && paths.length === 0 && (
        <div className="op-empty-box"><span>No learning paths match your filter.</span></div>
      )}

      <div className="op-stack">
        {paths.map((path) => (
          <article key={path.id} className="op-panel">
            <div className="op-panel-head">
              <div>
                <div className="op-badge-row">
                  <span className="op-badge op-badge-teal">{path.topic}</span>
                  <span className="op-badge op-badge-cream">{path.language}</span>
                  <span className="op-badge op-badge-neutral">{path.difficultyLevel}</span>
                </div>
                <h2>{path.title}</h2>
                <p className="op-muted-sm">{path.description}</p>
                <p className="op-muted-sm">
                  Created by {path.creatorName} · {path.totalSteps} steps · {path.totalDurationMinutes} min total
                </p>
              </div>
              <div>
                {path.enrollmentId ? (
                  <Link to="/learner/progress" className="op-btn op-btn-outline op-btn-sm">
                    Enrolled ({path.progressPercentage}%)
                  </Link>
                ) : (
                  <button
                    type="button"
                    className="op-btn op-btn-primary op-btn-sm"
                    onClick={() => handleEnroll(path.id)}
                  >
                    Enroll in Path
                  </button>
                )}
              </div>
            </div>

            {path.items.length > 0 && (
              <ol className="op-step-list">
                {path.items.map((item) => (
                  <li key={item.id}>
                    <Link
                      to={`/learner/resources/${item.resourceId}${item.resourceFormat === 'PDF' && item.pdfPageStart ? `?page=${item.pdfPageStart}` : ''}`}
                      className="op-link-clean"
                    >
                      <strong>
                        {item.chapterNumber ? `Chapter ${item.chapterNumber}` : `Step ${item.stepOrder}`}: {item.resourceTitle}
                      </strong>
                    </Link>
                    <span className="op-muted-sm">
                      {' '}({item.resourceFormat.replace('_', ' ')} · {item.estimatedDurationMinutes} min
                      {item.pdfPageStart ? ` · Notes pp. ${item.pdfPageStart}–${item.pdfPageEnd || item.pdfPageStart}` : ''})
                      {item.prerequisiteTitle && ` · Prerequisite: ${item.prerequisiteTitle}`}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </article>
        ))}
      </div>
    </WorkspaceLayout>
  );
}
