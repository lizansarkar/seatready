"use client";

import Link from "next/link";
import { useLanguage } from "@/lib/i18n";
import { Logo } from "./Logo";

const UNIVERSITY_CLUSTERS = [
  "BUET",
  "CUET",
  "KUET",
  "RUET",
  "DU",
  "GST",
  "RU",
  "CU",
  "JU",
  "HSTU",
  "BUP",
] as const;

export function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="border-t border-[#e5e7eb]/80 bg-[#fafbfa]">
      <div className="mx-auto max-w-[1160px] px-4 py-12 sm:px-6">
        <div className="grid gap-10 md:grid-cols-12">
          {/* Brand Column */}
          <div className="space-y-4 md:col-span-5">
            <Link href="/" className="inline-flex rounded-md focus-ring">
              <Logo />
            </Link>
            <p className="max-w-sm text-sm leading-relaxed text-[#4b5563]">
              {t("footer.description")}
            </p>
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#4b5563]">
                {t("footer.clustersTitle")}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {UNIVERSITY_CLUSTERS.map((cluster) => (
                  <span
                    key={cluster}
                    className="inline-flex items-center rounded-md border border-[#e5e7eb] bg-[#f8faf8] px-2.5 py-1 font-latin text-xs font-semibold text-[#16301c]"
                  >
                    {cluster}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Streams */}
          <div className="space-y-3 md:col-span-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[#0f1410]">
              {t("footer.streamsTitle")}
            </h3>
            <ul className="space-y-2 text-sm text-[#4b5563]">
              <li>
                <Link
                  href="/exams?stream=SCIENCE"
                  className="transition-colors hover:text-[#16301c]"
                >
                  {t("streams.science")}
                </Link>
              </li>
              <li>
                <Link
                  href="/exams?stream=COMMERCE"
                  className="transition-colors hover:text-[#16301c]"
                >
                  {t("streams.commerce")}
                </Link>
              </li>
              <li>
                <Link
                  href="/exams?stream=ARTS"
                  className="transition-colors hover:text-[#16301c]"
                >
                  {t("streams.arts")}
                </Link>
              </li>
            </ul>
          </div>

          {/* Platform */}
          <div className="space-y-3 md:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[#0f1410]">
              {t("footer.platformTitle")}
            </h3>
            <ul className="space-y-2 text-sm text-[#4b5563]">
              <li>
                <Link href="/exams" className="transition-colors hover:text-[#16301c]">
                  {t("footer.examCatalog")}
                </Link>
              </li>
              <li>
                <Link href="/leaderboard" className="transition-colors hover:text-[#16301c]">
                  {t("footer.rankList")}
                </Link>
              </li>
              <li>
                <Link href="/mistakes" className="transition-colors hover:text-[#16301c]">
                  {t("footer.mistakeBook")}
                </Link>
              </li>
              <li>
                <Link href="/pricing" className="transition-colors hover:text-[#16301c]">
                  {t("footer.plans")}
                </Link>
              </li>
            </ul>
          </div>

          {/* Account */}
          <div className="space-y-3 md:col-span-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[#0f1410]">
              {t("footer.accountTitle")}
            </h3>
            <ul className="space-y-2 text-sm text-[#4b5563]">
              <li>
                <Link href="/dashboard" className="transition-colors hover:text-[#16301c]">
                  {t("nav.dashboard")}
                </Link>
              </li>
              <li>
                <Link href="/login" className="transition-colors hover:text-[#16301c]">
                  {t("nav.login")}
                </Link>
              </li>
              <li>
                <Link href="/register" className="transition-colors hover:text-[#16301c]">
                  {t("nav.register")}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-[#e5e7eb] pt-6 text-xs text-[#4b5563] sm:flex-row sm:items-center">
          <p>{t("footer.copyright")}</p>
          <p>{t("footer.note")}</p>
        </div>
      </div>
    </footer>
  );
}
