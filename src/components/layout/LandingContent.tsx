"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BookOpen,
  BookX,
  BriefcaseBusiness,
  CheckCircle2,
  Clock,
  FlaskConical,
  ShieldCheck,
  Sparkles,
  WifiOff,
} from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { InteractiveExamPreview } from "./InteractiveExamPreview";

const CLUSTERS = [
  { code: "GST", labelKey: "clusters.GST" },
  { code: "DU", labelKey: "clusters.DU" },
  { code: "RU", labelKey: "clusters.RU" },
  { code: "CU", labelKey: "clusters.CU" },
  { code: "JU", labelKey: "clusters.JU" },
  { code: "HSTU", labelKey: "clusters.HSTU" },
  { code: "BUP", labelKey: "clusters.BUP" },
] as const;

const STREAMS = [
  {
    key: "SCIENCE",
    href: "/exams?stream=SCIENCE",
    titleKey: "streams.scienceFull",
    unitsKey: "streams.scienceUnits",
    subjectsKey: "streams.scienceSubjects",
    ctaKey: "streams.scienceCta",
    icon: FlaskConical,
    accent: "bg-[#eef5f0] text-[#16301c]",
  },
  {
    key: "COMMERCE",
    href: "/exams?stream=COMMERCE",
    titleKey: "streams.commerceFull",
    unitsKey: "streams.commerceUnits",
    subjectsKey: "streams.commerceSubjects",
    ctaKey: "streams.commerceCta",
    icon: BriefcaseBusiness,
    accent: "bg-[#eef5f0] text-[#16301c]",
  },
  {
    key: "ARTS",
    href: "/exams?stream=ARTS",
    titleKey: "streams.artsFull",
    unitsKey: "streams.artsUnits",
    subjectsKey: "streams.artsSubjects",
    ctaKey: "streams.artsCta",
    icon: BookOpen,
    accent: "bg-[#eef5f0] text-[#16301c]",
  },
] as const;

const PILLARS = [
  {
    icon: Clock,
    titleKey: "features.simTitle",
    descKey: "features.simDesc",
  },
  {
    icon: WifiOff,
    titleKey: "features.syncTitle",
    descKey: "features.syncDesc",
  },
  {
    icon: BookX,
    titleKey: "features.mistakeTitle",
    descKey: "features.mistakeDesc",
  },
  {
    icon: Sparkles,
    titleKey: "features.aiTitle",
    descKey: "features.aiDesc",
  },
] as const;

