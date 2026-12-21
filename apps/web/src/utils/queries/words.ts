import { mutationOptions, queryOptions } from "@tanstack/react-query";
import { api } from "../api/client";
import { StatusNotFound } from "../http";
import { unwrap } from "./utils";

const createWordQueryKey = (word: string) => ["words", word];

export const getWordQueryOptions = (word: string) =>
  queryOptions({
    queryKey: createWordQueryKey(word),
    queryFn: async ({ signal }) => {
      const result = await api.words.get({ word }, { signal });
      const [, error] = result;

      if (error?.type === "http" && error.status === StatusNotFound) {
        return null;
      }

      return unwrap(result);
    },
  });

export const postWordQueryOptions = mutationOptions({
  mutationKey: ["words", "post"],
  mutationFn: async ({ word }: { word: string }) => unwrap(await api.words.post({ word })),
});

export const patchWordQueryOptions = mutationOptions({
  mutationKey: ["words", "patch"],
  mutationFn: async ({ oldWord, newWord }: { oldWord: string; newWord: string }) =>
    unwrap(await api.words.patch({ word: oldWord }, { word: newWord })),
});

export const deleteWordQueryOptions = mutationOptions({
  mutationKey: ["words", "delete"],
  mutationFn: async ({ word }: { word: string }) => unwrap(await api.words.delete({ word })),
});
