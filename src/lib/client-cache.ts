"use client";

/**
 * Tiny client-side request deduplicator + short-TTL memory cache.
 * - Eliminates React Strict Mode double-fetches on mount (2 requests -> 1).
 * - Makes navigating back to /dashboard feel instant (0ms on warm cache).
 * - Zero dependencies, ~1 KB.
 */

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const dataCache = new Map<string, CacheEntry<unknown>>();
const inflightCache = new Map<string, Promise<unknown>>();

export class FetchHttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function cachedFetchJson<T>(
  url: string,
  options?: { ttlMs?: number; force?: boolean }
): Promise<T> {
  const ttlMs = options?.ttlMs ?? 30_000;
  const force = options?.force ?? false;
  const now = Date.now();

  if (!force) {
    const cached = dataCache.get(url);
    if (cached && cached.expiresAt > now) {
      return cached.data as T;
    }

    const inflight = inflightCache.get(url);
    if (inflight) {
      return inflight as Promise<T>;
    }
  }

  const promise = fetch(url, { cache: "no-store" })
    .then(async (res) => {
      if (!res.ok) {
        throw new FetchHttpError(res.status, `Request failed (${res.status})`);
      }
      const json = (await res.json()) as T;
      dataCache.set(url, { data: json, expiresAt: Date.now() + ttlMs });
      return json;
    })
    .finally(() => {
      inflightCache.delete(url);
    });

  inflightCache.set(url, promise);
  return promise;
}

export function clearClientCache(prefix?: string): void {
  if (!prefix) {
    dataCache.clear();
    return;
  }
  for (const key of dataCache.keys()) {
    if (key.startsWith(prefix)) {
      dataCache.delete(key);
    }
  }
}
