import { createLRUCache, type LRUCache, createLRUCacheLocalStorageAdapter } from "@byod/lru-cache";
import { useMemo, useSyncExternalStore } from "react";
import { z } from "zod";

const LRU_CACHE_STORAGE_KEY = "byod-recently-searched";
const LRU_CACHE_VALUE_SCHEMA = z.string();
const EMPTY_ARRAY: unknown[] = [];

export const lruCache = createLRUCache({
  capacity: 5,
  storage: createLRUCacheLocalStorageAdapter({
    storageKey: LRU_CACHE_STORAGE_KEY,
    valueSchema: LRU_CACHE_VALUE_SCHEMA,
  }),
});

export function useLRUCache<T>(cache: LRUCache<T>) {
  const entries = useSyncExternalStore<[string, T][]>(
    cache.subscribe,
    cache.getSnapshot,
    () => EMPTY_ARRAY as [string, T][],
  );

  return {
    set: (key: string, value: T) => cache.set(key, value),
    entries: useMemo(() => entries.toReversed(), [entries]),
  };
}
