import "server-only";
import { getChecklist } from "./endpoints/checklists";
import { CACHE_TTL, checklistCacheKey } from "./cache";
import { EBirdApiError } from "./client";
import type { getEBirdClient, getCache } from "./singleton";
import type { EBirdChecklist } from "./types";

type Client = ReturnType<typeof getEBirdClient>;
type Cache = ReturnType<typeof getCache>;

const STALE_TTL_MS = 6 * 60 * 60 * 1000;
const CHECKLIST_CONCURRENCY = 5;

export function isRateLimited(err: unknown): boolean {
  return err instanceof EBirdApiError && err.status === 429;
}

export async function cachedWithStale<T>(
  cache: Cache,
  key: string,
  ttlMs: number,
  fetcher: () => Promise<T>,
): Promise<T> {
  const fresh = await cache.get<T>(key);
  if (fresh) return fresh;
  try {
    const value = await fetcher();
    await cache.set(key, value, ttlMs);
    await cache.set(`stale:${key}`, value, STALE_TTL_MS);
    return value;
  } catch (err) {
    const stale = await cache.get<T>(`stale:${key}`);
    if (stale) return stale;
    throw err;
  }
}

export async function fetchChecklists(
  client: Client,
  cache: Cache,
  subIds: string[],
): Promise<Map<string, EBirdChecklist>> {
  const result = new Map<string, EBirdChecklist>();
  const queue = [...subIds];
  let rateLimited = false;

  async function worker() {
    while (queue.length && !rateLimited) {
      const subId = queue.shift() as string;
      const key = checklistCacheKey(subId);
      let checklist = await cache.get<EBirdChecklist>(key);
      if (!checklist) {
        try {
          checklist = await getChecklist(client, subId);
          await cache.set(key, checklist, CACHE_TTL.checklists);
        } catch (err) {
          if (isRateLimited(err)) rateLimited = true;
          continue;
        }
      }
      result.set(subId, checklist);
    }
  }

  await Promise.all(Array.from({ length: CHECKLIST_CONCURRENCY }, worker));
  return result;
}
