"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { signIn } from "next-auth/react";
import { toast } from "sonner";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Briefcase,
  Eye,
  EyeOff,
  FlaskConical,
  Loader2,
} from "lucide-react";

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
import { cn } from "@/lib/utils";
import {
  type ApiErrorResponse,
  type Language,
  type StudentStream,
  pickLocalized,
} from "@/types/seatready";

function createRegisterSchema(isBn: boolean) {
  return z.object({
    name: z
      .string()
      .trim()
      .min(2, isBn ? "পূর্ণ নাম কমপক্ষে ২ অক্ষরের হতে হবে" : "Name must be at least 2 characters")
      .max(100),
    email: z
      .string()
      .trim()
      .min(1, isBn ? "ইমেইল আবশ্যক" : "Email is required")
      .email(isBn ? "সঠিক ইমেইল ঠিকানা দিন" : "Enter a valid email address"),
    phone: z
      .string()
      .trim()
      .optional()
      .refine(
        (val) => !val || /^(?:\+?88)?01[3-9]\d{8}$/.test(val.replace(/[\s-]/g, "")),
        isBn
          ? "সঠিক বাংলাদেশী মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)"
          : "Enter a valid BD phone number (e.g., 017XXXXXXXX)"
      ),
    password: z
      .string()
      .min(8, isBn ? "পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে" : "Password must be at least 8 characters")
      .max(128),
    stream: z.enum(["SCIENCE", "COMMERCE", "ARTS"]),
    preferredLanguage: z.enum(["BN", "EN"]),
  });
}

type RegisterFormValues = z.infer<ReturnType<typeof createRegisterSchema>>;

const STREAM_OPTIONS: {
  value: StudentStream;
  labelBn: string;
  labelEn: string;
  hintBn: string;
  hintEn: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    value: "SCIENCE",
    labelBn: "বিজ্ঞান",
    labelEn: "Science",
    hintBn: "GST A, DU A",
    hintEn: "GST A, DU A",
    icon: FlaskConical,
  },
  {
    value: "COMMERCE",
    labelBn: "ব্যবসায় শিক্ষা",
    labelEn: "Commerce",
    hintBn: "GST C, DU C",
    hintEn: "GST C, DU C",
    icon: Briefcase,
  },
  {
    value: "ARTS",
    labelBn: "মানবিক",
    labelEn: "Arts",
    hintBn: "GST B, DU B",
    hintEn: "GST B, DU B",
    icon: BookOpen,
  },
];

