import { Field, FieldError, FieldGroup } from "#/components/ui/field";
import { Input } from "#/components/ui/input";
import { Label } from "#/components/ui/label";
import { cn } from "#/utils/utils";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, type UseFormReturn } from "react-hook-form";
import { z } from "zod";
import { FormErrorAlert } from "./form-error-alert";

export const formSchema = z.object({
  word: z.string().min(1, {
    error: "Word must be at least 1 character.",
  }),
});

type WordFormProps = Omit<React.ComponentProps<"form">, "onSubmit"> & {
  defaultValues?: z.infer<typeof formSchema>;
  onSubmit: (
    values: z.infer<typeof formSchema>,
    form: UseFormReturn<z.infer<typeof formSchema>>,
  ) => void;
};

export function WordForm({
  defaultValues = { word: "" },
  onSubmit,
  children,
  className,
  ...props
}: WordFormProps) {
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues,
  });

  const serverError = form.formState.errors.root?.serverError;

  return (
    <form
      {...props}
      onSubmit={form.handleSubmit((values) => onSubmit(values, form))}
      className={cn("space-y-4", className)}
    >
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
      {serverError && (
        <FormErrorAlert
          title="Submission Failed"
          description="Your submission could not be processed. Please check your submission and try again."
          error={serverError}
        />
      )}
      {children}
    </form>
  );
}
