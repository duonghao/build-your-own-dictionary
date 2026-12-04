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
import { Field, FieldError, FieldGroup } from "#/components/ui/field";
import { Input } from "#/components/ui/input";
import { Label } from "#/components/ui/label";
import { Spinner } from "#/components/ui/spinner";
import { postWordQueryOptions } from "#/utils/queries/words";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useState } from "react";
import { z } from "zod";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

const formSchema = z.object({
  word: z.string().min(1, {
    error: "Word must be at least 1 character.",
  }),
});

export function DialogAddWord() {
  const navigate = useNavigate();
  const [openDialog, setOpenDialog] = useState(false);
  const wordMutation = useMutation(postWordQueryOptions);
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      word: "",
    },
  });

  const onSubmit = (data: z.infer<typeof formSchema>) => {
    wordMutation.mutate(
      { word: data.word },
      {
        onSuccess: () => {
          navigate({ to: "/words/$word", params: { word: data.word } });
        },
        onError: () => {},
        onSettled: () => {},
      },
    );
  };

  return (
    <Dialog
      open={openDialog}
      onOpenChange={(open) => {
        setOpenDialog(open);

        if (!open) {
          setTimeout(() => form.reset(), 150);
        }
      }}
    >
      <DialogTrigger
        render={
          <Button>
            <span className="sr-only">Add word</span>
            <Plus />
          </Button>
        }
      />

      <DialogContent className="sm:max-w-sm">
        <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-6">
          <DialogHeader>
            <DialogTitle>Add a word</DialogTitle>
          </DialogHeader>
          <FieldGroup>
            <Controller
              name="word"
              control={form.control}
              render={({ field, fieldState }) => {
                return (
                  <Field data-invalid={fieldState.invalid}>
                    <Label htmlFor="word">Word</Label>
                    <Input {...field} aria-invalid={fieldState.invalid} placeholder="Cat" />
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                );
              }}
            />
          </FieldGroup>
          <DialogFooter>
            <DialogClose render={<Button variant="outline">Cancel</Button>} />
            <Button
              type="submit"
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
        </form>
      </DialogContent>
    </Dialog>
  );
}
