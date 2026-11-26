import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, cache } from "react";
import { Avatar } from "@/components/Avatar";
import { EraTabs } from "@/components/EraTabs";
import { PostShare } from "@/components/PostShare";
import { SiteHeader } from "@/components/SiteHeader";
import { TrackView } from "@/components/TrackView";
import { getSession } from "@/lib/auth/session";
import { cachedPublicReport } from "@/lib/meta-cache";
import { getEra, isEraKey, type EraKey } from "@/lib/eras";
import { ERA_BADGES } from "@/lib/report/copy";
import { findReportByLogin, type StoredReport } from "@/lib/report/store";
import { compareReports, vsHeadline } from "@/lib/vs";
import { MakePublicButton } from "./MakePublicButton";

const load = cache((login: string) => findReportByLogin(login));

type P = PageProps<"/vs/[a]/[b]">;

export async function generateMetadata(props: P): Promise<Metadata> {
  const { a, b } = await props.params;
  const [ra, rb] = await Promise.all([
    cachedPublicReport(decodeURIComponent(a)),
    cachedPublicReport(decodeURIComponent(b)),
  ]);
  if (!ra || !rb) return { title: "수공업 대결", robots: { index: false } };
  const result = compareReports(ra, rb, "ba");
  const title = `@${ra.user.login} vs @${rb.user.login} — 수공업 대결`;
  const description = vsHeadline(ra.user.login, rb.user.login, result);
  return {
    title,
    description,
    openGraph: { title, description },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default function VsPage(props: P) {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 pb-20 pt-6 sm:pt-10">
      <SiteHeader />
      <Suspense fallback={<div className="mt-10 h-[32rem] animate-pulse rounded-xl bg-surface" />}>
        <Vs {...props} />
      </Suspense>
    </main>
  );
}

async function Vs(props: P) {
  const { a: rawA, b: rawB } = await props.params;
  const { era: rawEra } = await props.searchParams;
  const era: EraKey = isEraKey(rawEra) ? rawEra : "ba";
  const [la, lb] = [decodeURIComponent(rawA), decodeURIComponent(rawB)];

  if (la.toLowerCase() === lb.toLowerCase()) {
    return <Notice emoji="🪞" title="자기 자신과는 겨룰 수 없어요" body="친구의 GitHub 아이디를 넣어 보세요." />;
  }

  const [ra, rb, session] = await Promise.all([load(la), load(lb), getSession().catch(() => null)]);
  const viewerId = session?.githubId;

  // 비교 불가 사유 — 미인증 / 비공개(본인이면 공개 전환 버튼)
  for (const [login, r] of [[la, ra], [lb, rb]] as [string, StoredReport | null][]) {
    if (!r) {
      return (
        <Notice emoji="🏛️" title={`@${login}은(는) 아직 인증하지 않았어요`} body="초대 링크를 보내 함께 겨뤄 보세요.">
          <PostShare
            path="/"
            title="수공업 대결 신청 ⚔️"
            text={`@${login}, ChatGPT 이전 내 기여로 한판 붙자! GitHub 로그인 한 번이면 돼요.`}
            imagePath="/api/og/~demo?era=ba"
            buttonTitle="인증하고 대결하기"
            kind="vs"
          />
        </Notice>
      );
    }
    if (!r.isPublic) {
      const mine = viewerId === r.report.user.githubId;
      return (
        <Notice
          emoji="🔒"
          title={mine ? "내 인증서가 비공개예요" : `@${r.report.user.login}의 인증서는 비공개예요`}
          body={mine ? "대결 결과는 누구나 볼 수 있어서, 공개로 바꿔야 겨룰 수 있어요." : "주인이 공개하면 겨룰 수 있어요."}
        >
          {mine && <MakePublicButton />}
        </Notice>
      );
    }
  }

  const A = ra!.report;
  const B = rb!.report;
  const result = compareReports(A, B, era);
  const headline = vsHeadline(A.user.login, B.user.login, result);
  const basePath = `/vs/${encodeURIComponent(A.user.login)}/${encodeURIComponent(B.user.login)}`;
  const isParticipant = viewerId === A.user.githubId || viewerId === B.user.githubId;

  const cell = (side: "a" | "b", winner: string | null) =>
    winner === side ? "text-phosphor font-semibold" : winner === "tie" ? "text-ink" : "text-ink-2";

  return (
    <div className="mt-10 space-y-6">
      <TrackView page="vs" props={{ era, participant: isParticipant }} />
      <section className="rounded-xl border border-phosphor/40 bg-surface p-5 shadow-[0_0_40px_-12px_rgba(78,240,138,0.35)] sm:p-8">
        <p className="text-center font-mono text-xs uppercase tracking-[0.2em] text-muted">
          Handcrafted Showdown · {getEra(era).label}
        </p>
        <div className="mt-6 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
          <Fighter report={A} win={result.winner === "a"} />
          <p className="text-center">
            <span className="glow block font-mono text-4xl font-semibold text-phosphor sm:text-5xl">
              {result.score.a}:{result.score.b}
            </span>
            <span className="mt-1 block text-xs text-muted">VS</span>
          </p>
          <Fighter report={B} win={result.winner === "b"} />
        </div>
        <h1 className="mt-6 text-center text-xl font-black leading-snug sm:text-2xl">{headline}</h1>
      </section>

      <EraTabs basePath={basePath} active={era} />

      <section aria-label="항목별 비교" className="overflow-hidden rounded-xl border border-line bg-surface">
        <table className="w-full text-xs sm:text-sm">
          <caption className="sr-only">
            @{A.user.login} 와 @{B.user.login} 의 {getEra(era).title} 기록 비교
          </caption>
          <thead>
            <tr className="border-b border-line text-xs text-muted">
              <th scope="col" className="w-[38%] px-4 py-3 text-right font-normal">@{A.user.login}</th>
              <th scope="col" className="px-2 py-3 font-normal">항목</th>
              <th scope="col" className="w-[38%] px-4 py-3 text-left font-normal">@{B.user.login}</th>
            </tr>
          </thead>
          <tbody>
            {result.rows.map((r) => (
              <tr key={r.key} className="border-t border-line first:border-t-0">
                <td className={`px-2 py-3 text-right font-mono sm:px-4 ${cell("a", r.winner)}`}>
                  {r.winner === "a" && <span aria-label="승" className="mr-1">◀</span>}
                  {r.a}
                </td>
                <th scope="row" className="px-1 py-3 text-center text-[11px] font-normal text-muted sm:text-xs">
                  {r.label}
                </th>
                <td className={`px-2 py-3 text-left font-mono sm:px-4 ${cell("b", r.winner)}`}>
                  {r.b}
                  {r.winner === "b" && <span aria-label="승" className="ml-1">▶</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section aria-label="공유" className="rounded-xl border border-line bg-surface p-5">
        <h2 className="font-bold">대결 결과 공유하기</h2>
        <p className="mt-1 text-sm text-ink-2">상대를 태그해서 재대결을 신청해 보세요.</p>
        <div className="mt-3">
          <PostShare
            path={era === "ba" ? basePath : `${basePath}?era=${era}`}
            title={`@${A.user.login} vs @${B.user.login} 수공업 대결`}
            text={headline}
            imagePath={`${basePath}/opengraph-image`}
            buttonTitle="대결 결과 보기"
            kind="vs"
          />
        </div>
      </section>

      <div className="flex flex-wrap justify-between gap-3 text-sm">
        <Link href={`/u/${encodeURIComponent(A.user.login)}`} className="text-ink-2 underline underline-offset-4">
          @{A.user.login}의 인증서
        </Link>
        <Link href={`/u/${encodeURIComponent(B.user.login)}`} className="text-ink-2 underline underline-offset-4">
          @{B.user.login}의 인증서
        </Link>
      </div>
      {!isParticipant && (
        <p className="text-center">
          <a href="/api/auth/login" className="inline-block rounded-md bg-phosphor px-5 py-3 font-bold text-bg">
            나도 수공업 대결하기
          </a>
        </p>
      )}
    </div>
  );
}

function Fighter({ report, win }: { report: StoredReport["report"]; win: boolean }) {
  const badge = ERA_BADGES[report.eraBadge];
  return (
    <div className="flex min-w-0 flex-col items-center text-center">
      <div className={`rounded-lg ${win ? "ring-2 ring-phosphor ring-offset-2 ring-offset-surface" : ""}`}>
        <Avatar src={report.user.avatarUrl} login={report.user.login} size={64} />
      </div>
      <p className="mt-2 w-full truncate font-bold">{report.user.name ?? report.user.login}</p>
      <p className="w-full truncate font-mono text-xs text-ink-2">@{report.user.login}</p>
      <p className="mt-1 text-xs text-amber">
        <span aria-hidden>{badge.emoji}</span> {badge.title}
      </p>
      {win && <p className="mt-1 text-xs font-bold text-phosphor">WINNER</p>}
    </div>
  );
}

function Notice({ emoji, title, body, children }: { emoji: string; title: string; body: string; children?: React.ReactNode }) {
  return (
    <div className="mt-10 rounded-xl border border-line bg-surface p-8 text-center">
      <p className="text-4xl" aria-hidden>{emoji}</p>
      <p className="mt-3 text-lg font-bold">{title}</p>
      <p className="mt-1 text-sm text-ink-2">{body}</p>
      {children && <div className="mt-5">{children}</div>}
    </div>
  );
}
