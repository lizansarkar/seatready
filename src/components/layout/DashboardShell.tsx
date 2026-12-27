"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import {
  ArrowLeft,
  BookX,
  ClipboardList,
  CreditCard,
  Database,
  FileText,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  Trophy,
  type LucideIcon,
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

export interface DashboardShellProps {
  children: React.ReactNode;
  role?: "STUDENT" | "ADMIN";
  user?: {
    name?: string | null;
    email?: string | null;
    role?: "STUDENT" | "ADMIN";
    stream?: string | null;
  } | null;
}

interface NavItem {
  href: string;
  labelKey: string;
  icon: LucideIcon;
  exact?: boolean;
}

const STUDENT_NAV: NavItem[] = [
  { href: "/dashboard", labelKey: "nav.dashboard", icon: LayoutDashboard, exact: true },
  { href: "/exams", labelKey: "nav.exams", icon: FileText },
  { href: "/mistakes", labelKey: "nav.mistakes", icon: BookX },
  { href: "/leaderboard", labelKey: "nav.leaderboard", icon: Trophy },
  { href: "/pricing", labelKey: "nav.pricing", icon: CreditCard },
];

const ADMIN_NAV: NavItem[] = [
  { href: "/admin", labelKey: "admin.overview", icon: ShieldCheck, exact: true },
  { href: "/admin/units", labelKey: "admin.units", icon: Layers },
  { href: "/admin/exams", labelKey: "admin.exams", icon: ClipboardList },
  { href: "/admin/questions", labelKey: "admin.questions", icon: Database },
  { href: "/admin/payments", labelKey: "admin.payments", icon: CreditCard },
];

type SessionUserLike = {
  name?: string | null;
  email?: string | null;
  role?: string | null;
  stream?: string | null;
};

