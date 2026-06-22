import type { CardRecord } from '../types';
import type { CardApiProvider } from './cardApiProvider';
import { nowIso } from '../lib/utils';

// ---------------------------------------------------------------------------
// TCGdex adapter — https://tcgdex.dev/
// Public REST API, no key required. We still keep real network calls behind
// the Settings "apiEnabled" flag so the app works fully offline by default.
// ---------------------------------------------------------------------------

const BASE = 'https://api.tcgdex.net/v2/en';

interface TcgdexBriefCard {
  id: string;
  localId?: string;
  name: string;
  image?: string;
}

interface TcgdexFullCard {
  id: string;
  localId?: string;
  name: string;
  category?: string;
  types?: string[];
  hp?: number;
  image?: string;
  set?: { id?: string; name?: string };
}

function imageUrl(image?: string): string | undefined {
  if (!image) return undefined;
  // TCGdex returns a base image path; append quality + extension.
  return `${image}/high.png`;
}

export const tcgdexProvider: CardApiProvider = {
  name: 'tcgdex',
  async searchByName(query, signal): Promise<CardRecord[]> {
    const url = `${BASE}/cards?name=like:${encodeURIComponent(query)}`;
    const res = await fetch(url, { signal });
    if (!res.ok) throw new Error(`TCGdex error ${res.status}`);
    const brief = (await res.json()) as TcgdexBriefCard[];
    // Brief results lack details; hydrate the first handful for richer cards.
    const top = brief.slice(0, 12);
    const detailed = await Promise.all(
      top.map(async (b) => {
        try {
          const r = await fetch(`${BASE}/cards/${b.id}`, { signal });
          if (!r.ok) throw new Error();
          return (await r.json()) as TcgdexFullCard;
        } catch {
          return { id: b.id, name: b.name, image: b.image } as TcgdexFullCard;
        }
      }),
    );
    return detailed.map((c) => normalize(c));
  },
};

function normalize(c: TcgdexFullCard): CardRecord {
  return {
    id: `tcgdex:${c.id}`,
    provider: 'tcgdex',
    providerId: c.id,
    name: c.name,
    category: c.category,
    types: c.types,
    hp: c.hp != null ? String(c.hp) : undefined,
    setId: c.set?.id,
    setName: c.set?.name,
    number: c.localId,
    imageUrl: imageUrl(c.image),
    raw: c,
    updatedAt: nowIso(),
  };
}
