export function ReportSkeleton() {
  return (
    <main aria-busy className="mx-auto w-full max-w-2xl flex-1 px-4 pt-10">
      <p className="font-mono text-sm text-phosphor cursor">인증서 불러오는 중</p>
      <div className="mt-8 h-9 w-3/4 animate-pulse rounded bg-surface-2" />
      <div className="mt-6 h-14 animate-pulse rounded-lg bg-surface" />
      <div className="mt-6 h-80 animate-pulse rounded-xl bg-surface" />
    </main>
  );
}
