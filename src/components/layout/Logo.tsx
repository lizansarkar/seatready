import { cn } from "@/lib/utils";

export interface LogoProps {
  className?: string;
  showWordmark?: boolean;
  size?: "sm" | "md" | "lg";
}

/**
 * SeatReady brand mark — matches the approved auditorium-seat + checkmark emblem
 * in Deep Forest Green (#16301c) with clean Seat (ink) + Ready (#16301c) wordmark.
 */
export function SeatReadyChairIcon({
  className,
  inverted = false,
}: {
  className?: string;
  inverted?: boolean;
}) {
  const fg = inverted ? "#ffffff" : "#16301c";
  const cut = inverted ? "#16301c" : "#ffffff";

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Pedestal legs (rear & front angled bars) */}
      <path
        d="M21 43.5V54M13.5 52.2L29 56.8M44 45.5V51M38.5 49.3L50.5 52.8"
        stroke={fg}
        strokeWidth="3.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Seat chair silhouette (tilted backrest + curved seat base) */}
      <path
        d="M12.5 14.5C12.2 11.2 14.7 8.4 18 8.3L28.5 7.9C32.2 7.8 35.4 10.6 35.8 14.3L37.4 29.2L50.2 31.4C53.6 32 56.1 35 55.8 38.5C55.5 41.3 53.6 43.6 50.8 44.3L32.8 48.8C24.5 50.8 16.4 45.2 15.1 36.8L12.5 14.5Z"
        fill={fg}
      />

      {/* Crisp white inner contour curve separating backrest/seat edge */}
      <path
        d="M18.2 14.5L20.3 33.4C20.9 38.6 25.8 42.1 30.9 40.9L47 36.9"
        stroke={cut}
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* White knockout halo behind the checkmark */}
      <path
        d="M29.8 26.8L36.2 33.2L50.4 16.6"
        stroke={cut}
        strokeWidth="11.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Bold verified checkmark */}
      <path
        d="M29.8 26.8L36.2 33.2L50.4 16.6"
        stroke={fg}
        strokeWidth="5.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Logo({ className, showWordmark = true, size = "md" }: LogoProps) {
  const iconSize =
    size === "sm"
      ? "h-7 w-7"
      : size === "lg"
        ? "h-10 w-10"
        : "h-8 w-8";
  const textSize =
    size === "sm"
      ? "text-[17px]"
      : size === "lg"
        ? "text-2xl"
        : "text-[20px]";

  return (
    <span className={cn("inline-flex select-none items-center gap-2", className)}>
      <SeatReadyChairIcon className={cn("shrink-0", iconSize)} />
      {showWordmark && (
        <span
          className={cn(
            "font-latin font-extrabold leading-none tracking-tight text-[#0f1410]",
            textSize
          )}
        >
          Seat<span className="text-[#16301c]">Ready</span>
        </span>
      )}
    </span>
  );
}
