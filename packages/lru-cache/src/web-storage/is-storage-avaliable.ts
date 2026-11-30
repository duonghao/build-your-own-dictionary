export type StorageType = Extract<keyof Window, "localStorage" | "sessionStorage">;

export function isStorageAvailable(type: StorageType) {
  let storage: Storage | null = null;
  try {
    storage = window[type];

    if (!storage) {
      return false;
    }

    const x = "__storage_test__";
    storage.setItem(x, x);
    storage.removeItem(x);
    return true;
  } catch (e) {
    return isQuotaExceededError(e) && storage !== null && storage.length !== 0;
  }
}

export function isQuotaExceededError(error: unknown): boolean {
  return error instanceof DOMException && error.name === "QuotaExceededError";
}
