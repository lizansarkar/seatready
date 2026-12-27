import { cn } from "@/lib/utils";

export interface LogoProps {
  className?: string;
  showWordmark?: boolean;
  size?: "sm" | "md" | "lg";
}

/**
 * SeatReady text-only brand wordmark.
 */
export function Logo({ className, size = "md" }: LogoProps) {
  const textSize =
    size === "sm"
      ? "text-[17px]"
      : size === "lg"
        ? "text-2xl"
        : "text-[21px]";

  return (
    <span
      className={cn(
        "inline-flex select-none items-center font-latin font-extrabold leading-none tracking-tight text-[#0f1410]",
        textSize,
        className
      )}
    >
      Seat<span className="text-[#16301c]">Ready</span>
    </span>
  );
}
