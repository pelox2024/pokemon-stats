import type { ParsedDeckCard } from '../types';
import { uid } from './utils';

// ---------------------------------------------------------------------------
// Best-effort decklist parser. Handles PTCG Live exports, Limitless deck
// builder exports and free-form manual lists. It never throws and never drops
// a line: unrecognized lines are still kept with their raw text.
// ---------------------------------------------------------------------------

// Headers in English AND French (PTCG Live / Limitless / manual).
const CATEGORY_HEADERS: Record<string, ParsedDeckCard['category']> = {
  pokemon: 'Pokemon',
  pokémon: 'Pokemon',
  pokemons: 'Pokemon',
  pokémons: 'Pokemon',
  trainer: 'Trainer',
  trainers: 'Trainer',
  dresseur: 'Trainer',
  dresseurs: 'Trainer',
  energy: 'Energy',
  énergie: 'Energy',
  energie: 'Energy',
  énergies: 'Energy',
  energies: 'Energy',
};

function detectEnergyName(name: string): boolean {
  return /\b(energy|énergie|energie)\b/i.test(name);
}

// e.g. "4 Teal Mask Ogerpon ex TWM 211"  ->  qty / name / setCode / number
// e.g. "2 Iono PAL 185"
// e.g. "1 Professor's Research SVI 189"
// Also tolerates "4x Ultra Ball", "Ultra Ball x4", and bare "Ultra Ball".
const LEADING_QTY = /^(\d+)\s*x?\s+(.*)$/i; // "4 Name", "4x Name"
const TRAILING_QTY = /^(.*?)\s+x\s*(\d+)$/i; // "Name x4"
// Trailing set code + number, e.g. "... TWM 211" or "... PR-SV 141" or "... SV1 23"
const SET_NUMBER = /\s+([A-Z][A-Z0-9-]{1,6})\s+([A-Za-z]?\d+[A-Za-z]?)$/;

function detectCategory(name: string): ParsedDeckCard['category'] {
  if (detectEnergyName(name)) return 'Energy';
  return undefined;
}

/**
 * Match a section header such as "Pokémon: 22", "Trainer", "Énergie : 14",
 * "Carte Énergie", "Energy Cards". Returns the resolved category or undefined.
 */
function matchHeader(line: string): ParsedDeckCard['category'] | undefined {
  // A header has no leading quantity and ends optionally with ": <n>".
  const m = line.match(/^([A-Za-zÀ-ÿ' ]+?)\s*:?\s*(\d+)?$/);
  if (!m) return undefined;
  if (/^\d/.test(line)) return undefined; // lines starting with a number are cards
  const words = m[1].toLowerCase().trim().split(/\s+/);
  for (const w of words) {
    if (CATEGORY_HEADERS[w]) return CATEGORY_HEADERS[w];
  }
  return undefined;
}

export interface ParseResult {
  cards: ParsedDeckCard[];
  /** Detected category counts, useful for a quick summary. */
  counts: { Pokemon: number; Trainer: number; Energy: number; Unknown: number };
  total: number;
  unknownLines: number;
}

export function parseDecklist(raw: string): ParseResult {
  const lines = raw.split(/\r?\n/);
  const cards: ParsedDeckCard[] = [];
  let currentCategory: ParsedDeckCard['category'] | undefined;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    // Category header lines (FR/EN, with or without a count).
    const header = matchHeader(line);
    if (header) {
      currentCategory = header;
      continue;
    }

    // Skip obvious non-card metadata lines.
    if (/^(total cards?|total|deck|##|\/\/)/i.test(line)) continue;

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
  const total = counts.Pokemon + counts.Trainer + counts.Energy + counts.Unknown;
  const unknownLines = cards.filter((c) => (c.category ?? 'Unknown') === 'Unknown').length;

  return { cards, counts, total, unknownLines };
}

/** Total number of cards (sum of quantities). */
export function totalCardCount(cards: ParsedDeckCard[]): number {
  return cards.reduce((s, c) => s + c.quantity, 0);
}

function cardKey(c: ParsedDeckCard): string {
  // Group by name only (ignores set/number) so reprints collapse together.
  return c.name.trim().toLowerCase();
}

/** Lines whose card name appears more than once (potential merge candidates). */
export function findDuplicateNames(cards: ParsedDeckCard[]): string[] {
  const seen = new Map<string, number>();
  for (const c of cards) seen.set(cardKey(c), (seen.get(cardKey(c)) ?? 0) + 1);
  return Array.from(seen.entries())
    .filter(([, n]) => n > 1)
    .map(([k]) => k);
}

export interface DeckDiffEntry {
  name: string;
  from: number;
  to: number;
}

export interface DeckDiff {
  added: DeckDiffEntry[];
  removed: DeckDiffEntry[];
  changed: DeckDiffEntry[];
}

/** Compare two parsed decklists, grouping by card name. */
export function diffDecklists(a: ParsedDeckCard[], b: ParsedDeckCard[]): DeckDiff {
  const mapA = new Map<string, { name: string; qty: number }>();
  const mapB = new Map<string, { name: string; qty: number }>();
  for (const c of a) {
    const k = cardKey(c);
    mapA.set(k, { name: c.name, qty: (mapA.get(k)?.qty ?? 0) + c.quantity });
  }
  for (const c of b) {
    const k = cardKey(c);
    mapB.set(k, { name: c.name, qty: (mapB.get(k)?.qty ?? 0) + c.quantity });
  }
  const keys = new Set([...mapA.keys(), ...mapB.keys()]);
  const diff: DeckDiff = { added: [], removed: [], changed: [] };
  for (const k of keys) {
    const from = mapA.get(k)?.qty ?? 0;
    const to = mapB.get(k)?.qty ?? 0;
    const name = mapB.get(k)?.name ?? mapA.get(k)?.name ?? k;
    if (from === 0 && to > 0) diff.added.push({ name, from, to });
    else if (to === 0 && from > 0) diff.removed.push({ name, from, to });
    else if (from !== to) diff.changed.push({ name, from, to });
  }
  const byName = (x: DeckDiffEntry, y: DeckDiffEntry) => x.name.localeCompare(y.name);
  diff.added.sort(byName);
  diff.removed.sort(byName);
  diff.changed.sort(byName);
  return diff;
}
