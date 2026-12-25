import { cn } from "@/lib/utils";

export interface LogoProps {
  className?: string;
  showWordmark?: boolean;
  size?: "sm" | "md" | "lg";
}

export function Logo({ className, showWordmark = true, size = "md" }: LogoProps) {
  const boxSize =
    size === "sm" ? "h-7 w-7 rounded-md" : size === "lg" ? "h-9 w-9 rounded-lg" : "h-8 w-8 rounded-lg";
  const textSize =
    size === "sm" ? "text-base" : size === "lg" ? "text-xl" : "text-[17px]";

  return (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <span
        className={cn(
          "inline-flex shrink-0 items-center justify-center bg-[#16301c] text-white shadow-sm",
          boxSize
        )}
        aria-hidden="true"
      >
        {/* Minimalist OMR circle + precision checkmark mark */}
        <svg
          viewBox="0 0 24 24"
          className={size === "sm" ? "h-4 w-4" : "h-[18px] w-[18px]"}
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <circle
            cx="12"
            cy="12"
            r="8.25"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeOpacity="0.45"
          />
          <circle cx="12" cy="12" r="4.25" fill="currentColor" fillOpacity="0.16" />
          <path
            d="M8.5 12.2L10.9 14.6L15.7 9.4"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      {showWordmark && (
        <span
          className={cn(
            "font-latin font-bold tracking-tight text-[#0f1410] leading-none",
            textSize
          )}
        >
          Seat<span className="text-[#16301c]">Ready</span>
        </span>
      )}
    </span>
  );
}
