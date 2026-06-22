import { useMemo, useState } from 'react';
import { Modal } from './Modal';
import { parseDecklist, findDuplicateNames } from '../lib/decklistParser';
import type { ParsedDeckCard } from '../types';

// ---------------------------------------------------------------------------
// Full-size decklist import experience: large editor, clipboard paste, live
// parse preview, 60-card validation, FR/EN headers, never blocks on unknown
// lines. Returns the raw text + parsed cards to the caller on confirm.
// ---------------------------------------------------------------------------

const CAT_LABEL: Record<string, string> = {
  Pokemon: 'Pokémon',
  Trainer: 'Dresseurs',
  Energy: 'Énergies',
  Unknown: 'Inconnu',
};

export function ImportDecklistModal({
  initial = '',
  onClose,
  onConfirm,
}: {
  initial?: string;
  onClose: () => void;
  onConfirm: (raw: string, cards: ParsedDeckCard[]) => void;
}) {
  const [raw, setRaw] = useState(initial);
  const parsed = useMemo(() => parseDecklist(raw), [raw]);
  const duplicates = useMemo(() => findDuplicateNames(parsed.cards), [parsed.cards]);
  const [clipMsg, setClipMsg] = useState('');

  const total = parsed.total;
  const is60 = total === 60;

  async function paste() {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setRaw(text);
        setClipMsg('Liste collée depuis le presse-papiers.');
        setTimeout(() => setClipMsg(''), 2000);
      }
    } catch {
      setClipMsg('Impossible d’accéder au presse-papiers — colle manuellement (Ctrl/Cmd+V).');
      setTimeout(() => setClipMsg(''), 3500);
    }
  }

  return (
    <Modal
      title="Importer une decklist"
      onClose={onClose}
      wide
      footer={
        <>
          <button className="btn ghost" onClick={onClose}>
            Annuler
          </button>
          <button className="btn primary" onClick={() => onConfirm(raw, parsed.cards)}>
            Utiliser cette liste
          </button>
        </>
      }
    >
      <p className="muted small" style={{ marginTop: 0 }}>
        Colle un export <strong>PTCG Live</strong>, <strong>Limitless</strong> ou une liste manuelle
        (en-têtes français ou anglais). Les lignes non reconnues sont conservées, l’import n’est
        jamais bloqué.
      </p>

      <div className="btn-row" style={{ marginBottom: 10 }}>
        <button className="btn sm" onClick={paste}>
          📋 Coller depuis le presse-papiers
        </button>
        {raw && (
          <button className="btn ghost sm" onClick={() => setRaw('')}>
            Vider
          </button>
        )}
        {clipMsg && <span className="small faint" style={{ alignSelf: 'center' }}>{clipMsg}</span>}
      </div>

      <textarea
        className="decklist-mono"
        value={raw}
        onChange={(e) => setRaw(e.target.value)}
        spellCheck={false}
        style={{ minHeight: 360 }}
        placeholder={'Pokémon: 22\n4 Teal Mask Ogerpon ex TWM 211\n2 Applin PRE 9\n…\n\nTrainer: 24\n4 Lillie\'s Determination MEG 184\n…\n\nEnergy: 14\n14 Grass Energy PK 103'}
      />

      {raw.trim() && (
        <>
          <div className="parse-summary">
            <span className={`parse-pill ${is60 ? 'good' : 'warn'}`}>
              {is60 ? '✓' : '⚠'} {total} cartes détectées
            </span>
            <span className="parse-pill">{parsed.counts.Pokemon} Pokémon</span>
            <span className="parse-pill">{parsed.counts.Trainer} Dresseurs</span>
            <span className="parse-pill">{parsed.counts.Energy} Énergies</span>
            <span className={`parse-pill ${parsed.unknownLines ? 'bad' : 'good'}`}>
              {parsed.unknownLines} ligne{parsed.unknownLines > 1 ? 's' : ''} inconnue
              {parsed.unknownLines > 1 ? 's' : ''}
            </span>
            {duplicates.length > 0 && (
              <span className="parse-pill warn">
                {duplicates.length} doublon{duplicates.length > 1 ? 's' : ''}
              </span>
            )}
          </div>

          {!is60 && (
            <div className="banner warn">
              ⚠ La liste fait {total} cartes — un deck standard en compte 60.
            </div>
          )}

          <div className="table-wrap" style={{ maxHeight: 260, overflowY: 'auto' }}>
            <table>
              <thead>
                <tr>
                  <th className="num">Qté</th>
                  <th>Carte</th>
                  <th>Set</th>
                  <th>N°</th>
                  <th>Catégorie</th>
                </tr>
              </thead>
              <tbody>
                {parsed.cards.map((c) => (
                  <tr key={c.id}>
                    <td className="num">{c.quantity}</td>
                    <td>{c.name}</td>
                    <td className="faint small">{c.setCode ?? '—'}</td>
                    <td className="faint small">{c.number ?? '—'}</td>
                    <td>
                      <span className={`tag ${c.category === 'Unknown' ? 'bad' : ''}`}>
                        {CAT_LABEL[c.category ?? 'Unknown']}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </Modal>
  );
}
