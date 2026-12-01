// @vitest-environment happy-dom
import { beforeEach, describe, expect, test, vi } from "vitest";
import { createLRUCache, createLRUCacheLocalStorageAdapter } from "./";
import {
  createQuotaExceededError,
  createTestSchema,
  dispatchStorageEvent,
  failWritesAfterSetup,
  makeStorageUnavailable,
  stringSchema,
} from "./utils/test";

const STORAGE_KEY = "test-cache";

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

describe("createLRUCacheLocalStorageAdapter", () => {
  describe("read", () => {
    test("returns no entries when nothing is stored", () => {
      const adapter = createLRUCacheLocalStorageAdapter({
        storageKey: STORAGE_KEY,
        valueSchema: stringSchema,
      });

      expect(adapter.read()).toEqual([]);
    });

    test("returns the entries stored under its key", () => {
      localStorage.setItem(STORAGE_KEY, '[["a","1"],["b","2"]]');
      const adapter = createLRUCacheLocalStorageAdapter({
        storageKey: STORAGE_KEY,
        valueSchema: stringSchema,
      });

      expect(adapter.read()).toEqual([
        ["a", "1"],
        ["b", "2"],
      ]);
    });

    test("ignores entries stored under other keys", () => {
      localStorage.setItem("another-key", '[["a","1"]]');
      const adapter = createLRUCacheLocalStorageAdapter({
        storageKey: STORAGE_KEY,
        valueSchema: stringSchema,
      });

      expect(adapter.read()).toEqual([]);
    });

    test("returns no entries when the stored JSON is corrupt", () => {
      localStorage.setItem(STORAGE_KEY, '[["a","1"');
      const adapter = createLRUCacheLocalStorageAdapter({
        storageKey: STORAGE_KEY,
        valueSchema: stringSchema,
      });

      expect(adapter.read()).toEqual([]);
    });

    test("returns no entries when a stored value fails validation", () => {
      localStorage.setItem(STORAGE_KEY, '[["a",1]]');
      const adapter = createLRUCacheLocalStorageAdapter({
        storageKey: STORAGE_KEY,
        valueSchema: stringSchema,
      });

      expect(adapter.read()).toEqual([]);
    });

    test("returns no entries when localStorage is unavailable", () => {
      localStorage.setItem(STORAGE_KEY, '[["a","1"]]');
      makeStorageUnavailable("localStorage");
      const adapter = createLRUCacheLocalStorageAdapter({
        storageKey: STORAGE_KEY,
        valueSchema: stringSchema,
      });

      expect(adapter.read()).toEqual([]);
    });
  });

  describe("commit", () => {
    test("writes the entries as JSON under its key", () => {
      const adapter = createLRUCacheLocalStorageAdapter({
        storageKey: STORAGE_KEY,
        valueSchema: stringSchema,
      });

      adapter.commit([
        ["a", "1"],
        ["b", "2"],
      ]);

      expect(localStorage.getItem(STORAGE_KEY)).toBe('[["a","1"],["b","2"]]');
    });

    test("keeps the previous value when the entries cannot be serialised", () => {
      localStorage.setItem(STORAGE_KEY, '[["a","1"]]');
      const bigintSchema = createTestSchema((value): value is bigint => typeof value === "bigint");
      const adapter = createLRUCacheLocalStorageAdapter({
        storageKey: STORAGE_KEY,
        valueSchema: bigintSchema,
      });

      adapter.commit([["a", 1n]]);

      expect(localStorage.getItem(STORAGE_KEY)).toBe('[["a","1"]]');
    });

    test("does not throw when the storage quota is exceeded", () => {
      const adapter = createLRUCacheLocalStorageAdapter({
        storageKey: STORAGE_KEY,
        valueSchema: stringSchema,
      });
      failWritesAfterSetup(localStorage, createQuotaExceededError());

      expect(() => adapter.commit([["a", "1"]])).not.toThrow();
      expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
    });

    test("does not throw or write when localStorage is unavailable", () => {
      makeStorageUnavailable("localStorage");
      const adapter = createLRUCacheLocalStorageAdapter({
        storageKey: STORAGE_KEY,
        valueSchema: stringSchema,
      });

      expect(() => adapter.commit([["a", "1"]])).not.toThrow();
      expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
    });
  });

  describe("subscribe", () => {
    test("notifies when another tab changes its key", () => {
      const adapter = createLRUCacheLocalStorageAdapter({
        storageKey: STORAGE_KEY,
        valueSchema: stringSchema,
      });
      const onExternalChange = vi.fn();
      adapter.subscribe!(onExternalChange);

      dispatchStorageEvent({ key: STORAGE_KEY });

      expect(onExternalChange).toHaveBeenCalledTimes(1);
    });

    test("notifies when another tab clears localStorage", () => {
      const adapter = createLRUCacheLocalStorageAdapter({
        storageKey: STORAGE_KEY,
        valueSchema: stringSchema,
      });
      const onExternalChange = vi.fn();
      adapter.subscribe!(onExternalChange);

      dispatchStorageEvent({ key: null });

      expect(onExternalChange).toHaveBeenCalledTimes(1);
    });

    test("ignores changes to other keys", () => {
      const adapter = createLRUCacheLocalStorageAdapter({
        storageKey: STORAGE_KEY,
        valueSchema: stringSchema,
      });
      const onExternalChange = vi.fn();
      adapter.subscribe!(onExternalChange);

      dispatchStorageEvent({ key: "another-key" });

      expect(onExternalChange).not.toHaveBeenCalled();
    });

    test("ignores changes to sessionStorage, even under the same key", () => {
      const adapter = createLRUCacheLocalStorageAdapter({
        storageKey: STORAGE_KEY,
        valueSchema: stringSchema,
      });
      const onExternalChange = vi.fn();
      adapter.subscribe!(onExternalChange);

      dispatchStorageEvent({ key: STORAGE_KEY, storageArea: sessionStorage });

      expect(onExternalChange).not.toHaveBeenCalled();
    });

    test("stops notifying after unsubscribing", () => {
      const adapter = createLRUCacheLocalStorageAdapter({
        storageKey: STORAGE_KEY,
        valueSchema: stringSchema,
      });
      const onExternalChange = vi.fn();
      const unsubscribe = adapter.subscribe!(onExternalChange);

      unsubscribe();
      dispatchStorageEvent({ key: STORAGE_KEY });

      expect(onExternalChange).not.toHaveBeenCalled();
    });
  });

  describe("used by createLRUCache", () => {
    test("entries persist into a new cache instance", () => {
      const firstCache = createLRUCache({
        capacity: 3,
        storage: createLRUCacheLocalStorageAdapter({
          storageKey: STORAGE_KEY,
          valueSchema: stringSchema,
        }),
      });
      firstCache.set("a", "1");
      firstCache.set("b", "2");

      const secondCache = createLRUCache({
        capacity: 3,
        storage: createLRUCacheLocalStorageAdapter({
          storageKey: STORAGE_KEY,
          valueSchema: stringSchema,
        }),
      });

      expect(secondCache.getSnapshot()).toEqual([
        ["a", "1"],
        ["b", "2"],
      ]);
    });

    test("picks up a write from another tab", () => {
      const cache = createLRUCache({
        capacity: 3,
        storage: createLRUCacheLocalStorageAdapter({
          storageKey: STORAGE_KEY,
          valueSchema: stringSchema,
        }),
      });
      const listener = vi.fn();
      cache.subscribe(listener);

      localStorage.setItem(STORAGE_KEY, '[["a","from another tab"]]');
      dispatchStorageEvent({ key: STORAGE_KEY });

      expect(cache.getSnapshot()).toEqual([["a", "from another tab"]]);
      expect(listener).toHaveBeenCalledTimes(1);
    });
  });
});
