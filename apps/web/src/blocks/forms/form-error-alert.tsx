import { Alert, AlertDescription, AlertTitle } from "#/components/ui/alert";
import { Button } from "#/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { AlertCircleIcon, ChevronsUpDown } from "lucide-react";

interface FormErrorAlertProps {
  title: string;
  description: string;
  error: {
    message?: string;
  };
}
export function FormErrorAlert({ title, description, error }: FormErrorAlertProps) {
  return (
    <Alert variant="destructive">
      <AlertCircleIcon />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription className="space-y-4">
        <p>{description}</p>
        <Collapsible>
          <div className="flex items-center justify-between gap-4">
            <span>Details</span>
            <CollapsibleTrigger
              render={
                <Button variant="ghost" size="icon">
                  <span className="sr-only">Toggle details</span>
                  <ChevronsUpDown />
                </Button>
              }
            />
          </div>

          <CollapsibleContent>{error.message}</CollapsibleContent>
        </Collapsible>
      </AlertDescription>
    </Alert>
  );
}
