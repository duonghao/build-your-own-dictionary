import { describe, expect, test } from "vitest";
import { deserialize, serialise } from "./";
import { StandardSchemaV1 } from "./standard-schema";

describe("lru cache", () => {
  describe("serialise", () => {
    test('["id", "value"] serialises to "[["id","value"]]"', () => {
      const [value, error] = serialise([["id", "value"]]);
      expect(error).toBeNull();
      expect(value).toEqual('[["id","value"]]');
    });

    test("errors on big int", () => {
      const [value, error] = serialise([["a", 1n]]);
      expect(error).toEqual({ type: "INVALID_VALUE" });
      expect(value).toBeNull();
    });

    test("errors on circular references", () => {
      const ref: Record<string, unknown> = {};
      ref.self = ref;
      const [value, error] = serialise([["a", ref]]);
      expect(error).toEqual({ type: "INVALID_VALUE" });
      expect(value).toBeNull();
    });
  });

  describe("deserialise", () => {
    test('"[["id","value"]]" deserializes to ["id", "value"]', () => {
      const stringSchema: StandardSchemaV1<unknown, string> = {
        "~standard": {
          version: 1,
          vendor: "test",
          validate: (value) =>
            typeof value === "string" ? { value } : { issues: [{ message: "not a string" }] },
        },
      };

      const [value, error] = deserialize('[["id","value"]]', stringSchema);
      expect(error).toBeNull();
      expect(value).toStrictEqual([["id", "value"]]);
    });

    test("errors on null", () => {
      const nullSchema: StandardSchemaV1<unknown, null> = {
        "~standard": {
          version: 1,
          vendor: "test",
          validate: (value) =>
            typeof value === "object" && value === null
              ? { value: null }
              : { issues: [{ message: "not a string" }] },
        },
      };

      const [value, error] = deserialize("null", nullSchema);
      expect(error).toEqual({ type: "INVALID_OBJECT" });
      expect(value).toBeNull();
    });

    test("errors on invalid json", () => {
      const stringSchema: StandardSchemaV1<unknown, string> = {
        "~standard": {
          version: 1,
          vendor: "test",
          validate: (value) =>
            typeof value === "string" ? { value } : { issues: [{ message: "not a string" }] },
        },
      };

      const [value, error] = deserialize("[", stringSchema);
      expect(error).toEqual({ type: "INVALID_OBJECT" });
      expect(value).toBeNull();
    });

    test("errors on not array", () => {
      const stringSchema: StandardSchemaV1<unknown, string> = {
        "~standard": {
          version: 1,
          vendor: "test",
          validate: (value) =>
            typeof value === "string" ? { value } : { issues: [{ message: "not a string" }] },
        },
      };

      const [value, error] = deserialize('{"a": 1}', stringSchema);
      expect(error).toEqual({ type: "INVALID_OBJECT" });
      expect(value).toBeNull();
    });

    test("errors on array of incorrect shape key", () => {
      const stringSchema: StandardSchemaV1<unknown, string> = {
        "~standard": {
          version: 1,
          vendor: "test",
          validate: (value) =>
            typeof value === "string" ? { value } : { issues: [{ message: "not a string" }] },
        },
      };

      const [value, error] = deserialize('[[1, "a"]]', stringSchema);
      expect(error).toEqual({ type: "INVALID_OBJECT" });
      expect(value).toBeNull();
    });

    test("errors on array of incorrect shape value", () => {
      const stringSchema: StandardSchemaV1<unknown, string> = {
        "~standard": {
          version: 1,
          vendor: "test",
          validate: (value) =>
            typeof value === "string" ? { value } : { issues: [{ message: "not a string" }] },
        },
      };

      const [value, error] = deserialize('[["a", 1]]', stringSchema);
      expect(error).toEqual({ type: "VALIDATION_FAILED" });
      expect(value).toBeNull();
    });

    test("errors on async validation schema", () => {
      const asyncValidationSchema: StandardSchemaV1<unknown, string> = {
        "~standard": {
          version: 1,
          vendor: "test",
          validate: async (value) =>
            typeof value === "string" ? { value } : { issues: [{ message: "not a string" }] },
        },
      };

      const [value, error] = deserialize('[["a", "b"]]', asyncValidationSchema);
      expect(error).toEqual({ type: "ASYNC_VALIDATION_NOT_SUPPORTED" });
      expect(value).toBeNull();
    });
  });
});
