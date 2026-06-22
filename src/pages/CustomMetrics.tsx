import { useState } from 'react';
import { useApp } from '../store/AppContext';
import { PageHeader, EmptyState, Tag } from '../components/ui';
import { Modal } from '../components/Modal';
import { TagInput } from '../components/inputs';
import { METRIC_TYPES, METRIC_SUGGESTIONS } from '../lib/constants';
import {
  createCustomMetric,
  updateCustomMetric,
  deleteCustomMetric,
} from '../db/repository';
import type { CustomMetric, MetricType } from '../types';

const TYPE_LABEL: Record<MetricType, string> = {
  boolean: 'Oui / Non',
  tristate: 'Oui / Partiel / Non',
  number: 'Nombre',
  select: 'Choix unique',
  text: 'Texte libre',
};

export function CustomMetrics() {
  const { customMetrics, decks, versions, deckName, versionName } = useApp();
  const [editing, setEditing] = useState<CustomMetric | 'new' | null>(null);

  const scopeLabel = (m: CustomMetric) => {
    if (m.deckVersionId) return `Version : ${versionName(m.deckVersionId)}`;
    if (m.deckId) return `Deck : ${deckName(m.deckId)}`;
    return 'Global (tous les decks)';
  };

  return (
    <>
      <PageHeader
        title="Métriques personnalisées"
        subtitle="Définissez vos propres jalons de test (ex. « Meganium en jeu T2 ? ») par deck ou par version."
        actions={
          <button className="btn primary" onClick={() => setEditing('new')}>
            ＋ Nouvelle métrique
          </button>
        }
      />

      <div className="banner info">
        💡 Ces métriques apparaissent dans « Ajouter un match » selon le deck et la version choisis,
        puis alimentent vos analyses (winrate quand la métrique est réussie vs ratée).
      </div>

      {customMetrics.length === 0 ? (
        <EmptyState emoji="📏" title="Aucune métrique pour l’instant">
          Créez des jalons propres à vos decks pour comprendre <em>pourquoi</em> vous gagnez ou
          perdez, au-delà du simple score.
        </EmptyState>
      ) : (
        <div className="grid auto">
          {customMetrics.map((m) => (
            <div key={m.id} className="card hover">
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <h3 style={{ margin: 0 }}>{m.name}</h3>
                {m.archived && <Tag variant="warn">Archivée</Tag>}
              </div>
              {m.description && <p className="muted small" style={{ marginTop: 6 }}>{m.description}</p>}
              <div className="tag-list" style={{ margin: '10px 0' }}>
                <Tag variant="primary">{TYPE_LABEL[m.type]}</Tag>
                <Tag variant="purple">{scopeLabel(m)}</Tag>
              </div>
              <div className="btn-row">
                <button className="btn sm" onClick={() => setEditing(m)}>
                  Modifier
                </button>
                <button
                  className="btn sm ghost"
                  onClick={() => updateCustomMetric(m.id, { archived: !m.archived })}
                >
                  {m.archived ? 'Désarchiver' : 'Archiver'}
                </button>
                <button
                  className="btn sm danger"
                  onClick={() => {
                    if (window.confirm(`Supprimer la métrique « ${m.name} » ?`)) {
                      void deleteCustomMetric(m.id);
                    }
                  }}
                >
                  Supprimer
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {editing && (
        <MetricModal
          metric={editing === 'new' ? null : editing}
          decks={decks}
          versions={versions}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}

function MetricModal({
  metric,
  decks,
  versions,
  onClose,
}: {
  metric: CustomMetric | null;
  decks: ReturnType<typeof useApp>['decks'];
  versions: ReturnType<typeof useApp>['versions'];
  onClose: () => void;
}) {
  const [name, setName] = useState(metric?.name ?? '');
  const [description, setDescription] = useState(metric?.description ?? '');
  const [type, setType] = useState<MetricType>(metric?.type ?? 'boolean');
  const [options, setOptions] = useState<string[]>(metric?.options ?? []);
  const [scope, setScope] = useState<'global' | 'deck' | 'version'>(
    metric?.deckVersionId ? 'version' : metric?.deckId ? 'deck' : 'global',
  );
  const [deckId, setDeckId] = useState(metric?.deckId ?? '');
  const [versionId, setVersionId] = useState(metric?.deckVersionId ?? '');
  const [error, setError] = useState('');

  async function save() {
    if (!name.trim()) return setError('Le nom est requis.');
    if (type === 'select' && options.length === 0)
      return setError('Ajoutez au moins une option pour un choix unique.');

    const payload = {
      name: name.trim(),
      description: description.trim() || undefined,
      type,
      options: type === 'select' ? options : undefined,
      deckId: scope === 'deck' ? deckId || undefined : scope === 'version' ? deckId || undefined : undefined,
      deckVersionId: scope === 'version' ? versionId || undefined : undefined,
      archived: metric?.archived ?? false,
    };
    if (scope !== 'global' && !deckId) return setError('Choisissez un deck.');
    if (scope === 'version' && !versionId) return setError('Choisissez une version.');

    if (metric) await updateCustomMetric(metric.id, payload);
    else await createCustomMetric(payload);
    onClose();
  }

  const deckVersions = versions.filter((v) => v.deckId === deckId);

  return (
    <Modal
      title={metric ? 'Modifier la métrique' : 'Nouvelle métrique'}
      onClose={onClose}
      footer={
        <>
          <button className="btn ghost" onClick={onClose}>
            Annuler
          </button>
          <button className="btn primary" onClick={save}>
            Enregistrer
          </button>
        </>
      }
    >
      {error && <div className="banner warn">{error}</div>}

      <div className="field">
        <label>Nom *</label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="ex. Meganium en jeu T2 ?"
          autoFocus
        />
        <div className="chip-pick">
          {METRIC_SUGGESTIONS.filter((s) => s !== name).slice(0, 6).map((s) => (
            <button key={s} type="button" onClick={() => setName(s)}>
              + {s}
            </button>
          ))}
        </div>
      </div>

      <div className="field">
        <label>Description (optionnel)</label>
        <input value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>

      <div className="field">
        <label>Type de réponse</label>
        <select value={type} onChange={(e) => setType(e.target.value as MetricType)}>
          {METRIC_TYPES.map((mt) => (
            <option key={mt.value} value={mt.value}>
              {mt.label}
            </option>
          ))}
        </select>
      </div>

      {type === 'select' && (
        <div className="field">
          <label>Options</label>
          <TagInput tags={options} onChange={setOptions} placeholder="Ajouter une option" />
        </div>
      )}

      <div className="field">
        <label>Portée</label>
        <select value={scope} onChange={(e) => setScope(e.target.value as typeof scope)}>
          <option value="global">Global (tous les decks)</option>
          <option value="deck">Un deck précis</option>
          <option value="version">Une version précise</option>
        </select>
      </div>

      {scope !== 'global' && (
        <div className="field">
          <label>Deck</label>
          <select value={deckId} onChange={(e) => { setDeckId(e.target.value); setVersionId(''); }}>
            <option value="">— choisir —</option>
            {decks.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {scope === 'version' && deckId && (
        <div className="field">
          <label>Version</label>
          <select value={versionId} onChange={(e) => setVersionId(e.target.value)}>
            <option value="">— choisir —</option>
            {deckVersions.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>
        </div>
      )}
    </Modal>
  );
}
