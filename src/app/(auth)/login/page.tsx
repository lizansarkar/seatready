"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { getSession, signIn } from "next-auth/react";
import { toast } from "sonner";
import { AlertCircle, ArrowRight, Eye, EyeOff, Loader2, ShieldCheck } from "lucide-react";

import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useLanguage } from "@/lib/i18n";
import { pickLocalized } from "@/types/seatready";

function createLoginSchema(isBn: boolean) {
  return z.object({
    email: z
      .string()
      .trim()
      .min(1, isBn ? "ইমেইল আবশ্যক" : "Email is required")
      .email(isBn ? "সঠিক ইমেইল ঠিকানা দিন" : "Enter a valid email address"),
    password: z
      .string()
      .min(1, isBn ? "পাসওয়ার্ড আবশ্যক" : "Password is required")
      .min(6, isBn ? "পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে" : "Password must be at least 6 characters"),
  });
}

type LoginFormValues = z.infer<ReturnType<typeof createLoginSchema>>;

function safeCallbackUrl(raw: string | null): string | null {
  if (!raw) return null;
  if (!raw.startsWith("/") || raw.startsWith("//")) return null;
  return raw;
}

function SeatReadyMark() {
  return (
    <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-brand text-white shadow-sm">
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect x="3" y="3" width="18" height="18" rx="4" stroke="currentColor" strokeWidth="2" />
        <path
          d="M8 12.5L10.8 15.2L16.5 9.2"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { lang } = useLanguage();
  const isBn = lang === "BN";

  const [showPassword, setShowPassword] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);

  const schema = React.useMemo(() => createLoginSchema(isBn), [isBn]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setFormError(null);

    try {
      const result = await signIn("credentials", {
        email: values.email.toLowerCase(),
        password: values.password,
        redirect: false,
      });

      if (!result || result.error) {
        const message = pickLocalized(
          lang,
          "ইমেইল অথবা পাসওয়ার্ড সঠিক নয়। আবার চেষ্টা করুন।",
          "Invalid email or password. Please try again."
        );
        setFormError(message);
        toast.error(message);
        return;
      }

      toast.success(pickLocalized(lang, "সফলভাবে লগইন হয়েছে", "Signed in successfully"));

      const callbackUrl = safeCallbackUrl(searchParams.get("callbackUrl"));
      if (callbackUrl) {
        router.push(callbackUrl);
        router.refresh();
        return;
      }

      const session = await getSession();
      const role = (session?.user as { role?: string } | undefined)?.role;
      router.push(role === "ADMIN" ? "/admin" : "/dashboard");
      router.refresh();
    } catch {
      const message = pickLocalized(
        lang,
        "লগইন করতে সমস্যা হয়েছে। ইন্টারনেট সংযোগ পরীক্ষা করুন।",
        "Unable to sign in right now. Please check your connection."
      );
      setFormError(message);
      toast.error(message);
    }
  };

  return (
    <Card className="w-full max-w-md border-border bg-card shadow-sm">
      <CardHeader className="space-y-1.5 pb-5 text-center">
        <SeatReadyMark />
        <p className="text-xs font-semibold uppercase tracking-widest text-brand">
          SeatReady
        </p>
        <CardTitle className="text-2xl font-bold tracking-tight text-brand-ink">
          {pickLocalized(lang, "অ্যাকাউন্টে লগইন করুন", "Sign in to SeatReady")}
        </CardTitle>
        <CardDescription className="text-sm text-brand-muted">
          {pickLocalized(
            lang,
            "আপনার ভর্তি পরীক্ষার মক টেস্ট, ভুলের খাতা ও ফলাফল দেখুন।",
            "Access your timed mock exams, mistake logbook, and analytics."
          )}
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-exam-wrong/25 bg-red-50 px-3.5 py-2.5 text-sm text-exam-wrong"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="login-email" className="text-brand-ink">
              {pickLocalized(lang, "ইমেইল ঠিকানা", "Email address")}
            </Label>
            <Input
              id="login-email"
              type="email"
              autoComplete="email"
              inputMode="email"
              placeholder="student@example.com"
              className="h-10 bg-white"
              aria-invalid={Boolean(errors.email)}
              {...register("email")}
            />
            {errors.email && (
              <p className="text-xs text-exam-wrong">{errors.email.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="login-password" className="text-brand-ink">
                {pickLocalized(lang, "পাসওয়ার্ড", "Password")}
              </Label>
            </div>
            <div className="relative">
              <Input
                id="login-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="••••••••"
                className="h-10 bg-white pr-10"
                aria-invalid={Boolean(errors.password)}
                {...register("password")}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-brand-muted hover:text-brand-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                aria-label={
                  showPassword
                    ? pickLocalized(lang, "পাসওয়ার্ড লুকান", "Hide password")
                    : pickLocalized(lang, "পাসওয়ার্ড দেখুন", "Show password")
                }
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.password && (
              <p className="text-xs text-exam-wrong">{errors.password.message}</p>
            )}
          </div>

          <Button
            type="submit"
            disabled={isSubmitting}
            className="h-11 w-full bg-brand text-white hover:bg-brand-hover active:bg-brand-active"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {pickLocalized(lang, "লগইন হচ্ছে...", "Signing in...")}
              </>
            ) : (
              <>
                {pickLocalized(lang, "লগইন করুন", "Sign In")}
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </Button>
        </form>
      </CardContent>

      <CardFooter className="flex flex-col gap-3 border-t border-border bg-exam-surface/60 px-6 py-4 text-center text-sm">
        <p className="text-brand-muted">
          {pickLocalized(lang, "নতুন শিক্ষার্থী?", "New to SeatReady?")}{" "}
          <Link
            href="/register"
            className="font-semibold text-brand underline-offset-4 hover:underline"
          >
            {pickLocalized(lang, "বিনামূল্যে অ্যাকাউন্ট খুলুন", "Create a free account")}
          </Link>
        </p>
        <div className="flex items-center justify-center gap-1.5 text-xs text-brand-muted">
          <ShieldCheck className="h-3.5 w-3.5 text-brand" />
          <span>
            {pickLocalized(
              lang,
              "সার্ভার-সিঙ্কড টাইমার ও নিরাপদ পরীক্ষার পরিবেশ",
              "Server-synced timer & secure exam environment"
            )}
          </span>
        </div>
      </CardFooter>
    </Card>
  );
}

function LoginFormFallback() {
  return (
    <Card className="w-full max-w-md border-border bg-card p-8 shadow-sm">
      <div className="flex items-center justify-center py-12 text-brand-muted">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    </Card>
  );
}

export default function LoginPage() {
  return (
    <div className="flex min-h-screen flex-col bg-exam-surface">
      <Navbar />
      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:py-14">
        <React.Suspense fallback={<LoginFormFallback />}>
          <LoginFormInner />
        </React.Suspense>
      </main>
      <Footer />
    </div>
  );
}
