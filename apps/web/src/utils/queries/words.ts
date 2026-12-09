import { mutationOptions, queryOptions } from "@tanstack/react-query";
import { API_BASE } from "../api/base";
import type { Word } from "../api/types";
import { http, HTTPError } from "../http";

const createWordQueryKey = (word: string) => ["words", word];

export const getWordQueryOptions = (word: string) =>
  queryOptions({
    queryKey: createWordQueryKey(word),
    queryFn: async () => {
      const response = await fetch(`${API_BASE}/api/words/${encodeURIComponent(word)}`, {
        method: "GET",
      });

      if (!response.ok) {
        switch (response.status) {
          case http.statusNotFound.code:
            return null;
          default:
            throw new HTTPError(response.status);
        }
      }

      const json = (await response.json()) as Word;

      return json;
    },
  });

export const postWordQueryOptions = mutationOptions({
  mutationKey: ["words", "post"],
  mutationFn: async ({ word: postWord }: { word: string }) => {
    const response = await fetch(`${API_BASE}/api/words`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        word: postWord,
      }),
    });

    if (!response.ok) {
      throw new HTTPError(response.status);
    }
  },
});

export const patchWordQueryOptions = mutationOptions({
  mutationKey: ["words", "patch"],
  mutationFn: async ({ oldWord, newWord }: { oldWord: string; newWord: string }) => {
    const response = await fetch(`${API_BASE}/api/words/${encodeURIComponent(oldWord)}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        word: newWord,
      }),
    });

    if (!response.ok) {
      throw new HTTPError(response.status);
    }
  },
});

export const deleteWordQueryOptions = mutationOptions({
  mutationKey: ["words", "delete"],
  mutationFn: async ({ word }: { word: string }) => {
    const response = await fetch(`${API_BASE}/api/words/${encodeURIComponent(word)}`, {
      method: "DELETE",
    });

    if (!response.ok) {
      throw new HTTPError(response.status);
    }
  },
});
