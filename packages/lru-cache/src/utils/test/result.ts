import type { Result } from "../../result";

/** Extract the success value for test setup; throws if the result is a failure. */
export function unwrap<T, E extends { type: string }>([value, error]: Result<T, E>): T {
  if (error) throw new Error(`Expected success, got failure: ${error.type}`);
  return value as T;
}
