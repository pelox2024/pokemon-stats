import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  CartesianGrid,
} from 'recharts';
import { useApp } from '../store/AppContext';
import { FilterBar } from '../components/FilterBar';
import {
  StatCard,
  WinRateBar,
  SampleWarning,
  EmptyState,
  PageHeader,
  RecordCell,
} from '../components/ui';
import {
  tally,
  winRateByDeck,
  winRateByDeckVersion,
  winRateByMatchup,
  winRateByMode,
  winRateByFormat,
  winRateGoingFirst,
  winRateGoingSecond,
  topWinReasons,
  topLossReasons,
  topMissingResources,
  bestMatchups,
  worstMatchups,
  type GroupedWinRecord,
} from '../lib/stats';
import { pct } from '../lib/utils';

export function Dashboard() {
  const { filteredMatches, matches, threshold, deckName, versionName, archetypeName } = useApp();
  const m = filteredMatches;
  const overall = useMemo(() => tally(m), [m]);

  const byDeck = useMemo(() => winRateByDeck(m), [m]);
  const byVersion = useMemo(() => winRateByDeckVersion(m), [m]);
  const byMatchup = useMemo(() => winRateByMatchup(m), [m]);
  const byMode = useMemo(() => winRateByMode(m), [m]);
  const byFormat = useMemo(() => winRateByFormat(m), [m]);
  const first = useMemo(() => winRateGoingFirst(m), [m]);
  const second = useMemo(() => winRateGoingSecond(m), [m]);

  if (matches.length === 0) {
    return (
      <>
        <PageHeader title="Dashboard" subtitle="Your competitive training at a glance." />
        <EmptyState emoji="📊" title="No matches yet">
          Add your first match or load demo data from{' '}
          <Link to="/export">Export / Import</Link> to see the dashboard come alive.
          <div className="btn-row" style={{ justifyContent: 'center', marginTop: 16 }}>
            <Link to="/add" className="btn primary">
              + Add Match
            </Link>
            <Link to="/export" className="btn">
              Load demo data
            </Link>
          </div>
        </EmptyState>
      </>
    );
  }

  const findFormat = (f: string) => byFormat.find((x) => x.key === f);
  const findMode = (mo: string) => byMode.find((x) => x.key === mo);

  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle="Your competitive training at a glance."
        actions={
          <Link to="/add" className="btn primary">
            + Add Match
          </Link>
        }
      />
      <FilterBar />

      {m.length === 0 ? (
        <EmptyState emoji="🔍" title="No matches match these filters">
          Try clearing some filters.
        </EmptyState>
      ) : (
        <>
          <div className="grid cols-4">
            <StatCard label="Total matches" value={overall.total} sub={`${overall.wins}W · ${overall.losses}L · ${overall.ties}T`} />
            <StatCard
              label="Win rate"
              value={pct(overall.winRate)}
              sub={overall.total < threshold ? 'low sample' : 'decisive games'}
              tone={overall.winRate >= 0.5 ? 'good' : 'bad'}
            />
            <StatCard
              label="Going first"
              value={pct(first.winRate)}
              sub={`${first.total} games`}
            />
            <StatCard
              label="Going second"
              value={pct(second.winRate)}
              sub={`${second.total} games`}
            />
          </div>

          <div className="grid cols-4" style={{ marginTop: 16 }}>
            <StatCard label="BO1 win rate" value={pct(findFormat('BO1')?.winRate ?? NaN)} sub={`${findFormat('BO1')?.total ?? 0} games`} />
            <StatCard label="BO3 win rate" value={pct(findFormat('BO3')?.winRate ?? NaN)} sub={`${findFormat('BO3')?.total ?? 0} games`} />
            <StatCard label="PTCG Live" value={pct(findMode('PTCG Live')?.winRate ?? NaN)} sub={`${findMode('PTCG Live')?.total ?? 0} games`} />
            <StatCard label="IRL Local" value={pct(findMode('IRL Local')?.winRate ?? NaN)} sub={`${findMode('IRL Local')?.total ?? 0} games`} />
          </div>

          <div className="grid cols-2" style={{ marginTop: 24 }}>
            <RankTable title="Win rate by deck" rows={byDeck} nameOf={deckName} threshold={threshold} />
            <RankTable title="Win rate by version" rows={byVersion} nameOf={versionName} threshold={threshold} />
          </div>

          <div className="card" style={{ marginTop: 24 }}>
            <h3>Win rate by matchup</h3>
            {byMatchup.length === 0 ? (
              <p className="muted">No matchup data.</p>
            ) : (
              <MatchupChart rows={byMatchup} nameOf={archetypeName} />
            )}
          </div>

          <div className="grid cols-3" style={{ marginTop: 24 }}>
            <ReasonCard title="Top win causes" rows={topWinReasons(m)} tone="good" />
            <ReasonCard title="Top loss causes" rows={topLossReasons(m)} tone="bad" />
            <ReasonCard title="Most missing resources" rows={topMissingResources(m)} tone="warn" />
          </div>

          <div className="grid cols-2" style={{ marginTop: 24 }}>
            <RankTable
              title="Best matchups"
              rows={bestMatchups(m, 1).slice(0, 6)}
              nameOf={archetypeName}
              threshold={threshold}
            />
            <RankTable
              title="Worst matchups"
              rows={worstMatchups(m, 1).slice(0, 6)}
              nameOf={archetypeName}
              threshold={threshold}
            />
          </div>
        </>
      )}
    </>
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
        <p className="muted small">No data.</p>
      ) : (
        <div className="table-wrap" style={{ border: 'none' }}>
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th className="num">Games</th>
                <th>Win rate</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.key}>
                  <td>
                    {nameOf(r.key)}{' '}
                    <SampleWarning sample={r.total} threshold={threshold} />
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
    <ResponsiveContainer width="100%" height={Math.max(160, data.length * 38)}>
      <BarChart data={data} layout="vertical" margin={{ left: 12, right: 24 }}>
        <CartesianGrid horizontal={false} stroke="#232c44" />
        <XAxis type="number" domain={[0, 100]} tick={{ fill: '#9aa6be', fontSize: 11 }} unit="%" />
        <YAxis type="category" dataKey="name" width={110} tick={{ fill: '#c7d0e3', fontSize: 12 }} />
        <Tooltip
          contentStyle={{ background: '#121829', border: '1px solid #232c44', borderRadius: 8 }}
          formatter={(v: number, _n, p) => [`${v}% (${p.payload.total} games)`, 'Win rate']}
        />
        <Bar dataKey="wr" radius={[0, 6, 6, 0]}>
          {data.map((d, i) => (
            <Cell key={i} fill={d.wr >= 50 ? '#36d399' : '#f87272'} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

function ReasonCard({
  title,
  rows,
  tone,
}: {
  title: string;
  rows: { key: string; count: number }[];
  tone: 'good' | 'bad' | 'warn';
}) {
  const color = tone === 'good' ? 'var(--good)' : tone === 'bad' ? 'var(--bad)' : 'var(--warn)';
  return (
    <div className="card pad-sm">
      <h3 style={{ marginBottom: 10 }}>{title}</h3>
      {rows.length === 0 ? (
        <p className="muted small">Nothing recorded yet.</p>
      ) : (
        <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
          {rows.map((r) => (
            <li
              key={r.key}
              style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid var(--border-soft)' }}
            >
              <span className="small">{r.key}</span>
              <span style={{ color, fontWeight: 700 }}>{r.count}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
