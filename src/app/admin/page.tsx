import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { isAdmin } from "@/lib/auth/admin";
import { getSession } from "@/lib/auth/session";
import { getEra } from "@/lib/eras";
import { getMetrics, type Metrics } from "@/lib/events/metrics";
import { phraseText } from "@/lib/posts/phrases";
import { listRecentPostsForAdmin } from "@/lib/posts/store";
import { relativeTime } from "@/lib/report/copy";
import { ModerationActions } from "./ModerationActions";

export const metadata: Metadata = { title: "관리자", robots: { index: false, follow: false } };

export default function AdminPage(props: PageProps<"/admin">) {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-20 pt-6 sm:pt-10">
      <SiteHeader />
      <Suspense fallback={<div className="mt-10 h-96 animate-pulse rounded-xl bg-surface" />}>
        <Admin searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}

async function Admin({ searchParams }: { searchParams: PageProps<"/admin">["searchParams"] }) {
  const session = await getSession().catch(() => null);
  if (!isAdmin(session?.githubId)) notFound();

  const { days: raw } = await searchParams;
  const days = raw === "1" ? 1 : raw === "30" ? 30 : 7;
  const [m, recent] = await Promise.all([getMetrics(days), listRecentPostsForAdmin()]);

  return (
    <>
      <div className="mt-10 flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-3xl font-black">관리자</h1>
        <nav aria-label="기간" className="flex gap-1 rounded-lg border border-line bg-surface p-1 text-sm">
          {[1, 7, 30].map((d) => (
            <Link
              key={d}
              href={`/admin?days=${d}`}
              aria-current={d === days ? "page" : undefined}
              className={`rounded-md px-3 py-1.5 ${d === days ? "bg-phosphor font-bold text-bg" : "text-ink-2 hover:text-ink"}`}
            >
              {d === 1 ? "24시간" : `${d}일`}
            </Link>
          ))}
        </nav>
      </div>

      <KpiSection m={m} />
      <FunnelSection m={m} />

      <section className="mt-12">
        <h2 className="text-xl font-bold">
          최근 게시글 <span className="font-mono text-base text-muted">{recent.length}</span>
        </h2>
        <p className="mt-1 text-sm text-ink-2">
          글은 정해진 문구만 쓸 수 있어 신고 기능은 없어요. 프로필 이름·아바타 등 문제가 있으면 여기서 숨기거나 삭제하세요.
        </p>
        {recent.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-line p-6 text-center text-ink-2">아직 게시글이 없어요.</p>
        ) : (
          <ul className="mt-4 space-y-2">
            {recent.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-line bg-surface p-3 text-sm">
                <Link href={`/p/${encodeURIComponent(p.id)}`} className="font-mono text-ink hover:text-phosphor">
                  @{p.snapshot.user.login}
                </Link>
                <span className="text-muted">
                  {getEra(p.era).label} · {relativeTime(p.createdAt)} · 리스펙 {p.likeCount}
                </span>
                {p.hidden && <span className="rounded-full border border-danger/60 px-2 py-0.5 text-xs text-danger">숨김</span>}
                <span className="min-w-0 flex-1 truncate text-ink-2">{phraseText(p.phrase)}</span>
                <ModerationActions postId={p.id} hidden={p.hidden} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function pct(num: number, den: number): number | null {
  return den > 0 ? Math.round((num / den) * 1000) / 10 : null;
}

function KpiSection({ m }: { m: Metrics }) {
  const loginRate = pct(m.loginSuccess, m.landingVisitors);
  const completion = pct(m.ownerCompleted, m.ownerViewers);
  const shareRate = pct(m.sharers, m.analyzedUsers);
  const failRate = pct(m.failures, m.analyses + m.failures);
  const p95 = m.p95Ms === null ? null : Math.round(m.p95Ms / 100) / 10;

  // 기획서 8장 목표치
  const kpis = [
    { label: "로그인 전환율", value: loginRate, unit: "%", goal: "≥ 25%", ok: loginRate === null ? null : loginRate >= 25, note: "로그인 성공 / 랜딩 방문자" },
    { label: "결과 완주율", value: completion, unit: "%", goal: "≥ 60%", ok: completion === null ? null : completion >= 60, note: "공유 영역 도달 / 내 리포트 조회" },
    { label: "공유율", value: shareRate, unit: "%", goal: "≥ 20%", ok: shareRate === null ? null : shareRate >= 20, note: "공유·저장한 사람 / 분석한 사람" },
    { label: "분석 실패율", value: failRate, unit: "%", goal: "< 1%", ok: failRate === null ? null : failRate < 1, note: "실패 / 전체 분석" },
    { label: "p95 분석 시간", value: p95, unit: "s", goal: "< 10s", ok: p95 === null ? null : p95 < 10, note: "캐시 제외 실제 수집" },
  ];

  return (
    <section aria-label="핵심 지표" className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {kpis.map((k) => (
        <div key={k.label} className="rounded-xl border border-line bg-surface p-4">
          <p className="text-xs text-muted">{k.label}</p>
          <p className="mt-1 font-mono text-2xl font-semibold">
            {k.value === null ? "—" : k.value}
            {k.value !== null && <span className="text-base text-ink-2">{k.unit}</span>}
          </p>
          <p className="mt-1 text-xs">
            {k.ok === null ? (
              <span className="text-muted">데이터 없음</span>
            ) : k.ok ? (
              <span className="text-phosphor">✓ 목표 {k.goal}</span>
            ) : (
              <span className="text-amber">△ 목표 {k.goal}</span>
            )}
          </p>
          <p className="mt-1 text-[11px] text-muted">{k.note}</p>
        </div>
      ))}
    </section>
  );
}

function FunnelSection({ m }: { m: Metrics }) {
  const rows: [string, number][] = [
    ["랜딩 방문자", m.landingVisitors],
    ["로그인 시작", m.loginStarts],
    ["로그인 성공", m.loginSuccess],
    ["신규 인증", m.newCerts],
    ["공유·저장", m.sharers],
    ["게시글 작성", m.posts],
    ["리스펙", m.likes],
    ["README 배지 복사", m.badgeCopies],
  ];
  return (
    <section aria-label="퍼널" className="mt-6 rounded-xl border border-line bg-surface p-5">
      <h2 className="font-bold">최근 {m.days === 1 ? "24시간" : `${m.days}일`}</h2>
      <table className="mt-3 w-full text-sm">
        <tbody>
          {rows.map(([label, n]) => (
            <tr key={label} className="border-t border-line first:border-t-0">
              <td className="py-2 text-ink-2">{label}</td>
              <td className="py-2 text-right font-mono">{n.toLocaleString("ko-KR")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
