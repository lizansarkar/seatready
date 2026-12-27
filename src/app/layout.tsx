import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { Providers } from "@/components/layout/Providers";
import { ChatWidget } from "@/components/chat/ChatWidget";
import { Toaster } from "@/components/ui/sonner";
import { LANG_COOKIE_NAME } from "@/lib/i18n/constants";
import type { Language } from "@/types/seatready";
import "./globals.css";

const GOOGLE_FONTS_HREF =
  "https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&family=Inter:wght@400;500;600;700&family=Noto+Sans+Bengali:wght@400;500;600;700&family=Poppins:wght@600;700;800&display=swap";

export const metadata: Metadata = {
  title: {
    default: "SeatReady — Public & Engineering Admission Practice",
    template: "%s | SeatReady",
  },
  description:
    "Lightweight bilingual timed MCQ & OMR admission exam simulator for Bangladesh public and engineering universities with AI explanations, Mistake Logbook, and progress analytics.",
  openGraph: {
    title: "SeatReady — Public & Engineering Admission Practice",
    description:
      "Timed bilingual MCQ mock exams with instant rankings, AI explanations, and chapter-level weakness analytics.",
    siteName: "SeatReady",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#16301c",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const cookieLang = cookieStore.get(LANG_COOKIE_NAME)?.value?.toUpperCase();
  const initialLang: Language = cookieLang === "EN" ? "EN" : "BN";

  return (
    <html lang={initialLang === "EN" ? "en" : "bn"} suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link rel="stylesheet" href={GOOGLE_FONTS_HREF} />
      </head>
      <body className="min-h-screen bg-[#fafbfa] font-sans text-[#0f1410] antialiased">
        <Providers initialLang={initialLang}>
          {children}
          <ChatWidget />
          <Toaster position="top-right" richColors />
        </Providers>
      </body>
    </html>
  );
}
