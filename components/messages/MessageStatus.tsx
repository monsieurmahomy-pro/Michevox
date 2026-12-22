import { Check, CheckCheck } from "lucide-react";
import { cn } from "@/lib/utils";

export function MessageStatus({
  status,
  className,
}: {
  status: string;
  className?: string;
}) {
  if (status === "failed") {
    return (
      <span className={cn("text-destructive font-medium", className)}>
        Échec
      </span>
    );
  }

  if (status === "read") {
    return (
      <CheckCheck
        className={cn("h-3.5 w-3.5 text-sky-400", className)}
        aria-label="Lu"
      />
    );
  }

  if (status === "delivered") {
    return (
      <CheckCheck
        className={cn("h-3.5 w-3.5 opacity-70", className)}
        aria-label="Distribué"
      />
    );
  }

  if (status === "sent") {
    return (
      <Check className={cn("h-3.5 w-3.5 opacity-70", className)} aria-label="Envoyé" />
    );
  }

  return null;
}
