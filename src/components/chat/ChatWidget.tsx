"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { BookLogo } from "./BookLogo";

const LIVE_EXAM_RE = /^\/exams\/[^/]+\/take(?:\/|$)/;

// Lazy-load the chat panel only after the user first clicks the floating button
const LazyChatPanel = dynamic(() => import("./ChatPanel"), {
  ssr: false,
  loading: () => (
    <div
      className="chat-panel-enter fixed inset-x-2 bottom-2 top-12 z-50 flex items-center justify-center rounded-2xl border border-gray-200 bg-white shadow-2xl sm:inset-auto sm:bottom-24 sm:right-5 sm:top-auto sm:h-[520px] sm:w-[370px]"
      role="status"
      aria-label="Loading SeatReady Helper"
    >
      <div className="flex flex-col items-center gap-3 text-sm text-[#0f1410]">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#22C55E] shadow">
          <BookLogo size={26} />
        </div>
        <span className="font-medium">Loading SeatReady Helper...</span>
      </div>
    </div>
  ),
});

function shouldHideWidget(pathname: string | null): boolean {
  if (!pathname) return false;
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return true;
  if (pathname === "/exam" || pathname.startsWith("/exam/")) return true;
  if (LIVE_EXAM_RE.test(pathname)) return true;
  return false;
}

export function ChatWidget() {
  const pathname = usePathname();
  const [hasOpened, setHasOpened] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  if (shouldHideWidget(pathname)) {
    return null;
  }

  const toggleOpen = () => {
    if (!hasOpened) setHasOpened(true);
    setIsOpen((prev) => !prev);
  };

  return (
    <>
      {hasOpened && (
        <div className={isOpen ? "block" : "hidden"}>
          <LazyChatPanel onClose={() => setIsOpen(false)} />
        </div>
      )}

      {/* Floating 56x56 round bright-green button fixed bottom-right */}
      <button
        type="button"
        onClick={toggleOpen}
        aria-label={isOpen ? "Close SeatReady Helper" : "Open SeatReady Helper"}
        aria-expanded={isOpen}
        className="fixed bottom-20 right-4 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-[#22C55E] text-[#052e16] shadow-lg ring-1 ring-[#14532D]/15 transition-transform duration-150 hover:scale-105 hover:bg-[#16A34A] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D] focus-visible:ring-offset-2 active:scale-95 sm:bottom-6 sm:right-6"
      >
        {isOpen ? (
          <X className="h-6 w-6 text-white" strokeWidth={2.5} />
        ) : (
          <BookLogo size={28} />
        )}
      </button>
    </>
  );
}

export default ChatWidget;
