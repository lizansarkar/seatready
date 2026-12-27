import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { Inter, Noto_Sans_Bengali } from "next/font/google";
import { Providers } from "@/components/layout/Providers";
import { ChatWidget } from "@/components/chat/ChatWidget";
import { Toaster } from "@/components/ui/sonner";
import { LANG_COOKIE_NAME } from "@/lib/i18n/constants";
import type { Language } from "@/types/seatready";
import "./globals.css";

const notoSansBengali = Noto_Sans_Bengali({
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-bengali",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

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
    <html
      lang={initialLang === "EN" ? "en" : "bn"}
      className={`${notoSansBengali.variable} ${inter.variable}`}
      suppressHydrationWarning
    >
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
