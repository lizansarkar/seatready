import type { Metadata } from "next";
import { Hind_Siliguri, Poppins } from "next/font/google";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { HomeFrame } from "@/components/home/HomeFrame";
import { HeroSection } from "@/components/home/HeroSection";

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
    "Timed 100-question MCQ admission mock tests for Bangladesh public universities (GST, DU, RU, CU, JU, HSTU) with instant scores, rankings, and AI explanations.",
};

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#f8faf8]">
      <Navbar />
      <main className="flex flex-1 flex-col justify-center">
        <HomeFrame fontClassName={`${poppins.variable} ${hindSiliguri.variable}`}>
          <HeroSection />
        </HomeFrame>
      </main>
      <Footer />
    </div>
  );
}
