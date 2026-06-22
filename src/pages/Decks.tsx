import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../store/AppContext';
import { PageHeader, EmptyState, Tag } from '../components/ui';
import { Modal } from '../components/Modal';
import { TagInput } from '../components/inputs';
import { DECK_STYLE_TAGS } from '../lib/constants';
import { createDeck, updateDeck, deleteDeck } from '../db/repository';
import { tally } from '../lib/stats';
import { pct } from '../lib/utils';
import type { Deck } from '../types';

export function Decks() {
  const { decks, versions, matches } = useApp();
  const [editing, setEditing] = useState<Deck | 'new' | null>(null);
  const [showArchived, setShowArchived] = useState(false);

  const visible = decks.filter((d) => showArchived || !d.archived);

  return (
    <>
      <PageHeader
        title="Decks"
        subtitle="An archetype you play. Each deck holds one or more versions."
        actions={
          <button className="btn primary" onClick={() => setEditing('new')}>
            + New Deck
          </button>
        }
      />

      <div className="row" style={{ marginBottom: 16 }}>
        <label className="checkbox-row">
          <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} />
          Show archived
        </label>
      </div>

      {visible.length === 0 ? (
        <EmptyState emoji="🃏" title="No decks yet">
          Create your first deck (e.g. Hydrapple, Dragapult, Gardevoir) to start tracking.
        </EmptyState>
      ) : (
        <div className="grid auto">
          {visible.map((d) => {
            const deckMatches = matches.filter((m) => m.deckId === d.id);
            const rec = tally(deckMatches);
            const verCount = versions.filter((v) => v.deckId === d.id).length;
            return (
              <div key={d.id} className="card">
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <h3 style={{ margin: 0 }}>{d.name}</h3>
                  {d.archived && <Tag variant="warn">archived</Tag>}
                </div>
                {d.description && <p className="muted small" style={{ marginTop: 6 }}>{d.description}</p>}
                {d.styleTags.length > 0 && (
                  <div className="tag-list" style={{ margin: '8px 0' }}>
                    {d.styleTags.map((t) => (
                      <Tag key={t} variant="purple">
                        {t}
                      </Tag>
                    ))}
                  </div>
                )}
                <div className="row small muted" style={{ marginTop: 6, gap: 16 }}>
                  <span>{verCount} version{verCount !== 1 ? 's' : ''}</span>
                  <span>{rec.total} matches</span>
                  <span>WR {pct(rec.winRate)}</span>
                </div>
                <div className="btn-row" style={{ marginTop: 14 }}>
                  <button className="btn sm" onClick={() => setEditing(d)}>
                    Edit
                  </button>
                  <Link to="/versions" className="btn sm ghost">
                    Versions
                  </Link>
                  <button
                    className="btn sm danger"
                    onClick={() => {
                      if (
                        window.confirm(
                          `Delete "${d.name}"? This also deletes its versions and ${rec.total} matches.`,
                        )
                      ) {
                        void deleteDeck(d.id);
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

      {editing && <DeckModal deck={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </>
  );
}

function DeckModal({ deck, onClose }: { deck: Deck | null; onClose: () => void }) {
  const [name, setName] = useState(deck?.name ?? '');
  const [description, setDescription] = useState(deck?.description ?? '');
  const [notes, setNotes] = useState(deck?.notes ?? '');
  const [styleTags, setStyleTags] = useState<string[]>(deck?.styleTags ?? []);
  const [archived, setArchived] = useState(deck?.archived ?? false);
  const [error, setError] = useState('');

  async function save() {
    if (!name.trim()) return setError('Name is required.');
    if (deck) {
      await updateDeck(deck.id, { name: name.trim(), description, notes, styleTags, archived });
    } else {
      await createDeck({ name: name.trim(), description, notes, styleTags, archived });
    }
    onClose();
  }

  return (
    <Modal
      title={deck ? 'Edit Deck' : 'New Deck'}
      onClose={onClose}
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
      <div className="field">
        <label>Name *</label>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Hydrapple ex" autoFocus />
      </div>
      <div className="field">
        <label>Description</label>
        <input value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>
      <div className="field">
        <label>Style tags</label>
        <TagInput tags={styleTags} onChange={setStyleTags} suggestions={DECK_STYLE_TAGS} placeholder="aggro, control…" />
      </div>
      <div className="field">
        <label>General notes</label>
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>
      <label className="checkbox-row">
        <input type="checkbox" checked={archived} onChange={(e) => setArchived(e.target.checked)} />
        Archived
      </label>
    </Modal>
  );
}
