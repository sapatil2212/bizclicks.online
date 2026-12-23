import { cn } from "@/lib/utils";

/** The product name as text. The site does not use a logo image. */
export function BrandWordmark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-block text-xl font-semibold leading-none tracking-tight", className)}>
      bizclicks
    </span>
  );
}
