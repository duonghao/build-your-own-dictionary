import { describe, expect, test } from "vitest";
import { deserialize, serialise } from "./";
import { createAsyncTestSchema, createTestSchema, stringSchema } from "./utils/test";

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

describe("deserialize", () => {
  test('"[["id","value"]]" deserializes to ["id", "value"]', () => {
    const [value, error] = deserialize('[["id","value"]]', stringSchema);

    expect(error).toBeNull();
    expect(value).toStrictEqual([["id", "value"]]);
  });

  test('"[]" deserializes to no entries', () => {
    const [value, error] = deserialize("[]", stringSchema);

    expect(error).toBeNull();
    expect(value).toStrictEqual([]);
  });

  test("returns the schema's output value, not the raw JSON value", () => {
    const trimmedStringSchema = {
      "~standard": {
        ...stringSchema["~standard"],
        validate: (value: unknown) =>
          typeof value === "string"
            ? { value: value.trim() }
            : { issues: [{ message: "invalid" }] },
      },
    };

    const [value, error] = deserialize('[["a","  padded  "]]', trimmedStringSchema);

    expect(error).toBeNull();
    expect(value).toStrictEqual([["a", "padded"]]);
  });

  test("errors on null input (nothing stored)", () => {
    const [value, error] = deserialize(null, stringSchema);

    expect(error).toEqual({ type: "INVALID_OBJECT" });
    expect(value).toBeNull();
  });

  test('errors on "null" JSON', () => {
    const [value, error] = deserialize("null", stringSchema);

    expect(error).toEqual({ type: "INVALID_OBJECT" });
    expect(value).toBeNull();
  });

  test("errors on invalid json", () => {
    const [value, error] = deserialize("[", stringSchema);

    expect(error).toEqual({ type: "INVALID_OBJECT" });
    expect(value).toBeNull();
  });

  test("errors on not array", () => {
    const [value, error] = deserialize('{"a": 1}', stringSchema);

    expect(error).toEqual({ type: "INVALID_OBJECT" });
    expect(value).toBeNull();
  });

  test("errors on entry that is not an array", () => {
    const [value, error] = deserialize('["a"]', stringSchema);

    expect(error).toEqual({ type: "INVALID_OBJECT" });
    expect(value).toBeNull();
  });

  test.each([
    { json: '[["a"]]', description: "too short" },
    { json: '[["a","b","c"]]', description: "too long" },
  ])("errors on entry that is $description", ({ json }) => {
    const [value, error] = deserialize(json, stringSchema);

    expect(error).toEqual({ type: "INVALID_OBJECT" });
    expect(value).toBeNull();
  });

  test("errors on array of incorrect shape key", () => {
    const [value, error] = deserialize('[[1, "a"]]', stringSchema);

    expect(error).toEqual({ type: "INVALID_OBJECT" });
    expect(value).toBeNull();
  });

  test("errors on array of incorrect shape value", () => {
    const [value, error] = deserialize('[["a", 1]]', stringSchema);

    expect(error).toEqual({ type: "VALIDATION_FAILED" });
    expect(value).toBeNull();
  });

  test("errors on the whole input when only a later entry is invalid", () => {
    const [value, error] = deserialize('[["a","valid"],["b",1]]', stringSchema);

    expect(error).toEqual({ type: "VALIDATION_FAILED" });
    expect(value).toBeNull();
  });

  test("errors when validation returns a promise", () => {
    const asyncStringSchema = createAsyncTestSchema(
      (value): value is string => typeof value === "string",
    );

    const [value, error] = deserialize('[["a", "b"]]', asyncStringSchema);

    expect(error).toEqual({ type: "ASYNC_VALIDATION_NOT_SUPPORTED" });
    expect(value).toBeNull();
  });

  // TODO: investigate deserialise leak with async schemas
  test("errors on async validation schema even when there are no entries to validate", () => {
    const asyncStringSchema = createAsyncTestSchema(
      (value): value is string => typeof value === "string",
    );

    const [value, error] = deserialize("[]", asyncStringSchema);

    expect(error).toEqual({ type: "ASYNC_VALIDATION_NOT_SUPPORTED" });
    expect(value).toBeNull();
  });
});

describe("serialise → deserialize", () => {
  test("returns the original entries", () => {
    const entries: [string, { query: string; count: number }][] = [
      ["first", { query: "hello", count: 1 }],
      ["second", { query: "world", count: 2 }],
    ];
    const searchSchema = createTestSchema(
      (value): value is { query: string; count: number } =>
        typeof value === "object" && value !== null && "query" in value && "count" in value,
    );

    const [serialised] = serialise(entries);
    const [value, error] = deserialize(serialised, searchSchema);

    expect(error).toBeNull();
    expect(value).toStrictEqual(entries);
  });
});
