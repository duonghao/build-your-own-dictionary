import { cn } from "cn";

type H2Props = React.ComponentProps<"h2">;
export function H2({ children, className, ...props }: H2Props) {
  return (
    <h2 className={cn("text-xl", className)} {...props}>
      {children}
    </h2>
  );
}
