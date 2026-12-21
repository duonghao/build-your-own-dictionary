import { API_BASE } from "./config";
import { createRequest, type ClientOptions } from "./request";
import { createWords } from "./entities/words";

export const createClient = (url: string, options?: ClientOptions) => {
  const request = createRequest(url, options);

  return {
    words: createWords(request),
  };
};

export type Client = ReturnType<typeof createClient>;

export const api = createClient(API_BASE);
