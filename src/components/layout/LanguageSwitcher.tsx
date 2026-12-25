"use client";

import { useLanguage } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export interface LanguageSwitcherProps {
  className?: string;
  size?: "sm" | "md";
}

export function LanguageSwitcher({ className, size = "sm" }: LanguageSwitcherProps) {
  const { lang, setLanguage, t } = useLanguage();

  const btnPadding = size === "sm" ? "px-2.5 py-1 text-xs" : "px-3 py-1.5 text-sm";

  return (
    <div
      role="group"
      aria-label={t("common.languageToggle")}
      className={cn(
        "inline-flex shrink-0 items-center rounded-full border border-[#e5e7eb] bg-[#eef5f0] p-0.5",
        className
      )}
    >
      <button
        type="button"
        onClick={() => setLanguage("BN")}
        aria-pressed={lang === "BN"}
        className={cn(
          "rounded-full font-medium leading-none transition-colors duration-150 focus-ring",
          btnPadding,
          lang === "BN"
            ? "bg-[#16301c] text-white shadow-sm"
            : "text-[#4b5563] hover:text-[#16301c]"
        )}
      >
        বাংলা
      </button>
      <button
        type="button"
        onClick={() => setLanguage("EN")}
        aria-pressed={lang === "EN"}
        className={cn(
          "rounded-full font-latin font-semibold leading-none transition-colors duration-150 focus-ring",
          btnPadding,
          lang === "EN"
            ? "bg-[#16301c] text-white shadow-sm"
            : "text-[#4b5563] hover:text-[#16301c]"
        )}
      >
        EN
      </button>
    </div>
  );
}
