"use client";

import { useLanguage } from "@/lib/i18n";

interface HomeFrameProps {
  children: React.ReactNode;
  fontClassName: string;
}

/**
 * Applies home-scoped fonts (Poppins for headings, Inter for English body,
 * Hind Siliguri for Bangla) without modifying global layout.tsx or globals.css.
 */
export function HomeFrame({ children, fontClassName }: HomeFrameProps) {
  const { lang } = useLanguage();
  const isBn = lang === "BN";

  return (
    <div
      className={fontClassName}
      style={{
        fontFamily: isBn
          ? "var(--font-hind-siliguri), var(--font-inter), sans-serif"
          : "var(--font-inter), var(--font-hind-siliguri), sans-serif",
      }}
    >
      {children}
    </div>
  );
}
