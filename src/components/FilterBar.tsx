import { useApp } from '../store/AppContext';
import { GAME_MODES, MATCH_FORMATS } from '../lib/constants';
import { hasActiveFilters } from '../lib/filters';

// ---------------------------------------------------------------------------
// Global filter bar. Configurable: pages can hide controls that are redundant
// (e.g. the Matchups page hides the matchup filter).
// ---------------------------------------------------------------------------

type FilterKey =
  | 'deck'
  | 'version'
  | 'matchup'
  | 'mode'
  | 'format'
  | 'turn'
  | 'session'
  | 'result'
  | 'tag'
  | 'date';

export function FilterBar({ hide = [] }: { hide?: FilterKey[] }) {
  const { filters, setFilters, resetFilters, decks, versions, archetypes, sessions } = useApp();

  const show = (k: FilterKey) => !hide.includes(k);

  // Tags available across decks (style tags) and versions (tech tags).
  const allTags = Array.from(
    new Set([
      ...decks.flatMap((d) => d.styleTags),
      ...versions.flatMap((v) => v.techTags),
    ]),
  ).sort();

  const versionOptions = filters.deckId
    ? versions.filter((v) => v.deckId === filters.deckId)
    : versions;

  return (
    <div className="filter-bar">
      {show('date') && (
        <>
          <div className="field small">
            <label>From</label>
            <input
              type="date"
              value={filters.dateFrom ?? ''}
              onChange={(e) => setFilters({ ...filters, dateFrom: e.target.value || undefined })}
            />
          </div>
          <div className="field small">
            <label>To</label>
            <input
              type="date"
              value={filters.dateTo ?? ''}
              onChange={(e) => setFilters({ ...filters, dateTo: e.target.value || undefined })}
            />
          </div>
        </>
      )}

      {show('deck') && (
        <div className="field">
          <label>Deck</label>
          <select
            value={filters.deckId ?? ''}
            onChange={(e) =>
              setFilters({ ...filters, deckId: e.target.value || undefined, deckVersionId: undefined })
            }
          >
            <option value="">All decks</option>
            {decks.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {show('version') && (
        <div className="field">
          <label>Version</label>
          <select
            value={filters.deckVersionId ?? ''}
            onChange={(e) => setFilters({ ...filters, deckVersionId: e.target.value || undefined })}
          >
            <option value="">All versions</option>
            {versionOptions.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {show('matchup') && (
        <div className="field">
          <label>Matchup</label>
          <select
            value={filters.opponentArchetypeId ?? ''}
            onChange={(e) =>
              setFilters({ ...filters, opponentArchetypeId: e.target.value || undefined })
            }
          >
            <option value="">All matchups</option>
            {archetypes.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {show('mode') && (
        <div className="field small">
          <label>Mode</label>
          <select
            value={filters.mode ?? ''}
            onChange={(e) => setFilters({ ...filters, mode: e.target.value || undefined })}
          >
            <option value="">All</option>
            {GAME_MODES.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>
      )}

      {show('format') && (
        <div className="field small">
          <label>Format</label>
          <select
            value={filters.format ?? ''}
            onChange={(e) => setFilters({ ...filters, format: e.target.value || undefined })}
          >
            <option value="">All</option>
            {MATCH_FORMATS.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </div>
      )}

      {show('turn') && (
        <div className="field small">
          <label>Turn</label>
          <select
            value={filters.turnOrder ?? ''}
            onChange={(e) => setFilters({ ...filters, turnOrder: e.target.value || undefined })}
          >
            <option value="">Any</option>
            <option value="first">Went first</option>
            <option value="second">Went second</option>
            <option value="unknown">Unknown</option>
          </select>
        </div>
      )}

      {show('session') && (
        <div className="field">
          <label>Session</label>
          <select
            value={filters.sessionId ?? ''}
            onChange={(e) => setFilters({ ...filters, sessionId: e.target.value || undefined })}
          >
            <option value="">All sessions</option>
            {sessions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {show('tag') && allTags.length > 0 && (
        <div className="field small">
          <label>Tag</label>
          <select
            value={filters.tag ?? ''}
            onChange={(e) => setFilters({ ...filters, tag: e.target.value || undefined })}
          >
            <option value="">Any tag</option>
            {allTags.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
      )}

      {show('result') && (
        <div className="field small">
          <label>Result</label>
          <select
            value={filters.result ?? ''}
            onChange={(e) => setFilters({ ...filters, result: e.target.value || undefined })}
          >
            <option value="">All</option>
            <option value="Win">Win</option>
            <option value="Loss">Loss</option>
            <option value="Tie">Tie</option>
          </select>
        </div>
      )}

      {hasActiveFilters(filters) && (
        <button className="btn ghost sm" onClick={resetFilters} style={{ alignSelf: 'center' }}>
          Clear filters
        </button>
      )}
    </div>
  );
}
