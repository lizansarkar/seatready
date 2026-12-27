import type { Metadata } from "next";
import { unstable_cache } from "next/cache";
import { Hind_Siliguri, Poppins } from "next/font/google";
import prisma from "@/lib/prisma";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { HomeFrame } from "@/components/home/HomeFrame";
import { HeroSection } from "@/components/home/HeroSection";
import {
  TrustBarSection,
  type TrustCounts,
} from "@/components/home/TrustBarSection";
import { FeaturesSection } from "@/components/home/FeaturesSection";
import { HowItWorksSection } from "@/components/home/HowItWorksSection";
import { FinalCtaSection } from "@/components/home/FinalCtaSection";
import {
  PLACEHOLDER_TRUST_COUNTS,
  USE_LIVE_DB_COUNTS,
} from "@/components/home/homeContent";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-poppins",
  display: "swap",
});

const hindSiliguri = Hind_Siliguri({
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-hind-siliguri",
  display: "swap",
});

export const metadata: Metadata = {
  title: "SeatReady — Practice Real Admission Tests & Get Your Rank Instantly",
  description:
    "Timed 100-question MCQ admission mock tests for Bangladesh public universities (GST, DU, RU, CU, JU, HSTU, BUP) with instant scores, rankings, and AI explanations.",
};

const getLiveTrustCounts = unstable_cache(
  async (): Promise<TrustCounts> => {
    const [questions, mockExams, units, groups] = await Promise.all([
      prisma.question.count(),
      prisma.exam.count({ where: { status: "PUBLISHED" } }),
      prisma.unit.count(),
      prisma.unit.groupBy({ by: ["universityGroup"] }),
    ]);
    return { questions, mockExams, units, universities: groups.length };
  },
  ["home-trust-counts-v2"],
  { revalidate: 300 }
);

export default async function HomePage() {
  let counts: TrustCounts = PLACEHOLDER_TRUST_COUNTS;
  if (USE_LIVE_DB_COUNTS) {
    try {
      counts = await getLiveTrustCounts();
    } catch {
      counts = PLACEHOLDER_TRUST_COUNTS;
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#f8faf8]">
      <Navbar />
      <main className="flex flex-1 flex-col">
        <HomeFrame fontClassName={`${poppins.variable} ${hindSiliguri.variable}`}>
          <HeroSection />
          <TrustBarSection counts={counts} />
          <FeaturesSection />
          <HowItWorksSection />
          <FinalCtaSection />
        </HomeFrame>
      </main>
      <Footer />
    </div>
  );
}
