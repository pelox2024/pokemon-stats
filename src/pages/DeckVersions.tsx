import { useMemo, useState } from 'react';
import { useApp } from '../store/AppContext';
import { PageHeader, EmptyState, Tag } from '../components/ui';
import { Modal } from '../components/Modal';
import { TagInput } from '../components/inputs';
import { ImportDecklistModal } from '../components/ImportDecklistModal';
import { useToast } from '../components/Toast';
import { DECK_FORMATS, TECH_TAG_SUGGESTIONS } from '../lib/constants';
import { createVersion, updateVersion, deleteVersion, duplicateVersion } from '../db/repository';
import { saveSettings } from '../db/db';
import {
  parseDecklist,
  totalCardCount,
  diffDecklists,
  type DeckDiff,
} from '../lib/decklistParser';
import { tally } from '../lib/stats';
import { pct } from '../lib/utils';
import { t } from '../i18n/fr';
import type { DeckVersion, ParsedDeckCard } from '../types';

export function DeckVersions() {
  const { decks, versions, matches, settings } = useApp();
  const { show: toast, node: toastNode } = useToast();
  const [editing, setEditing] = useState<DeckVersion | 'new' | null>(null);
  const [deckFilter, setDeckFilter] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [compare, setCompare] = useState<string[]>([]);
  const [showCompare, setShowCompare] = useState(false);

  const visible = versions.filter(
    (v) => (!deckFilter || v.deckId === deckFilter) && (showArchived || !v.archived),
  );

  const deckName = (id: string) => decks.find((d) => d.id === id)?.name ?? 'Inconnu';

  function toggleCompare(id: string) {
    setCompare((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 2 ? [...prev, id] : [prev[1], id],
    );
  }

  if (decks.length === 0) {
    return (
      <>
        <PageHeader title={t.nav.versions} />
        <EmptyState emoji="🧬" title="Créez d’abord un deck">
          Les versions appartiennent à un deck. Rendez-vous dans Decks pour en créer un.
        </EmptyState>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title={t.nav.versions}
        subtitle="Un build précis d’un deck — decklist, choix de techs, objectifs."
        actions={
          <>
            {compare.length === 2 && (
              <button className="btn" onClick={() => setShowCompare(true)}>
                Comparer (2)
              </button>
            )}
            <button className="btn primary" onClick={() => setEditing('new')}>
              ＋ Nouvelle version
            </button>
          </>
        }
      />

      <div className="filter-bar">
        <div className="field">
          <label>Filtrer par deck</label>
          <select value={deckFilter} onChange={(e) => setDeckFilter(e.target.value)}>
            <option value="">Tous les decks</option>
            {decks.map((d) => (<option key={d.id} value={d.id}>{d.name}</option>))}
          </select>
        </div>
        <label className="checkbox-row" style={{ alignSelf: 'center' }}>
          <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} />
          {t.common.showArchived}
        </label>
        {compare.length > 0 && (
          <span className="faint small" style={{ alignSelf: 'center' }}>
            {compare.length}/2 sélectionnée(s) pour comparaison
          </span>
        )}
      </div>

      {visible.length === 0 ? (
        <EmptyState emoji="🧬" title="Aucune version">
          Ajoutez une version et importez sa decklist pour commencer à suivre vos builds.
        </EmptyState>
      ) : (
        <div className="grid auto">
          {visible.map((v) => {
            const rec = tally(matches.filter((m) => m.deckVersionId === v.id));
            const count = totalCardCount(v.parsedCards);
            const is60 = count === 60;
            const isActive = settings.activeVersionId === v.id;
            return (
              <div key={v.id} className="card hover" style={isActive ? { borderColor: 'var(--accent)' } : undefined}>
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <div>
                    <h3 style={{ margin: 0 }}>
                      {v.name} {isActive && <Tag variant="primary">active</Tag>}
                    </h3>
                    <div className="faint small">{deckName(v.deckId)} · {v.format}</div>
                  </div>
                  {v.archived && <Tag variant="warn">{t.common.archived}</Tag>}
                </div>

                {v.objectives.length > 0 && (
                  <p className="muted small" style={{ marginTop: 8 }}>🎯 {v.objectives.join(', ')}</p>
                )}
                {v.techTags.length > 0 && (
                  <div className="tag-list" style={{ margin: '8px 0' }}>
                    {v.techTags.map((tg) => (<Tag key={tg} variant="primary">{tg}</Tag>))}
                  </div>
                )}

                <div className="row small" style={{ marginTop: 6, gap: 14, flexWrap: 'wrap' }}>
                  <span className={count === 0 ? 'faint' : is60 ? 'muted' : ''} style={!is60 && count > 0 ? { color: 'var(--warning)' } : undefined}>
                    {count === 0 ? 'Pas de liste' : `${count} cartes`}{count > 0 && !is60 ? ' ⚠' : ''}
                  </span>
                  <span className="muted">{rec.total} matchs</span>
                  <span className="muted">WR {pct(rec.winRate)}</span>
                </div>

                <div className="btn-row" style={{ marginTop: 14 }}>
                  <button className="btn sm" onClick={() => setEditing(v)}>{t.common.edit}</button>
                  {!isActive && (
                    <button className="btn sm ghost" onClick={async () => { await saveSettings({ activeDeckId: v.deckId, activeVersionId: v.id }); toast('Version active définie'); }}>
                      Définir active
                    </button>
                  )}
                  <button className="btn sm ghost" onClick={() => void duplicateVersion(v.id)}>{t.common.duplicate}</button>
                  <label className="checkbox-row" style={{ padding: 0, fontSize: '0.78rem' }}>
                    <input type="checkbox" checked={compare.includes(v.id)} onChange={() => toggleCompare(v.id)} /> comparer
                  </label>
                </div>
                <div className="btn-row" style={{ marginTop: 8 }}>
                  <button className="btn sm ghost" onClick={() => void updateVersion(v.id, { archived: !v.archived })}>
                    {v.archived ? t.common.unarchive : t.common.archive}
                  </button>
                  <button
                    className="btn sm danger"
                    onClick={() => {
                      if (window.confirm(`Supprimer définitivement « ${v.name} » et ses ${rec.total} matchs ? Cette action est irréversible. Préférez l’archivage.`)) {
                        void deleteVersion(v.id);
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

      {editing && (
        <VersionModal
          version={editing === 'new' ? null : editing}
          defaultDeckId={deckFilter}
          onClose={() => setEditing(null)}
        />
      )}

      {showCompare && compare.length === 2 && (
        <CompareModal
          a={versions.find((v) => v.id === compare[0])!}
          b={versions.find((v) => v.id === compare[1])!}
          onClose={() => setShowCompare(false)}
        />
      )}

      {toastNode}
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
  const [parsedCards, setParsedCards] = useState<ParsedDeckCard[]>(version?.parsedCards ?? []);
  const [format, setFormat] = useState(version?.format ?? 'Standard');
  const [techTags, setTechTags] = useState<string[]>(version?.techTags ?? []);
  const [objectives, setObjectives] = useState<string[]>(version?.objectives ?? []);
  const [notes, setNotes] = useState(version?.notes ?? '');
  const [error, setError] = useState('');
  const [showImport, setShowImport] = useState(false);

  const count = totalCardCount(parsedCards);
  const counts = useMemo(() => parseDecklist(decklistRaw).counts, [decklistRaw]);

  async function save() {
    if (!deckId) return setError('Choisissez un deck parent.');
    if (!name.trim()) return setError('Le nom est requis.');
    const payload = {
      deckId,
      name: name.trim(),
      description,
      decklistRaw,
      parsedCards,
      format,
      techTags,
      objectives,
      notes,
      archived: version?.archived ?? false,
    };
    if (version) await updateVersion(version.id, payload);
    else await createVersion(payload);
    onClose();
  }

  return (
    <Modal
      title={version ? 'Modifier la version' : 'Nouvelle version'}
      onClose={onClose}
      wide
      footer={
        <>
          <button className="btn ghost" onClick={onClose}>{t.common.cancel}</button>
          <button className="btn primary" onClick={save}>{t.common.save}</button>
        </>
      }
    >
      {error && <div className="banner warn">{error}</div>}
      <div className="form-grid">
        <div className="field">
          <label>Deck parent *</label>
          <select value={deckId} onChange={(e) => setDeckId(e.target.value)}>
            <option value="">— choisir —</option>
            {decks.map((d) => (<option key={d.id} value={d.id}>{d.name}</option>))}
          </select>
        </div>
        <div className="field">
          <label>Nom de la version *</label>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="ex. Noctowl toolbox" autoFocus />
        </div>
        <div className="field">
          <label>Format</label>
          <select value={format} onChange={(e) => setFormat(e.target.value)}>
            {DECK_FORMATS.map((f) => (<option key={f}>{f}</option>))}
          </select>
        </div>
        <div className="field">
          <label>Description courte</label>
          <input value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div className="field full">
          <label>Objectifs</label>
          <TagInput tags={objectives} onChange={setObjectives} placeholder="Que cherche ce build ?" />
        </div>
        <div className="field full">
          <label>Tags de techs</label>
          <TagInput tags={techTags} onChange={setTechTags} suggestions={TECH_TAG_SUGGESTIONS} />
        </div>

        <div className="field full">
          <label>Decklist</label>
          {count > 0 ? (
            <div className="card pad-sm">
              <div className="parse-summary" style={{ margin: 0 }}>
                <span className={`parse-pill ${count === 60 ? 'good' : 'warn'}`}>{count} cartes</span>
                <span className="parse-pill">{counts.Pokemon} Pokémon</span>
                <span className="parse-pill">{counts.Trainer} Dresseurs</span>
                <span className="parse-pill">{counts.Energy} Énergies</span>
              </div>
              <button className="btn sm" style={{ marginTop: 12 }} onClick={() => setShowImport(true)}>
                ✎ Modifier la decklist
              </button>
            </div>
          ) : (
            <button className="btn" onClick={() => setShowImport(true)}>
              📥 Importer / saisir la decklist
            </button>
          )}
        </div>

        <div className="field full">
          <label>Notes</label>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>
      </div>

      {showImport && (
        <ImportDecklistModal
          initial={decklistRaw}
          onClose={() => setShowImport(false)}
          onConfirm={(raw, cards) => {
            setDecklistRaw(raw);
            setParsedCards(cards);
            setShowImport(false);
          }}
        />
      )}
    </Modal>
  );
}

function CompareModal({ a, b, onClose }: { a: DeckVersion; b: DeckVersion; onClose: () => void }) {
  const diff: DeckDiff = useMemo(() => diffDecklists(a.parsedCards, b.parsedCards), [a, b]);
  const empty = !diff.added.length && !diff.removed.length && !diff.changed.length;
  return (
    <Modal title="Comparaison de versions" onClose={onClose} wide>
      <div className="row" style={{ justifyContent: 'space-between', marginBottom: 14 }}>
        <strong>{a.name}</strong>
        <span className="faint">vs</span>
        <strong>{b.name}</strong>
      </div>
      {empty ? (
        <p className="muted">Les deux listes sont identiques (ou aucune liste à comparer).</p>
      ) : (
        <div>
          {diff.added.map((d) => (
            <div key={'a' + d.name} className="diff-line add">
              <span className="badge">+{d.to}</span> {d.name}
            </div>
          ))}
          {diff.removed.map((d) => (
            <div key={'r' + d.name} className="diff-line remove">
              <span className="badge">−{d.from}</span> {d.name}
            </div>
          ))}
          {diff.changed.map((d) => (
            <div key={'c' + d.name} className="diff-line change">
              <span className="badge">{d.from}→{d.to}</span> {d.name}
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
}
