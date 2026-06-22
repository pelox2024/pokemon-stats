import { useMemo, useState } from 'react';
import { useApp } from '../store/AppContext';
import { PageHeader, EmptyState, Tag } from '../components/ui';
import { Modal } from '../components/Modal';
import { TagInput } from '../components/inputs';
import { DECK_FORMATS, TECH_TAG_SUGGESTIONS } from '../lib/constants';
import { createVersion, updateVersion, deleteVersion, duplicateVersion } from '../db/repository';
import { parseDecklist, totalCardCount } from '../lib/decklistParser';
import { tally } from '../lib/stats';
import { pct } from '../lib/utils';
import type { DeckVersion } from '../types';

export function DeckVersions() {
  const { decks, versions, matches } = useApp();
  const [editing, setEditing] = useState<DeckVersion | 'new' | null>(null);
  const [deckFilter, setDeckFilter] = useState('');
  const [showArchived, setShowArchived] = useState(false);

  const visible = versions.filter(
    (v) => (!deckFilter || v.deckId === deckFilter) && (showArchived || !v.archived),
  );

  const deckName = (id: string) => decks.find((d) => d.id === id)?.name ?? 'Unknown';

  if (decks.length === 0) {
    return (
      <>
        <PageHeader title="Deck Versions" />
        <EmptyState emoji="🧬" title="Create a deck first">
          Versions belong to a deck. Head to Decks to create one.
        </EmptyState>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Deck Versions"
        subtitle="A specific build of a deck — decklist, tech choices, objectives."
        actions={
          <button className="btn primary" onClick={() => setEditing('new')}>
            + New Version
          </button>
        }
      />

      <div className="filter-bar">
        <div className="field">
          <label>Filter by deck</label>
          <select value={deckFilter} onChange={(e) => setDeckFilter(e.target.value)}>
            <option value="">All decks</option>
            {decks.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
        <label className="checkbox-row" style={{ alignSelf: 'center' }}>
          <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} />
          Show archived
        </label>
      </div>

      {visible.length === 0 ? (
        <EmptyState emoji="🧬" title="No versions yet">
          Add a version and paste its decklist to start tracking builds.
        </EmptyState>
      ) : (
        <div className="grid auto">
          {visible.map((v) => {
            const rec = tally(matches.filter((m) => m.deckVersionId === v.id));
            const cardCount = totalCardCount(v.parsedCards);
            return (
              <div key={v.id} className="card">
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <div>
                    <h3 style={{ margin: 0 }}>{v.name}</h3>
                    <div className="faint small">{deckName(v.deckId)} · {v.format}</div>
                  </div>
                  {v.archived && <Tag variant="warn">archived</Tag>}
                </div>

                {v.objectives.length > 0 && (
                  <p className="muted small" style={{ marginTop: 8 }}>
                    🎯 {v.objectives.join(', ')}
                  </p>
                )}

                {v.techTags.length > 0 && (
                  <div className="tag-list" style={{ margin: '8px 0' }}>
                    {v.techTags.map((t) => (
                      <Tag key={t} variant="primary">
                        {t}
                      </Tag>
                    ))}
                  </div>
                )}

                <div className="row small muted" style={{ marginTop: 6, gap: 16 }}>
                  <span>{cardCount} cards</span>
                  <span>{rec.total} matches</span>
                  <span>WR {pct(rec.winRate)}</span>
                </div>

                <div className="btn-row" style={{ marginTop: 14 }}>
                  <button className="btn sm" onClick={() => setEditing(v)}>
                    Edit
                  </button>
                  <button className="btn sm ghost" onClick={() => void duplicateVersion(v.id)}>
                    Duplicate
                  </button>
                  <button
                    className="btn sm danger"
                    onClick={() => {
                      if (window.confirm(`Delete version "${v.name}" and its ${rec.total} matches?`)) {
                        void deleteVersion(v.id);
                      }
                    }}
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {editing && (
        <VersionModal
          version={editing === 'new' ? null : editing}
          defaultDeckId={deckFilter}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}

function VersionModal({
  version,
  defaultDeckId,
  onClose,
}: {
  version: DeckVersion | null;
  defaultDeckId: string;
  onClose: () => void;
}) {
  const { decks } = useApp();
  const [deckId, setDeckId] = useState(version?.deckId ?? defaultDeckId ?? decks[0]?.id ?? '');
  const [name, setName] = useState(version?.name ?? '');
  const [description, setDescription] = useState(version?.description ?? '');
  const [decklistRaw, setDecklistRaw] = useState(version?.decklistRaw ?? '');
  const [format, setFormat] = useState(version?.format ?? 'Standard');
  const [techTags, setTechTags] = useState<string[]>(version?.techTags ?? []);
  const [objectives, setObjectives] = useState<string[]>(version?.objectives ?? []);
  const [notes, setNotes] = useState(version?.notes ?? '');
  const [archived, setArchived] = useState(version?.archived ?? false);
  const [error, setError] = useState('');

  const parsed = useMemo(() => parseDecklist(decklistRaw), [decklistRaw]);

  async function save() {
    if (!deckId) return setError('Choose a parent deck.');
    if (!name.trim()) return setError('Name is required.');
    const payload = {
      deckId,
      name: name.trim(),
      description,
      decklistRaw,
      parsedCards: parsed.cards,
      format,
      techTags,
      objectives,
      notes,
      archived,
    };
    if (version) await updateVersion(version.id, payload);
    else await createVersion(payload);
    onClose();
  }

  return (
    <Modal
      title={version ? 'Edit Version' : 'New Version'}
      onClose={onClose}
      wide
      footer={
        <>
          <button className="btn ghost" onClick={onClose}>
            Cancel
          </button>
          <button className="btn primary" onClick={save}>
            Save
          </button>
        </>
      }
    >
      {error && <div className="banner warn">{error}</div>}
      <div className="form-grid">
        <div className="field">
          <label>Parent deck *</label>
          <select value={deckId} onChange={(e) => setDeckId(e.target.value)}>
            <option value="">— select —</option>
            {decks.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>Version name *</label>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Noctowl toolbox" autoFocus />
        </div>
        <div className="field">
          <label>Format</label>
          <select value={format} onChange={(e) => setFormat(e.target.value)}>
            {DECK_FORMATS.map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>Short description</label>
          <input value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div className="field full">
          <label>Objectives</label>
          <TagInput tags={objectives} onChange={setObjectives} placeholder="What is this build trying to do?" />
        </div>
        <div className="field full">
          <label>Tech tags</label>
          <TagInput tags={techTags} onChange={setTechTags} suggestions={TECH_TAG_SUGGESTIONS} />
        </div>
        <div className="field full">
          <label>
            Decklist (paste from PTCG Live / Limitless / manual)
            {decklistRaw.trim() && (
              <span className="faint small">
                {' '}
                — parsed {totalCardCount(parsed.cards)} cards (P {parsed.counts.Pokemon} / T{' '}
                {parsed.counts.Trainer} / E {parsed.counts.Energy}
                {parsed.counts.Unknown ? ` / ? ${parsed.counts.Unknown}` : ''})
              </span>
            )}
          </label>
          <textarea
            value={decklistRaw}
            onChange={(e) => setDecklistRaw(e.target.value)}
            style={{ minHeight: 160, fontFamily: 'ui-monospace, monospace', fontSize: '0.8rem' }}
            placeholder={'Pokémon: 22\n4 Teal Mask Ogerpon ex TWM 211\n…'}
          />
        </div>
        <div className="field full">
          <label>Notes</label>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>
        <label className="checkbox-row full">
          <input type="checkbox" checked={archived} onChange={(e) => setArchived(e.target.checked)} />
          Archived
        </label>
      </div>
    </Modal>
  );
}
