import type { Request, RequestOptions } from "../request";

export type WordParams = { word: string };
export type WordBody = { word: string };
export type Word = {
  id: string;
  word: string;
};

const wordPath = (word: string) => `/api/words/${encodeURIComponent(word)}`;

export const createWords = (request: Request) => ({
  get: ({ word }: WordParams, options?: RequestOptions) =>
    request<Word>("GET", wordPath(word), options),
  post: (body: WordBody, options?: RequestOptions) =>
    request<Word>("POST", "/api/words", { ...options, body }),
  patch: ({ word }: WordParams, body: WordBody, options?: RequestOptions) =>
    request<Word>("PATCH", wordPath(word), { ...options, body }),
  delete: ({ word }: WordParams, options?: RequestOptions) =>
    request<null>("DELETE", wordPath(word), options),
});
