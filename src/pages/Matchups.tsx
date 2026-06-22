import { useMemo, useState } from 'react';
import { useApp } from '../store/AppContext';
import { FilterBar } from '../components/FilterBar';
import { PageHeader, EmptyState, WinRateBar, SampleWarning, Tag } from '../components/ui';
import { Modal } from '../components/Modal';
import { TagInput } from '../components/inputs';
import { createArchetype, updateArchetype, deleteArchetype } from '../db/repository';
import {
  tally,
  winRateGoingFirst,
  winRateGoingSecond,
  winRateByDeckVersion,
  topLossReasons,
  bestDeckVersionByMatchup,
} from '../lib/stats';
import { pct } from '../lib/utils';
import { t } from '../i18n/fr';
import type { Match, OpponentArchetype } from '../types';

export function Matchups() {
  const { filteredMatches, archetypes, threshold, versionName } = useApp();
  const [editing, setEditing] = useState<OpponentArchetype | 'new' | null>(null);
  const [selected, setSelected] = useState<string | null>(null);

  const rows = useMemo(() => {
    return archetypes
      .map((a) => {
        const ms = filteredMatches.filter((m) => m.opponentArchetypeId === a.id);
        return { arch: a, matches: ms, rec: tally(ms) };
      })
      .filter((r) => r.matches.length > 0 || !r.arch.archived)
      .sort((a, b) => b.matches.length - a.matches.length);
  }, [archetypes, filteredMatches]);

  return (
    <>
      <PageHeader
        title={t.nav.matchups}
        subtitle="Vos performances face à chaque archétype adverse + fiches de préparation."
        actions={
          <button className="btn primary" onClick={() => setEditing('new')}>
            ＋ Nouvel archétype
          </button>
        }
      />
      <FilterBar hide={['matchup']} />

      {rows.length === 0 ? (
        <EmptyState emoji="⚔️" title="Aucun archétype">
          Une liste d’archétypes est créée automatiquement. Ajoutez les vôtres avec « Nouvel archétype ».
        </EmptyState>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Match-up</th>
                <th className="num">Matchs</th>
                <th className="num">V-D-É</th>
                <th>Winrate</th>
                <th>1er</th>
                <th>2nd</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ arch, matches, rec }) => {
                const first = winRateGoingFirst(matches);
                const second = winRateGoingSecond(matches);
                return (
                  <tr key={arch.id}>
                    <td>
                      <button
                        className="btn ghost sm"
                        style={{ padding: 0, border: 'none', background: 'transparent' }}
                        onClick={() => setSelected(selected === arch.id ? null : arch.id)}
                      >
                        {selected === arch.id ? '▾ ' : '▸ '}{arch.name}
                      </button>{' '}
                      {arch.archived && <Tag variant="warn">archivé</Tag>}{' '}
                      <SampleWarning sample={rec.total} threshold={threshold} />
                    </td>
                    <td className="num">{rec.total}</td>
                    <td className="num small faint">{rec.wins}-{rec.losses}-{rec.ties}</td>
                    <td><WinRateBar rate={rec.winRate} /></td>
                    <td className="small">{isNaN(first.winRate) ? '—' : pct(first.winRate)} <span className="faint">({first.total})</span></td>
                    <td className="small">{isNaN(second.winRate) ? '—' : pct(second.winRate)} <span className="faint">({second.total})</span></td>
                    <td className="num">
                      <button className="btn ghost sm" onClick={() => setEditing(arch)}>✎</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {selected && (
        <MatchupDetail
          archId={selected}
          matches={filteredMatches.filter((m) => m.opponentArchetypeId === selected)}
          versionName={versionName}
          threshold={threshold}
          onEdit={() => {
            const a = archetypes.find((x) => x.id === selected);
            if (a) setEditing(a);
          }}
        />
      )}

      {editing && <ArchetypeModal arch={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </>
  );
}

function MatchupDetail({
  archId,
  matches,
  versionName,
  threshold,
  onEdit,
}: {
  archId: string;
  matches: Match[];
  versionName: (id: string) => string;
  threshold: number;
  onEdit: () => void;
}) {
  const { archetypes, versions } = useApp();
  const arch = archetypes.find((a) => a.id === archId);
  const byVersion = winRateByDeckVersion(matches);
  const lossReasons = topLossReasons(matches, 5);
  const best = bestDeckVersionByMatchup(matches, archId, 1);
  const recommended = arch?.recommendedVersionId
    ? versions.find((v) => v.id === arch.recommendedVersionId)
    : undefined;

  const prepFields: { label: string; value?: string }[] = [
    { label: 'Plan de jeu', value: arch?.gamePlan },
    { label: 'Menaces principales', value: arch?.threats },
    { label: 'Priorités de target', value: arch?.targetPriority },
    { label: 'Cartes problématiques', value: arch?.problemCards },
    { label: 'Tech cards utiles', value: arch?.usefulTechs },
    { label: 'Erreurs fréquentes', value: arch?.commonMistakes },
    { label: 'Notes de tournoi', value: arch?.tournamentNotes },
  ];
  const hasPrep = prepFields.some((f) => f.value?.trim()) || recommended;

  return (
    <div className="card" style={{ marginTop: 20 }}>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h3 style={{ margin: 0 }}>Face à {arch?.name}</h3>
        <button className="btn ghost sm" onClick={onEdit}>✎ Fiche de prépa</button>
      </div>

      {matches.length === 0 ? (
        <p className="muted" style={{ marginTop: 10 }}>Aucun match enregistré contre cet archétype.</p>
      ) : (
        <div className="grid cols-2" style={{ marginTop: 12 }}>
          <div>
            <h4 className="muted small">Meilleure version dans ce match-up</h4>
            {best ? (
              <p>
                <strong>{versionName(best.key)}</strong> — {pct(best.winRate)}{' '}
                <span className="faint small">({best.total} games)</span>{' '}
                <SampleWarning sample={best.total} threshold={threshold} />
              </p>
            ) : (
              <p className="muted small">Pas assez de données.</p>
            )}

            <h4 className="muted small" style={{ marginTop: 14 }}>Cause de défaite la plus fréquente</h4>
            {lossReasons.length ? (
              <ul className="small" style={{ paddingLeft: 18, margin: 0 }}>
                {lossReasons.map((r) => (<li key={r.key}>{r.key} <span className="faint">({r.count})</span></li>))}
              </ul>
            ) : (<p className="muted small">Aucune défaite enregistrée.</p>)}
          </div>

          <div>
            <h4 className="muted small">Winrate par version</h4>
            <div className="table-wrap" style={{ border: 'none', background: 'transparent' }}>
              <table>
                <tbody>
                  {byVersion.map((r) => (
                    <tr key={r.key}>
                      <td className="small">{versionName(r.key)}</td>
                      <td className="num small faint">{r.total}</td>
                      <td><WinRateBar rate={r.winRate} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {hasPrep && (
        <>
          <div className="divider" />
          <h4 className="muted small">Fiche de préparation</h4>
          {recommended && (
            <p className="small">
              <strong>Version recommandée :</strong> <Tag variant="primary">{recommended.name}</Tag>
            </p>
          )}
          <div className="grid cols-2">
            {prepFields.filter((f) => f.value?.trim()).map((f) => (
              <div key={f.label} style={{ marginBottom: 8 }}>
                <div className="faint small">{f.label}</div>
                <div className="small">{f.value}</div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function ArchetypeModal({ arch, onClose }: { arch: OpponentArchetype | null; onClose: () => void }) {
  const { versions, decks } = useApp();
  const [name, setName] = useState(arch?.name ?? '');
  const [tags, setTags] = useState<string[]>(arch?.tags ?? []);
  const [notes, setNotes] = useState(arch?.notes ?? '');
  const [gamePlan, setGamePlan] = useState(arch?.gamePlan ?? '');
  const [threats, setThreats] = useState(arch?.threats ?? '');
  const [targetPriority, setTargetPriority] = useState(arch?.targetPriority ?? '');
  const [problemCards, setProblemCards] = useState(arch?.problemCards ?? '');
  const [usefulTechs, setUsefulTechs] = useState(arch?.usefulTechs ?? '');
  const [commonMistakes, setCommonMistakes] = useState(arch?.commonMistakes ?? '');
  const [tournamentNotes, setTournamentNotes] = useState(arch?.tournamentNotes ?? '');
  const [recommendedVersionId, setRecommendedVersionId] = useState(arch?.recommendedVersionId ?? '');
  const [error, setError] = useState('');

  const deckName = (id: string) => decks.find((d) => d.id === id)?.name ?? '';

  async function save() {
    if (!name.trim()) return setError('Le nom est requis.');
    const payload = {
      name: name.trim(),
      tags,
      notes,
      gamePlan: gamePlan.trim() || undefined,
      threats: threats.trim() || undefined,
      targetPriority: targetPriority.trim() || undefined,
      problemCards: problemCards.trim() || undefined,
      usefulTechs: usefulTechs.trim() || undefined,
      commonMistakes: commonMistakes.trim() || undefined,
      tournamentNotes: tournamentNotes.trim() || undefined,
      recommendedVersionId: recommendedVersionId || undefined,
      archived: arch?.archived ?? false,
    };
    if (arch) await updateArchetype(arch.id, payload);
    else await createArchetype(payload);
    onClose();
  }

  return (
    <Modal
      title={arch ? `Fiche : ${arch.name}` : 'Nouvel archétype'}
      onClose={onClose}
      wide
      footer={
        <>
          <button className="btn ghost" onClick={onClose}>{t.common.cancel}</button>
          {arch && (
            <button
              className="btn danger"
              onClick={() => {
                if (window.confirm(`Supprimer « ${arch.name} » ? Les matchs liés seront réassignés à « Other ».`)) {
                  void deleteArchetype(arch.id);
                  onClose();
                }
              }}
            >
              {t.common.delete}
            </button>
          )}
          <button className="btn primary" onClick={save}>{t.common.save}</button>
        </>
      }
    >
      {error && <div className="banner warn">{error}</div>}
      <div className="form-grid">
        <div className="field">
          <label>Nom *</label>
          <input value={name} onChange={(e) => setName(e.target.value)} autoFocus />
        </div>
        <div className="field">
          <label>Version recommandée</label>
          <select value={recommendedVersionId} onChange={(e) => setRecommendedVersionId(e.target.value)}>
            <option value="">— aucune —</option>
            {versions.filter((v) => !v.archived).map((v) => (
              <option key={v.id} value={v.id}>{deckName(v.deckId)} · {v.name}</option>
            ))}
          </select>
        </div>
        <div className="field full">
          <label>Tags</label>
          <TagInput tags={tags} onChange={setTags} placeholder="control, aggro, méta…" />
        </div>
        <div className="field full">
          <label>Plan de jeu</label>
          <textarea value={gamePlan} onChange={(e) => setGamePlan(e.target.value)} style={{ minHeight: 60 }} />
        </div>
        <div className="field">
          <label>Menaces principales</label>
          <textarea value={threats} onChange={(e) => setThreats(e.target.value)} style={{ minHeight: 60 }} />
        </div>
        <div className="field">
          <label>Priorités de target</label>
          <textarea value={targetPriority} onChange={(e) => setTargetPriority(e.target.value)} style={{ minHeight: 60 }} />
        </div>
        <div className="field">
          <label>Cartes adverses problématiques</label>
          <textarea value={problemCards} onChange={(e) => setProblemCards(e.target.value)} style={{ minHeight: 60 }} />
        </div>
        <div className="field">
          <label>Tech cards utiles</label>
          <textarea value={usefulTechs} onChange={(e) => setUsefulTechs(e.target.value)} style={{ minHeight: 60 }} />
        </div>
        <div className="field">
          <label>Erreurs fréquentes contre ce match-up</label>
          <textarea value={commonMistakes} onChange={(e) => setCommonMistakes(e.target.value)} style={{ minHeight: 60 }} />
        </div>
        <div className="field">
          <label>Notes de tournoi</label>
          <textarea value={tournamentNotes} onChange={(e) => setTournamentNotes(e.target.value)} style={{ minHeight: 60 }} />
        </div>
        <div className="field full">
          <label>Notes libres</label>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>
      </div>
    </Modal>
  );
}
