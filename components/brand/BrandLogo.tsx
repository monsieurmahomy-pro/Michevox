import Link from "next/link";
import { cn } from "@/lib/utils";

type Props = {
  href?: string;
  showName?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
  nameClassName?: string;
};

const sizeMap = {
  sm: "h-8 w-8",
  md: "h-9 w-9",
  lg: "h-11 w-11",
};

export default function BrandLogo({
  href = "/",
  showName = true,
  size = "md",
  className,
  nameClassName,
}: Props) {
  const content = (
    <>
      <img
        src="/logo-michevox.png"
        alt="Michevox"
        className={cn(sizeMap[size], "rounded-full object-cover bg-black shrink-0")}
      />
      {showName && (
        <span className={cn("font-bold tracking-tight", size === "lg" ? "text-2xl" : "text-xl", nameClassName)}>
          Michevox
        </span>
      )}
    </>
  );

  if (!href) {
    return <span className={cn("inline-flex items-center gap-2.5 min-w-0", className)}>{content}</span>;
  }

  return (
    <Link href={href} className={cn("inline-flex items-center gap-2.5 min-w-0", className)}>
      {content}
    </Link>
  );
}
