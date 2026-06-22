import type { CardRecord } from '../types';

// ---------------------------------------------------------------------------
// Card API adapter interface. The app is designed around swappable providers
// so a different data source can be plugged in later without touching the UI.
// V1 ships with TCGdex + ScryDex adapters and a "none" mode (fully manual).
// ---------------------------------------------------------------------------

export type ProviderName = 'tcgdex' | 'scrydex' | 'none';

export interface CardApiProvider {
  readonly name: Exclude<ProviderName, 'none'>;
  /** Search cards by (partial) name. Returns normalized CardRecords. */
  searchByName(query: string, signal?: AbortSignal): Promise<CardRecord[]>;
}

export class ApiDisabledError extends Error {
  constructor() {
    super('Card API is disabled. Enable a provider in Settings to fetch cards.');
    this.name = 'ApiDisabledError';
  }
}
