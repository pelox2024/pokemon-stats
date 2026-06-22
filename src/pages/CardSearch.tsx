import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../store/AppContext';
import { PageHeader, EmptyState, Banner, Tag } from '../components/ui';
import { searchCards, getCachedCardCount } from '../api/cardCache';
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
        title="Card Search"
        subtitle="Look up cards via the optional card API. Results are cached locally."
      />

      {!settings.apiEnabled && (
        <Banner tone="info">
          The card API is disabled by default — the app works fully without it. Enable a provider in{' '}
          <Link to="/settings">Settings</Link> to fetch live card data (image, type, set). Until then,
          search returns locally cached cards only.
        </Banner>
      )}

      <form className="row" onSubmit={run} style={{ marginBottom: 20 }}>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search card name… e.g. Hydrapple, Iono, Boss's Orders"
        />
        <button className="btn primary" type="submit" disabled={loading}>
          {loading ? 'Searching…' : 'Search'}
        </button>
      </form>

      <div className="faint small" style={{ marginBottom: 12 }}>
        Provider: <strong>{settings.apiEnabled ? settings.apiProvider : 'disabled'}</strong> · cached
        cards: {cacheCount}
        {source && ` · last results from ${source}`}
      </div>

      {warning && <Banner tone="warn">{warning}</Banner>}

      {results.length === 0 ? (
        <EmptyState emoji="🔍" title="No results yet">
          Search for a card name above.
        </EmptyState>
      ) : (
        <div className="grid auto">
          {results.map((c) => (
            <div key={c.id} className="card pad-sm">
              <div className="row" style={{ alignItems: 'flex-start', gap: 12 }}>
                {c.imageUrl ? (
                  <img
                    src={c.imageUrl}
                    alt={c.name}
                    style={{ width: 80, borderRadius: 6 }}
                    loading="lazy"
                  />
                ) : (
                  <div
                    style={{
                      width: 80,
                      height: 110,
                      borderRadius: 6,
                      background: 'var(--bg-elev-2)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 22,
                    }}
                  >
                    🃏
                  </div>
                )}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <strong>{c.name}</strong>
                  <div className="tag-list" style={{ margin: '6px 0' }}>
                    {c.category && <Tag>{c.category}</Tag>}
                    {c.hp && <Tag>HP {c.hp}</Tag>}
                    {(c.types ?? []).map((t) => (
                      <Tag key={t} variant="primary">
                        {t}
                      </Tag>
                    ))}
                  </div>
                  <div className="faint small">
                    {c.setName ?? c.setId ?? ''} {c.number ? `· ${c.number}` : ''}
                  </div>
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
