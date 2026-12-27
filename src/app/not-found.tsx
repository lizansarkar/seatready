import Link from "next/link";
import { Logo } from "@/components/layout/Logo";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#f8faf8] px-4 text-center">
      <div className="w-full max-w-md rounded-2xl border border-[#e5e7eb] bg-white p-8 shadow-sm">
        <div className="flex justify-center">
          <Logo size="lg" />
        </div>
        <p className="mt-5 font-latin text-4xl font-extrabold text-[#16301c]">404</p>
        <h1 className="mt-2 text-lg font-bold text-[#0f1410]">
          পৃষ্ঠাটি খুঁজে পাওয়া যায়নি / Page not found
        </h1>
        <p className="mt-2 text-sm text-[#4b5563]">
          আপনি যে লিংকটি খুঁজছেন সেটি সরানো হয়েছে বা ভুল ঠিকানা দেওয়া হয়েছে।
        </p>
        <div className="mt-6 flex flex-col justify-center gap-2.5 sm:flex-row">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#16301c] px-5 text-sm font-semibold text-white hover:bg-[#1f4227]"
          >
            হোমপেজে ফিরুন
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#16301c]/25 bg-white px-5 text-sm font-semibold text-[#16301c] hover:bg-[#eef5f0]"
          >
            ড্যাশবোর্ড
          </Link>
        </div>
      </div>
    </div>
  );
}
