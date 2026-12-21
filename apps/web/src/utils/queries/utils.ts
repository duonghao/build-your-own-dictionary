import type { ApiError } from "../api/request";
import { HTTPError } from "../http";
import type { Result } from "../result";

export const toError = (error: ApiError) => {
  switch (error.type) {
    case "http":
      return new HTTPError(error.status, { cause: error.problem });
    default:
      return error.cause;
  }
};

export const unwrap = <T>([data, error]: Result<T, ApiError>) => {
  if (error) {
    throw toError(error);
  }

  return data as T;
};
