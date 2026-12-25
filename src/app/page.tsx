import type { Metadata } from "next";
import { Navbar } from "@/components/layout/Navbar";
import { LandingContent } from "@/components/layout/LandingContent";
import { Footer } from "@/components/layout/Footer";

export const metadata: Metadata = {
  title: "SeatReady — Bilingual University Admission Mock Exam Platform",
  description:
    "Timed MCQ & OMR admission mock exams for GST, DU, RU, CU, JU, HSTU, and BUP across Science, Commerce, and Arts with offline-safe auto-save, Mistake Logbook, and AI Study Coach.",
};

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#f8faf8]">
      <Navbar />
      <div className="flex-1">
        <LandingContent />
      </div>
      <Footer />
    </div>
  );
}
