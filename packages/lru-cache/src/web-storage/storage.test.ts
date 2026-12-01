// @vitest-environment happy-dom
import { beforeEach, describe, expect, test } from "vitest";
import {
  createQuotaExceededError,
  failWritesAfterSetup,
  makeStorageUnavailable,
  removeStorage,
  unwrap,
} from "../utils/test";
import { storage } from "./storage";

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

describe.each(["localStorage", "sessionStorage"] as const)("storage(%s)", (type) => {
  test("fails when the browser blocks storage", () => {
    makeStorageUnavailable(type);

    expect(storage(type)).toEqual([null, { type: "STORAGE_UNAVAILABLE" }]);
  });

  test("fails when storage does not exist", () => {
    removeStorage(type);

    expect(storage(type)).toEqual([null, { type: "STORAGE_UNAVAILABLE" }]);
  });

  test("get returns the stored value", () => {
    window[type].setItem("key", "value");
    const webStorage = unwrap(storage(type));

    expect(webStorage.get("key")).toBe("value");
  });

  test("get returns null for a missing key", () => {
    const webStorage = unwrap(storage(type));

    expect(webStorage.get("missing")).toBeNull();
  });

  test("set writes the value", () => {
    const webStorage = unwrap(storage(type));

    const result = webStorage.set("key", "value");

    expect(result).toEqual([undefined, null]);
    expect(window[type].getItem("key")).toBe("value");
  });

  test("remove deletes the value", () => {
    window[type].setItem("key", "value");
    const webStorage = unwrap(storage(type));

    webStorage.remove("key");

    expect(window[type].getItem("key")).toBeNull();
  });

  test("set fails with QUOTA_EXCEEDED when storage is full", () => {
    const webStorage = unwrap(storage(type));
    failWritesAfterSetup(window[type], createQuotaExceededError());

    expect(webStorage.set("key", "value")).toEqual([null, { type: "QUOTA_EXCEEDED" }]);
  });

  test("set fails with STORAGE_WRITE_FAILED on any other error", () => {
    const webStorage = unwrap(storage(type));
    failWritesAfterSetup(window[type], new Error("unexpected"));

    expect(webStorage.set("key", "value")).toEqual([null, { type: "STORAGE_WRITE_FAILED" }]);
  });
});
