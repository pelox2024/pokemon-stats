import type { ParsedDeckCard } from '../types';
import { uid } from './utils';

// ---------------------------------------------------------------------------
// Best-effort decklist parser. Handles PTCG Live exports, Limitless deck
// builder exports and free-form manual lists. It never throws and never drops
// a line: unrecognized lines are still kept with their raw text.
// ---------------------------------------------------------------------------

const CATEGORY_HEADERS: Record<string, ParsedDeckCard['category']> = {
  pokemon: 'Pokemon',
  pokémon: 'Pokemon',
  trainer: 'Trainer',
  trainers: 'Trainer',
  energy: 'Energy',
};

// e.g. "4 Teal Mask Ogerpon ex TWM 211"  ->  qty / name / setCode / number
// e.g. "2 Iono PAL 185"
// e.g. "1 Professor's Research SVI 189"
// Also tolerates "4x Ultra Ball", "Ultra Ball x4", and bare "Ultra Ball".
const LEADING_QTY = /^(\d+)\s*x?\s+(.*)$/i; // "4 Name", "4x Name"
const TRAILING_QTY = /^(.*?)\s+x\s*(\d+)$/i; // "Name x4"
// Trailing set code + number, e.g. "... TWM 211" or "... PR-SV 141" or "... SV1 23"
const SET_NUMBER = /\s+([A-Z][A-Z0-9-]{1,6})\s+([A-Za-z]?\d+[A-Za-z]?)$/;

function detectCategory(name: string): ParsedDeckCard['category'] {
  const n = name.toLowerCase();
  if (/\benergy\b/.test(n)) return 'Energy';
  return undefined;
}

export interface ParseResult {
  cards: ParsedDeckCard[];
  /** Detected category counts, useful for a quick summary. */
  counts: { Pokemon: number; Trainer: number; Energy: number; Unknown: number };
}

export function parseDecklist(raw: string): ParseResult {
  const lines = raw.split(/\r?\n/);
  const cards: ParsedDeckCard[] = [];
  let currentCategory: ParsedDeckCard['category'] | undefined;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    // Category header lines, e.g. "Pokémon: 22" or "Trainer" or "Energy: 14"
    const headerMatch = line.match(/^([A-Za-zÀ-ÿ]+)\s*:?\s*(\d+)?$/);
    if (headerMatch) {
      const key = headerMatch[1].toLowerCase();
      if (CATEGORY_HEADERS[key]) {
        currentCategory = CATEGORY_HEADERS[key];
        continue;
      }
    }

    // Skip obvious non-card metadata lines.
    if (/^(total cards?|deck|##|\/\/)/i.test(line)) continue;

    let quantity = 1;
    let rest = line;

    const lead = line.match(LEADING_QTY);
    const trail = line.match(TRAILING_QTY);
    if (lead) {
      quantity = parseInt(lead[1], 10);
      rest = lead[2].trim();
    } else if (trail) {
      quantity = parseInt(trail[2], 10);
      rest = trail[1].trim();
    }

    let setCode: string | undefined;
    let number: string | undefined;
    let name = rest;

    const sn = rest.match(SET_NUMBER);
    if (sn) {
      setCode = sn[1];
      number = sn[2];
      name = rest.slice(0, sn.index).trim();
    }

    const category =
      detectCategory(name) ?? currentCategory ?? 'Unknown';

    cards.push({
      id: uid('pc'),
      quantity: isFinite(quantity) && quantity > 0 ? quantity : 1,
      name: name || rawLine.trim(),
      setCode,
      number,
      category,
      rawLine,
    });
  }

  const counts = { Pokemon: 0, Trainer: 0, Energy: 0, Unknown: 0 };
  for (const c of cards) {
    const cat = c.category ?? 'Unknown';
    counts[cat] += c.quantity;
  }

  return { cards, counts };
}

/** Total number of cards (sum of quantities). */
export function totalCardCount(cards: ParsedDeckCard[]): number {
  return cards.reduce((s, c) => s + c.quantity, 0);
}