export function LandingContent() {
  const { t } = useLanguage();

  return (
    <main>
      {/* Hero Section */}
      <section className="exam-paper-grid border-b border-[#e5e7eb]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Hero Copy */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: "easeOut" }}
              className="space-y-6 lg:col-span-7"
            >
              <span className="inline-flex items-center gap-2 rounded-full border border-[#16301c]/15 bg-[#eef5f0] px-3.5 py-1 font-latin text-xs font-semibold tracking-wide text-[#16301c]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#16301c]" aria-hidden="true" />
                {t("hero.badge")}
              </span>

              <h1 className="max-w-2xl text-3xl font-bold tracking-tight text-[#0f1410] sm:text-4xl lg:text-[46px]">
                {t("hero.title")}
              </h1>

              <p className="max-w-2xl text-base leading-relaxed text-[#4b5563] sm:text-lg">
                {t("hero.subtitle")}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button asChild size="lg" className="px-6 text-sm font-semibold">
                  <Link href="/exams">
                    {t("hero.primaryCta")}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="border-[#d1d5db] bg-white px-6 text-sm font-semibold text-[#0f1410] hover:border-[#16301c] hover:bg-[#eef5f0]"
                >
                  <Link href="/register">{t("hero.secondaryCta")}</Link>
                </Button>
              </div>

              {/* Compact Spec Strip */}
              <div className="grid grid-cols-2 gap-3 pt-4 sm:grid-cols-4">
                {[
                  { label: t("hero.stat1Label"), value: t("hero.stat1Value") },
                  { label: t("hero.stat2Label"), value: t("hero.stat2Value") },
                  { label: t("hero.stat3Label"), value: t("hero.stat3Value") },
                  { label: t("hero.stat4Label"), value: t("hero.stat4Value") },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-lg border border-[#e5e7eb] bg-white px-3 py-2.5"
                  >
                    <p className="text-[11px] font-medium text-[#4b5563]">{stat.label}</p>
                    <p className="mt-0.5 text-xs font-bold text-[#16301c] sm:text-[13px]">
                      {stat.value}
                    </p>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* Right: Crisp Exam-Paper Spec Sheet Card */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.08, ease: "easeOut" }}
              className="lg:col-span-5"
            >
              <div className="exam-card overflow-hidden">
                <div className="flex items-center justify-between border-b border-[#e5e7eb] bg-[#16301c] px-5 py-3.5 text-white">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-[#bbf7d0]" />
                    <span className="text-xs font-semibold tracking-wide">
                      {t("hero.paperBadge")}
                    </span>
                  </div>
                  <span className="tabular-timer rounded bg-white/15 px-2 py-0.5 text-xs font-semibold">
                    60:00
                  </span>
                </div>

                <div className="space-y-4 p-5">
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-[#0f1410]">{t("hero.paperUnit")}</p>
                    <p className="text-xs font-semibold text-[#dc2626]">
                      {t("hero.paperNegative")}
                    </p>
                    <p className="text-xs leading-relaxed text-[#4b5563]">
                      {t("hero.paperDesc")}
                    </p>
                  </div>

                  {/* Mini Sample Sheet Visual */}
                  <div className="rounded-lg border border-[#e5e7eb] bg-[#f8faf8] p-3.5">
                    <div className="mb-2 flex items-center justify-between text-[11px] font-semibold text-[#4b5563]">
                      <span>OMR</span>
                      <span className="font-latin text-[#16301c]">A · B · C · D</span>
                    </div>
                    <div className="space-y-2">
                      {[
                        { num: "01", filled: 1 },
                        { num: "02", filled: 2 },
                        { num: "03", filled: 1 },
                        { num: "04", filled: 0 },
                      ].map((row) => (
                        <div key={row.num} className="flex items-center justify-between">
                          <span className="tabular-timer text-xs font-semibold text-[#4b5563]">
                            {row.num}
                          </span>
                          <div className="flex items-center gap-2.5">
                            {["A", "B", "C", "D"].map((letter, i) => (
                              <span
                                key={letter}
                                className={
                                  i === row.filled
                                    ? "inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#16301c] font-latin text-[10px] font-bold text-white"
                                    : "inline-flex h-6 w-6 items-center justify-center rounded-full border border-[#d1d5db] bg-white font-latin text-[10px] font-medium text-[#4b5563]"
                                }
                              >
                                {letter}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <ul className="space-y-1.5 text-xs text-[#0f1410]">
                    {[
                      t("streams.scienceFull"),
                      t("streams.commerceFull"),
                      t("streams.artsFull"),
                    ].map((item) => (
                      <li key={item} className="flex items-center gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#15803d]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Interactive Exam Preview Section */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
          className="mb-8 max-w-2xl space-y-2.5"
        >
          <span className="inline-block text-xs font-semibold uppercase tracking-wider text-[#16301c]">
            {t("preview.eyebrow")}
          </span>
          <h2 className="text-2xl font-bold tracking-tight text-[#0f1410] sm:text-3xl">
            {t("preview.title")}
          </h2>
          <p className="text-sm leading-relaxed text-[#4b5563] sm:text-base">
            {t("preview.subtitle")}
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.1 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
        >
          <InteractiveExamPreview />
        </motion.div>
      </section>

      {/* University Cluster Strip */}
      <section className="border-y border-[#e5e7eb] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="mb-7 flex flex-col justify-between gap-2 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#16301c]">
                {t("clusters.eyebrow")}
              </p>
              <h2 className="mt-1 text-xl font-bold text-[#0f1410] sm:text-2xl">
                {t("clusters.title")}
              </h2>
            </div>
            <p className="max-w-md text-xs text-[#4b5563] sm:text-sm">
              {t("clusters.subtitle")}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7">
            {CLUSTERS.map((cluster) => (
              <Link
                key={cluster.code}
                href="/exams"
                className="group flex flex-col rounded-lg border border-[#e5e7eb] bg-[#f8faf8] px-3.5 py-3 transition-colors duration-150 hover:border-[#16301c] hover:bg-[#eef5f0] focus-ring"
              >
                <span className="font-latin text-base font-bold tracking-tight text-[#16301c]">
                  {cluster.code}
                </span>
                <span className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-[#4b5563] group-hover:text-[#0f1410]">
                  {t(cluster.labelKey)}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Stream Cards */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
        <div className="mb-8 max-w-2xl space-y-2.5">
          <span className="inline-block text-xs font-semibold uppercase tracking-wider text-[#16301c]">
            {t("streams.eyebrow")}
          </span>
          <h2 className="text-2xl font-bold tracking-tight text-[#0f1410] sm:text-3xl">
            {t("streams.title")}
          </h2>
          <p className="text-sm leading-relaxed text-[#4b5563] sm:text-base">
            {t("streams.subtitle")}
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {STREAMS.map((stream) => {
            const Icon = stream.icon;
            return (
              <motion.div
                key={stream.key}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.28, ease: "easeOut" }}
                className="exam-card flex flex-col justify-between p-6 transition-colors duration-150 hover:border-[#16301c]/50"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex h-10 w-10 items-center justify-center rounded-lg ${stream.accent}`}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="font-latin text-[11px] font-semibold text-[#16301c]">
                      {t(stream.unitsKey)}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="text-lg font-bold text-[#0f1410]">
                      {t(stream.titleKey)}
                    </h3>
                    <p className="text-sm leading-relaxed text-[#4b5563]">
                      {t(stream.subjectsKey)}
                    </p>
                  </div>
                </div>

                <div className="mt-6 border-t border-[#e5e7eb] pt-4">
                  <Link
                    href={stream.href}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#16301c] transition-colors hover:text-[#1f4227] focus-ring rounded"
                  >
                    {t(stream.ctaKey)}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* 4-Pillar Feature Grid */}
      <section className="border-t border-[#e5e7eb] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="mb-10 max-w-2xl space-y-2.5">
            <span className="inline-block text-xs font-semibold uppercase tracking-wider text-[#16301c]">
              {t("features.eyebrow")}
            </span>
            <h2 className="text-2xl font-bold tracking-tight text-[#0f1410] sm:text-3xl">
              {t("features.title")}
            </h2>
            <p className="text-sm leading-relaxed text-[#4b5563] sm:text-base">
              {t("features.subtitle")}
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {PILLARS.map((pillar, idx) => {
              const Icon = pillar.icon;
              return (
                <motion.div
                  key={pillar.titleKey}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.25, delay: idx * 0.04, ease: "easeOut" }}
                  className="rounded-xl border border-[#e5e7eb] bg-[#f8faf8] p-5"
                >
                  <span className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#16301c] text-white">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="text-base font-bold text-[#0f1410]">
                    {t(pillar.titleKey)}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#4b5563]">
                    {t(pillar.descKey)}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Bottom CTA Banner */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-2xl border border-[#16301c] bg-[#16301c] px-6 py-10 text-white sm:px-10 sm:py-12">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div className="max-w-xl space-y-2">
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                {t("cta.title")}
              </h2>
              <p className="text-sm leading-relaxed text-white/80 sm:text-base">
                {t("cta.subtitle")}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button
                asChild
                size="lg"
                className="bg-white px-6 text-sm font-semibold text-[#16301c] hover:bg-[#eef5f0] active:bg-[#dce9df]"
              >
                <Link href="/register">
                  {t("cta.primary")}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-white/30 bg-transparent px-6 text-sm font-semibold text-white hover:bg-white/10 hover:text-white"
              >
                <Link href="/exams">{t("cta.secondary")}</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