export function DashboardShell({ children, role, user }: DashboardShellProps) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const { t } = useLanguage();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const sessionUser = session?.user as SessionUserLike | undefined;
  const resolvedUser = user ?? (sessionUser
    ? {
        name: sessionUser.name,
        email: sessionUser.email,
        role: sessionUser.role === "ADMIN" ? ("ADMIN" as const) : ("STUDENT" as const),
        stream: sessionUser.stream,
      }
    : null);

  const effectiveRole: "STUDENT" | "ADMIN" =
    role ?? (resolvedUser?.role === "ADMIN" ? "ADMIN" : "STUDENT");

  const isAdminView = effectiveRole === "ADMIN";
  const hasAdminAccess = resolvedUser?.role === "ADMIN" || isAdminView;
  const navItems = isAdminView ? ADMIN_NAV : STUDENT_NAV;

  const mobileBottomItems: NavItem[] = isAdminView
    ? [
        ...ADMIN_NAV,
        { href: "/dashboard", labelKey: "nav.dashboard", icon: LayoutDashboard, exact: true },
      ]
    : STUDENT_NAV;

  const isItemActive = (item: NavItem) => {
    if (item.exact) return pathname === item.href;
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  };

  const getStreamLabel = (stream: string | null | undefined) => {
    if (stream === "SCIENCE") return t("streams.science");
    if (stream === "COMMERCE") return t("streams.commerce");
    if (stream === "ARTS") return t("streams.arts");
    return null;
  };

  const initials = (resolvedUser?.name || (isAdminView ? "A" : "S"))
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  const renderSidebarLinks = (onNavigate?: () => void) => (
    <div className="flex flex-1 flex-col justify-between overflow-y-auto px-3 py-4">
      <div className="space-y-6">
        <nav className="space-y-1" aria-label={isAdminView ? "Admin navigation" : "Student navigation"}>
          <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-[#4b5563]">
            {isAdminView ? t("admin.title") : t("nav.dashboard")}
          </p>
          {navItems.map((item) => {
            const active = isItemActive(item);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors duration-150 focus-ring",
                  active
                    ? "bg-[#16301c] text-white shadow-sm"
                    : "text-[#4b5563] hover:bg-[#eef5f0] hover:text-[#16301c]"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{t(item.labelKey)}</span>
              </Link>
            );
          })}
        </nav>

        {isAdminView ? (
          <div className="border-t border-[#e5e7eb] pt-4">
            <Link
              href="/dashboard"
              onClick={onNavigate}
              className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-[#4b5563] transition-colors hover:bg-[#eef5f0] hover:text-[#16301c] focus-ring"
            >
              <ArrowLeft className="h-4 w-4 shrink-0" />
              <span className="truncate">{t("admin.backToStudent")}</span>
            </Link>
          </div>
        ) : (
          hasAdminAccess && (
            <div className="border-t border-[#e5e7eb] pt-4">
              <Link
                href="/admin"
                onClick={onNavigate}
                className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-[#4b5563] transition-colors hover:bg-[#eef5f0] hover:text-[#16301c] focus-ring"
              >
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#16301c]" />
                <span className="truncate">{t("nav.admin")}</span>
              </Link>
            </div>
          )
        )}
      </div>

      {/* Bottom User Card */}
      <div className="mt-6 space-y-2 border-t border-[#e5e7eb] pt-4">
        <div className="flex items-center gap-2.5 rounded-lg bg-[#f8faf8] px-2.5 py-2">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#16301c] font-latin text-xs font-bold text-white">
            {initials || "SR"}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-[#0f1410]">
              {resolvedUser?.name || (isAdminView ? t("common.admin") : t("common.student"))}
            </p>
            <p className="truncate text-[11px] text-[#4b5563]">
              {getStreamLabel(resolvedUser?.stream) ?? resolvedUser?.email ?? t("common.student")}
            </p>
          </div>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => {
            clearClientCache();
            void signOut({ callbackUrl: "/" });
          }}
          className="w-full justify-start gap-2.5 px-3 text-xs text-[#4b5563] hover:bg-[#fef2f2] hover:text-[#dc2626]"
        >
          <LogOut className="h-3.5 w-3.5" />
          {t("common.signOut")}
        </Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#fafbfa]">
      {/* Desktop Fixed Sidebar (240px) */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[240px] flex-col border-r border-[#e5e7eb] bg-white lg:flex">
        <div className="flex h-16 shrink-0 items-center border-b border-[#e5e7eb] px-5">
          <Link href="/" className="rounded-md focus-ring" aria-label="SeatReady Home">
            <Logo />
          </Link>
        </div>
        {renderSidebarLinks()}
      </aside>

      {/* Main Column */}
      <div className="flex min-h-screen flex-col lg:pl-[240px]">
        {/* Top Bar (Twitter-style frosted glass blur) */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-[#0f1410]/[0.07] bg-[#fafbfa]/80 px-4 backdrop-blur-xl supports-[backdrop-filter]:bg-[#fafbfa]/70 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            {/* Mobile Drawer Trigger */}
            <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
              <SheetTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label={t("common.openMenu")}
                  className="h-9 w-9 shrink-0 border-[#e5e7eb] bg-white lg:hidden"
                >
                  <Menu className="h-4 w-4 text-[#0f1410]" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="flex w-[260px] flex-col bg-white p-0">
                <SheetHeader className="flex h-16 justify-center border-b border-[#e5e7eb] px-5 text-left">
                  <SheetTitle>
                    <Link href="/" onClick={() => setDrawerOpen(false)}>
                      <Logo size="sm" />
                    </Link>
                  </SheetTitle>
                  <SheetDescription className="sr-only">
                    {isAdminView ? t("admin.title") : t("nav.dashboard")}
                  </SheetDescription>
                </SheetHeader>
                {renderSidebarLinks(() => setDrawerOpen(false))}
              </SheetContent>
            </Sheet>

            <Link href="/" className="shrink-0 lg:hidden" aria-label="SeatReady Home">
              <Logo size="sm" />
            </Link>

            <div className="hidden items-center gap-2 lg:flex">
              <span
                className={cn(
                  "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold",
                  isAdminView
                    ? "bg-[#16301c] text-white"
                    : "bg-[#eef5f0] text-[#16301c]"
                )}
              >
                {isAdminView ? t("admin.title") : t("common.student")}
              </span>
              {getStreamLabel(resolvedUser?.stream) && !isAdminView && (
                <span className="text-xs font-medium text-[#4b5563]">
                  {getStreamLabel(resolvedUser?.stream)}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <LanguageSwitcher />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
            clearClientCache();
            void signOut({ callbackUrl: "/" });
          }}
              className="hidden gap-1.5 text-xs text-[#4b5563] hover:bg-[#fef2f2] hover:text-[#dc2626] sm:inline-flex"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden md:inline">{t("common.signOut")}</span>
            </Button>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:pb-10">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile quick navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[#e5e7eb] bg-white pb-safe lg:hidden"
      >
        <div className="grid grid-cols-5">
          {mobileBottomItems.map((item) => {
            const active = isItemActive(item);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 px-1 py-2 text-[10px] font-medium transition-colors",
                  active ? "text-[#16301c]" : "text-[#4b5563]"
                )}
              >
                <span
                  className={cn(
                    "flex h-7 w-10 items-center justify-center rounded-full transition-colors",
                    active ? "bg-[#eef5f0] text-[#16301c]" : "bg-transparent"
                  )}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span className="max-w-full truncate">{t(item.labelKey)}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
