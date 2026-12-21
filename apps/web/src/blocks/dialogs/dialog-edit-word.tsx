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
import { patchWordQueryOptions } from "#/utils/queries/words";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useState } from "react";
import { z } from "zod";
import { type UseFormReturn } from "react-hook-form";
import { formSchema, WordForm } from "../forms/word-form";
import { HTTPError, StatusConflict } from "#/utils/http";

interface DialogEditWordProps {
  open?: boolean;
  onOpenChange?: (value: boolean) => void;
  values: z.infer<typeof formSchema>;
}
export function DialogEditWord({ values, open, onOpenChange }: DialogEditWordProps) {
  const navigate = useNavigate();
  const [internalOpen, setInternalOpen] = useState(false);
  const wordMutation = useMutation(patchWordQueryOptions);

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
    const { word: oldWord } = values;
    const { word: newWord } = data;

    wordMutation.mutate(
      { oldWord, newWord },
      {
        onSuccess: async (_data, _variables, _onMutateResult, { client }) => {
          if (newWord !== oldWord) {
            await navigate({ to: "/words/$word", params: { word: newWord } });
            client.removeQueries({ queryKey: ["words", oldWord] });
            handleOpen(false);
            return;
          }

          client.invalidateQueries({ queryKey: ["words", oldWord] });
          handleOpen(false);
        },
        onError: (error) => {
          if (error instanceof HTTPError) {
            switch (error.statusCode) {
              case StatusConflict:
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
      {!isControlled && (
        <DialogTrigger
          render={
            <Button>
              <span className="sr-only">Add word</span>
              <Plus />
            </Button>
          }
        />
      )}
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Edit</DialogTitle>
        </DialogHeader>
        <WordForm id="edit-word-form" onSubmit={handleSubmit} defaultValues={values} />
        <DialogFooter>
          <DialogClose render={<Button variant="outline">Cancel</Button>} />
          <Button
            type="submit"
            form="edit-word-form"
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
