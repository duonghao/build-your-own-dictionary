import { fail, success } from "../result";
import { isQuotaExceededError, isStorageAvailable, type StorageType } from "./is-storage-avaliable";

export function storage(type: StorageType) {
  if (!isStorageAvailable(type)) {
    return fail({ type: "STORAGE_UNAVAILABLE" });
  }

  const s = window[type];

  return success({
    get: (key: string) => s.getItem(key),
    set: (key: string, value: string) => {
      try {
        s.setItem(key, value);
        return success(undefined);
      } catch (e) {
        return fail(
          isQuotaExceededError(e) ? { type: "QUOTA_EXCEEDED" } : { type: "STORAGE_WRITE_FAILED" },
        );
      }
    },
    remove: (key: string) => s.removeItem(key),
  });
}
