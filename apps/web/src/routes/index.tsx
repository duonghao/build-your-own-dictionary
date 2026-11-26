import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/")({ component: Page });

function Page() {
  return (
    <main className="p-8 flex-col">
      <header>
        <h1 className="sr-only text-center">Build Your Own Dictionary</h1>
      </header>
      <section className="flex-1 items-center justify-center">
        <form>
          <div aria-description="form-group">
            <label htmlFor="word">Word</label>
            <input id="word" name="word" placeholder="word" type="text" />
          </div>
        </form>
      </section>
    </main>
  );
}
