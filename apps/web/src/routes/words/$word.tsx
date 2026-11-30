import { LinkHome } from "#/blocks/links/link-home";
import { H1 } from "#/components/typography/H1";
import { H2 } from "#/components/typography/H2";
import { Separator } from "#/components/ui/separator";
import { getWordsQueryOptions } from "#/utils/queries/words";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, notFound } from "@tanstack/react-router";

export const Route = createFileRoute("/words/$word")({
  component: Page,
  loader: async ({ context, params }) => {
    const word = await context.queryClient.query(getWordsQueryOptions(params.word));
    if (!word) throw notFound();

    return word;
  },
  notFoundComponent: () => (
    <main className="flex-1 flex flex-col items-center justify-center">
      <p className="mb-2">Word not found</p>
      <LinkHome />
    </main>
  ),
});

function Page() {
  const { word } = Route.useParams();
  const wordQuery = useSuspenseQuery(getWordsQueryOptions(word));

  if (!wordQuery.data) throw notFound();

  return (
    <main className="flex-1 flex flex-col w-full max-w-lg mx-auto py-8">
      <header className="min-h-32">
        <div className="mb-2">
          <LinkHome />
        </div>
        <H1>{wordQuery.data.word}</H1>
      </header>
      <article className="min-h-64">
        <H2 className="text-base font-semibold">Definitions</H2>
        <Separator className="mt-2 mb-4" />
        <ul></ul>
      </article>
      <article className="min-h-64">
        <H2 className="text-base font-semibold">Examples</H2>
        <Separator className="mt-2 mb-4" />
        <ul></ul>
      </article>
    </main>
  );
}
