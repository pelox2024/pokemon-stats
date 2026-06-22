import type { ReactNode } from 'react';
import { pct } from '../lib/utils';
import type { MatchResult } from '../types';
import type { WinRecord } from '../lib/stats';

// ---------------------------------------------------------------------------
// Small presentational primitives reused across pages.
// ---------------------------------------------------------------------------

export function StatCard({
  label,
  value,
  sub,
  tone,
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  tone?: 'good' | 'bad';
}) {
  return (
    <div className="stat">
      <div className="label">{label}</div>
      <div className={`value ${tone ?? ''}`}>{value}</div>
      {sub !== undefined && <div className="sub">{sub}</div>}
    </div>
  );
}

export function WinRateBar({ rate }: { rate: number }) {
  const safe = isNaN(rate) ? 0 : Math.max(0, Math.min(1, rate));
  return (
    <div className="wr-cell">
      <span style={{ minWidth: 38 }}>{isNaN(rate) ? '—' : pct(rate)}</span>
      <span className="wr-bar">
        <span style={{ width: `${safe * 100}%` }} />
      </span>
    </div>
  );
}

export function RecordCell({ r }: { r: WinRecord }) {
  return (
    <span className="faint small">
      {r.wins}-{r.losses}
      {r.ties ? `-${r.ties}` : ''}
    </span>
  );
}

export function SampleWarning({
  sample,
  threshold,
}: {
  sample: number;
  threshold: number;
}) {
  if (sample >= threshold) return null;
  return (
    <span className="sample-warning" title={`Based on only ${sample} matches`}>
      ⚠ low sample ({sample})
    </span>
  );
}

export function ResultPill({ result }: { result: MatchResult }) {
  const cls = result === 'Win' ? 'win' : result === 'Loss' ? 'loss' : 'tie';
  const label = result === 'Win' ? 'W' : result === 'Loss' ? 'L' : 'T';
  return <span className={`result-pill ${cls}`}>{label}</span>;
}

export function EmptyState({
  emoji = '✨',
  title,
  children,
}: {
  emoji?: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <div className="emoji">{emoji}</div>
      <h3>{title}</h3>
      {children && <p className="muted">{children}</p>}
    </div>
  );
}

export function Banner({
  tone = 'info',
  children,
}: {
  tone?: 'info' | 'warn' | 'good';
  children: ReactNode;
}) {
  return <div className={`banner ${tone}`}>{children}</div>;
}

export function Tag({
  children,
  variant,
  onRemove,
}: {
  children: ReactNode;
  variant?: 'primary' | 'purple' | 'good' | 'bad' | 'warn';
  onRemove?: () => void;
}) {
  return (
    <span
      className={`tag ${variant ?? ''} ${onRemove ? 'removable' : ''}`}
      onClick={onRemove}
      title={onRemove ? 'Remove' : undefined}
    >
      {children}
      {onRemove && <span aria-hidden>×</span>}
    </span>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="page-header">
      <div>
        <h1>{title}</h1>
        {subtitle && <p className="subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="btn-row">{actions}</div>}
    </div>
  );
}
