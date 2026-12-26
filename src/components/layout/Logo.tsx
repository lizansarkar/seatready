import { cn } from "@/lib/utils";

export interface LogoProps {
  className?: string;
  showWordmark?: boolean;
  size?: "sm" | "md" | "lg";
}

/**
 * SeatReady brand mark:
 * Deep Forest Green (#16301c) rounded emblem with a crisp white admission-sheet
 * shield/page shape and precision verified checkmark — legible at 16px favicon to 48px header.
 */
export function Logo({ className, showWordmark = true, size = "md" }: LogoProps) {
  const boxSize =
    size === "sm"
      ? "h-7 w-7 rounded-lg"
      : size === "lg"
        ? "h-10 w-10 rounded-xl"
        : "h-8 w-8 rounded-lg";
  const svgSize = size === "sm" ? "h-4 w-4" : size === "lg" ? "h-6 w-6" : "h-5 w-5";
  const textSize =
    size === "sm" ? "text-base" : size === "lg" ? "text-xl" : "text-[18px]";

  return (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <span
        className={cn(
          "inline-flex shrink-0 items-center justify-center bg-[#16301c] text-white shadow-sm ring-1 ring-inset ring-white/10",
          boxSize
        )}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 32 32"
          className={svgSize}
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Exam sheet body */}
          <path
            d="M8.5 5.5H19L23.5 10V24.5C23.5 25.6046 22.6046 26.5 21.5 26.5H10.5C9.39543 26.5 8.5 25.6046 8.5 24.5V7.5C8.5 6.39543 9.39543 5.5 8.5 5.5Z"
            fill="white"
            fillOpacity="0.14"
            stroke="white"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Corner fold */}
          <path
            d="M18.5 5.5V10.5H23.5"
            stroke="white"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeOpacity="0.85"
          />
          {/* Seat/OMR verified check */}
          <path
            d="M12.2 18.2L15.1 21.1L20.3 15.2"
            stroke="white"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      {showWordmark && (
        <span
          className={cn(
            "font-latin font-bold tracking-tight leading-none text-[#0f1410]",
            textSize
          )}
        >
          Seat<span className="text-[#16301c]">Ready</span>
        </span>
      )}
    </span>
  );
}
