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
import { LeaderboardPreviewSection } from "@/components/home/LeaderboardPreviewSection";
import {
  PricingPreviewSection,
  type HomePlanSummary,
} from "@/components/home/PricingPreviewSection";
import { FinalCtaSection } from "@/components/home/FinalCtaSection";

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
  title: "SeatReady — Practice Real Public & Engineering Admission Tests",
  description:
    "Online timed MCQ admission practice platform for Bangladesh public & engineering universities with AI explanations, Mistake Logbook, and progress analytics.",
};

const getHomeData = unstable_cache(
  async (): Promise<{ counts: TrustCounts; plans: HomePlanSummary }> => {
    const [questions, mockExams, units, groups, activePlans] = await Promise.all([
      prisma.question.count(),
      prisma.exam.count({ where: { status: "PUBLISHED" } }),
      prisma.unit.count(),
      prisma.unit.groupBy({ by: ["universityGroup"] }),
      prisma.plan.findMany({
        where: { isActive: true },
        orderBy: { priceBdt: "asc" },
        select: { priceBdt: true, durationDays: true },
      }),
    ]);

    const first = activePlans[0] ?? { priceBdt: 99, durationDays: 30 };
    const second = activePlans[1] ?? null;

    return {
      counts: {
        questions,
        mockExams,
        units,
        universities: groups.length,
      },
      plans: {
        priceBdt: first.priceBdt,
        durationDays: first.durationDays,
        seasonPriceBdt: second ? second.priceBdt : null,
      },
    };
  },
  ["home-landing-data-v3"],
  { revalidate: 300 }
);

export default async function HomePage() {
  let counts: TrustCounts = {
    questions: 12560,
    mockExams: 28,
    units: 25,
    universities: 11,
  };
  let plans: HomePlanSummary = {
    priceBdt: 99,
    durationDays: 30,
    seasonPriceBdt: 299,
  };

  try {
    const data = await getHomeData();
    counts = data.counts;
    plans = data.plans;
  } catch {
    // Fallback gracefully if DB is momentarily unavailable
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#f8faf8]">
      <Navbar />
      <main className="flex flex-1 flex-col">
        <HomeFrame fontClassName={`${poppins.variable} ${hindSiliguri.variable}`}>
          <HeroSection totalQuestions={counts.questions} />
          <TrustBarSection counts={counts} />
          <FeaturesSection />
          <LeaderboardPreviewSection />
          <PricingPreviewSection plans={plans} />
          <FinalCtaSection />
        </HomeFrame>
      </main>
      <Footer />
    </div>
  );
}
