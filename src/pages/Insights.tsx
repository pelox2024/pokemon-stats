import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../store/AppContext';
import { FilterBar } from '../components/FilterBar';
import { PageHeader, EmptyState } from '../components/ui';
import { generateInsights } from '../lib/insights';

const TONE_ICON: Record<string, string> = {
  good: '✅',
  bad: '⚠️',
  warning: '🔸',
  neutral: '💡',
};

export function Insights() {
  const { filteredMatches, matches, decks, versions, archetypes, threshold } = useApp();

  const insights = useMemo(
    () =>
      generateInsights({
        matches: filteredMatches,
        decks,
        versions,
        archetypes,
        threshold,
      }),
    [filteredMatches, decks, versions, archetypes, threshold],
  );

  return (
    <>
      <PageHeader
        title="Insights"
        subtitle="Automatic, plain-language read-outs of your training data."
      />
      <FilterBar />

      {matches.length === 0 ? (
        <EmptyState emoji="💡" title="No data to analyse yet">
          Add matches or <Link to="/export">load demo data</Link> to generate insights.
        </EmptyState>
      ) : insights.length === 0 ? (
        <EmptyState emoji="🌱" title="Not enough matches yet">
          Record a few more matches (these filters give too little data) and insights will appear.
        </EmptyState>
      ) : (
        <div className="grid" style={{ gap: 12 }}>
          {insights.map((ins) => (
            <div key={ins.id} className={`insight ${ins.tone}`}>
              <span className="dot">{TONE_ICON[ins.tone]}</span>
              <div>{ins.text}</div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
