import { describe, expectTypeOf, test } from "vitest";
import { createLRUCacheLocalStorageAdapter, deserialize } from "./";
import type { StandardSchemaV1 } from "./standard-schema";

declare const stringSchema: StandardSchemaV1<string, string>;
declare const stringToNumberSchema: StandardSchemaV1<string, number>;

describe("deserialize value schema", () => {
  test("accepts a schema whose output type matches its input type", () => {
    expectTypeOf(deserialize).toBeCallableWith("[]", stringSchema);
  });

  test("rejects a schema that transforms to a different type", () => {
    deserialize("[]", stringToNumberSchema);
  });
});

describe("createLRUCacheLocalStorageAdapter value schema", () => {
  test("accepts a schema whose output type matches its input type", () => {
    expectTypeOf(createLRUCacheLocalStorageAdapter).toBeCallableWith({
      storageKey: "key",
      valueSchema: stringSchema,
    });
  });

  test("rejects a schema that transforms to a different type", () => {
    createLRUCacheLocalStorageAdapter({
      storageKey: "key",
      valueSchema: stringToNumberSchema,
    });
  });
});
