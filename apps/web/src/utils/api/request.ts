import { StatusNoContent } from "../http";
import { fail, success, type Result } from "../result";

export type FieldError = {
  pointer: string;
  code: string;
  detail: string;
  params?: Record<string, unknown>;
};

export type Problem = {
  type: string;
  status: number;
  title: string;
  detail?: string;
  instance?: string;
  errors?: FieldError[];
};

export type ApiError =
  | { type: "http"; status: number; problem: Problem | null }
  | { type: "network"; cause: unknown }
  | { type: "parse"; cause: unknown };

export type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export type RequestOptions = {
  signal?: AbortSignal;
  headers?: HeadersInit;
};

export type ClientOptions = {
  headers?: HeadersInit;
  fetch?: typeof fetch;
};

const readProblem = async (response: Response): Promise<Problem | null> => {
  if (!response.headers.get("Content-Type")?.includes("application/problem+json")) {
    return null;
  }

  try {
    return (await response.json()) as Problem;
  } catch {
    return null;
  }
};

export const createRequest = (url: string, options: ClientOptions = {}) => {
  const baseUrl = url.replace(/\/+$/, "");

  return async function request<T>(
    method: Method,
    path: string,
    init: RequestOptions & { body?: unknown } = {},
  ): Promise<Result<T, ApiError>> {
    const headers = new Headers(options.headers);
    new Headers(init.headers).forEach((value, key) => headers.set(key, value));

    if (init.body !== undefined) {
      headers.set("Content-Type", "application/json");
    }

    let response: Response;

    try {
      response = await (options.fetch ?? fetch)(`${baseUrl}${path}`, {
        method,
        headers,
        body: init.body === undefined ? undefined : JSON.stringify(init.body),
        signal: init.signal,
      });
    } catch (cause) {
      return fail({ type: "network", cause });
    }

    if (!response.ok) {
      return fail({ type: "http", status: response.status, problem: await readProblem(response) });
    }

    if (response.status === StatusNoContent) {
      return success(null as T);
    }

    try {
      return success((await response.json()) as T);
    } catch (cause) {
      return fail({ type: "parse", cause });
    }
  };
};

export type Request = ReturnType<typeof createRequest>;
