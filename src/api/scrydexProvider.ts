import type { CardRecord } from '../types';
import type { CardApiProvider } from './cardApiProvider';
import { nowIso } from '../lib/utils';

// ---------------------------------------------------------------------------
// ScryDex adapter — https://scrydex.com/
// ScryDex requires an API key + team id, which we deliberately do NOT bundle.
// The adapter is wired up and ready, but real calls only fire when the user
// supplies credentials at runtime (Settings) AND enables the API. With no
// credentials it throws a friendly error and the app keeps working manually.
//
// NOTE: depending on plan, ScryDex may enforce server-side usage and CORS.
// This is intentionally left as a ready-but-disabled integration for V1.
// ---------------------------------------------------------------------------

const BASE = 'https://api.scrydex.com/pokemon/v1';

interface ScrydexCard {
  id: string;
  name: string;
  supertype?: string;
  types?: string[];
  hp?: string;
  number?: string;
  images?: { small?: string; large?: string };
  expansion?: { id?: string; name?: string };
}

export interface ScrydexCredentials {
  apiKey: string;
  teamId: string;
}

export function makeScrydexProvider(creds?: ScrydexCredentials): CardApiProvider {
  return {
    name: 'scrydex',
    async searchByName(query, signal): Promise<CardRecord[]> {
      if (!creds?.apiKey || !creds?.teamId) {
        throw new Error(
          'ScryDex requires an API key and team id. Add them in Settings to enable this provider.',
        );
      }
      const url = `${BASE}/cards?q=${encodeURIComponent(`name:"${query}"`)}`;
      const res = await fetch(url, {
        signal,
        headers: {
          'X-Api-Key': creds.apiKey,
          'X-Team-ID': creds.teamId,
        },
      });
      if (!res.ok) throw new Error(`ScryDex error ${res.status}`);
      const json = (await res.json()) as { data?: ScrydexCard[] };
      return (json.data ?? []).map(normalize);
    },
  };
}

function normalize(c: ScrydexCard): CardRecord {
  return {
    id: `scrydex:${c.id}`,
    provider: 'scrydex',
    providerId: c.id,
    name: c.name,
    category: c.supertype,
    types: c.types,
    hp: c.hp,
    setId: c.expansion?.id,
    setName: c.expansion?.name,
    number: c.number,
    imageUrl: c.images?.large ?? c.images?.small,
    raw: c,
    updatedAt: nowIso(),
  };
}
