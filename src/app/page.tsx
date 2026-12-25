export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-6 text-center">
      <div className="max-w-lg space-y-4 rounded-xl border bg-card p-8 shadow-sm">
        <span className="inline-block rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-primary">
          Phase 0 Foundation Ready
        </span>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          SeatReady
        </h1>
        <p className="text-sm text-muted-foreground">
          Bilingual (Bangla &amp; English) University Admission Mock Exam
          Platform.
        </p>
      </div>
    </main>
  );
}
