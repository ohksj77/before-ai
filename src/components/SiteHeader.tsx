import Link from "next/link";

export function SiteHeader({ children }: { children?: React.ReactNode }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-5">
        <Link href="/" className="font-mono text-lg font-semibold text-phosphor glow">
          B.A.<span className="text-muted">_before_ai</span>
        </Link>
        <Link href="/wall" className="text-sm text-ink-2 hover:text-ink">
          자랑 게시판
        </Link>
        <Link href="/stats" className="text-sm text-ink-2 hover:text-ink">
          통계
        </Link>
      </div>
      {children}
    </header>
  );
}
