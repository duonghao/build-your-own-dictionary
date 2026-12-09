import { Button } from "#/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "#/components/ui/dialog";
import { Spinner } from "#/components/ui/spinner";
import { postWordQueryOptions } from "#/utils/queries/words";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useState } from "react";
import { z } from "zod";
import { type UseFormReturn } from "react-hook-form";
import { formSchema, WordForm } from "../forms/word-form";
import { http, HTTPError } from "#/utils/http";

interface DialogAddWordProps {
  open?: boolean;
  onOpenChange?: (value: boolean) => void;
}
export function DialogAddWord({ open, onOpenChange }: DialogAddWordProps) {
  const navigate = useNavigate();
  const [internalOpen, setInternalOpen] = useState(false);
  const wordMutation = useMutation(postWordQueryOptions);

  const isControlled = open !== undefined;
  const isOpen = isControlled ? open : internalOpen;
  const handleOpen = (v: boolean) => {
    if (isControlled) {
      onOpenChange?.(v);
    }

    setInternalOpen(v);
  };

  function handleSubmit(
    data: z.infer<typeof formSchema>,
    form: UseFormReturn<z.infer<typeof formSchema>>,
  ) {
    const { word } = data;

    wordMutation.mutate(
      { word },
      {
        onSuccess: () => {
          navigate({ to: "/words/$word", params: { word: data.word } });
        },
        onError: (error) => {
          if (error instanceof HTTPError) {
            switch (error.statusCode) {
              case http.statusConflict.code:
                form.setError("word", {
                  message: "Word already taken.",
                });
                break;
              default:
                form.setError("root.serverError", {
                  message: `${error.name} (${error.statusCode}) - ${error.message}`,
                });
            }
          }
        },
        onSettled: () => {},
      },
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleOpen}>
      <DialogTrigger
        render={
          <Button>
            <span className="sr-only">Add word</span>
            <Plus />
          </Button>
        }
      />
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Add a word</DialogTitle>
        </DialogHeader>
        <WordForm id="add-word-form" onSubmit={handleSubmit} />
        <DialogFooter>
          <DialogClose render={<Button variant="outline">Cancel</Button>} />
          <Button
            type="submit"
            form="add-word-form"
            disabled={wordMutation.isPending}
            data-pending={wordMutation.isPending || undefined}
            className="grid"
          >
            <span
              aria-hidden={wordMutation.isPending}
              className="col-start-1 row-start-1 transition-opacity group-data-pending/button:opacity-0 group-data-pending/button:delay-150"
            >
              Save
            </span>
            <span
              aria-hidden={!wordMutation.isPending}
              className="col-start-1 row-start-1 inline-flex items-center gap-1.5 opacity-0 transition-opacity group-data-pending/button:opacity-100 group-data-pending/button:delay-150"
            >
              <Spinner />
              Saving...
            </span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
