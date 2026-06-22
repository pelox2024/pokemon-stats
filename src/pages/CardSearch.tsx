import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../store/AppContext';
import { PageHeader, EmptyState, Banner, Tag } from '../components/ui';
import { searchCards, getCachedCardCount } from '../api/cardCache';
import { t } from '../i18n/fr';
import type { CardRecord } from '../types';

export function CardSearch() {
  const { settings } = useApp();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<CardRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [warning, setWarning] = useState<string | undefined>();
  const [source, setSource] = useState<'api' | 'cache' | null>(null);
  const [cacheCount, setCacheCount] = useState(0);

  useEffect(() => {
    void getCachedCardCount().then(setCacheCount);
  }, [results]);

  async function run(e: React.FormEvent) {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    setWarning(undefined);
    const outcome = await searchCards(query.trim());
    setResults(outcome.cards);
    setSource(outcome.source);
    setWarning(outcome.warning);
    setLoading(false);
  }

  return (
    <>
      <PageHeader
        title={t.nav.cards}
        subtitle="Recherchez des cartes via l’API optionnelle. Les résultats sont mis en cache localement."
      />

      {!settings.apiEnabled && (
        <Banner tone="info">
          L’API de cartes est désactivée par défaut — l’app fonctionne parfaitement sans. Activez un
          fournisseur dans les <Link to="/settings">Réglages</Link> pour récupérer les données (image,
          type, set). En attendant, la recherche renvoie uniquement les cartes en cache local.
        </Banner>
      )}

      <form className="row" onSubmit={run} style={{ marginBottom: 20 }}>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Nom de carte… ex. Hydrapple, Iono, Boss’s Orders"
        />
        <button className="btn primary" type="submit" disabled={loading}>
          {loading ? 'Recherche…' : 'Rechercher'}
        </button>
      </form>

      <div className="faint small" style={{ marginBottom: 12 }}>
        Fournisseur : <strong>{settings.apiEnabled ? settings.apiProvider : 'désactivé'}</strong> ·
        cartes en cache : {cacheCount}
        {source && ` · derniers résultats : ${source === 'api' ? 'API' : 'cache'}`}
      </div>

      {warning && <Banner tone="warn">{warning}</Banner>}

      {results.length === 0 ? (
        <EmptyState emoji="🔍" title="Aucun résultat pour l’instant">
          Recherchez un nom de carte ci-dessus.
        </EmptyState>
      ) : (
        <div className="grid auto">
          {results.map((c) => (
            <div key={c.id} className="card pad-sm hover">
              <div className="row" style={{ alignItems: 'flex-start', gap: 12 }}>
                {c.imageUrl ? (
                  <img src={c.imageUrl} alt={c.name} style={{ width: 80, borderRadius: 8 }} loading="lazy" />
                ) : (
                  <div style={{ width: 80, height: 110, borderRadius: 8, background: 'var(--glass-strong)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22 }}>🃏</div>
                )}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <strong>{c.name}</strong>
                  <div className="tag-list" style={{ margin: '6px 0' }}>
                    {c.category && <Tag>{c.category}</Tag>}
                    {c.hp && <Tag>PV {c.hp}</Tag>}
                    {(c.types ?? []).map((ty) => (<Tag key={ty} variant="primary">{ty}</Tag>))}
                  </div>
                  <div className="faint small">{c.setName ?? c.setId ?? ''} {c.number ? `· ${c.number}` : ''}</div>
                  <div className="faint small">via {c.provider}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
