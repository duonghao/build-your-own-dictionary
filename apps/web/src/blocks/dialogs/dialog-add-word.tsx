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
import { Field, FieldGroup } from "#/components/ui/field";
import { Input } from "#/components/ui/input";
import { Label } from "#/components/ui/label";
import { postWordQueryOptions } from "#/utils/queries/words";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useState } from "react";

export function DialogAddWord() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const wordMutation = useMutation(postWordQueryOptions);

  const handleSubmit = (event: React.SubmitEvent) => {
    event.preventDefault();

    const formData = new FormData(event.target as HTMLFormElement);
    const word = formData.get("word");

    if (typeof word !== "string" || !word) return;

    wordMutation.mutate(
      { word },
      {
        onSuccess: () => {
          navigate({ to: "/words/$word", params: { word } });
        },
        onError: () => {},
        onSettled: () => {},
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button>
            <span className="sr-only">Add word</span>
            <Plus />
          </Button>
        }
      />

      <DialogContent className="sm:max-w-sm">
        <form onSubmit={handleSubmit} className="grid gap-6">
          <DialogHeader>
            <DialogTitle>Add a word</DialogTitle>
          </DialogHeader>
          <FieldGroup>
            <Field>
              <Label htmlFor="word">Word</Label>
              <Input id="word" name="word" placeholder="Cat" />
            </Field>
          </FieldGroup>
          <DialogFooter>
            <DialogClose render={<Button variant="outline">Cancel</Button>} />
            <Button type="submit">Save</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
