import type { StandardSchemaV1 } from "../../standard-schema";

export function createTestSchema<T>(
  isValid: (value: unknown) => value is T,
): StandardSchemaV1<unknown, T> {
  return {
    "~standard": {
      version: 1,
      vendor: "test",
      validate: (value) => (isValid(value) ? { value } : { issues: [{ message: "invalid" }] }),
    },
  };
}

export function createAsyncTestSchema<T>(
  isValid: (value: unknown) => value is T,
): StandardSchemaV1<unknown, T> {
  return {
    "~standard": {
      version: 1,
      vendor: "test",
      validate: async (value) =>
        isValid(value) ? { value } : { issues: [{ message: "invalid" }] },
    },
  };
}

export const stringSchema = createTestSchema((value): value is string => typeof value === "string");
