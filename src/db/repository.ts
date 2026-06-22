import { db } from './db';
import type {
  CustomMetric,
  Deck,
  DeckVersion,
  Match,
  OpponentArchetype,
  TestSession,
} from '../types';
import { uid, nowIso } from '../lib/utils';

// ---------------------------------------------------------------------------
// Thin CRUD helpers that stamp timestamps/ids. Pages call these instead of
// touching Dexie tables directly, keeping create/update logic in one place.
// ---------------------------------------------------------------------------

// --- Decks ----------------------------------------------------------------
export async function createDeck(
  data: Omit<Deck, 'id' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  const id = uid('deck');
  const ts = nowIso();
  await db.decks.put({ ...data, id, createdAt: ts, updatedAt: ts });
  return id;
}

export async function updateDeck(id: string, patch: Partial<Deck>): Promise<void> {
  const current = await db.decks.get(id);
  if (!current) return;
  await db.decks.put({ ...current, ...patch, id, updatedAt: nowIso() });
}

export async function deleteDeck(id: string): Promise<void> {
  // Cascade: remove versions and matches that reference this deck.
  await db.transaction('rw', [db.decks, db.deckVersions, db.matches], async () => {
    await db.decks.delete(id);
    const versions = await db.deckVersions.where('deckId').equals(id).toArray();
    await db.deckVersions.where('deckId').equals(id).delete();
    const versionIds = new Set(versions.map((v) => v.id));
    const matches = await db.matches.where('deckId').equals(id).toArray();
    await db.matches.bulkDelete(
      matches.filter((m) => m.deckId === id || versionIds.has(m.deckVersionId)).map((m) => m.id),
    );
  });
}

// --- Deck versions --------------------------------------------------------
export async function createVersion(
  data: Omit<DeckVersion, 'id' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  const id = uid('ver');
  const ts = nowIso();
  await db.deckVersions.put({ ...data, id, createdAt: ts, updatedAt: ts });
  return id;
}

export async function updateVersion(
  id: string,
  patch: Partial<DeckVersion>,
): Promise<void> {
  const current = await db.deckVersions.get(id);
  if (!current) return;
  await db.deckVersions.put({ ...current, ...patch, id, updatedAt: nowIso() });
}

export async function duplicateVersion(id: string): Promise<string | null> {
  const current = await db.deckVersions.get(id);
  if (!current) return null;
  const newId = uid('ver');
  const ts = nowIso();
  await db.deckVersions.put({
    ...current,
    id: newId,
    name: `${current.name} (copy)`,
    createdAt: ts,
    updatedAt: ts,
  });
  return newId;
}

export async function deleteVersion(id: string): Promise<void> {
  await db.transaction('rw', [db.deckVersions, db.matches], async () => {
    await db.deckVersions.delete(id);
    await db.matches.where('deckVersionId').equals(id).delete();
  });
}

// --- Matches --------------------------------------------------------------
export async function createMatch(
  data: Omit<Match, 'id' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  const id = uid('match');
  const ts = nowIso();
  await db.matches.put({ ...data, id, createdAt: ts, updatedAt: ts });
  return id;
}

export async function updateMatch(id: string, patch: Partial<Match>): Promise<void> {
  const current = await db.matches.get(id);
  if (!current) return;
  await db.matches.put({ ...current, ...patch, id, updatedAt: nowIso() });
}

export async function deleteMatch(id: string): Promise<void> {
  await db.matches.delete(id);
}

// --- Archetypes -----------------------------------------------------------
export async function createArchetype(
  data: Omit<OpponentArchetype, 'id'>,
): Promise<string> {
  const id = uid('arch');
  await db.archetypes.put({ ...data, id });
  return id;
}

export async function updateArchetype(
  id: string,
  patch: Partial<OpponentArchetype>,
): Promise<void> {
  const current = await db.archetypes.get(id);
  if (!current) return;
  await db.archetypes.put({ ...current, ...patch, id });
}

/**
 * Delete an archetype, reassigning its matches rather than orphaning them.
 * If `reassignToId` is omitted, matches are moved to an auto-created/found
 * "Other" archetype so no match is ever left dangling.
 */
export async function deleteArchetype(
  id: string,
  reassignToId?: string,
): Promise<void> {
  await db.transaction('rw', [db.archetypes, db.matches], async () => {
    const linked = await db.matches.where('opponentArchetypeId').equals(id).toArray();

    let target = reassignToId;
    if (linked.length > 0 && !target) {
      const existingOther = await db.archetypes
        .filter((a) => a.name.toLowerCase() === 'other')
        .first();
      if (existingOther && existingOther.id !== id) {
        target = existingOther.id;
      } else {
        target = uid('arch');
        await db.archetypes.put({
          id: target,
          name: 'Other',
          tags: [],
          notes: '',
          archived: false,
        });
      }
    }

    if (target) {
      const ts = nowIso();
      for (const m of linked) {
        await db.matches.put({ ...m, opponentArchetypeId: target, updatedAt: ts });
      }
    }
    await db.archetypes.delete(id);
  });
}

// --- Custom metrics -------------------------------------------------------
export async function createCustomMetric(
  data: Omit<CustomMetric, 'id' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  const id = uid('metric');
  const ts = nowIso();
  await db.customMetrics.put({ ...data, id, createdAt: ts, updatedAt: ts });
  return id;
}

export async function updateCustomMetric(
  id: string,
  patch: Partial<CustomMetric>,
): Promise<void> {
  const current = await db.customMetrics.get(id);
  if (!current) return;
  await db.customMetrics.put({ ...current, ...patch, id, updatedAt: nowIso() });
}

export async function deleteCustomMetric(id: string): Promise<void> {
  await db.customMetrics.delete(id);
}

// --- Sessions -------------------------------------------------------------
export async function createSession(
  data: Omit<TestSession, 'id' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  const id = uid('sess');
  const ts = nowIso();
  await db.sessions.put({ ...data, id, createdAt: ts, updatedAt: ts });
  return id;
}

export async function updateSession(
  id: string,
  patch: Partial<TestSession>,
): Promise<void> {
  const current = await db.sessions.get(id);
  if (!current) return;
  await db.sessions.put({ ...current, ...patch, id, updatedAt: nowIso() });
}

export async function deleteSession(id: string): Promise<void> {
  await db.transaction('rw', [db.sessions, db.matches], async () => {
    await db.sessions.delete(id);
    // Detach matches from the deleted session rather than deleting them.
    const linked = await db.matches.where('sessionId').equals(id).toArray();
    for (const m of linked) {
      await db.matches.put({ ...m, sessionId: undefined, updatedAt: nowIso() });
    }
  });
}
