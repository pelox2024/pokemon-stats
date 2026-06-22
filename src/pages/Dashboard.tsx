import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  CartesianGrid,
} from 'recharts';
import { useApp } from '../store/AppContext';
import { FilterBar } from '../components/FilterBar';
import { WinRateBar, SampleWarning, RecordCell } from '../components/ui';
import {
  tally,
  winRateByDeck,
  winRateByDeckVersion,
  winRateByMatchup,
  winRateGoingFirst,
  winRateGoingSecond,
  topLossReasons,
  winRateTrend,
  type GroupedWinRecord,
} from '../lib/stats';
import { generateInsights, nextTestRecommendation } from '../lib/insights';
import { pct } from '../lib/utils';
import { t } from '../i18n/fr';
import { Onboarding } from './Onboarding';

export function Dashboard() {
  const {
    filteredMatches,
    matches,
    decks,
    versions,
    archetypes,
    threshold,
    deckName,
    versionName,
    archetypeName,
    settings,
  } = useApp();

  const m = filteredMatches;
  const overall = useMemo(() => tally(m), [m]);
  const byDeck = useMemo(() => winRateByDeck(m), [m]);
  const byVersion = useMemo(() => winRateByDeckVersion(m), [m]);
  const byMatchup = useMemo(() => winRateByMatchup(m), [m]);
  const first = useMemo(() => winRateGoingFirst(m), [m]);
  const second = useMemo(() => winRateGoingSecond(m), [m]);
  const trend = useMemo(() => winRateTrend(m), [m]);

  const insights = useMemo(
    () => generateInsights({ matches: m, decks, versions, archetypes, threshold }).slice(0, 3),
    [m, decks, versions, archetypes, threshold],
  );
  const reco = useMemo(
    () => nextTestRecommendation(m, versions, archetypes, threshold),
    [m, versions, archetypes, threshold],
  );

  if (matches.length === 0) return <Onboarding />;

  const topDeck = byDeck[0];
  const bestVersion = [...byVersion].filter((v) => !isNaN(v.winRate)).sort((a, b) => b.winRate - a.winRate)[0];
  const topMatchup = byMatchup[0];
  const topLoss = topLossReasons(m, 1)[0];
  const activeVersion = settings.activeVersionId
    ? versions.find((v) => v.id === settings.activeVersionId)
    : undefined;

  return (
    <>
      {/* Hero */}
      <div className="hero">
        <div className="hero-top">
          <div>
            <h1>{t.nav.dashboard}</h1>
            <p className="lead">
              Suivez vos performances, comparez vos versions et préparez vos tournois avec des
              données concrètes.
            </p>
            <div className="hero-cta">
              <Link to="/add" className="btn primary lg">
                ＋ {t.nav.add} un match
              </Link>
              <Link to="/versions" className="btn lg">
                Créer une version
              </Link>
            </div>
          </div>
          <div className="hero-wr">
            <div className={`big ${isNaN(overall.winRate) ? 'flat' : ''}`}>
              {isNaN(overall.winRate) ? '—' : pct(overall.winRate)}
            </div>
            <div className="faint small">winrate global</div>
          </div>
        </div>
        <div className="hero-meta">
          <div className="item">
            <div className="k">Matchs</div>
            <div className="v">{overall.total}</div>
          </div>
          <div className="item">
            <div className="k">Deck le plus joué</div>
            <div className="v">{topDeck ? deckName(topDeck.key) : '—'}</div>
          </div>
          <div className="item">
            <div className="k">Meilleure version</div>
            <div className="v">{bestVersion ? versionName(bestVersion.key) : '—'}</div>
          </div>
          {activeVersion && (
            <div className="item">
              <div className="k">Version active</div>
              <div className="v">{activeVersion.name}</div>
            </div>
          )}
        </div>
      </div>

      <FilterBar />

      {m.length === 0 ? (
        <div className="empty-state">
          <div className="emoji">🔍</div>
          <h3>Aucun match ne correspond à ces filtres</h3>
        </div>
      ) : (
        <>
          {/* KPI cards */}
          <div className="grid cols-4">
            <Kpi ico="🎯" label="Winrate global" value={pct(overall.winRate)} sub={<RecordCell r={overall} />} tone={overall.winRate >= 0.5 ? 'good' : 'bad'} />
            <Kpi ico="🃏" label="Matchs joués" value={String(overall.total)} sub={`${decks.length} decks`} />
            <Kpi ico="①" label="En commençant" value={pct(first.winRate)} sub={`${first.total} games`} />
            <Kpi ico="②" label="En jouant second" value={pct(second.winRate)} sub={`${second.total} games`} />
          </div>

          <div className="grid cols-3" style={{ marginTop: 16 }}>
            <Kpi ico="⚔" label="Match-up fréquent" value={topMatchup ? archetypeName(topMatchup.key) : '—'} sub={topMatchup ? `${topMatchup.total} matchs · ${pct(topMatchup.winRate)}` : ''} small />
            <Kpi ico="🧬" label="Meilleure version" value={bestVersion ? versionName(bestVersion.key) : '—'} sub={bestVersion ? pct(bestVersion.winRate) : ''} small />
            <Kpi ico="⚠" label="Problème principal" value={topLoss ? topLoss.key : '—'} sub={topLoss ? `${topLoss.count} défaites` : ''} small tone="bad" />
          </div>

          {/* Trend chart */}
          <div className="card" style={{ marginTop: 24 }}>
            <h3>Évolution du winrate</h3>
            {trend.length < 2 ? (
              <p className="muted small">Pas encore assez de matchs pour tracer une tendance.</p>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={trend.map((p) => ({ ...p, wr: isNaN(p.winRate) ? null : Math.round(p.winRate * 100) }))} margin={{ left: -16, right: 8, top: 8 }}>
                  <CartesianGrid stroke="rgba(255,255,255,0.06)" />
                  <XAxis dataKey="label" tick={{ fill: '#6f7894', fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fill: '#6f7894', fontSize: 11 }} unit="%" />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(v: number) => [`${v}%`, 'Winrate cumulé']}
                  />
                  <Line type="monotone" dataKey="wr" stroke="#6d8bff" strokeWidth={2.5} dot={false} connectNulls />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* À retenir */}
          {insights.length > 0 && (
            <>
              <div className="section-title">
                <h2 style={{ margin: 0 }}>À retenir</h2>
                <Link to="/insights" className="btn ghost sm">
                  Toutes les analyses →
                </Link>
              </div>
              <div className="grid" style={{ gap: 12 }}>
                {insights.map((ins) => (
                  <div key={ins.id} className={`insight ${ins.tone}`}>
                    <span className="dot">{ins.tone === 'good' ? '✅' : ins.tone === 'bad' ? '⚠️' : ins.tone === 'warning' ? '🔸' : '💡'}</span>
                    <div>
                      <span className={`priority-badge ${ins.priority}`}>
                        {ins.priority === 'high' ? 'Priorité haute' : ins.priority === 'medium' ? 'À surveiller' : 'Info'}
                      </span>
                      <div>{ins.text}</div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* Prochain test recommandé */}
          {reco && (
            <div className="card hover" style={{ marginTop: 20, borderLeft: '3px solid var(--accent)' }}>
              <div className="label faint" style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                🧭 Prochain test recommandé
              </div>
              <p style={{ margin: '8px 0 0', fontSize: '1rem' }}>{reco}</p>
            </div>
          )}

          {/* Breakdown tables + charts */}
          <div className="grid cols-2" style={{ marginTop: 24 }}>
            <RankTable title="Winrate par deck" rows={byDeck} nameOf={deckName} threshold={threshold} />
            <RankTable title="Winrate par version" rows={byVersion} nameOf={versionName} threshold={threshold} />
          </div>

          <div className="card" style={{ marginTop: 24 }}>
            <h3>Winrate par match-up</h3>
            {byMatchup.length === 0 ? (
              <p className="muted">Aucune donnée de match-up.</p>
            ) : (
              <MatchupChart rows={byMatchup} nameOf={archetypeName} />
            )}
          </div>
        </>
      )}
    </>
  );
}

const tooltipStyle = {
  background: 'rgba(20,25,42,0.95)',
  border: '1px solid rgba(255,255,255,0.14)',
  borderRadius: 10,
  color: '#f3f6ff',
};

function Kpi({
  ico,
  label,
  value,
  sub,
  tone,
  small,
}: {
  ico: string;
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  tone?: 'good' | 'bad';
  small?: boolean;
}) {
  return (
    <div className="kpi">
      <div className="label">
        <span className="ico">{ico}</span>
        {label}
      </div>
      <div className={`value ${small ? 'sm' : ''} ${tone ?? ''}`}>{value}</div>
      {sub !== undefined && <div className="sub">{sub}</div>}
    </div>
  );
}

function RankTable({
  title,
  rows,
  nameOf,
  threshold,
}: {
  title: string;
  rows: GroupedWinRecord[];
  nameOf: (id: string) => string;
  threshold: number;
}) {
  return (
    <div className="card pad-sm">
      <h3 style={{ marginBottom: 10 }}>{title}</h3>
      {rows.length === 0 ? (
        <p className="muted small">Aucune donnée.</p>
      ) : (
        <div className="table-wrap" style={{ border: 'none', background: 'transparent' }}>
          <table>
            <thead>
              <tr>
                <th>Nom</th>
                <th className="num">Matchs</th>
                <th>Winrate</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.key}>
                  <td>
                    {nameOf(r.key)} <SampleWarning sample={r.total} threshold={threshold} />
                  </td>
                  <td className="num">
                    {r.total} <RecordCell r={r} />
                  </td>
                  <td>
                    <WinRateBar rate={r.winRate} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function MatchupChart({
  rows,
  nameOf,
}: {
  rows: GroupedWinRecord[];
  nameOf: (id: string) => string;
}) {
  const data = rows
    .filter((r) => !isNaN(r.winRate))
    .map((r) => ({ name: nameOf(r.key), wr: Math.round(r.winRate * 100), total: r.total }));
  return (
    <ResponsiveContainer width="100%" height={Math.max(160, data.length * 40)}>
      <BarChart data={data} layout="vertical" margin={{ left: 12, right: 24 }}>
        <CartesianGrid horizontal={false} stroke="rgba(255,255,255,0.06)" />
        <XAxis type="number" domain={[0, 100]} tick={{ fill: '#6f7894', fontSize: 11 }} unit="%" />
        <YAxis type="category" dataKey="name" width={120} tick={{ fill: '#c7d0e3', fontSize: 12 }} />
        <Tooltip
          contentStyle={tooltipStyle}
          cursor={{ fill: 'rgba(255,255,255,0.04)' }}
          formatter={(v: number, _n, p) => [`${v}% (${p.payload.total} games)`, 'Winrate']}
        />
        <Bar dataKey="wr" radius={[0, 7, 7, 0]}>
          {data.map((d, i) => (
            <Cell key={i} fill={d.wr >= 50 ? '#3ddc97' : '#ff6b81'} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
