import { vi } from "vitest";
import type { LRUCacheStorageAdapter } from "../../index";

export function createFakeStorageAdapter<T>(initialEntries: [string, T][] = []) {
  let entries = structuredClone(initialEntries);
  let notifyExternalChange: (() => void) | undefined;

  const unsubscribe = vi.fn(() => {
    notifyExternalChange = undefined;
  });

  const adapter = {
    read: vi.fn(() => structuredClone(entries)),
    commit: vi.fn((next: [string, T][]) => {
      entries = structuredClone(next);
    }),
    subscribe: vi.fn((onExternalChange: () => void) => {
      notifyExternalChange = onExternalChange;
      return unsubscribe;
    }),
  } satisfies Required<LRUCacheStorageAdapter<T>>;

  return {
    adapter,
    unsubscribe,
    stored: () => structuredClone(entries),
    simulateExternalWrite: (next: [string, T][]) => {
      entries = structuredClone(next);
      notifyExternalChange?.();
    },
  };
}
