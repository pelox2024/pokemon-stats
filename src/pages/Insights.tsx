import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../store/AppContext';
import { FilterBar } from '../components/FilterBar';
import { PageHeader, EmptyState } from '../components/ui';
import { generateInsights } from '../lib/insights';
import { t } from '../i18n/fr';

const TONE_ICON: Record<string, string> = {
  good: '✅',
  bad: '⚠️',
  warning: '🔸',
  neutral: '💡',
};

const PRIORITY_LABEL: Record<string, string> = {
  high: 'Priorité haute',
  medium: 'À surveiller',
  low: 'Info',
};

export function Insights() {
  const { filteredMatches, matches, decks, versions, archetypes, threshold } = useApp();

  const insights = useMemo(
    () => generateInsights({ matches: filteredMatches, decks, versions, archetypes, threshold }),
    [filteredMatches, decks, versions, archetypes, threshold],
  );

  const high = insights.filter((i) => i.priority === 'high');
  const rest = insights.filter((i) => i.priority !== 'high');

  return (
    <>
      <PageHeader
        title={t.nav.analysis}
        subtitle="Lectures automatiques et actionnables de vos données d’entraînement."
      />
      <FilterBar />

      {matches.length === 0 ? (
        <EmptyState emoji="💡" title="Aucune donnée à analyser">
          Ajoutez des matchs ou <Link to="/export">chargez les données de démonstration</Link> pour
          générer des analyses.
        </EmptyState>
      ) : insights.length === 0 ? (
        <EmptyState emoji="🌱" title="Pas encore assez de matchs">
          Enregistrez quelques matchs de plus (ces filtres donnent trop peu de données) et les
          analyses apparaîtront.
        </EmptyState>
      ) : (
        <>
          {high.length > 0 && (
            <>
              <h2 style={{ marginBottom: 12 }}>Priorités</h2>
              <div className="grid" style={{ gap: 12, marginBottom: 24 }}>
                {high.map((ins) => (
                  <InsightCard key={ins.id} ins={ins} />
                ))}
              </div>
            </>
          )}
          <h2 style={{ marginBottom: 12 }}>Autres observations</h2>
          <div className="grid" style={{ gap: 12 }}>
            {rest.map((ins) => (
              <InsightCard key={ins.id} ins={ins} />
            ))}
          </div>
        </>
      )}
    </>
  );
}

function InsightCard({ ins }: { ins: ReturnType<typeof generateInsights>[number] }) {
  return (
    <div className={`insight ${ins.tone}`}>
      <span className="dot">{TONE_ICON[ins.tone]}</span>
      <div>
        <span className={`priority-badge ${ins.priority}`}>{PRIORITY_LABEL[ins.priority]}</span>
        <div>{ins.text}</div>
      </div>
    </div>
  );
}
