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

interface DialogEditWordProps {
  open?: boolean;
  onOpenChange?: (value: boolean) => void;
  values: z.infer<typeof formSchema>;
}
export function DialogEditWord({
  values,
  open: controlledOpen,
  onOpenChange: onControlledOpenChange,
}: DialogEditWordProps) {
  const navigate = useNavigate();
  const [openDialog, setOpenDialog] = useState(false);
  const wordMutation = useMutation(patchWordQueryOptions);

  function handleSubmit(
    data: z.infer<typeof formSchema>,
    _form: UseFormReturn<z.infer<typeof formSchema>>,
  ) {
    const { word: oldWord } = values;
    const { word: newWord } = data;

    wordMutation.mutate(
      { oldWord, newWord },
      {
        onSuccess: (_data, _variables, _onMutateResult, { client }) => {
          if (newWord !== oldWord) {
            navigate({ to: "/words/$word", params: { word: newWord } });
            client.removeQueries({ queryKey: ["words", oldWord] });
            return;
          }

          client.invalidateQueries({ queryKey: ["words", oldWord] });
        },
        onError: () => {},
        onSettled: () => {},
      },
    );
  }

  return (
    <Dialog
      open={controlledOpen || openDialog}
      onOpenChange={(open) => {
        if (onControlledOpenChange) {
          onControlledOpenChange(open);
          return;
        }

        setOpenDialog(open);
      }}
    >
      {controlledOpen === undefined && (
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
