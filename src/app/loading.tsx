import { Logo } from "@/components/layout/Logo";

/**
 * Standard, calm, exam-paper branded loading screen shown during route transitions.
 * Pure CSS shimmer — zero heavy JS or harsh spinning loaders.
 */
export default function GlobalLoading() {
  return (
    <div
      className="flex min-h-screen flex-col items-center justify-center bg-[#f8faf8] px-4"
      role="status"
      aria-live="polite"
      aria-label="Loading SeatReady"
    >
      {/* Subtle top progress bar */}
      <div className="fixed inset-x-0 top-0 z-50 h-1 overflow-hidden bg-[#eef5f0]">
        <div className="sr-loading-bar h-full w-1/3 rounded-full bg-[#16301c]" />
      </div>

      <div className="w-full max-w-sm rounded-2xl border border-[#e5e7eb] bg-white p-8 text-center shadow-sm">
        <div className="flex justify-center">
          <Logo size="lg" />
        </div>

        <p className="mt-4 text-sm font-medium text-[#4b5563]">
          পৃষ্ঠা প্রস্তুত হচ্ছে...
        </p>

        {/* Minimalist calm progress bar */}
        <div className="mx-auto mt-5 h-1.5 w-48 overflow-hidden rounded-full bg-[#eef5f0]">
          <div className="sr-loading-bar h-full w-1/3 rounded-full bg-[#16301c]" />
        </div>

        {/* Faint exam-paper skeleton lines */}
        <div className="mt-6 space-y-2.5 text-left" aria-hidden="true">
          <div className="h-3 w-3/4 rounded-full bg-[#eef5f0]" />
          <div className="h-3 w-full rounded-full bg-gray-100" />
          <div className="h-3 w-5/6 rounded-full bg-gray-100" />
        </div>
      </div>
    </div>
  );
}
