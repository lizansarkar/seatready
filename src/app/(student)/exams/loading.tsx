export default function ExamsLoading() {
  return (
    <div
      className="min-h-screen bg-[#f8faf8] px-4 py-8 sm:px-6"
      role="status"
      aria-label="Loading exams"
    >
      <div className="fixed inset-x-0 top-0 z-50 h-1 overflow-hidden bg-[#eef5f0]">
        <div className="sr-loading-bar h-full w-1/3 rounded-full bg-[#16301c]" />
      </div>
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="space-y-2">
          <div className="h-7 w-56 rounded-lg bg-[#eef5f0]" />
          <div className="h-4 w-80 max-w-full rounded bg-gray-200/70" />
        </div>
        <div className="flex flex-wrap gap-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-9 w-24 rounded-lg bg-white ring-1 ring-[#e5e7eb]" />
          ))}
        </div>
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="h-52 rounded-2xl border border-[#e5e7eb] bg-white p-5 shadow-sm"
            >
              <div className="h-5 w-20 rounded-full bg-[#eef5f0]" />
              <div className="mt-4 h-5 w-4/5 rounded bg-gray-200/80" />
              <div className="mt-2 h-4 w-1/2 rounded bg-gray-100" />
              <div className="mt-8 h-10 w-full rounded-xl bg-[#eef5f0]" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
