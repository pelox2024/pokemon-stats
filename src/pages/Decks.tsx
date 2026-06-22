import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../store/AppContext';
import { PageHeader, EmptyState, Tag, WinRateBar } from '../components/ui';
import { Modal } from '../components/Modal';
import { TagInput } from '../components/inputs';
import { DECK_STYLE_TAGS } from '../lib/constants';
import { createDeck, updateDeck, deleteDeck } from '../db/repository';
import { tally } from '../lib/stats';
import { t } from '../i18n/fr';
import type { Deck } from '../types';

export function Decks() {
  const navigate = useNavigate();
  const { decks, versions, matches } = useApp();
  const [editing, setEditing] = useState<Deck | 'new' | null>(null);
  const [showArchived, setShowArchived] = useState(false);

  const visible = decks.filter((d) => showArchived || !d.archived);

  return (
    <>
      <PageHeader
        title={t.nav.decks}
        subtitle="Un archétype que vous jouez. Chaque deck contient une ou plusieurs versions."
        actions={
          <button className="btn primary" onClick={() => setEditing('new')}>
            ＋ Nouveau deck
          </button>
        }
      />

      <div className="row" style={{ marginBottom: 16 }}>
        <label className="checkbox-row">
          <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} />
          {t.common.showArchived}
        </label>
      </div>

      {visible.length === 0 ? (
        <EmptyState emoji="🃏" title="Aucun deck">
          Créez votre premier deck (Hydrapple, Dragapult, Gardevoir, votre brew local…) pour
          commencer le suivi.
        </EmptyState>
      ) : (
        <div className="grid auto">
          {visible.map((d) => {
            const rec = tally(matches.filter((m) => m.deckId === d.id));
            const verCount = versions.filter((v) => v.deckId === d.id).length;
            return (
              <div key={d.id} className="card hover">
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <h3 style={{ margin: 0 }}>{d.name}</h3>
                  {d.archived && <Tag variant="warn">{t.common.archived}</Tag>}
                </div>
                {d.description && <p className="muted small" style={{ marginTop: 6 }}>{d.description}</p>}
                {d.styleTags.length > 0 && (
                  <div className="tag-list" style={{ margin: '10px 0' }}>
                    {d.styleTags.map((tg) => (<Tag key={tg} variant="purple">{tg}</Tag>))}
                  </div>
                )}
                <div className="row small muted" style={{ marginTop: 6, gap: 16 }}>
                  <span>{verCount} version{verCount !== 1 ? 's' : ''}</span>
                  <span>{rec.total} matchs</span>
                </div>
                <div style={{ marginTop: 8 }}>
                  <WinRateBar rate={rec.winRate} />
                </div>
                <div className="btn-row" style={{ marginTop: 14 }}>
                  <button className="btn sm" onClick={() => setEditing(d)}>{t.common.edit}</button>
                  <button className="btn sm ghost" onClick={() => navigate('/versions')}>Versions</button>
                  <button className="btn sm ghost" onClick={() => void updateDeck(d.id, { archived: !d.archived })}>
                    {d.archived ? t.common.unarchive : t.common.archive}
                  </button>
                  <button
                    className="btn sm danger"
                    onClick={() => {
                      if (window.confirm(`Supprimer définitivement « ${d.name} » ? Cela supprime aussi ses versions et ${rec.total} matchs. Préférez l’archivage.`)) {
                        void deleteDeck(d.id);
                      }
                    }}
                  >
                    {t.common.delete}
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
  const [error, setError] = useState('');

  async function save() {
    if (!name.trim()) return setError('Le nom est requis.');
    if (deck) await updateDeck(deck.id, { name: name.trim(), description, notes, styleTags });
    else await createDeck({ name: name.trim(), description, notes, styleTags, archived: false });
    onClose();
  }

  return (
    <Modal
      title={deck ? 'Modifier le deck' : 'Nouveau deck'}
      onClose={onClose}
      footer={
        <>
          <button className="btn ghost" onClick={onClose}>{t.common.cancel}</button>
          <button className="btn primary" onClick={save}>{t.common.save}</button>
        </>
      }
    >
      {error && <div className="banner warn">{error}</div>}
      <div className="field">
        <label>Nom *</label>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="ex. Hydrapple ex" autoFocus />
      </div>
      <div className="field">
        <label>Description</label>
        <input value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>
      <div className="field">
        <label>Styles de jeu</label>
        <TagInput tags={styleTags} onChange={setStyleTags} suggestions={DECK_STYLE_TAGS} placeholder="aggro, control…" />
      </div>
      <div className="field">
        <label>Notes générales</label>
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>
    </Modal>
  );
}
