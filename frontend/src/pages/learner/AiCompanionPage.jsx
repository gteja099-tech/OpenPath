import { useEffect, useState } from 'react';
import WorkspaceLayout from '../../components/WorkspaceLayout';
import PdfReaderWithAi from '../../components/PdfReaderWithAi';
import { deletePersonalNote, getPersonalNotes } from '../../api/aiApi';
import { searchApprovedResources } from '../../api/resourceApi';
import { getApiErrorMessage } from '../../utils/apiError';

export default function AiCompanionPage() {
  const [resources, setResources] = useState([]);
  const [selectedResource, setSelectedResource] = useState(null);
  const [notes, setNotes] = useState([]);
  const [error, setError] = useState('');

  async function loadNotes() {
    try {
      const noteList = await getPersonalNotes();
      setNotes(noteList);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not load personal notes.'));
    }
  }

  useEffect(() => {
    async function init() {
      try {
        const resPage = await searchApprovedResources({ page: 0, size: 50 });
        const list = resPage.content || [];
        setResources(list);
        const pdfFirst = list.find((r) => r.format === 'PDF') || list[0] || null;
        setSelectedResource(pdfFirst);
        await loadNotes();
      } catch (err) {
        setError(getApiErrorMessage(err, 'Could not load AI Companion resources.'));
      }
    }
    init();
  }, []);

  return (
    <WorkspaceLayout
      eyebrow="Multilingual Study Assistant"
      title="Context-Aware AI Companion & Personal Notes"
      subtitle="Select an approved resource on the left, read page by page, ask doubts in your preferred language, and save private study notes."
    >
      {error && <div className="op-alert op-alert-danger" role="alert">{error}</div>}

      <div className="op-panel op-inline-form">
        <label htmlFor="ai-res-picker"><strong>Active resource:</strong></label>
        <select
          id="ai-res-picker"
          className="op-input op-select"
          value={selectedResource?.id || ''}
          onChange={(e) => {
            const match = resources.find((r) => r.id === Number(e.target.value));
            setSelectedResource(match || null);
          }}
        >
          {resources.map((r) => (
            <option key={r.id} value={r.id}>{r.title} ({r.format})</option>
          ))}
        </select>
      </div>

      {selectedResource && <PdfReaderWithAi resource={selectedResource} onNoteSaved={loadNotes} />}

      <section className="op-panel">
        <h2>My Saved Personal Notes ({notes.length})</h2>
        {notes.length === 0 ? (
          <p className="op-muted-sm">No notes saved yet. Ask the AI Companion a question and click &ldquo;Save to Personal Notes&rdquo;.</p>
        ) : (
          <div className="op-stack">
            {notes.map((n) => (
              <article key={n.id} className="op-subcard">
                <div className="op-panel-head">
                  <div>
                    <strong>{n.title}</strong>
                    {n.aiGenerated && <span className="op-badge op-badge-cream">AI Study Note</span>}
                  </div>
                  <button
                    type="button"
                    className="op-btn op-btn-ghost op-btn-xs"
                    onClick={async () => {
                      await deletePersonalNote(n.id);
                      loadNotes();
                    }}
                  >
                    Delete
                  </button>
                </div>
                <pre className="op-ai-answer-text">{n.content}</pre>
              </article>
            ))}
          </div>
        )}
      </section>
    </WorkspaceLayout>
  );
}
