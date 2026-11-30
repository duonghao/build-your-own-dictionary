export type Failure<E extends { type: string }> = [null, E];
export type Success<T> = [T, null];
export type Result<T, E extends { type: string }> = Success<T> | Failure<E>;

export function fail<const E extends { type: string }>(error: E): Failure<E> {
  return [null, error];
}
export function success<T>(data: T): Success<T> {
  return [data, null];
}
