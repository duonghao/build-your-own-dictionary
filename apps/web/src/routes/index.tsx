import { Field, FieldLabel } from "#/components/ui/field";
import { InputGroup, InputGroupAddon, InputGroupInput } from "#/components/ui/input-group";
import { Search } from "lucide-react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Button } from "#/components/ui/button";
import { H1 } from "#/components/typography/H1";
import { H2 } from "#/components/typography/H2";
import { lruCache, useLRUCache } from "#/hooks/useLRUCache";
import { Suspense, use } from "react";
import { browser } from "react-dom";
import { Skeleton } from "#/components/ui/skeleton";
import { DialogAddWord } from "#/blocks/dialogs/dialog-add-word";

export const Route = createFileRoute("/")({ component: Page });

function Page() {
  const navigate = useNavigate();
  const recentlySearchedCache = useLRUCache(lruCache);

  const handleSubmit = (event: React.SubmitEvent) => {
    event.preventDefault();

    const formData = new FormData(event.currentTarget as HTMLFormElement);
    const word = formData.get("word");

    if (typeof word !== "string" || !word) return;

    recentlySearchedCache.set(word, word);
    navigate({ to: "/words/$word", params: { word } });
  };

  return (
    <main className="flex-1 flex flex-col justify-center w-full max-w-lg mx-auto py-8">
      <header>
        <H1 className="sr-only">Build Your Own Dictionary</H1>
      </header>
      <div className="flex-1 flex flex-col justify-center gap-6">
        <div className="flex gap-2">
          <search className="w-full">
            <form onSubmit={handleSubmit}>
              <Field>
                <FieldLabel className="sr-only" htmlFor="word">
                  Word
                </FieldLabel>
                <InputGroup>
                  <InputGroupInput id="word" name="word" placeholder="Search a word" />
                  <InputGroupAddon align="inline-end">
                    <Button type="submit" variant="ghost" size="icon" aria-label="Search word">
                      <Search />
                    </Button>
                  </InputGroupAddon>
                </InputGroup>
              </Field>
            </form>
          </search>
          <DialogAddWord />
        </div>
        <RecentlySearched entries={recentlySearchedCache.entries} />
      </div>
    </main>
  );
}

interface RecentlySearchedProps {
  entries: [string, string][];
}
function RecentlySearched({ entries }: RecentlySearchedProps) {
  return (
    <section aria-labelledby="recent-searches-heading" className="ml-2 relative">
      <div className="absolute top-0 left-0">
        <H2 id="recent-searches-heading" className="text-sm text-muted-foreground font-light mb-2">
          Recent Searches
        </H2>
        <Suspense fallback={<RecentlySearchedListSkeleton />}>
          <RecentlySearchedList entries={entries} />
        </Suspense>
      </div>
    </section>
  );
}

interface RecentlySearchedListProps {
  entries: [string, string][];
}
function RecentlySearchedList({ entries }: RecentlySearchedListProps) {
  use(browser());

  return (
    <ol className="flex flex-col gap-2">
      {entries.map(([key, value]) => (
        <li key={key} className="text-muted-foreground text-sm">
          <Link to="/words/$word" params={{ word: value }}>
            {value}
          </Link>
        </li>
      ))}
    </ol>
  );
}

function RecentlySearchedListSkeleton() {
  return (
    <div className="flex flex-col gap-2">
      <Skeleton className="h-5 w-[120px]" />
      <Skeleton className="h-5 w-[120px]" />
    </div>
  );
}
