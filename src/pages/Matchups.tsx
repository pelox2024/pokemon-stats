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
import type { Match, OpponentArchetype } from '../types';

export function Matchups() {
  const { filteredMatches, archetypes, threshold, versionName } = useApp();
  const [editing, setEditing] = useState<OpponentArchetype | 'new' | null>(null);
  const [selected, setSelected] = useState<string | null>(null);

  // Build a per-archetype summary from the filtered match pool.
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
        title="Matchups"
        subtitle="How you fare against each opponent archetype."
        actions={
          <button className="btn primary" onClick={() => setEditing('new')}>
            + New Archetype
          </button>
        }
      />
      <FilterBar hide={['matchup']} />

      {rows.length === 0 ? (
        <EmptyState emoji="⚔️" title="No archetypes yet">
          Default archetypes are seeded automatically. Add your own with “New Archetype”.
        </EmptyState>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Matchup</th>
                <th className="num">Games</th>
                <th className="num">W-L-T</th>
                <th>Win rate</th>
                <th>Going 1st</th>
                <th>Going 2nd</th>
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
                        style={{ padding: 0, border: 'none' }}
                        onClick={() => setSelected(selected === arch.id ? null : arch.id)}
                      >
                        {selected === arch.id ? '▾ ' : '▸ '}
                        {arch.name}
                      </button>{' '}
                      {arch.archived && <Tag variant="warn">archived</Tag>}{' '}
                      <SampleWarning sample={rec.total} threshold={threshold} />
                    </td>
                    <td className="num">{rec.total}</td>
                    <td className="num small faint">
                      {rec.wins}-{rec.losses}-{rec.ties}
                    </td>
                    <td>
                      <WinRateBar rate={rec.winRate} />
                    </td>
                    <td className="small">
                      {isNaN(first.winRate) ? '—' : pct(first.winRate)}{' '}
                      <span className="faint">({first.total})</span>
                    </td>
                    <td className="small">
                      {isNaN(second.winRate) ? '—' : pct(second.winRate)}{' '}
                      <span className="faint">({second.total})</span>
                    </td>
                    <td className="num">
                      <button className="btn ghost sm" onClick={() => setEditing(arch)}>
                        ✎
                      </button>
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
        />
      )}

      {editing && (
        <ArchetypeModal arch={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />
      )}
    </>
  );
}

function MatchupDetail({
  archId,
  matches,
  versionName,
  threshold,
}: {
  archId: string;
  matches: Match[];
  versionName: (id: string) => string;
  threshold: number;
}) {
  const { archetypes } = useApp();
  const arch = archetypes.find((a) => a.id === archId);
  const byVersion = winRateByDeckVersion(matches);
  const lossReasons = topLossReasons(matches, 5);
  const best = bestDeckVersionByMatchup(matches, archId, 1);

  return (
    <div className="card" style={{ marginTop: 20 }}>
      <h3>vs {arch?.name}</h3>
      {matches.length === 0 ? (
        <p className="muted">No matches recorded against this archetype yet.</p>
      ) : (
        <>
          <div className="grid cols-2">
            <div>
              <h4 className="muted small">Best version into this matchup</h4>
              {best ? (
                <p>
                  <strong>{versionName(best.key)}</strong> — {pct(best.winRate)}{' '}
                  <span className="faint small">({best.total} games)</span>{' '}
                  <SampleWarning sample={best.total} threshold={threshold} />
                </p>
              ) : (
                <p className="muted small">Not enough data yet.</p>
              )}

              <h4 className="muted small" style={{ marginTop: 14 }}>
                Most frequent loss cause
              </h4>
              {lossReasons.length ? (
                <ul className="small" style={{ paddingLeft: 18, margin: 0 }}>
                  {lossReasons.map((r) => (
                    <li key={r.key}>
                      {r.key} <span className="faint">({r.count})</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="muted small">No losses recorded.</p>
              )}
            </div>

            <div>
              <h4 className="muted small">Per-version win rate</h4>
              <div className="table-wrap" style={{ border: 'none' }}>
                <table>
                  <tbody>
                    {byVersion.map((r) => (
                      <tr key={r.key}>
                        <td className="small">{versionName(r.key)}</td>
                        <td className="num small faint">{r.total}</td>
                        <td>
                          <WinRateBar rate={r.winRate} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
          {arch?.notes && (
            <>
              <div className="divider" />
              <h4 className="muted small">Strategy notes</h4>
              <p className="small">{arch.notes}</p>
            </>
          )}
        </>
      )}
    </div>
  );
}

function ArchetypeModal({
  arch,
  onClose,
}: {
  arch: OpponentArchetype | null;
  onClose: () => void;
}) {
  const [name, setName] = useState(arch?.name ?? '');
  const [tags, setTags] = useState<string[]>(arch?.tags ?? []);
  const [notes, setNotes] = useState(arch?.notes ?? '');
  const [archived, setArchived] = useState(arch?.archived ?? false);
  const [error, setError] = useState('');

  async function save() {
    if (!name.trim()) return setError('Name is required.');
    if (arch) await updateArchetype(arch.id, { name: name.trim(), tags, notes, archived });
    else await createArchetype({ name: name.trim(), tags, notes, archived });
    onClose();
  }

  return (
    <Modal
      title={arch ? 'Edit Archetype' : 'New Archetype'}
      onClose={onClose}
      footer={
        <>
          <button className="btn ghost" onClick={onClose}>
            Cancel
          </button>
          {arch && (
            <button
              className="btn danger"
              onClick={() => {
                if (window.confirm(`Delete archetype "${arch.name}"? Matches keep their reference.`)) {
                  void deleteArchetype(arch.id);
                  onClose();
                }
              }}
            >
              Delete
            </button>
          )}
          <button className="btn primary" onClick={save}>
            Save
          </button>
        </>
      }
    >
      {error && <div className="banner warn">{error}</div>}
      <div className="field">
        <label>Name *</label>
        <input value={name} onChange={(e) => setName(e.target.value)} autoFocus />
      </div>
      <div className="field">
        <label>Tags</label>
        <TagInput tags={tags} onChange={setTags} placeholder="control, aggro, meta…" />
      </div>
      <div className="field">
        <label>Strategy notes</label>
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>
      <label className="checkbox-row">
        <input type="checkbox" checked={archived} onChange={(e) => setArchived(e.target.checked)} />
        Archived
      </label>
    </Modal>
  );
}
