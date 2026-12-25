"use client";

import { SessionProvider } from "next-auth/react";
import { MotionConfig } from "framer-motion";
import { LanguageProvider } from "@/lib/i18n";
import type { Language } from "@/types/seatready";

export interface ProvidersProps {
  children: React.ReactNode;
  initialLang: Language;
}

export function Providers({ children, initialLang }: ProvidersProps) {
  return (
    <SessionProvider>
      <LanguageProvider initialLang={initialLang}>
        <MotionConfig reducedMotion="user">{children}</MotionConfig>
      </LanguageProvider>
    </SessionProvider>
  );
}
