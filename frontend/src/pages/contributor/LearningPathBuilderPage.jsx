import { useEffect, useState } from 'react';
import WorkspaceLayout from '../../components/WorkspaceLayout';
import {
  addPathItem,
  createLearningPath,
  deletePathItem,
  listMyPaths,
  reorderPathItems,
  updateLearningPath,
  updatePathItemPrerequisite,
} from '../../api/learningPathApi';
import { searchApprovedResources } from '../../api/resourceApi';
import { getApiErrorMessage } from '../../utils/apiError';

export default function LearningPathBuilderPage() {
  const [paths, setPaths] = useState([]);
  const [approvedResources, setApprovedResources] = useState([]);
  const [pathForm, setPathForm] = useState({
    title: '',
    description: '',
    topic: 'Java',
    language: 'English',
    difficultyLevel: 'BEGINNER',
  });
  const [editingPathId, setEditingPathId] = useState(null);
  const [editForm, setEditForm] = useState({
    title: '',
    description: '',
    topic: '',
    language: '',
    difficultyLevel: 'BEGINNER',
    published: true,
  });
  const [stepForms, setStepForms] = useState({});
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function loadAll() {
    setError('');
    try {
      const [myPaths, resPage] = await Promise.all([
        listMyPaths(),
        searchApprovedResources({ page: 0, size: 50 }),
      ]);
      setPaths(myPaths);
      setApprovedResources(resPage.content || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not load learning paths.'));
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleCreatePath(e) {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      await createLearningPath(pathForm);
      setMessage('Learning path created! Now add ordered approved resources below.');
      setPathForm({ ...pathForm, title: '', description: '' });
      await loadAll();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not create learning path.'));
    }
  }

  function startEditPath(path) {
    setEditingPathId(path.id);
    setEditForm({
      title: path.title || '',
      description: path.description || '',
      topic: path.topic || '',
      language: path.language || '',
      difficultyLevel: path.difficultyLevel || 'BEGINNER',
      published: Boolean(path.published),
    });
  }

  async function handleSavePathEdit(e, pathId) {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      await updateLearningPath(pathId, editForm);
      setMessage('Learning path details updated.');
      setEditingPathId(null);
      await loadAll();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not update learning path.'));
    }
  }

  function getStepForm(pathId, defaultOrder) {
    return stepForms[pathId] || {
      resourceId: approvedResources[0]?.id || '',
      stepOrder: defaultOrder,
      prerequisiteItemId: '',
      notes: '',
    };
  }

  async function handleAddStep(e, path) {
    e.preventDefault();
    setError('');
    setMessage('');
    const current = getStepForm(path.id, path.items.length + 1);
    try {
      await addPathItem(path.id, {
        resourceId: Number(current.resourceId),
        stepOrder: Number(current.stepOrder),
        prerequisiteItemId: current.prerequisiteItemId ? Number(current.prerequisiteItemId) : null,
        notes: current.notes,
      });
      setMessage('Step added to learning path.');
      await loadAll();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not add step to learning path.'));
    }
  }

  async function handleMoveStep(path, index, direction) {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= path.items.length) return;
    setError('');
    setMessage('');
    const ordered = [...path.items];
    const [moved] = ordered.splice(index, 1);
    ordered.splice(nextIndex, 0, moved);
    try {
      await reorderPathItems(path.id, ordered.map((item) => item.id));
      setMessage('Step order updated.');
      await loadAll();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not reorder steps.'));
    }
  }

  return (
    <WorkspaceLayout
      eyebrow="Curriculum Design"
      title="Learning-Path Builder"
      subtitle="Create, edit, and reorder structured roadmaps from approved resources with safe prerequisite checks."
    >
      {error && <div className="op-alert op-alert-danger" role="alert">{error}</div>}
      {message && <div className="op-alert op-alert-success" role="status">{message}</div>}

      <form className="op-panel" onSubmit={handleCreatePath}>
        <h2>Create New Learning Path</h2>
        <div className="op-filter-grid">
          <div className="op-field">
            <label htmlFor="lp-title">Roadmap title</label>
            <input id="lp-title" className="op-input" placeholder="e.g. Java Fundamentals to Spring Boot" value={pathForm.title} onChange={(e) => setPathForm({ ...pathForm, title: e.target.value })} required />
          </div>
          <div className="op-field">
            <label htmlFor="lp-topic">Topic</label>
            <input id="lp-topic" className="op-input" value={pathForm.topic} onChange={(e) => setPathForm({ ...pathForm, topic: e.target.value })} required />
          </div>
          <div className="op-field">
            <label htmlFor="lp-lang">Language</label>
            <input id="lp-lang" className="op-input" value={pathForm.language} onChange={(e) => setPathForm({ ...pathForm, language: e.target.value })} required />
          </div>
          <div className="op-field">
            <label htmlFor="lp-diff">Difficulty</label>
            <select id="lp-diff" className="op-input op-select" value={pathForm.difficultyLevel} onChange={(e) => setPathForm({ ...pathForm, difficultyLevel: e.target.value })}>
              <option value="BEGINNER">BEGINNER</option>
              <option value="INTERMEDIATE">INTERMEDIATE</option>
              <option value="ADVANCED">ADVANCED</option>
            </select>
          </div>
        </div>
        <div className="op-field">
          <label htmlFor="lp-desc">Description</label>
          <textarea id="lp-desc" rows={2} className="op-input" value={pathForm.description} onChange={(e) => setPathForm({ ...pathForm, description: e.target.value })} required />
        </div>
        <button type="submit" className="op-btn op-btn-primary op-btn-sm">Create Learning Path</button>
      </form>

      <div className="op-stack">
        {paths.map((path) => {
          const sf = getStepForm(path.id, path.items.length + 1);
          const isEditing = editingPathId === path.id;
          return (
            <article key={path.id} className="op-panel">
              <div className="op-panel-head">
                <div>
                  <h2>{path.title}</h2>
                  <p className="op-muted-sm">
                    {path.topic} · {path.language} · {path.difficultyLevel} · {path.totalSteps} steps · {path.published ? 'Published' : 'Draft'}
                  </p>
                  <p className="op-muted-xs">{path.description}</p>
                </div>
                <button
                  type="button"
                  className="op-btn op-btn-outline op-btn-xs"
                  onClick={() => (isEditing ? setEditingPathId(null) : startEditPath(path))}
                >
                  {isEditing ? 'Cancel Edit' : 'Edit Path Details'}
                </button>
              </div>

              {isEditing && (
                <form className="op-subcard" onSubmit={(e) => handleSavePathEdit(e, path.id)}>
                  <h3>Update Learning Path Details</h3>
                  <div className="op-filter-grid">
                    <div className="op-field">
                      <label>Title</label>
                      <input
                        className="op-input"
                        value={editForm.title}
                        onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                        required
                      />
                    </div>
                    <div className="op-field">
                      <label>Topic</label>
                      <input
                        className="op-input"
                        value={editForm.topic}
                        onChange={(e) => setEditForm({ ...editForm, topic: e.target.value })}
                        required
                      />
                    </div>
                    <div className="op-field">
                      <label>Language</label>
                      <input
                        className="op-input"
                        value={editForm.language}
                        onChange={(e) => setEditForm({ ...editForm, language: e.target.value })}
                        required
                      />
                    </div>
                    <div className="op-field">
                      <label>Difficulty</label>
                      <select
                        className="op-input op-select"
                        value={editForm.difficultyLevel}
                        onChange={(e) => setEditForm({ ...editForm, difficultyLevel: e.target.value })}
                      >
                        <option value="BEGINNER">BEGINNER</option>
                        <option value="INTERMEDIATE">INTERMEDIATE</option>
                        <option value="ADVANCED">ADVANCED</option>
                      </select>
                    </div>
                  </div>
                  <div className="op-field">
                    <label>Description</label>
                    <textarea
                      rows={2}
                      className="op-input"
                      value={editForm.description}
                      onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                      required
                    />
                  </div>
                  <label className="op-check-label">
                    <input
                      type="checkbox"
                      checked={editForm.published}
                      onChange={(e) => setEditForm({ ...editForm, published: e.target.checked })}
                    />
                    <span>Published to learners</span>
                  </label>
                  <div className="op-btn-row" style={{ marginTop: 10 }}>
                    <button type="submit" className="op-btn op-btn-primary op-btn-xs">Save Path Changes</button>
                  </div>
                </form>
              )}

              {path.items.length > 0 && (
                <>
                  <div className="op-roadmap-preview" aria-label="Visual roadmap sequence">
                    {path.items.map((item, idx) => (
                      <span key={item.id} className="op-roadmap-node">
                        <strong>{item.stepOrder}.</strong> {item.resourceTitle}
                        {idx < path.items.length - 1 && <span aria-hidden="true"> → </span>}
                      </span>
                    ))}
                  </div>

                  <ul className="op-task-check-list">
                    {path.items.map((item, idx) => (
                      <li key={item.id} className="op-task-check-item">
                        <div>
                          <strong>Step {item.stepOrder}: {item.resourceTitle}</strong>
                          <span className="op-muted-sm">
                            {' '}({item.estimatedDurationMinutes} min)
                            {item.prerequisiteTitle ? ` · Prerequisite: ${item.prerequisiteTitle}` : ' · Open start'}
                          </span>
                        </div>
                        <div className="op-btn-row">
                          <button
                            type="button"
                            className="op-btn op-btn-outline op-btn-xs"
                            disabled={idx === 0}
                            aria-label={`Move step ${item.stepOrder} up`}
                            onClick={() => handleMoveStep(path, idx, -1)}
                          >
                            Up
                          </button>
                          <button
                            type="button"
                            className="op-btn op-btn-outline op-btn-xs"
                            disabled={idx === path.items.length - 1}
                            aria-label={`Move step ${item.stepOrder} down`}
                            onClick={() => handleMoveStep(path, idx, 1)}
                          >
                            Down
                          </button>
                          <select
                            className="op-input op-select op-input-xs"
                            aria-label={`Prerequisite for step ${item.stepOrder}`}
                            value={item.prerequisiteItemId || ''}
                            onChange={async (e) => {
                              setError('');
                              try {
                                await updatePathItemPrerequisite(
                                  path.id,
                                  item.id,
                                  e.target.value ? Number(e.target.value) : null
                                );
                                setMessage('Prerequisite updated.');
                                await loadAll();
                              } catch (err) {
                                setError(getApiErrorMessage(err, 'Invalid prerequisite selection.'));
                              }
                            }}
                          >
                            <option value="">No prerequisite</option>
                            {path.items
                              .filter((candidate) => candidate.id !== item.id)
                              .map((candidate) => (
                                <option key={candidate.id} value={candidate.id}>
                                  Prereq: Step {candidate.stepOrder} ({candidate.resourceTitle})
                                </option>
                              ))}
                          </select>
                          <button
                            type="button"
                            className="op-btn op-btn-outline op-btn-xs"
                            onClick={async () => {
                              await deletePathItem(path.id, item.id);
                              await loadAll();
                            }}
                          >
                            Remove
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </>
              )}

              <form className="op-subcard" onSubmit={(e) => handleAddStep(e, path)}>
                <h3>Add Ordered Approved Resource</h3>
                <div className="op-filter-grid">
                  <div className="op-field">
                    <label>Approved resource</label>
                    <select
                      className="op-input op-select"
                      value={sf.resourceId}
                      onChange={(e) => setStepForms({ ...stepForms, [path.id]: { ...sf, resourceId: e.target.value } })}
                      required
                    >
                      <option value="">Select resource...</option>
                      {approvedResources.map((r) => (
                        <option key={r.id} value={r.id}>{r.title} ({r.language})</option>
                      ))}
                    </select>
                  </div>
                  <div className="op-field">
                    <label>Step order</label>
                    <input
                      type="number"
                      min="1"
                      className="op-input"
                      value={sf.stepOrder}
                      onChange={(e) => setStepForms({ ...stepForms, [path.id]: { ...sf, stepOrder: e.target.value } })}
                      required
                    />
                  </div>
                  <div className="op-field">
                    <label>Prerequisite step (optional)</label>
                    <select
                      className="op-input op-select"
                      value={sf.prerequisiteItemId}
                      onChange={(e) => setStepForms({ ...stepForms, [path.id]: { ...sf, prerequisiteItemId: e.target.value } })}
                    >
                      <option value="">None</option>
                      {path.items.map((it) => (
                        <option key={it.id} value={it.id}>Step {it.stepOrder}: {it.resourceTitle}</option>
                      ))}
                    </select>
                  </div>
                  <div className="op-field">
                    <label>Step note</label>
                    <input
                      className="op-input"
                      value={sf.notes}
                      onChange={(e) => setStepForms({ ...stepForms, [path.id]: { ...sf, notes: e.target.value } })}
                    />
                  </div>
                </div>
                <button type="submit" className="op-btn op-btn-outline op-btn-xs">Add Step</button>
              </form>
            </article>
          );
        })}
      </div>
    </WorkspaceLayout>
  );
}
