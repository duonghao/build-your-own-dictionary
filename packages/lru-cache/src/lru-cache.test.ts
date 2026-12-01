import { describe, expect, test, vi } from "vitest";
import { createLRUCache, type LRUCache } from "./";
import { createFakeStorageAdapter } from "./utils/test";

describe("createLRUCache", () => {
  describe("creation", () => {
    test("snapshot starts with the entries already in storage", () => {
      const storage = createFakeStorageAdapter([
        ["a", "1"],
        ["b", "2"],
      ]);

      const cache = createLRUCache({ capacity: 3, storage: storage.adapter });

      expect(cache.getSnapshot()).toEqual([
        ["a", "1"],
        ["b", "2"],
      ]);
    });

    test("snapshot starts empty when storage is empty", () => {
      const storage = createFakeStorageAdapter<string>();

      const cache = createLRUCache({ capacity: 3, storage: storage.adapter });

      expect(cache.getSnapshot()).toEqual([]);
    });

    test("does not write to storage", () => {
      const storage = createFakeStorageAdapter<string>();

      createLRUCache({ capacity: 3, storage: storage.adapter });

      expect(storage.adapter.commit).not.toHaveBeenCalled();
    });
  });

  describe("set", () => {
    test("adds a new entry as the most recently used", () => {
      const storage = createFakeStorageAdapter([["a", "1"]]);
      const cache = createLRUCache({ capacity: 3, storage: storage.adapter });

      cache.set("b", "2");

      expect(storage.stored()).toEqual([
        ["a", "1"],
        ["b", "2"],
      ]);
      expect(cache.getSnapshot()).toEqual(storage.stored());
    });

    test("overwrites an existing key and moves it to most recently used", () => {
      const storage = createFakeStorageAdapter([
        ["a", "1"],
        ["b", "2"],
      ]);
      const cache = createLRUCache({ capacity: 2, storage: storage.adapter });

      cache.set("a", "updated");

      expect(storage.stored()).toEqual([
        ["b", "2"],
        ["a", "updated"],
      ]);
    });

    test("does not evict when overwriting an existing key at capacity", () => {
      const storage = createFakeStorageAdapter([
        ["a", "1"],
        ["b", "2"],
      ]);
      const cache = createLRUCache({ capacity: 2, storage: storage.adapter });

      cache.set("b", "updated");

      expect(storage.stored()).toEqual([
        ["a", "1"],
        ["b", "updated"],
      ]);
    });

    test("evicts the least recently used entry when adding at capacity", () => {
      const storage = createFakeStorageAdapter([
        ["a", "1"],
        ["b", "2"],
      ]);
      const cache = createLRUCache({ capacity: 2, storage: storage.adapter });

      cache.set("c", "3");

      expect(storage.stored()).toEqual([
        ["b", "2"],
        ["c", "3"],
      ]);
    });

    test("evicts based on recent use, not insertion order", () => {
      const storage = createFakeStorageAdapter([
        ["a", "1"],
        ["b", "2"],
      ]);
      const cache = createLRUCache({ capacity: 2, storage: storage.adapter });

      cache.get("a");
      cache.set("c", "3");

      expect(storage.stored()).toEqual([
        ["a", "1"],
        ["c", "3"],
      ]);
    });

    test("keeps only the latest entry with capacity 1", () => {
      const storage = createFakeStorageAdapter<string>();
      const cache = createLRUCache({ capacity: 1, storage: storage.adapter });

      cache.set("a", "1");
      cache.set("b", "2");

      expect(storage.stored()).toEqual([["b", "2"]]);
    });
  });

  describe("get", () => {
    test("returns the stored value", () => {
      const storage = createFakeStorageAdapter([["a", "1"]]);
      const cache = createLRUCache({ capacity: 3, storage: storage.adapter });

      expect(cache.get("a")).toBe("1");
    });

    test("moves the entry to most recently used", () => {
      const storage = createFakeStorageAdapter([
        ["a", "1"],
        ["b", "2"],
      ]);
      const cache = createLRUCache({ capacity: 3, storage: storage.adapter });

      cache.get("a");

      expect(storage.stored()).toEqual([
        ["b", "2"],
        ["a", "1"],
      ]);
      expect(cache.getSnapshot()).toEqual(storage.stored());
    });

    test("returns null for a missing key without writing to storage", () => {
      const storage = createFakeStorageAdapter([["a", "1"]]);
      const cache = createLRUCache({ capacity: 3, storage: storage.adapter });

      expect(cache.get("missing")).toBeNull();
      expect(storage.adapter.commit).not.toHaveBeenCalled();
    });

    test.each([
      { value: "", description: "empty string" },
      { value: 0, description: "zero" },
      { value: false, description: "false" },
    ])("returns a stored $description rather than treating it as a miss", ({ value }) => {
      const storage = createFakeStorageAdapter([["a", value]]);
      const cache = createLRUCache({ capacity: 3, storage: storage.adapter });

      expect(cache.get("a")).toBe(value);
    });

    test("reads the latest storage state, not the snapshot", () => {
      const storage = createFakeStorageAdapter([["a", "1"]]);
      const cache = createLRUCache({ capacity: 3, storage: storage.adapter });

      storage.simulateExternalWrite([["a", "changed elsewhere"]]);

      expect(cache.get("a")).toBe("changed elsewhere");
    });
  });

  describe("remove", () => {
    test("deletes the entry", () => {
      const storage = createFakeStorageAdapter([
        ["a", "1"],
        ["b", "2"],
      ]);
      const cache = createLRUCache({ capacity: 3, storage: storage.adapter });

      cache.remove("a");

      expect(storage.stored()).toEqual([["b", "2"]]);
      expect(cache.getSnapshot()).toEqual(storage.stored());
    });

    test("leaves entries unchanged when the key is missing", () => {
      const storage = createFakeStorageAdapter([["a", "1"]]);
      const cache = createLRUCache({ capacity: 3, storage: storage.adapter });

      cache.remove("missing");

      expect(storage.stored()).toEqual([["a", "1"]]);
    });
  });

  describe("getSnapshot", () => {
    test("returns the same reference until something changes", () => {
      const storage = createFakeStorageAdapter([["a", "1"]]);
      const cache = createLRUCache({ capacity: 3, storage: storage.adapter });

      expect(cache.getSnapshot()).toBe(cache.getSnapshot());
    });

    test("returns a new reference after a change", () => {
      const storage = createFakeStorageAdapter([["a", "1"]]);
      const cache = createLRUCache({ capacity: 3, storage: storage.adapter });
      const before = cache.getSnapshot();

      cache.set("b", "2");

      expect(cache.getSnapshot()).not.toBe(before);
    });
  });

  describe("subscribe", () => {
    test.each([
      { action: "set", run: (cache: LRUCache<string>) => cache.set("b", "2") },
      { action: "get", run: (cache: LRUCache<string>) => cache.get("a") },
      { action: "remove", run: (cache: LRUCache<string>) => cache.remove("a") },
    ])("notifies listeners on $action", ({ run }) => {
      const storage = createFakeStorageAdapter([["a", "1"]]);
      const cache = createLRUCache({ capacity: 3, storage: storage.adapter });
      const listener = vi.fn();
      cache.subscribe(listener);

      run(cache);

      expect(listener).toHaveBeenCalledTimes(1);
    });

    test("does not notify listeners on a get miss", () => {
      const storage = createFakeStorageAdapter([["a", "1"]]);
      const cache = createLRUCache({ capacity: 3, storage: storage.adapter });
      const listener = vi.fn();
      cache.subscribe(listener);

      cache.get("missing");

      expect(listener).not.toHaveBeenCalled();
    });

    test("notifies every listener", () => {
      const storage = createFakeStorageAdapter<string>();
      const cache = createLRUCache({ capacity: 3, storage: storage.adapter });
      const first = vi.fn();
      const second = vi.fn();
      cache.subscribe(first);
      cache.subscribe(second);

      cache.set("a", "1");

      expect(first).toHaveBeenCalledTimes(1);
      expect(second).toHaveBeenCalledTimes(1);
    });

    test("stops notifying a listener after it unsubscribes", () => {
      const storage = createFakeStorageAdapter<string>();
      const cache = createLRUCache({ capacity: 3, storage: storage.adapter });
      const listener = vi.fn();
      const unsubscribe = cache.subscribe(listener);

      unsubscribe();
      cache.set("a", "1");

      expect(listener).not.toHaveBeenCalled();
    });

    test("subscribes to storage once, for the first listener", () => {
      const storage = createFakeStorageAdapter<string>();
      const cache = createLRUCache({ capacity: 3, storage: storage.adapter });

      cache.subscribe(vi.fn());
      cache.subscribe(vi.fn());

      expect(storage.adapter.subscribe).toHaveBeenCalledTimes(1);
    });

    test("remaining listeners still receive external changes after another listener leaves", () => {
      const storage = createFakeStorageAdapter([["a", "1"]]);
      const cache = createLRUCache({ capacity: 3, storage: storage.adapter });
      const leavingListener = vi.fn();
      const remainingListener = vi.fn();
      const unsubscribeLeaving = cache.subscribe(leavingListener);
      cache.subscribe(remainingListener);

      unsubscribeLeaving();
      storage.simulateExternalWrite([["b", "from another tab"]]);

      expect(remainingListener).toHaveBeenCalledTimes(1);
      expect(leavingListener).not.toHaveBeenCalled();
      expect(cache.getSnapshot()).toEqual([["b", "from another tab"]]);
    });

    test("unsubscribes from storage once the last listener leaves", () => {
      const storage = createFakeStorageAdapter<string>();
      const cache = createLRUCache({ capacity: 3, storage: storage.adapter });
      const unsubscribeFirst = cache.subscribe(vi.fn());
      const unsubscribeSecond = cache.subscribe(vi.fn());

      unsubscribeFirst();
      unsubscribeSecond();

      expect(storage.unsubscribe).toHaveBeenCalledTimes(1);
    });

    test("subscribes to storage again after all listeners left", () => {
      const storage = createFakeStorageAdapter<string>();
      const cache = createLRUCache({ capacity: 3, storage: storage.adapter });

      const unsubscribe = cache.subscribe(vi.fn());
      unsubscribe();
      cache.subscribe(vi.fn());

      expect(storage.adapter.subscribe).toHaveBeenCalledTimes(2);
    });

    test("refreshes a stale snapshot when the first listener subscribes", () => {
      const storage = createFakeStorageAdapter([["a", "1"]]);
      const cache = createLRUCache({ capacity: 3, storage: storage.adapter });
      storage.simulateExternalWrite([["b", "written while unsubscribed"]]);

      cache.subscribe(vi.fn());

      expect(cache.getSnapshot()).toEqual([["b", "written while unsubscribed"]]);
    });

    test("updates the snapshot and notifies listeners on an external change", () => {
      const storage = createFakeStorageAdapter([["a", "1"]]);
      const cache = createLRUCache({ capacity: 3, storage: storage.adapter });
      const listener = vi.fn();
      cache.subscribe(listener);

      storage.simulateExternalWrite([["b", "from another tab"]]);

      expect(cache.getSnapshot()).toEqual([["b", "from another tab"]]);
      expect(listener).toHaveBeenCalledTimes(1);
    });

    test("works with a storage adapter that has no subscribe", () => {
      const storage = createFakeStorageAdapter<string>();
      const { subscribe: _, ...adapterWithoutSubscribe } = storage.adapter;
      const cache = createLRUCache({ capacity: 3, storage: adapterWithoutSubscribe });
      const listener = vi.fn();

      const unsubscribe = cache.subscribe(listener);
      cache.set("a", "1");
      unsubscribe();

      expect(listener).toHaveBeenCalledTimes(1);
    });
  });

  describe("when storage holds more entries than capacity", () => {
    test.todo("trims to the most recently used entries within capacity");
    test.todo("get works after trimming");
    test.todo("set works after trimming");
    test.todo("remove works after trimming");
  });
});
