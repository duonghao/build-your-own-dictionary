import { mutationOptions, queryOptions } from "@tanstack/react-query";
import { API_BASE } from "../api/base";
import type { Word } from "../api/types";

export const getWordsQueryOptions = (word: string) =>
  queryOptions({
    queryKey: ["word", word],
    queryFn: async () => {
      const response = await fetch(`${API_BASE}/api/words/${encodeURIComponent(word)}`, {
        method: "GET",
      });
      if (!response.ok) {
        if (response.status === 404) return null;

        throw new Error(`Failed to fetch word: ${response.status}`);
      }
      const json = (await response.json()) as Word;

      return json;
    },
  });

export const postWordQueryOptions = mutationOptions({
  mutationKey: ["words", "post"],
  mutationFn: async ({ word }: { word: string }) => {
    const response = await fetch(`${API_BASE}/api/words`, {
      method: "POST",
      body: JSON.stringify({
        word,
      }),
    });

    if (!response.ok) {
      throw new Error(`Failed to post word: ${response.status}`);
    }
  },
});
