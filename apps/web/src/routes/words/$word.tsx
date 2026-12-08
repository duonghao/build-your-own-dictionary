import { DialogDeleteWord } from "#/blocks/dialogs/dialog-delete-word";
import { DialogEditWord } from "#/blocks/dialogs/dialog-edit-word";
import { LinkHome } from "#/blocks/links/link-home";
import { H1 } from "#/components/typography/H1";
import { H2 } from "#/components/typography/H2";
import { Button } from "#/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "#/components/ui/dropdown-menu";

import { Separator } from "#/components/ui/separator";
import { getWordQueryOptions } from "#/utils/queries/words";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { Ellipsis } from "lucide-react";
import { useState } from "react";

export const Route = createFileRoute("/words/$word")({
  component: Page,
  loader: async ({ context, params }) => {
    const word = await context.queryClient.query(getWordQueryOptions(params.word));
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
  const wordQuery = useSuspenseQuery(getWordQueryOptions(word));
  const [openEditDialog, setOpenEditDialog] = useState<boolean>(false);
  const [openDeleteDialog, setOpenDeleteDialog] = useState<boolean>(false);

  if (!wordQuery.data) throw notFound();

  return (
    <main className="flex-1 flex flex-col w-full max-w-lg mx-auto py-8">
      <header className="min-h-32">
        <nav className="mb-2">
          <LinkHome />
        </nav>
        <div className="flex justify-between">
          <H1>{wordQuery.data.word}</H1>
          <div className="flex gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button variant="ghost">
                    <span className="sr-only">Options</span>
                    <Ellipsis />
                  </Button>
                }
              />
              <DropdownMenuContent align="end">
                <DropdownMenuGroup>
                  <DropdownMenuItem onClick={() => setOpenEditDialog((v) => !v)}>
                    Edit
                  </DropdownMenuItem>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuItem
                    variant="destructive"
                    onClick={() => setOpenDeleteDialog((v) => !v)}
                  >
                    Delete
                  </DropdownMenuItem>
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
            <DialogEditWord
              values={{ word }}
              open={openEditDialog}
              onOpenChange={setOpenEditDialog}
            />
            <DialogDeleteWord
              values={{ word }}
              open={openDeleteDialog}
              onOpenChange={setOpenDeleteDialog}
            />
          </div>
        </div>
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