export default function RegisterPage() {
  const router = useRouter();
  const { lang, setLanguage } = useLanguage();
  const isBn = lang === "BN";

  const [showPassword, setShowPassword] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);

  const schema = React.useMemo(() => createRegisterSchema(isBn), [isBn]);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      password: "",
      stream: "SCIENCE",
      preferredLanguage: lang,
    },
  });

  const onSubmit = async (values: RegisterFormValues) => {
    setFormError(null);

    try {
      const cleanedPhone = values.phone?.replace(/[\s-]/g, "").trim();
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: values.name.trim(),
          email: values.email.toLowerCase().trim(),
          ...(cleanedPhone ? { phone: cleanedPhone } : {}),
          password: values.password,
          stream: values.stream,
          preferredLanguage: values.preferredLanguage,
        }),
      });

      if (!response.ok) {
        let message = pickLocalized(
          lang,
          "অ্যাকাউন্ট তৈরি করা যায়নি। আবার চেষ্টা করুন।",
          "Could not create account. Please try again."
        );
        try {
          const data = (await response.json()) as ApiErrorResponse;
          if (data?.error) message = data.error;
        } catch {
          // ignore parse error
        }
        setFormError(message);
        toast.error(message);
        return;
      }

      setLanguage(values.preferredLanguage as Language);

      const signInRes = await signIn("credentials", {
        email: values.email.toLowerCase().trim(),
        password: values.password,
        redirect: false,
      });

      if (!signInRes || signInRes.error) {
        toast.success(
          pickLocalized(
            lang,
            "অ্যাকাউন্ট তৈরি হয়েছে! এখন লগইন করুন।",
            "Account created! Please sign in."
          )
        );
        router.push("/login");
        return;
      }

      toast.success(
        pickLocalized(
          lang,
          "স্বাগতম! আপনার SeatReady অ্যাকাউন্ট তৈরি হয়েছে।",
          "Welcome! Your SeatReady account is ready."
        )
      );
      router.push("/dashboard");
      router.refresh();
    } catch {
      const message = pickLocalized(
        lang,
        "নেটওয়ার্ক সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।",
        "Network error. Please try again."
      );
      setFormError(message);
      toast.error(message);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-exam-surface">
      <Navbar />
      <main className="flex flex-1 items-center justify-center px-4 py-8 sm:py-12">
        <Card className="w-full max-w-lg border-border bg-card shadow-sm">
          <CardHeader className="space-y-1.5 pb-5 text-center">
            <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-xl bg-brand text-white shadow-sm">
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <rect
                  x="3"
                  y="3"
                  width="18"
                  height="18"
                  rx="4"
                  stroke="currentColor"
                  strokeWidth="2"
                />
                <path
                  d="M8 12.5L10.8 15.2L16.5 9.2"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <p className="text-xs font-semibold uppercase tracking-widest text-brand">
              SeatReady
            </p>
            <CardTitle className="text-2xl font-bold tracking-tight text-brand-ink">
              {pickLocalized(lang, "নতুন অ্যাকাউন্ট খুলুন", "Create your student account")}
            </CardTitle>
            <CardDescription className="text-sm text-brand-muted">
              {pickLocalized(
                lang,
                "বিজ্ঞান, ব্যবসায় শিক্ষা ও মানবিক — পূর্ণাঙ্গ ভর্তি পরীক্ষার প্রস্তুতি এক জায়গায়।",
                "Timed bilingual mock tests for Science, Commerce, and Arts admission units."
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
                <Label htmlFor="reg-name" className="text-brand-ink">
                  {pickLocalized(lang, "পূর্ণ নাম", "Full name")}
                </Label>
                <Input
                  id="reg-name"
                  type="text"
                  autoComplete="name"
                  placeholder={pickLocalized(lang, "যেমন: তানভীর আহমেদ", "e.g., Tanvir Ahmed")}
                  className="h-10 bg-white"
                  aria-invalid={Boolean(errors.name)}
                  {...register("name")}
                />
                {errors.name && (
                  <p className="text-xs text-exam-wrong">{errors.name.message}</p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="reg-email" className="text-brand-ink">
                    {pickLocalized(lang, "ইমেইল", "Email")}
                  </Label>
                  <Input
                    id="reg-email"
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
                  <Label htmlFor="reg-phone" className="text-brand-ink">
                    {pickLocalized(lang, "মোবাইল নম্বর (ঐচ্ছিক)", "Phone (optional)")}
                  </Label>
                  <Input
                    id="reg-phone"
                    type="tel"
                    autoComplete="tel"
                    inputMode="tel"
                    placeholder="017XXXXXXXX"
                    className="h-10 bg-white font-latin"
                    aria-invalid={Boolean(errors.phone)}
                    {...register("phone")}
                  />
                  {errors.phone && (
                    <p className="text-xs text-exam-wrong">{errors.phone.message}</p>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="reg-password" className="text-brand-ink">
                  {pickLocalized(lang, "পাসওয়ার্ড", "Password")}
                </Label>
                <div className="relative">
                  <Input
                    id="reg-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder={pickLocalized(lang, "কমপক্ষে ৮ অক্ষর", "At least 8 characters")}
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

              <div className="space-y-2">
                <Label className="text-brand-ink">
                  {pickLocalized(lang, "আপনার বিভাগ নির্বাচন করুন", "Select your stream")}
                </Label>
                <Controller
                  name="stream"
                  control={control}
                  render={({ field }) => (
                    <div className="grid grid-cols-3 gap-2.5" role="radiogroup">
                      {STREAM_OPTIONS.map((opt) => {
                        const Icon = opt.icon;
                        const selected = field.value === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            onClick={() => field.onChange(opt.value)}
                            className={cn(
                              "flex flex-col items-center justify-center rounded-lg border px-2 py-3 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand",
                              selected
                                ? "border-brand bg-brand-tint text-brand"
                                : "border-border bg-white text-brand-muted hover:border-brand/40 hover:text-brand-ink"
                            )}
                          >
                            <Icon className="mb-1.5 h-4 w-4" />
                            <span className="text-xs font-semibold sm:text-sm">
                              {pickLocalized(lang, opt.labelBn, opt.labelEn)}
                            </span>
                            <span className="mt-0.5 text-[10px] opacity-80">
                              {pickLocalized(lang, opt.hintBn, opt.hintEn)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                />
              </div>

              <div className="space-y-2">
                <Label className="text-brand-ink">
                  {pickLocalized(lang, "পছন্দের ভাষা", "Preferred language")}
                </Label>
                <Controller
                  name="preferredLanguage"
                  control={control}
                  render={({ field }) => (
                    <div className="grid grid-cols-2 gap-2.5" role="radiogroup">
                      {(["BN", "EN"] as Language[]).map((code) => {
                        const selected = field.value === code;
                        return (
                          <button
                            key={code}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            onClick={() => field.onChange(code)}
                            className={cn(
                              "flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand",
                              selected
                                ? "border-brand bg-brand text-white"
                                : "border-border bg-white text-brand-ink hover:border-brand/40"
                            )}
                          >
                            <span>{code === "BN" ? "বাংলা (BN)" : "English (EN)"}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                />
              </div>

              <Button
                type="submit"
                disabled={isSubmitting}
                className="h-11 w-full bg-brand text-white hover:bg-brand-hover active:bg-brand-active"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {pickLocalized(lang, "অ্যাকাউন্ট তৈরি হচ্ছে...", "Creating account...")}
                  </>
                ) : (
                  <>
                    {pickLocalized(lang, "রেজিস্ট্রেশন করুন", "Create Account")}
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </Button>
            </form>
          </CardContent>

          <CardFooter className="border-t border-border bg-exam-surface/60 px-6 py-4 text-center text-sm">
            <p className="w-full text-brand-muted">
              {pickLocalized(lang, "আগে থেকেই অ্যাকাউন্ট আছে?", "Already have an account?")}{" "}
              <Link
                href="/login"
                className="font-semibold text-brand underline-offset-4 hover:underline"
              >
                {pickLocalized(lang, "লগইন করুন", "Sign in")}
              </Link>
            </p>
          </CardFooter>
        </Card>
      </main>
      <Footer />
    </div>
  );
}
