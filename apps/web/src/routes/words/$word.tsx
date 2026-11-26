import { H1 } from "#/components/typography/H1";
import { H2 } from "#/components/typography/H2";
import { getWordsQueryOptions } from "#/utils/queries/words";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/words/$word")({
  component: Page,
  loader: async ({ context, params }) => {
    await context.queryClient.query(getWordsQueryOptions(params.word));
  },
});

function Page() {
  const { word } = Route.useParams();
  const wordQuery = useSuspenseQuery(getWordsQueryOptions(word));

  return (
    <main className="flex-1 p-8 flex flex-col container mx-auto">
      <header>
        <H1>{wordQuery.data.word}</H1>
      </header>
      <article>
        <H2>Definitions</H2>
        <ul></ul>
      </article>
      <article>
        <H2>Examples</H2>
        <ul></ul>
      </article>
    </main>
  );
}
