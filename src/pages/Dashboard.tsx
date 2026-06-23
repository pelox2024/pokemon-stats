import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  CartesianGrid,
} from 'recharts';
import { useApp } from '../store/AppContext';
import { FilterBar } from '../components/FilterBar';
import { SampleWarning } from '../components/ui';
import {
  tally,
  winRateByDeck,
  winRateByDeckVersion,
  winRateByMatchup,
  winRateGoingFirst,
  winRateGoingSecond,
  setupSuccessRate,
  topLossReasons,
  winRateTrend,
  type GroupedWinRecord,
} from '../lib/stats';
import { coachRead } from '../lib/coach';
import { generateInsights, nextTestRecommendation } from '../lib/insights';
import { pct } from '../lib/utils';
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
  const setup = useMemo(() => setupSuccessRate(m), [m]);
  const trend = useMemo(() => winRateTrend(m), [m]);
  const coach = useMemo(() => coachRead(m, { archetypeName, threshold }), [m, archetypeName, threshold]);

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
  const bestVersion = [...byVersion]
    .filter((v) => !isNaN(v.winRate))
    .sort((a, b) => b.winRate - a.winRate)[0];
  const topMatchup = byMatchup[0];
  const topLoss = topLossReasons(m, 1)[0];
  const activeVersion = settings.activeVersionId
    ? versions.find((v) => v.id === settings.activeVersionId)
    : undefined;

  const wrTone = isNaN(overall.winRate) ? 'flat' : overall.winRate >= 0.5 ? 'good' : 'bad';

  return (
    <>
      {/* ---------------- Premium hero ---------------- */}
      <header className="ps-hero">
        <div className="hero-grid">
          <div className="hero-copy">
            <div className="status-pill">
              <span className="dot" /> Local-first · 100 % hors-ligne
            </div>
            <h1 className="display">
              Poké<b>Sight</b>
            </h1>
            <p className="slogan">Ne devinez plus. Analysez.</p>
            <p className="lede">
              Décortiquez vos match-ups, comparez vos versions et préparez vos tournois avec des
              données chirurgicales — un match logué en 30 secondes, des réponses immédiates.
            </p>
            <div className="tag-row">
              <span className="tag-chip">Tour 1 vs Tour 2</span>
              <span className="tag-chip">Réussite du setup</span>
              <span className="tag-chip">Lecture de match-up</span>
              <span className="tag-chip">Prep tournoi</span>
            </div>
            <div className="hero-actions">
              <Link to="/add" className="btn primary lg">
                ＋ Logger un match
              </Link>
              <Link to="/versions" className="btn lg">
                Créer une version
              </Link>
            </div>
          </div>

          <Gauge rate={overall.winRate} tone={wrTone} record={`${overall.wins}-${overall.losses}${overall.ties ? `-${overall.ties}` : ''}`} />
        </div>
        <div className="hero-divider" />
      </header>

      <FilterBar />

      {m.length === 0 ? (
        <div className="empty-state">
          <div className="emoji">🔍</div>
          <h3>Aucun match ne correspond à ces filtres</h3>
        </div>
      ) : (
        <>
          {/* ---------------- Coach read ---------------- */}
          <section className="coach">
            <div className="coach-head">
              <span className="ico">🧭</span>
              <span className="ttl">Lecture de la session</span>
              <span className="coach-confidence">confiance · {coach.confidence}</span>
            </div>
            <p className="coach-copy">{coach.body}</p>
          </section>

          {/* ---------------- Pro KPI strip ---------------- */}
          <div className="pro-strip">
            <ProCard
              ico="🎯"
              label="Winrate global"
              value={pct(overall.winRate)}
              sub={`${overall.wins}V · ${overall.losses}D${overall.ties ? ` · ${overall.ties}N` : ''}`}
              tone={isNaN(overall.winRate) ? undefined : overall.winRate >= 0.5 ? 'good' : 'bad'}
            />
            <ProCard ico="🃏" label="Matchs joués" value={String(overall.total)} sub={`${decks.length} decks · ${versions.length} versions`} />
            <ProCard
              ico="①"
              label="En commençant"
              value={pct(first.winRate)}
              sub={`${first.total} games`}
              tone={isNaN(first.winRate) ? undefined : first.winRate >= 0.5 ? 'good' : 'bad'}
            />
            <ProCard
              ico="②"
              label="En jouant second"
              value={pct(second.winRate)}
              sub={`${second.total} games`}
              tone={isNaN(second.winRate) ? undefined : second.winRate >= 0.5 ? 'good' : 'bad'}
            />
            <ProCard
              ico="⚡"
              label="Setup réussi"
              value={isNaN(setup) ? '—' : pct(setup)}
              sub="board posé tôt"
              tone={isNaN(setup) ? undefined : setup >= 0.5 ? 'good' : 'warn'}
            />
            <ProCard small ico="⚠" label="Problème principal" value={topLoss ? topLoss.key : '—'} sub={topLoss ? `${topLoss.count} défaites` : 'aucune donnée'} tone={topLoss ? 'bad' : undefined} />
          </div>

          {/* ---------------- Trend ---------------- */}
          <div className="section-head">
            <span className="kicker">Évolution du winrate</span>
            <span className="rule" />
          </div>
          <div className="card">
            {trend.length < 2 ? (
              <p className="muted small">Pas encore assez de matchs pour tracer une tendance.</p>
            ) : (
              <ResponsiveContainer width="100%" height={230}>
                <AreaChart
                  data={trend.map((p) => ({ ...p, wr: isNaN(p.winRate) ? null : Math.round(p.winRate * 100) }))}
                  margin={{ left: -16, right: 8, top: 8 }}
                >
                  <defs>
                    <linearGradient id="wrFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.45} />
                      <stop offset="100%" stopColor="#3b82f6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="rgba(255,255,255,0.06)" />
                  <XAxis dataKey="label" tick={{ fill: '#6f7894', fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fill: '#6f7894', fontSize: 11 }} unit="%" />
                  <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [`${v}%`, 'Winrate cumulé']} />
                  <Area type="monotone" dataKey="wr" stroke="#6d8bff" strokeWidth={2.5} fill="url(#wrFill)" dot={false} connectNulls />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* ---------------- Insights ---------------- */}
          {insights.length > 0 && (
            <>
              <div className="section-head">
                <span className="kicker">À retenir</span>
                <span className="rule" />
                <Link to="/insights" className="more">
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

          {reco && (
            <div className="card hover" style={{ marginTop: 16, borderLeft: '3px solid var(--theme-2)' }}>
              <div className="label faint" style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                🧪 Prochain test recommandé
              </div>
              <p style={{ margin: '8px 0 0', fontSize: '1rem' }}>{reco}</p>
            </div>
          )}

          {/* ---------------- Rankings ---------------- */}
          <div className="section-head">
            <span className="kicker">Classements</span>
            <span className="rule" />
            <Link to="/decks" className="more">
              Gérer les decks →
            </Link>
          </div>
          <div className="grid cols-2">
            <RankList title="Winrate par deck" rows={byDeck} nameOf={deckName} threshold={threshold} />
            <RankList title="Winrate par version" rows={byVersion} nameOf={versionName} threshold={threshold} />
          </div>

          {/* ---------------- Match-ups ---------------- */}
          <div className="section-head">
            <span className="kicker">Winrate par match-up</span>
            <span className="rule" />
            <Link to="/matchups" className="more">
              Fiches de prep →
            </Link>
          </div>
          <div className="card">
            {byMatchup.length === 0 ? (
              <p className="muted">Aucune donnée de match-up.</p>
            ) : (
              <MatchupChart rows={byMatchup} nameOf={archetypeName} />
            )}
          </div>

          {/* Footer quick facts */}
          <div className="pro-strip" style={{ marginTop: 22 }}>
            <ProCard small ico="🃏" label="Deck le plus joué" value={topDeck ? deckName(topDeck.key) : '—'} sub={topDeck ? `${topDeck.total} matchs · ${pct(topDeck.winRate)}` : ''} />
            <ProCard small ico="🧬" label="Meilleure version" value={bestVersion ? versionName(bestVersion.key) : '—'} sub={bestVersion ? pct(bestVersion.winRate) : ''} tone={bestVersion ? 'good' : undefined} />
            <ProCard small ico="⚔" label="Match-up fréquent" value={topMatchup ? archetypeName(topMatchup.key) : '—'} sub={topMatchup ? `${topMatchup.total} matchs · ${pct(topMatchup.winRate)}` : ''} />
            {activeVersion && <ProCard small ico="📌" label="Version active" value={activeVersion.name} sub="présélectionnée à la saisie" />}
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

// ---------------------------------------------------------------------------
// Circular win-rate gauge (SVG ring with energy-gradient stroke).
// ---------------------------------------------------------------------------
function Gauge({ rate, tone, record }: { rate: number; tone: string; record: string }) {
  const R = 84;
  const C = 2 * Math.PI * R;
  const safe = isNaN(rate) ? 0 : Math.max(0, Math.min(1, rate));
  const offset = C * (1 - safe);
  return (
    <div className="gauge" role="img" aria-label={`Winrate global ${isNaN(rate) ? 'indisponible' : pct(rate)}`}>
      <svg viewBox="0 0 200 200">
        <defs>
          <linearGradient id="gaugeGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f7c948" />
            <stop offset="100%" stopColor="#3b82f6" />
          </linearGradient>
        </defs>
        <circle cx="100" cy="100" r={R} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="12" />
        {!isNaN(rate) && (
          <circle
            cx="100"
            cy="100"
            r={R}
            fill="none"
            stroke="url(#gaugeGrad)"
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={C}
            strokeDashoffset={offset}
            style={{ transition: 'stroke-dashoffset 800ms cubic-bezier(0.2,0.8,0.2,1)' }}
          />
        )}
      </svg>
      <div className="gauge-inner">
        <div className={`gauge-num ${tone}`}>{isNaN(rate) ? '—' : pct(rate)}</div>
        <div className="gauge-label">winrate</div>
        <div className="gauge-sub">{record}</div>
      </div>
    </div>
  );
}

function ProCard({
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
  tone?: 'good' | 'bad' | 'warn';
  small?: boolean;
}) {
  return (
    <div className={`pro-card ${tone ?? ''}`}>
      <div className="pc-label">
        <span>{ico}</span>
        {label}
      </div>
      <div className={`pc-value ${small ? 'sm' : ''}`}>{value}</div>
      {sub !== undefined && <div className="pc-sub">{sub}</div>}
    </div>
  );
}

function RankList({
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
  const ranked = rows.filter((r) => !isNaN(r.winRate)).slice(0, 6);
  return (
    <div className="card">
      <h3 style={{ marginBottom: 14 }}>{title}</h3>
      {ranked.length === 0 ? (
        <p className="muted small">Aucune donnée.</p>
      ) : (
        <div className="rank">
          {ranked.map((r) => {
            const good = r.winRate >= 0.5;
            return (
              <div key={r.key} className="rank-row">
                <span className="rank-name">
                  {nameOf(r.key)} <SampleWarning sample={r.total} threshold={threshold} />
                </span>
                <span className="rank-meta">
                  {pct(r.winRate)} · {r.wins}-{r.losses}
                  {r.ties ? `-${r.ties}` : ''}
                </span>
                <span className="rank-track">
                  <span className={`rank-fill ${good ? 'good' : 'bad'}`} style={{ width: `${Math.max(4, r.winRate * 100)}%` }} />
                </span>
              </div>
            );
          })}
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
