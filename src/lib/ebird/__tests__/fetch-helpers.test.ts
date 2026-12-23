import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { InMemoryCache, checklistCacheKey } from "../cache";
import { EBirdApiError } from "../client";

const getChecklist = vi.fn();
vi.mock("../endpoints/checklists", () => ({ getChecklist: (...args: unknown[]) => getChecklist(...args) }));

const { cachedWithStale, fetchChecklists, isRateLimited } = await import("../fetch-helpers");

const client = {} as never;
const rateLimited = () => new EBirdApiError(429, "Too Many Requests", "/x");

describe("cachedWithStale", () => {
  let cache: InMemoryCache;

  beforeEach(() => {
    cache = new InMemoryCache();
    vi.useFakeTimers();
  });

  afterEach(() => vi.useRealTimers());

  it("fetches once and serves from cache within TTL", async () => {
    const fetcher = vi.fn().mockResolvedValue(["a"]);
    expect(await cachedWithStale(cache as never, "k", 1000, fetcher)).toEqual(["a"]);
    expect(await cachedWithStale(cache as never, "k", 1000, fetcher)).toEqual(["a"]);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("serves the stale copy when a refetch is rate limited", async () => {
    await cachedWithStale(cache as never, "k", 1000, vi.fn().mockResolvedValue(["old"]));
    vi.advanceTimersByTime(2000);
    const result = await cachedWithStale(cache as never, "k", 1000, vi.fn().mockRejectedValue(rateLimited()));
    expect(result).toEqual(["old"]);
  });

  it("rethrows when there is no stale copy", async () => {
    await expect(
      cachedWithStale(cache as never, "k", 1000, vi.fn().mockRejectedValue(rateLimited())),
    ).rejects.toSatisfy(isRateLimited);
  });
});

describe("fetchChecklists", () => {
  let cache: InMemoryCache;

  beforeEach(() => {
    cache = new InMemoryCache();
    getChecklist.mockReset();
  });

  it("uses cached checklists without calling eBird", async () => {
    await cache.set(checklistCacheKey("S1"), { obs: [] }, 60_000);
    getChecklist.mockResolvedValue({ obs: [] });
    const result = await fetchChecklists(client, cache as never, ["S1", "S2"]);
    expect([...result.keys()].sort()).toEqual(["S1", "S2"]);
    expect(getChecklist).toHaveBeenCalledTimes(1);
  });

  it("never runs more than 5 requests at once", async () => {
    let inFlight = 0;
    let peak = 0;
    getChecklist.mockImplementation(async () => {
      inFlight++;
      peak = Math.max(peak, inFlight);
      await new Promise((r) => setTimeout(r, 5));
      inFlight--;
      return { obs: [] };
    });
    const ids = Array.from({ length: 20 }, (_, i) => `S${i}`);
    const result = await fetchChecklists(client, cache as never, ids);
    expect(result.size).toBe(20);
    expect(peak).toBeLessThanOrEqual(5);
  });

  it("stops requesting after eBird rate limits", async () => {
    getChecklist.mockRejectedValue(rateLimited());
    const ids = Array.from({ length: 20 }, (_, i) => `S${i}`);
    const result = await fetchChecklists(client, cache as never, ids);
    expect(result.size).toBe(0);
    expect(getChecklist.mock.calls.length).toBeLessThanOrEqual(5);
  });
});
