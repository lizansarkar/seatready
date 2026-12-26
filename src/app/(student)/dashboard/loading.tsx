export default function DashboardLoading() {
  return (
    <div
      className="min-h-screen bg-[#f8faf8] px-4 py-8 sm:px-6"
      role="status"
      aria-label="Loading dashboard"
    >
      <div className="fixed inset-x-0 top-0 z-50 h-1 overflow-hidden bg-[#eef5f0]">
        <div className="sr-loading-bar h-full w-1/3 rounded-full bg-[#16301c]" />
      </div>
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="h-8 w-64 rounded-lg bg-[#eef5f0]" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-28 rounded-2xl border border-[#e5e7eb] bg-white p-5 shadow-sm"
            >
              <div className="h-3.5 w-24 rounded bg-gray-200/80" />
              <div className="mt-4 h-8 w-16 rounded bg-[#eef5f0]" />
            </div>
          ))}
        </div>
        <div className="h-64 rounded-2xl border border-[#e5e7eb] bg-white p-6 shadow-sm" />
      </div>
    </div>
  );
}
