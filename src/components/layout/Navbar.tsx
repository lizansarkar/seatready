"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import {
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
} from "lucide-react";
import { clearClientCache } from "@/lib/client-cache";
import { useLanguage } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Logo } from "./Logo";
import { LanguageSwitcher } from "./LanguageSwitcher";

type SessionUserLike = {
  name?: string | null;
  email?: string | null;
  role?: string | null;
  stream?: string | null;
};

const NAV_LINKS = [
  { href: "/exams", labelKey: "nav.exams" },
  { href: "/leaderboard", labelKey: "nav.leaderboard" },
  { href: "/mistakes", labelKey: "nav.mistakes" },
  { href: "/pricing", labelKey: "nav.pricing" },
] as const;

export function Navbar() {
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const { t } = useLanguage();
  const [mobileOpen, setMobileOpen] = useState(false);

  const sessionUser = session?.user as SessionUserLike | undefined;
  const isAuthenticated = status === "authenticated" && Boolean(sessionUser);
  const isAdmin = sessionUser?.role === "ADMIN";

  const isActiveLink = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  const handleSignOut = () => {
    setMobileOpen(false);
    clearClientCache();
    void signOut({ callbackUrl: "/" });
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#0f1410]/[0.07] bg-[#fafbfa]/80 backdrop-blur-xl supports-[backdrop-filter]:bg-[#fafbfa]/70 transition-colors">
      <div className="mx-auto flex h-16 max-w-[1160px] items-center justify-between gap-4 px-4 sm:px-6">
        {/* Brand */}
        <Link
          href="/"
          className="shrink-0 rounded-md py-1 focus-ring"
          aria-label="SeatReady Home"
        >
          <Logo />
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
          {NAV_LINKS.map((item) => {
            const active = isActiveLink(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "rounded-md px-3 py-2 text-sm font-medium transition-colors duration-150 focus-ring",
                  active
                    ? "bg-[#eef5f0] text-[#16301c]"
                    : "text-[#4b5563] hover:bg-[#f8faf8] hover:text-[#0f1410]"
                )}
              >
                {t(item.labelKey)}
              </Link>
            );
          })}
        </nav>

        {/* Desktop Actions */}
        <div className="hidden items-center gap-2.5 md:flex">
          <LanguageSwitcher />

          {status === "loading" ? (
            <div className="h-9 w-28 animate-pulse rounded-md bg-[#eef5f0]" />
          ) : isAuthenticated ? (
            <>
              {isAdmin && (
                <Button asChild variant="outline" size="sm" className="border-[#e5e7eb]">
                  <Link href="/admin">
                    <ShieldCheck className="h-4 w-4 text-[#16301c]" />
                    {t("nav.admin")}
                  </Link>
                </Button>
              )}
              <Button asChild size="sm">
                <Link href="/dashboard">
                  <LayoutDashboard className="h-4 w-4" />
                  {t("nav.dashboard")}
                </Link>
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={handleSignOut}
                title={t("common.signOut")}
                aria-label={t("common.signOut")}
                className="h-9 w-9 text-[#4b5563] hover:bg-[#fee2e2]/60 hover:text-[#dc2626]"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm" className="text-[#0f1410]">
                <Link href="/login">{t("nav.login")}</Link>
              </Button>
              <Button asChild size="sm">
                <Link href="/register">{t("nav.register")}</Link>
              </Button>
            </>
          )}
        </div>

        {/* Mobile Controls */}
        <div className="flex items-center gap-2 md:hidden">
          <LanguageSwitcher />
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label={t("common.openMenu")}
                className="h-9 w-9 border-[#e5e7eb] bg-white"
              >
                <Menu className="h-4 w-4 text-[#0f1410]" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="flex w-[84vw] max-w-xs flex-col bg-white p-5">
              <SheetHeader className="text-left">
                <SheetTitle>
                  <Logo size="sm" />
                </SheetTitle>
                <SheetDescription className="text-xs text-[#4b5563]">
                  {t("brand.tagline")}
                </SheetDescription>
              </SheetHeader>

              <nav className="mt-6 flex flex-col gap-1" aria-label="Mobile navigation">
                {NAV_LINKS.map((item) => {
                  const active = isActiveLink(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors",
                        active
                          ? "bg-[#eef5f0] text-[#16301c]"
                          : "text-[#0f1410] hover:bg-[#f8faf8]"
                      )}
                    >
                      {t(item.labelKey)}
                    </Link>
                  );
                })}
              </nav>

              <div className="mt-auto space-y-2.5 border-t border-[#e5e7eb] pt-4">
                {isAuthenticated ? (
                  <>
                    <div className="mb-2 rounded-lg bg-[#f8faf8] px-3 py-2">
                      <p className="truncate text-sm font-semibold text-[#0f1410]">
                        {sessionUser?.name || t("common.student")}
                      </p>
                      {sessionUser?.email && (
                        <p className="truncate text-xs text-[#4b5563]">
                          {sessionUser.email}
                        </p>
                      )}
                    </div>
                    <Button asChild className="w-full justify-start" size="sm">
                      <Link href="/dashboard" onClick={() => setMobileOpen(false)}>
                        <LayoutDashboard className="h-4 w-4" />
                        {t("nav.dashboard")}
                      </Link>
                    </Button>
                    {isAdmin && (
                      <Button
                        asChild
                        variant="outline"
                        size="sm"
                        className="w-full justify-start border-[#e5e7eb]"
                      >
                        <Link href="/admin" onClick={() => setMobileOpen(false)}>
                          <ShieldCheck className="h-4 w-4 text-[#16301c]" />
                          {t("nav.admin")}
                        </Link>
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={handleSignOut}
                      className="w-full justify-start text-[#dc2626] hover:bg-[#fef2f2] hover:text-[#dc2626]"
                    >
                      <LogOut className="h-4 w-4" />
                      {t("common.signOut")}
                    </Button>
                  </>
                ) : (
                  <>
                    <Button asChild className="w-full" size="sm">
                      <Link href="/register" onClick={() => setMobileOpen(false)}>
                        {t("nav.register")}
                      </Link>
                    </Button>
                    <Button
                      asChild
                      variant="outline"
                      size="sm"
                      className="w-full border-[#e5e7eb]"
                    >
                      <Link href="/login" onClick={() => setMobileOpen(false)}>
                        {t("nav.login")}
                      </Link>
                    </Button>
                  </>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
