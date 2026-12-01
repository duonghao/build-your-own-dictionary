import { fail, success } from "./result";
import type { StandardSchemaV1 } from "./standard-schema";
import { storage as webStorage } from "./web-storage/storage";

export type LRUCacheStorageAdapter<T> = {
  commit: (value: [string, T][]) => void;
  read: () => [string, T][];
  subscribe?: (onExternalChange: () => void) => () => void;
};
export type CreateLRUCacheSettings<T> = {
  capacity: number;
  storage: LRUCacheStorageAdapter<T>;
};
export type LRUCache<T> = ReturnType<typeof createLRUCache<T>>;

export function createLRUCache<T>({ capacity, storage }: CreateLRUCacheSettings<T>) {
  const listeners = new Set<() => void>();
  let unsubscribe: (() => void) | undefined = undefined;
  let snapshot = storage.read();

  const commit = (map: Map<string, T>) => {
    snapshot = Array.from(map);
    storage.commit(snapshot);
    listeners.forEach((l) => l());
  };

  const subscribe = () =>
    storage.subscribe?.(() => {
      snapshot = storage.read();
      listeners.forEach((l) => l());
    });

  const read = () => {
    const map = new Map(storage.read());

    // TODO: trim capacity instead
    if (map.size > capacity) return fail({ type: "INVALID_READ" });

    return success(map);
  };

  return {
    subscribe: (l: () => void) => {
      if (listeners.size === 0) {
        // snapshot could be outdated due to external writes (e.g. another tab)
        snapshot = storage.read();
        unsubscribe = subscribe();
      }

      listeners.add(l);

      return () => {
        listeners.delete(l);
        if (listeners.size === 0) {
          unsubscribe?.();
          unsubscribe = undefined;
        }
      };
    },
    getSnapshot: () => snapshot,
    get: (key: string) => {
      const [map, error] = read();

      if (error) {
        switch (error.type) {
          case "INVALID_READ":
          default:
        }
        return;
      }

      const value = map.get(key);

      if (value === undefined) return null;

      map.delete(key);
      map.set(key, value);
      commit(map);

      return value;
    },
    set: (key: string, value: T) => {
      const [map, error] = read();

      if (error) {
        switch (error.type) {
          case "INVALID_READ":
          default:
        }
        return;
      }

      const oldValue = map.get(key);

      if (oldValue !== undefined) {
        map.delete(key);
      } else if (map.size >= capacity) {
        const lastInsertedKey = map.keys().next().value;
        map.delete(lastInsertedKey!);
      }

      map.set(key, value);
      commit(map);
    },
    remove: (key: string) => {
      const [map, error] = read();

      if (error) {
        switch (error.type) {
          case "INVALID_READ":
          default:
        }
        return;
      }

      map.delete(key);

      commit(map);
    },
  };
}

export const serialise = <T>(value: [string, T][]) => {
  try {
    return success(JSON.stringify(value));
  } catch {
    return fail({ type: "INVALID_VALUE" });
  }
};
export const deserialize = <T>(
  object: string | null,
  valueSchema: StandardSchemaV1<unknown, T>,
) => {
  if (object === null) return fail({ type: "INVALID_OBJECT" });

  let json: unknown;
  try {
    json = JSON.parse(object);
  } catch {
    return fail({ type: "INVALID_OBJECT" });
  }

  if (!Array.isArray(json)) return fail({ type: "INVALID_OBJECT" });

  const entries: [string, T][] = [];
  for (const entry of json) {
    if (!Array.isArray(entry) || entry.length !== 2 || typeof entry[0] !== "string") {
      return fail({ type: "INVALID_OBJECT" });
    }

    const result = valueSchema["~standard"].validate(entry[1]);

    if (result instanceof Promise) {
      return fail({ type: "ASYNC_VALIDATION_NOT_SUPPORTED" });
    }

    if (result.issues) {
      return fail({ type: "VALIDATION_FAILED" });
    }

    entries.push([entry[0], result.value]);
  }

  return success(entries);
};

export const createLRUCacheLocalStorageAdapter: <T>({
  storageKey,
  valueSchema,
}: {
  storageKey: string;
  valueSchema: StandardSchemaV1<unknown, T>;
}) => LRUCacheStorageAdapter<T> = ({ valueSchema, storageKey }) => {
  const [localStorage, localStorageError] = webStorage("localStorage");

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
