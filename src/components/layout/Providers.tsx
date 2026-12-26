"use client";

import { SessionProvider } from "next-auth/react";
import { LanguageProvider } from "@/lib/i18n";
import type { Language } from "@/types/seatready";

export interface ProvidersProps {
  children: React.ReactNode;
  initialLang: Language;
}

/**
 * Lightweight app providers — zero global animation library weight.
 */
export function Providers({ children, initialLang }: ProvidersProps) {
  return (
    <SessionProvider refetchOnWindowFocus={false} refetchWhenOffline={false}>
      <LanguageProvider initialLang={initialLang}>{children}</LanguageProvider>
    </SessionProvider>
  );
}
