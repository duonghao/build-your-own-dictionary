// @vitest-environment happy-dom
import { beforeEach, describe, expect, test, vi } from "vitest";
import {
  createQuotaExceededError,
  failWritesAfterSetup,
  makeStorageUnavailable,
  removeStorage,
} from "../utils/test";
import { isStorageAvailable } from "./is-storage-avaliable";

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

describe("isStorageAvailable", () => {
  test.each(["localStorage", "sessionStorage"] as const)("is true when %s works", (type) => {
    expect(isStorageAvailable(type)).toBe(true);
  });

  test("leaves no trace of its test write", () => {
    isStorageAvailable("localStorage");

    expect(localStorage.length).toBe(0);
  });

  test("is false when there is no window (e.g. during SSR)", () => {
    vi.stubGlobal("window", undefined);

    expect(isStorageAvailable("localStorage")).toBe(false);
  });

  test("is false when the storage does not exist", () => {
    removeStorage("localStorage");

    expect(isStorageAvailable("localStorage")).toBe(false);
  });

  test("is false when the browser blocks writes", () => {
    makeStorageUnavailable("localStorage");

    expect(isStorageAvailable("localStorage")).toBe(false);
  });

  test("is false when the quota is exceeded and storage is empty (quota is 0)", () => {
    failWritesAfterSetup(localStorage, createQuotaExceededError());

    expect(isStorageAvailable("localStorage")).toBe(false);
  });

  test("is true when the quota is exceeded but storage already holds data", () => {
    localStorage.setItem("existing", "data");
    failWritesAfterSetup(localStorage, createQuotaExceededError());

    expect(isStorageAvailable("localStorage")).toBe(true);
  });
});
