import { BadgeCheck } from "lucide-react";
import { cn } from "@/lib/utils";

export default function CertifiedBadge({
  className,
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full bg-sky-600 text-white font-semibold shadow-sm",
        compact ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-1 text-xs",
        className
      )}
    >
      <BadgeCheck className={compact ? "h-3 w-3" : "h-3.5 w-3.5"} />
      {compact ? "Certifiée" : "Boutique certifiée"}
    </span>
  );
}
