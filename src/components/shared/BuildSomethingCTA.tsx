import Link from "next/link";
import { cn } from "@/lib/utils";

type Variant = "hero" | "pinned" | "compact";

const styles: Record<Variant, string> = {
  hero:
    "px-8 py-4 text-sm lg:text-base tracking-wide rounded-md shadow-[0_0_0_1px_rgba(var(--color-accent-rgb),0.25),0_8px_30px_-8px_rgba(var(--color-accent-rgb),0.35)]",
  pinned: "w-full px-4 py-3 text-xs tracking-wide rounded-md",
  compact: "px-4 py-2 text-xs tracking-wide rounded-md",
};

/**
 * The one deliberately-not-subtle element in the whole system (Blueprint §3, §6).
 * Every other affordance is quiet by comparison — this is the only thing that
 * should ever compete for a visitor's eye on first load.
 */
export function BuildSomethingCTA({
  variant = "compact",
  className,
}: {
  variant?: Variant;
  className?: string;
}) {
  return (
    <Link
      href="/engine"
      className={cn(
        "group inline-flex items-center justify-center gap-2 font-mono font-semibold",
        "bg-accent text-bg hover:bg-accent/90 transition-colors duration-150",
        styles[variant],
        className
      )}
    >
      BUILD SOMETHING
      <span className="transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden>
        →
      </span>
    </Link>
  );
}
