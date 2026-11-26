import { cn } from "cn";

type H1Props = React.ComponentProps<"h1">;
export function H1({ children, className, ...props }: H1Props) {
  return (
    <h1 className={cn("text-2xl font-bold", className)} {...props}>
      {children}
    </h1>
  );
}
