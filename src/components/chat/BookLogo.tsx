export interface BookLogoProps {
  size?: number;
  className?: string;
  title?: string;
}

/**
 * Reusable inline SVG logo for SeatReady Helper:
 * Front-facing open book with curved top pages and a smart spark above the center.
 */
export function BookLogo({
  size = 28,
  className,
  title = "SeatReady Helper",
}: BookLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label={title}
    >
      {/* Smart spark / star above the center */}
      <path
        d="M16 2.8L17.15 5.65L20 6.8L17.15 7.95L16 10.8L14.85 7.95L12 6.8L14.85 5.65L16 2.8Z"
        fill="#FFFFFF"
        stroke="#14532D"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />

      {/* Left page */}
      <path
        d="M4.2 13.4C4.2 12.2 5.1 11.4 6.3 11.4C9.5 11.4 13.1 12 16 14.1V26.2C13.2 24.4 9.5 23.7 5.8 23.7C4.9 23.7 4.2 23 4.2 22.1V13.4Z"
        fill="#FFFFFF"
        stroke="#14532D"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />

      {/* Right page */}
      <path
        d="M27.8 13.4C27.8 12.2 26.9 11.4 25.7 11.4C22.5 11.4 18.9 12 16 14.1V26.2C18.8 24.4 22.5 23.7 26.2 23.7C27.1 23.7 27.8 23 27.8 22.1V13.4Z"
        fill="#FFFFFF"
        stroke="#14532D"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />

      {/* Subtle page lines for crisp front-book detail */}
      <path
        d="M7.5 15.8C9.7 15.9 11.8 16.4 13.4 17.2M7.5 19.2C9.6 19.3 11.7 19.8 13.4 20.6M24.5 15.8C22.3 15.9 20.2 16.4 18.6 17.2M24.5 19.2C22.4 19.3 20.3 19.8 18.6 20.6"
        stroke="#14532D"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.65"
      />

      {/* Center spine accent */}
      <path
        d="M16 14.1V26.2"
        stroke="#14532D"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default BookLogo;
