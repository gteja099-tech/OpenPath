import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import WorkspaceLayout from '../../components/WorkspaceLayout';
import { ResourceIllustration } from '../../components/Illustrations';
import {
  addBookmark,
  getRecommendations,
  removeBookmark,
  searchApprovedResources,
} from '../../api/resourceApi';
import { getApiErrorMessage } from '../../utils/apiError';

const FORMATS = ['', 'PDF', 'TEXT_TUTORIAL', 'VIDEO', 'BOOK', 'ARTICLE', 'AUDIO', 'WEBSITE', 'PRACTICE'];
const LEVELS = ['', 'BEGINNER', 'INTERMEDIATE', 'ADVANCED'];

const FORMAT_ICONS = {
  PDF: 'bi-file-earmark-pdf',
  TEXT_TUTORIAL: 'bi-journal-text',
  VIDEO: 'bi-play-circle',
  BOOK: 'bi-book',
  ARTICLE: 'bi-file-richtext',
  AUDIO: 'bi-headphones',
  WEBSITE: 'bi-globe2',
  PRACTICE: 'bi-code-square',
};

function formatEnumLabel(val) {
  if (!val) return '';
  return val
    .toLowerCase()
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export default function ExploreResourcesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';

  const [filters, setFilters] = useState({
    q: initialQuery,
    topic: '',
    language: '',
    difficulty: '',
    format: '',
    maxDuration: '',
    maxFileSizeKb: '',
    lowBandwidthOnly: false,
    requireCaptions: false,
    requireTranscripts: false,
    requireKeyboardNav: false,
    handwrittenOnly: false,
    sortBy: 'newest',
    page: 0,
  });

  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [pageData, setPageData] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadCatalog(activeFilters) {
    setLoading(true);
    setError('');
    try {
      const cleanParams = {
        sortBy: activeFilters.sortBy,
        page: activeFilters.page,
        size: 9,
        lowBandwidthOnly: activeFilters.lowBandwidthOnly,
        requireCaptions: activeFilters.requireCaptions,
        requireTranscripts: activeFilters.requireTranscripts,
        requireKeyboardNav: activeFilters.requireKeyboardNav,
        handwrittenOnly: activeFilters.handwrittenOnly,
      };
      if (activeFilters.q) cleanParams.q = activeFilters.q;
      if (activeFilters.topic) cleanParams.topic = activeFilters.topic;
      if (activeFilters.language) cleanParams.language = activeFilters.language;
      if (activeFilters.difficulty) cleanParams.difficulty = activeFilters.difficulty;
      if (activeFilters.format) cleanParams.format = activeFilters.format;
      if (activeFilters.maxDuration) cleanParams.maxDuration = Number(activeFilters.maxDuration);
      if (activeFilters.maxFileSizeKb) cleanParams.maxFileSizeKb = Number(activeFilters.maxFileSizeKb);

      const [catalog, recs] = await Promise.all([
        searchApprovedResources(cleanParams),
        getRecommendations(),
      ]);
      setPageData(catalog);
      setRecommendations(recs);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not load approved resources.'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const urlQ = searchParams.get('q') || '';
    if (urlQ !== filters.q) {
      const updated = { ...filters, q: urlQ, page: 0 };
      setFilters(updated);
      loadCatalog(updated);
    }
  }, [searchParams]);

  useEffect(() => {
    loadCatalog(filters);
  }, [
    filters.page,
    filters.sortBy,
    filters.difficulty,
    filters.format,
    filters.lowBandwidthOnly,
    filters.requireCaptions,
    filters.requireTranscripts,
    filters.requireKeyboardNav,
    filters.handwrittenOnly,
  ]);

  function handleSearchSubmit(e) {
    e.preventDefault();
    const updated = { ...filters, page: 0 };
    setFilters(updated);
    if (updated.q.trim()) {
      setSearchParams({ q: updated.q.trim() });
    } else if (searchParams.has('q')) {
      setSearchParams({});
    }
    loadCatalog(updated);
  }

  function handleClearFilters() {
    const reset = {
      q: '',
      topic: '',
      language: '',
      difficulty: '',
      format: '',
      maxDuration: '',
      maxFileSizeKb: '',
      lowBandwidthOnly: false,
      requireCaptions: false,
      requireTranscripts: false,
      requireKeyboardNav: false,
      handwrittenOnly: false,
      sortBy: 'newest',
      page: 0,
    };
    setFilters(reset);
    if (searchParams.has('q')) {
      setSearchParams({});
    }
    loadCatalog(reset);
  }

  async function handleToggleBookmark(res) {
    try {
      if (res.bookmarked) {
        await removeBookmark(res.id);
      } else {
        await addBookmark(res.id);
      }
      loadCatalog(filters);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not update bookmark.'));
    }
  }

  async function handleDownloadOfflineCatalogue() {
    try {
      const fullCatalog = await searchApprovedResources({ page: 0, size: 50, sortBy: filters.sortBy });
      const rows = fullCatalog.content || [];
      const header = 'Title,Topic,Language,Difficulty,Format,DurationMin,SizeKb,LowBandwidth,Captions,Transcript,KeyboardNav,URL,License\n';
      const csvBody = rows.map((r) => [
        r.title, r.topic, r.language, r.difficultyLevel, r.format,
        r.estimatedDurationMinutes, r.fileSizeKb ?? '',
        r.lowBandwidthFriendly, r.hasCaptions, r.hasTranscript, r.keyboardNavigable,
        r.resourceUrl, r.contentLicense || '',
      ].map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');

      const blob = new Blob([header + csvBody], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'openpath-offline-catalogue.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not download offline catalogue.'));
    }
  }

  const advancedCount = [
    filters.topic,
    filters.difficulty,
    filters.format,
    filters.maxDuration,
    filters.maxFileSizeKb,
    filters.lowBandwidthOnly,
    filters.requireCaptions,
    filters.requireTranscripts,
    filters.requireKeyboardNav,
    filters.handwrittenOnly,
  ].filter(Boolean).length;

  return (
    <WorkspaceLayout
      title="Explore Resources"
      subtitle="Search verified educational materials across languages and connection speeds."
    >
      {error && <div className="op-alert op-alert-danger" role="alert">{error}</div>}

      {/* Primary Toolbar: Prominent Search + Accessible Language Filter + Advanced Filters Drawer */}
      <section className="op-card op-explore-toolbar" aria-label="Search and filter resources">
        <form onSubmit={handleSearchSubmit}>
          <div className="op-explore-primary-row">
            <div className="op-explore-search-input">
              <i className="bi bi-search" aria-hidden="true"></i>
              <label htmlFor="flt-q" className="visually-hidden">Search educational resources</label>
              <input
                id="flt-q"
                type="search"
                placeholder="Search by title, topic, or skill..."
                value={filters.q}
                onChange={(e) => setFilters({ ...filters, q: e.target.value })}
              />
            </div>

            <div className="op-explore-lang-wrap">
              <label htmlFor="flt-lang" className="visually-hidden">Filter by language</label>
              <input
                id="flt-lang"
                className="op-input"
                placeholder="Language (e.g. Telugu)"
                value={filters.language}
                onChange={(e) => setFilters({ ...filters, language: e.target.value })}
              />
            </div>

            <button type="submit" className="op-btn op-btn-primary op-explore-search-btn">
              Search
            </button>

            <button
              type="button"
              className="op-btn op-btn-outline op-explore-adv-btn"
              aria-expanded={advancedOpen}
              aria-controls="explore-advanced-panel"
              onClick={() => setAdvancedOpen((open) => !open)}
            >
              <i className="bi bi-sliders" aria-hidden="true"></i>
              <span>Advanced filters{advancedCount > 0 ? ` (${advancedCount})` : ''}</span>
            </button>
          </div>

          <div className="op-explore-quick-types" role="group" aria-label="Quick category filters">
            <button
              type="button"
              className={`op-filter-chip ${!filters.format && !filters.handwrittenOnly ? 'op-filter-chip-active' : ''}`}
              onClick={() => setFilters({ ...filters, format: '', handwrittenOnly: false, page: 0 })}
            >
              All Resources
            </button>
            <Link to="/learner/paths" className="op-filter-chip">
              <i className="bi bi-diagram-3" aria-hidden="true"></i>
              Courses (6 Structured)
            </Link>
            <button
              type="button"
              className={`op-filter-chip ${filters.handwrittenOnly ? 'op-filter-chip-active' : ''}`}
              onClick={() => setFilters({ ...filters, handwrittenOnly: !filters.handwrittenOnly, format: !filters.handwrittenOnly ? 'PDF' : '', page: 0 })}
            >
              <i className="bi bi-pencil-square" aria-hidden="true"></i>
              Handwritten Notes
            </button>
            <button
              type="button"
              className={`op-filter-chip ${filters.format === 'VIDEO' ? 'op-filter-chip-active' : ''}`}
              onClick={() => setFilters({ ...filters, format: filters.format === 'VIDEO' ? '' : 'VIDEO', handwrittenOnly: false, page: 0 })}
            >
              <i className="bi bi-play-circle" aria-hidden="true"></i>
              Video Lectures
            </button>
            <button
              type="button"
              className={`op-filter-chip ${filters.format === 'PDF' && !filters.handwrittenOnly ? 'op-filter-chip-active' : ''}`}
              onClick={() => setFilters({ ...filters, format: filters.format === 'PDF' ? '' : 'PDF', handwrittenOnly: false, page: 0 })}
            >
              <i className="bi bi-file-earmark-pdf" aria-hidden="true"></i>
              PDF Documents
            </button>
            <button
              type="button"
              className={`op-filter-chip ${filters.format === 'PRACTICE' ? 'op-filter-chip-active' : ''}`}
              onClick={() => setFilters({ ...filters, format: filters.format === 'PRACTICE' ? '' : 'PRACTICE', handwrittenOnly: false, page: 0 })}
            >
              <i className="bi bi-code-square" aria-hidden="true"></i>
              Practice Materials
            </button>
            <button
              type="button"
              className={`op-filter-chip ${filters.format === 'ARTICLE' ? 'op-filter-chip-active' : ''}`}
              onClick={() => setFilters({ ...filters, format: filters.format === 'ARTICLE' ? '' : 'ARTICLE', handwrittenOnly: false, page: 0 })}
            >
              <i className="bi bi-file-richtext" aria-hidden="true"></i>
              Articles
            </button>
          </div>

          {advancedOpen && (
            <div id="explore-advanced-panel" className="op-explore-filters op-explore-filters-open">
              <div className="op-explore-selects">
                <div className="op-explore-field">
                  <label htmlFor="flt-diff">Level</label>
                  <select
                    id="flt-diff"
                    className="op-input op-select op-input-sm"
                    value={filters.difficulty}
                    onChange={(e) => setFilters({ ...filters, difficulty: e.target.value, page: 0 })}
                  >
                    {LEVELS.map((lv) => (
                      <option key={lv} value={lv}>{lv ? formatEnumLabel(lv) : 'All levels'}</option>
                    ))}
                  </select>
                </div>

                <div className="op-explore-field">
                  <label htmlFor="flt-topic">Topic</label>
                  <input
                    id="flt-topic"
                    className="op-input op-input-sm"
                    placeholder="Java, Python, SQL..."
                    value={filters.topic}
                    onChange={(e) => setFilters({ ...filters, topic: e.target.value })}
                  />
                </div>

                <div className="op-explore-field">
                  <label htmlFor="flt-fmt">Format</label>
                  <select
                    id="flt-fmt"
                    className="op-input op-select op-input-sm"
                    value={filters.format}
                    onChange={(e) => setFilters({ ...filters, format: e.target.value, page: 0 })}
                  >
                    {FORMATS.map((fmt) => (
                      <option key={fmt} value={fmt}>{fmt ? formatEnumLabel(fmt) : 'All formats'}</option>
                    ))}
                  </select>
                </div>

                <div className="op-explore-field">
                  <label htmlFor="flt-dur">Max duration (min)</label>
                  <input
                    id="flt-dur"
                    type="number"
                    min="1"
                    className="op-input op-input-sm"
                    placeholder="e.g. 45"
                    value={filters.maxDuration}
                    onChange={(e) => setFilters({ ...filters, maxDuration: e.target.value })}
                  />
                </div>

                <div className="op-explore-field">
                  <label htmlFor="flt-size">Max size (KB)</label>
                  <input
                    id="flt-size"
                    type="number"
                    min="1"
                    className="op-input op-input-sm"
                    placeholder="e.g. 500"
                    value={filters.maxFileSizeKb}
                    onChange={(e) => setFilters({ ...filters, maxFileSizeKb: e.target.value })}
                  />
                </div>

                <div className="op-explore-field">
                  <label htmlFor="flt-sort">Sort by</label>
                  <select
                    id="flt-sort"
                    className="op-input op-select op-input-sm"
                    value={filters.sortBy}
                    onChange={(e) => setFilters({ ...filters, sortBy: e.target.value, page: 0 })}
                  >
                    <option value="newest">Newest</option>
                    <option value="rating">Highest rated</option>
                    <option value="duration">Shortest duration</option>
                    <option value="title">Title (A–Z)</option>
                  </select>
                </div>
              </div>

              <div className="op-explore-pills-row">
                <div className="op-explore-toggles">
                  <button
                    type="button"
                    aria-pressed={filters.lowBandwidthOnly}
                    className={`op-filter-chip ${filters.lowBandwidthOnly ? 'op-filter-chip-active' : ''}`}
                    onClick={() => setFilters({ ...filters, lowBandwidthOnly: !filters.lowBandwidthOnly, page: 0 })}
                  >
                    <i className="bi bi-wifi-off" aria-hidden="true"></i>
                    Low bandwidth
                  </button>
                  <button
                    type="button"
                    aria-pressed={filters.requireCaptions}
                    className={`op-filter-chip ${filters.requireCaptions ? 'op-filter-chip-active' : ''}`}
                    onClick={() => setFilters({ ...filters, requireCaptions: !filters.requireCaptions, page: 0 })}
                  >
                    <i className="bi bi-badge-cc" aria-hidden="true"></i>
                    Captions
                  </button>
                  <button
                    type="button"
                    aria-pressed={filters.requireTranscripts}
                    className={`op-filter-chip ${filters.requireTranscripts ? 'op-filter-chip-active' : ''}`}
                    onClick={() => setFilters({ ...filters, requireTranscripts: !filters.requireTranscripts, page: 0 })}
                  >
                    <i className="bi bi-card-text" aria-hidden="true"></i>
                    Transcript
                  </button>
                  <button
                    type="button"
                    aria-pressed={filters.requireKeyboardNav}
                    className={`op-filter-chip ${filters.requireKeyboardNav ? 'op-filter-chip-active' : ''}`}
                    onClick={() => setFilters({ ...filters, requireKeyboardNav: !filters.requireKeyboardNav, page: 0 })}
                  >
                    <i className="bi bi-keyboard" aria-hidden="true"></i>
                    Keyboard nav
                  </button>
                </div>

                <div className="op-explore-filter-actions">
                  <button type="submit" className="op-btn op-btn-outline op-btn-xs">
                    Apply filters
                  </button>
                  {(advancedCount > 0 || filters.q || filters.language) && (
                    <button type="button" className="op-btn op-btn-ghost op-btn-xs" onClick={handleClearFilters}>
                      Clear all
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </form>
      </section>

      {/* Results Grid Directly Below Filters */}
      <section className="op-explore-results" aria-label="Resource catalogue results">
        <div className="op-explore-results-bar">
          <span className="op-muted-sm">
            {loading
              ? 'Searching approved resources...'
              : pageData
                ? `Showing ${pageData.content.length} of ${pageData.totalElements} verified resources`
                : ''}
          </span>

          <button
            type="button"
            className="op-offline-csv-link"
            onClick={handleDownloadOfflineCatalogue}
          >
            <i className="bi bi-download" aria-hidden="true"></i>
            Download offline catalogue (CSV)
          </button>
        </div>

        {!loading && pageData && (
          <>
            {pageData.content.length === 0 ? (
              <div className="op-card op-empty-box">
                <i className="bi bi-search" aria-hidden="true"></i>
                <div>
                  <strong>No approved resources match those filters</strong>
                  <p className="op-muted-sm">Try widening language or clearing your search filters.</p>
                </div>
                <button type="button" className="op-btn op-btn-outline op-btn-xs" onClick={handleClearFilters}>
                  Clear filters
                </button>
              </div>
            ) : (
              <div className="op-res-grid">
                {pageData.content.map((res) => {
                  const iconClass = FORMAT_ICONS[res.format] || 'bi-file-text';
                  const a11yTags = [];
                  if (res.handwritten) a11yTags.push('Handwritten Notes');
                  else if (res.format === 'PDF') a11yTags.push('Digital Notes');
                  if (res.accessibilityReviewed) a11yTags.push('Accessibility Reviewed');
                  if (res.lowBandwidthFriendly) a11yTags.push('Low bandwidth');
                  if (res.hasCaptions) a11yTags.push('Captions');
                  if (res.hasTranscript) a11yTags.push('Transcript');
                  if (res.keyboardNavigable) a11yTags.push('Keyboard nav');

                  return (
                    <article key={res.id} className="op-card op-res-card">
                      <div className="op-res-card-top">
                        <div className="op-res-card-kind">
                          <ResourceIllustration title={res.title} topic={res.topic} format={res.format} />
                          <div>
                            <span className="op-res-topic">{res.subject && res.subject !== res.topic ? `${res.subject} · ${res.topic}` : res.topic}</span>
                            <span className="op-res-format">{formatEnumLabel(res.format)}</span>
                          </div>
                        </div>

                        <button
                          type="button"
                          className={`op-res-bookmark-btn ${res.bookmarked ? 'op-res-bookmark-saved' : ''}`}
                          aria-pressed={res.bookmarked}
                          aria-label={res.bookmarked ? `Remove bookmark for ${res.title}` : `Bookmark ${res.title}`}
                          onClick={() => handleToggleBookmark(res)}
                        >
                          <i className={`bi ${res.bookmarked ? 'bi-bookmark-fill' : 'bi-bookmark'}`} aria-hidden="true"></i>
                        </button>
                      </div>

                      <h2 className="op-res-title">
                        <Link to={`/learner/resources/${res.id}`}>{res.title}</Link>
                      </h2>

                      <p className="op-res-desc">{res.description}</p>

                      <div className="op-res-facts">
                        <span>{res.language}</span>
                        <span>·</span>
                        <span>{formatEnumLabel(res.difficultyLevel)}</span>
                        <span>·</span>
                        <span>{res.estimatedDurationMinutes} min</span>
                        {res.pageCount ? (
                          <>
                            <span>·</span>
                            <span>{res.pageCount} pages</span>
                          </>
                        ) : null}
                        {res.fileSizeKb ? (
                          <>
                            <span>·</span>
                            <span>{res.fileSizeKb} KB</span>
                          </>
                        ) : null}
                        {res.educatorName ? (
                          <>
                            <span>·</span>
                            <span>{res.educatorName}</span>
                          </>
                        ) : res.contributorName ? (
                          <>
                            <span>·</span>
                            <span>By {res.contributorName}</span>
                          </>
                        ) : null}
                      </div>

                      {res.resourceCategory === 'Handwritten-Style Course Notes' && (
                        <div className="op-res-a11y" style={{ marginBottom: 4 }}>
                          <span className="op-badge op-badge-cream">Handwritten-Style Course Notes</span>
                        </div>
                      )}

                      {a11yTags.length > 0 && (
                        <div className="op-res-a11y">
                          {a11yTags.map((tag) => (
                            <span key={tag} className="op-res-pill">{tag}</span>
                          ))}
                        </div>
                      )}

                      <div className="op-res-card-foot">
                        <Link to={`/learner/resources/${res.id}`} className="op-btn op-btn-primary op-btn-xs">
                          {res.format === 'VIDEO' ? 'Watch Lecture' : res.format === 'PDF' ? 'Open PDF' : 'Open resource'}
                        </Link>
                        <span className="op-res-rating">
                          <i className="bi bi-star-fill" aria-hidden="true"></i>
                          {res.ratingCount > 0 ? `${res.averageRating.toFixed(1)} (${res.ratingCount})` : 'New'}
                        </span>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {pageData.totalPages > 1 && (
              <div className="op-pager-bar">
                <button
                  type="button"
                  className="op-btn op-btn-outline op-btn-xs"
                  disabled={filters.page <= 0}
                  onClick={() => setFilters({ ...filters, page: filters.page - 1 })}
                >
                  Previous
                </button>
                <span>Page {pageData.page + 1} of {pageData.totalPages}</span>
                <button
                  type="button"
                  className="op-btn op-btn-outline op-btn-xs"
                  disabled={filters.page + 1 >= pageData.totalPages}
                  onClick={() => setFilters({ ...filters, page: filters.page + 1 })}
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </section>

      {/* Secondary Recommendations Section Below */}
      {recommendations.length > 0 && (
        <section className="op-explore-recs" aria-label="Recommended for you">
          <div className="op-section-bar">
            <h2>Recommended for you</h2>
            <Link to="/learner/preferences" className="op-link-clean">Update preferences →</Link>
          </div>

          <div className="op-grid-3">
            {recommendations.slice(0, 3).map((rec) => (
              <article key={rec.resource.id} className="op-card op-rec-clean">
                <span className="op-rec-eyebrow">
                  {rec.resource.language} · {formatEnumLabel(rec.resource.difficultyLevel)} · {formatEnumLabel(rec.resource.format)}
                </span>
                <h3>
                  <Link to={`/learner/resources/${rec.resource.id}`}>{rec.resource.title}</Link>
                </h3>
                <p className="op-muted">
                  {rec.matchReasons[0] || 'Matches your study preferences'}
                </p>
              </article>
            ))}
          </div>
        </section>
      )}
    </WorkspaceLayout>
  );
}
