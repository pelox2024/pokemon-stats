import { db } from '../db/db';
import type { CardRecord } from '../types';
import { getSettings } from '../db/db';
import {
  type CardApiProvider,
  type ProviderName,
  ApiDisabledError,
} from './cardApiProvider';
import { tcgdexProvider } from './tcgdexProvider';
import { makeScrydexProvider } from './scrydexProvider';

// ---------------------------------------------------------------------------
// Card cache + provider resolver. Fetched cards are persisted to IndexedDB so
// the app does not depend on the network for previously-seen cards. The cache
// is also used as a fallback search when the API is disabled or fails.
// ---------------------------------------------------------------------------

function resolveProvider(name: ProviderName): CardApiProvider | null {
  if (name === 'tcgdex') return tcgdexProvider;
  if (name === 'scrydex') return makeScrydexProvider(); // credentials added at runtime
  return null;
}

export async function cacheCards(cards: CardRecord[]): Promise<void> {
  if (!cards.length) return;
  await db.cards.bulkPut(cards);
}

export async function searchCachedCards(query: string): Promise<CardRecord[]> {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const all = await db.cards.toArray();
  return all.filter((c) => c.name.toLowerCase().includes(q)).slice(0, 50);
}

export interface SearchOutcome {
  cards: CardRecord[];
  source: 'api' | 'cache';
  /** Present when the API was attempted but failed (network/CORS/etc.). */
  warning?: string;
}

/**
 * Search cards. When the API is enabled, query the provider, cache results and
 * return them. On failure (or when disabled) fall back to the local cache and
 * surface a discreet warning instead of throwing.
 */
export async function searchCards(query: string): Promise<SearchOutcome> {
  const settings = await getSettings();
  const provider = settings.apiEnabled ? resolveProvider(settings.apiProvider) : null;

  if (!provider) {
    const cached = await searchCachedCards(query);
    return {
      cards: cached,
      source: 'cache',
      warning: settings.apiEnabled
        ? undefined
        : new ApiDisabledError().message,
    };
  }

  try {
    const cards = await provider.searchByName(query);
    await cacheCards(cards);
    return { cards, source: 'api' };
  } catch (err) {
    const cached = await searchCachedCards(query);
    return {
      cards: cached,
      source: 'cache',
      warning:
        err instanceof Error
          ? `Card API unavailable (${err.message}). Showing cached results.`
          : 'Card API unavailable. Showing cached results.',
    };
  }
}

export async function getCachedCardCount(): Promise<number> {
  return db.cards.count();
}
