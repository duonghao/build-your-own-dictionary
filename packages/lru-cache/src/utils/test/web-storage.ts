import { onTestFinished, vi } from "vitest";
import type { StorageType } from "../../web-storage/type";

export function dispatchStorageEvent({
  key,
  storageArea = window.localStorage,
}: {
  key: string | null;
  storageArea?: Storage;
}) {
  window.dispatchEvent(new StorageEvent("storage", { key, storageArea }));
}

export function createQuotaExceededError() {
  return new DOMException("The quota has been exceeded.", "QuotaExceededError");
}

function throwOnSetItem(storage: Storage, error: unknown) {
  const setItem = vi.spyOn(storage, "setItem").mockImplementation(() => {
    throw error;
  });
  onTestFinished(() => setItem.mockRestore());
  return setItem;
}

export function makeStorageUnavailable(type: StorageType = "localStorage") {
  return throwOnSetItem(
    window[type],
    new DOMException("The operation is insecure.", "SecurityError"),
  );
}

export function failWritesAfterSetup(storage: Storage, error: unknown) {
  return throwOnSetItem(storage, error);
}

export function removeStorage(type: StorageType) {
  vi.spyOn(window, type, "get").mockReturnValue(undefined as unknown as Storage);
}
