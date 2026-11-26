import { Field, FieldLabel } from "#/components/ui/field";
import { InputGroup, InputGroupAddon, InputGroupInput } from "#/components/ui/input-group";
import { Search } from "lucide-react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Button } from "#/components/ui/button";
import { H1 } from "#/components/typography/H1";

export const Route = createFileRoute("/")({ component: Page });

function Page() {
  const navigate = useNavigate();

  const handleSubmit = (event: React.SubmitEvent) => {
    event.preventDefault();

    const formData = new FormData(event.currentTarget as HTMLFormElement);
    const word = formData.get("word");

    if (typeof word !== "string" || !word) return;

    navigate({ to: "/words/$word", params: { word } });
  };

  return (
    <main className="flex-1 p-8 flex flex-col container mx-auto">
      <header>
        <H1 className="sr-only text-center">Build Your Own Dictionary</H1>
      </header>
      <section className="flex-1 flex justify-center items-center">
        <form onSubmit={handleSubmit} className="w-full max-w-lg mx-auto">
          <Field>
            <FieldLabel className="sr-only" htmlFor="word">
              Word
            </FieldLabel>
            <InputGroup>
              <InputGroupInput id="word" name="word" placeholder="Look up a word" />
              <InputGroupAddon align="inline-end">
                <Button type="submit" variant="ghost" size="icon" aria-label="Look up word">
                  <Search />
                </Button>
              </InputGroupAddon>
            </InputGroup>
          </Field>
        </form>
      </section>
    </main>
  );
}
