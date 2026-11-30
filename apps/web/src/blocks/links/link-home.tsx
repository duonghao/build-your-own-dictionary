import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

export function LinkHome() {
  return (
    <Link to="/">
      <div className="flex gap-1 text-sm items-center">
        <ArrowLeft size={14} />
        Home
      </div>
    </Link>
  );
}
