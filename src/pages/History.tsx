import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../store/AppContext';
import { FilterBar } from '../components/FilterBar';
import { PageHeader, EmptyState, ResultPill } from '../components/ui';
import { deleteMatch } from '../db/repository';
import { formatDate } from '../lib/utils';
import { t, modeLabel } from '../i18n/fr';

export function History() {
  const navigate = useNavigate();
  const { filteredMatches, matches, deckName, versionName, archetypeName } = useApp();

  const sorted = useMemo(
    () => [...filteredMatches].sort((a, b) => b.date.localeCompare(a.date)),
    [filteredMatches],
  );

  async function remove(id: string) {
    if (window.confirm('Supprimer ce match ? Action irréversible.')) {
      await deleteMatch(id);
    }
  }

  return (
    <>
      <PageHeader
        title={t.nav.history}
        subtitle={`${matches.length} matchs enregistrés`}
        actions={<Link to="/add" className="btn primary">＋ {t.nav.add}</Link>}
      />
      <FilterBar />

      {matches.length === 0 ? (
        <EmptyState emoji="🕑" title="Aucun match">
          Les matchs enregistrés apparaîtront ici.
        </EmptyState>
      ) : sorted.length === 0 ? (
        <EmptyState emoji="🔍" title="Aucun match ne correspond à ces filtres" />
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Résultat</th>
                <th>Deck / Version</th>
                <th>Adversaire</th>
                <th>Mode</th>
                <th>Fmt</th>
                <th>Tour</th>
                <th>Cause</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((m) => (
                <tr key={m.id}>
                  <td className="small">{formatDate(m.date)}</td>
                  <td>
                    <ResultPill result={m.result} />
                    {m.bo3Score && m.bo3Score !== 'N/A' && <span className="faint small"> {m.bo3Score}</span>}
                  </td>
                  <td>
                    <div>{deckName(m.deckId)}</div>
                    <div className="faint small">{versionName(m.deckVersionId)}</div>
                  </td>
                  <td>
                    {archetypeName(m.opponentArchetypeId)}
                    {m.opponentName && <div className="faint small">{m.opponentName}</div>}
                  </td>
                  <td className="small">{modeLabel(m.mode)}</td>
                  <td className="small">{m.format}</td>
                  <td className="small">{m.wentFirst === true ? '1er' : m.wentFirst === false ? '2nd' : '—'}</td>
                  <td className="small muted">{m.primaryReason}</td>
                  <td className="num">
                    <div className="row" style={{ justifyContent: 'flex-end' }}>
                      <button className="btn ghost sm" onClick={() => navigate(`/add?edit=${m.id}`)} title={t.common.edit}>✎</button>
                      <button className="btn ghost sm" onClick={() => remove(m.id)} title={t.common.delete}>🗑</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
