import {
  createLRUCache,
  deserialize,
  serialise,
  type LRUCache,
  type LRUCacheStorageAdapter,
} from "#/utils/lru-cache";
import type { StandardSchemaV1 } from "#/utils/standard-schema";
import { storage } from "#/utils/web-storage/storage";
import { useMemo, useSyncExternalStore } from "react";
import { z } from "zod";

const LRU_CACHE_STORAGE_KEY = "byod-recently-searched";
const LRU_CACHE_VALUE_SCHEMA = z.string();
const EMPTY_ARRAY: unknown[] = [];

const [localStorage, localStorageError] = storage("localStorage");
const createLRUCacheLocalStorageAdapter: <T>({
  storageKey,
  valueSchema,
}: {
  storageKey: string;
  valueSchema: StandardSchemaV1<unknown, T>;
}) => LRUCacheStorageAdapter<T> = ({ valueSchema, storageKey }) => {
  return {
    read: () => {
      if (localStorageError) return [];

      const [value, error] = deserialize(localStorage.get(storageKey), valueSchema);

      if (error) return [];

      return value;
    },
    commit: (value) => {
      if (localStorageError) return;

      const [serialisedValue, serialisedValueError] = serialise(value);

      if (serialisedValueError) {
        return;
      }

      const [, error] = localStorage.set(storageKey, serialisedValue);

      if (error) {
        return;
      }
    },
    subscribe: (onExternalChange) => {
      const callback = (event: StorageEvent) => {
        // event fires for localStorage and sessionStorage
        if (event.storageArea !== window.localStorage) return;

        if (event.key === storageKey) onExternalChange();
        // localStorage.clear call fires event
        if (event.key === null) onExternalChange();
      };

      window.addEventListener("storage", callback);

      return () => {
        window.removeEventListener("storage", callback);
      };
    },
  };
};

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
