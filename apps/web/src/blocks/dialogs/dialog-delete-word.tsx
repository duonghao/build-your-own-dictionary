import { Button } from "#/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
} from "#/components/ui/dialog";
import { deleteWordQueryOptions } from "#/utils/queries/words";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { TrashIcon } from "lucide-react";
import type z from "zod";
import type { formSchema } from "../forms/word-form";
import { useState } from "react";
import { Spinner } from "#/components/ui/spinner";
import { HTTPError } from "#/utils/http";
import { FormErrorAlert } from "../forms/form-error-alert";

interface DialogDeleteWordProps {
  open?: boolean;
  onOpenChange?: (value: boolean) => void;
  values: z.infer<typeof formSchema>;
}
export function DialogDeleteWord({ values, open, onOpenChange }: DialogDeleteWordProps) {
  const navigate = useNavigate();
  const [internalOpen, setInternalOpen] = useState<boolean>(false);
  const deleteMutation = useMutation({
    ...deleteWordQueryOptions,
    onMutate: () => {
      setSubmissionError(null);
    },
  });
  const [submissionError, setSubmissionError] = useState<{ message: string } | null>(null);

  const isControlled = open !== undefined;
  const isOpen = isControlled ? open : internalOpen;
  const handleOpen = (v: boolean) => {
    if (isControlled) {
      onOpenChange?.(v);
    }

    setInternalOpen(v);
  };

  function handleDelete() {
    const { word } = values;

    deleteMutation.mutate(
      { word },
      {
        onSuccess: () => {
          navigate({ to: "/" });
        },
        onError: (mutationError) => {
          if (mutationError instanceof HTTPError) {
            setSubmissionError({
              message: `${mutationError.name} (${mutationError.statusCode}) - ${mutationError.message}`,
            });
          }
        },
      },
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleOpen}>
      {!isControlled && (
        <DialogTrigger
          render={
            <Button
              variant="destructive"
              className="bg-background text-primary-background hover:text-destructive"
            >
              <TrashIcon />
              <span className="sr-only">Delete</span>
            </Button>
          }
        />
      )}
      <DialogContent className="max-w-sm">
        <DialogTitle>Are you sure you want to delete?</DialogTitle>
        {submissionError && (
          <FormErrorAlert
            title="Submission Failed"
            description="Your submission could not be processed. Please check your submission and try again."
            error={submissionError}
          />
        )}
        <DialogFooter>
          <DialogClose render={<Button variant="outline">Cancel</Button>} />
          <Button
            variant="destructive"
            type="submit"
            disabled={deleteMutation.isPending}
            data-pending={deleteMutation.isPending || undefined}
            className="grid"
            onClick={() => handleDelete()}
          >
            <span
              aria-hidden={deleteMutation.isPending}
              className="col-start-1 row-start-1 transition-opacity group-data-pending/button:opacity-0 group-data-pending/button:delay-150"
            >
              Delete
            </span>
            <span
              aria-hidden={!deleteMutation.isPending}
              className="col-start-1 row-start-1 inline-flex items-center gap-1.5 opacity-0 transition-opacity group-data-pending/button:opacity-100 group-data-pending/button:delay-150"
            >
              <Spinner />
              Deleting...
            </span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
