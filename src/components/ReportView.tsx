import Link from "next/link";
import { getEra, type EraKey } from "@/lib/eras";
import { DEMO_LOGIN } from "@/lib/report/demo";
import { ARCHETYPES, eraHeadline, formatDate, formatNumber, shareText } from "@/lib/report/copy";
import type { EraStats, Report, RepoStat } from "@/lib/report/types";
import { Suspense } from "react";
import { CertificateCard } from "./CertificateCard";
import { CohortBadge } from "./CohortBadge";
import { EraTabs } from "./EraTabs";
import { OwnerControls } from "./OwnerControls";
import { SharePanel } from "./SharePanel";
import { SiteHeader } from "./SiteHeader";
import { TrackSeen, TrackView } from "./TrackView";
import { VsStart } from "./VsStart";
import { YearlyTimeline } from "./YearlyTimeline";

interface Props {
  report: Report;
  era: EraKey;
  basePath: string;
  isOwner: boolean;
  isPublic: boolean;
  /** 데모 페이지 여부 */
  demo?: boolean;
  /** 로그인한 방문자의 login (남의 리포트를 볼 때 '나랑 겨루기'용) */
  viewerLogin?: string;
}

export function ReportView({ report, era, basePath, isOwner, isPublic, demo, viewerLogin }: Props) {
  const stats = report.eras[era];

  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 pb-20 pt-6 sm:pt-10">
      <TrackView page={demo ? "demo" : "report"} props={{ era, owner: isOwner }} />
      <SiteHeader>
        {isOwner ? (
          <OwnerControls />
        ) : (
          <a
            href="/api/auth/login"
            className="rounded-md bg-phosphor px-4 py-2 text-sm font-bold text-bg hover:brightness-110"
          >
            나의 B.A. 확인하기
          </a>
        )}
      </SiteHeader>

      {demo && (
        <p className="mt-6 rounded-md border border-amber/40 bg-amber/10 px-4 py-3 text-sm text-amber">
          예시 결과입니다. GitHub로 로그인하면 내 기록으로 만들어 드려요.
        </p>
      )}

      <h1 className="mt-8 text-2xl font-black leading-snug sm:text-3xl">{eraHeadline(era, stats, report)}</h1>

      <div className="mt-6">
        <EraTabs basePath={basePath} active={era} />
      </div>

      <div className="mt-6 space-y-6">
        <CertificateCard report={report} era={era} />
        {!demo && (
          <Suspense fallback={null}>
            <CohortBadge report={report} era={era} />
          </Suspense>
        )}

        {era === "ba" && <Genesis report={report} />}

        {stats === undefined && (
          <section className="rounded-xl border border-amber/40 bg-amber/5 p-5 text-sm">
            <p className="text-ink-2">
              이 리포트는 {getEra(era).label} 탭이 생기기 전에 만들어졌어요.
              {isOwner ? " 다시 분석하면 이 시대의 기록도 채워져요." : " 주인이 다시 분석하면 볼 수 있어요."}
            </p>
            {isOwner && (
              <a href="/api/auth/login" className="mt-3 inline-block rounded-md bg-amber px-3 py-2 font-bold text-bg">
                다시 분석하기
              </a>
            )}
          </section>
        )}

        {stats && (
          <>
            <StatGrid stats={stats} />
            {stats.peakDay && stats.peakDay.count >= 5 && (
              <Callout>
                {formatDate(stats.peakDay.date)}, 하루 <strong className="text-phosphor">{stats.peakDay.count}번</strong>의 기여 —
                무슨 일이 있으셨나요?
              </Callout>
            )}
            {stats.yearly.length > 1 && (
              <YearlyTimeline data={stats.yearly} title={`연도별 기여 · ${getEra(era).title}`} />
            )}
            <ArchetypeCard stats={stats} />
            <RepoList title="대표 저장소 TOP 5" unit="커밋" repos={stats.topRepos} />
            {stats.oss.repos > 0 && (
              <RepoList
                title={`오픈소스 시민 — 남의 저장소 ${stats.oss.repos}곳에 PR ${stats.oss.pullRequests}개`}
                unit="PR"
                repos={stats.oss.top}
              />
            )}
            {isOwner && stats.archetype === "dark-matter" && <DarkMatterHint />}
          </>
        )}

        {isOwner && (
          <Link
            href={`/wall/new?era=${era}`}
            className="flex items-center justify-between gap-4 rounded-xl border border-phosphor/50 bg-phosphor/5 p-5 hover:bg-phosphor/10"
          >
            <span>
              <span className="block font-bold text-phosphor">게시판에 자랑하기</span>
              <span className="mt-1 block text-sm text-ink-2">자랑 문구를 골라 이 시대의 기록을 자랑 게시판에 올려 보세요.</span>
            </span>
            <span aria-hidden className="text-2xl">
              📣
            </span>
          </Link>
        )}

        {isOwner && !demo && <VsStart me={report.user.login} />}
        {!isOwner && !demo && (
          <a
            href={
              viewerLogin
                ? `/vs/${encodeURIComponent(viewerLogin)}/${encodeURIComponent(report.user.login)}${era === "ba" ? "" : `?era=${era}`}`
                : "/api/auth/login"
            }
            className="flex items-center justify-between gap-4 rounded-xl border border-phosphor/50 bg-phosphor/5 p-5 hover:bg-phosphor/10"
          >
            <span>
              <span className="block font-bold text-phosphor">@{report.user.login}와 수공업 대결하기</span>
              <span className="mt-1 block text-sm text-ink-2">
                {viewerLogin ? "내 기록과 항목별로 겨뤄 보세요." : "GitHub로 로그인하고 내 기록으로 겨뤄 보세요."}
              </span>
            </span>
            <span aria-hidden className="text-2xl">⚔️</span>
          </a>
        )}

        <TrackSeen name="report_end_reached" props={{ era, owner: isOwner }} />
        <SharePanel
          basePath={basePath}
          imageKey={demo ? DEMO_LOGIN : report.user.login}
          era={era}
          title={era === "ba" ? `@${report.user.login}의 수공업 인증서` : `@${report.user.login}의 ${era} · ${getEra(era).title}`}
          text={shareText(report, era)}
          isOwner={isOwner}
          initialPublic={isPublic}
          alwaysPublic={demo}
          badgeLogin={isOwner && !demo ? report.user.login : undefined}
        />

        <footer className="space-y-1 text-xs leading-relaxed text-muted">
          <p>
            · 기준일은 ChatGPT 출시일(2022-11-30, UTC)입니다. 숫자는 GitHub 공개 기여와 익명 집계된 비공개 기여 수를 합한 값이에요.
          </p>
          <p>· 당시 커밋 이메일이 GitHub 계정에 등록돼 있지 않으면 집계에서 빠집니다. 옛 이메일을 추가하면 숨은 커밋이 복원돼요.</p>
          <p>· 코드는 읽지도 저장하지도 않습니다. 분석이 끝난 GitHub 토큰은 즉시 폐기합니다.</p>
          <p>· 분석 시각: {formatDate(report.generatedAt)}</p>
        </footer>
      </div>
    </main>
  );
}

function Genesis({ report }: { report: Report }) {
  const { oldestCommit, firstRepo } = report.genesis;
  if (!oldestCommit && !firstRepo) return null;
  return (
    <section aria-label="태초의 기록" className="rounded-xl border border-line bg-surface p-5">
      <h2 className="font-bold">태초의 기록 (The Genesis)</h2>
      {oldestCommit && (
        <div className="mt-3 overflow-x-auto rounded-md bg-bg p-4 font-mono text-sm">
          <p className="text-muted">$ git log --reverse --author=me | head -1</p>
          <p className="mt-2 text-amber">{formatDate(oldestCommit.date)} · {oldestCommit.repo}</p>
          <p className="mt-1 text-lg text-phosphor glow cursor">&quot;{oldestCommit.message}&quot;</p>
        </div>
      )}
      {firstRepo && (
        <p className="mt-4 text-sm text-ink-2">
          첫 번째 공개 저장소{" "}
          <a href={firstRepo.url} target="_blank" rel="noreferrer" className="font-mono text-ink underline underline-offset-4">
            {firstRepo.name}
          </a>{" "}
          — {formatDate(firstRepo.createdAt)}
          {firstRepo.language ? ` · ${firstRepo.language}` : ""}
        </p>
      )}
    </section>
  );
}

function StatGrid({ stats }: { stats: EraStats }) {
  const items: [string, number, string?][] = [
    ["커밋", stats.totals.commits],
    ["Pull Request", stats.totals.pullRequests],
    ["이슈", stats.totals.issues],
    ["코드 리뷰", stats.totals.reviews],
    ["비공개 기여", stats.totals.restricted],
    ["잔디 심은 날", stats.activeDays, "일"],
    ["최장 연속", stats.longestStreak, "일"],
    ["기여한 저장소", stats.repoCount, "곳"],
  ];
  return (
    <section aria-label="세부 지표" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {items.map(([label, value, unit]) => (
        <div key={label} className="rounded-lg border border-line bg-surface p-3">
          <p className="text-xs text-muted">{label}</p>
          <p className="mt-1 font-mono text-xl font-semibold">
            {formatNumber(value)}
            {unit && <span className="ml-0.5 text-sm text-ink-2">{unit}</span>}
          </p>
        </div>
      ))}
    </section>
  );
}

function ArchetypeCard({ stats }: { stats: EraStats }) {
  const a = ARCHETYPES[stats.archetype];
  return (
    <section aria-label="칭호" className="flex gap-4 rounded-xl border border-line bg-surface p-5">
      <span aria-hidden className="text-4xl leading-none">{a.emoji}</span>
      <div>
        <p className="text-xs text-muted">이 시대의 당신은</p>
        <h2 className="text-lg font-bold">{a.title}</h2>
        <p className="mt-1 text-sm text-ink-2">{a.description}</p>
      </div>
    </section>
  );
}

function RepoList({ title, unit, repos }: { title: string; unit: string; repos: RepoStat[] }) {
  if (repos.length === 0) return null;
  return (
    <section className="rounded-xl border border-line bg-surface p-5">
      <h2 className="font-bold">{title}</h2>
      <ol className="mt-3 divide-y divide-line">
        {repos.map((r, i) => (
          <li key={r.name} className="flex items-center gap-3 py-2 text-sm">
            <span className="w-5 font-mono text-muted">{i + 1}</span>
            <span className="min-w-0 flex-1 truncate font-mono">
              {r.url ? (
                <a href={r.url} target="_blank" rel="noreferrer" className="hover:text-phosphor">
                  {r.name}
                </a>
              ) : (
                r.name
              )}
            </span>
            {r.language && <span className="hidden text-xs text-muted sm:inline">{r.language}</span>}
            <span className="font-mono text-ink-2">
              {formatNumber(r.commits)} {unit}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Callout({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-xl border border-dashed border-phosphor/40 px-5 py-4 text-center text-lg">{children}</p>
  );
}

function DarkMatterHint() {
  return (
    <section className="rounded-xl border border-amber/40 bg-amber/5 p-5 text-sm">
      <h2 className="font-bold text-amber">회사 코드는 어둠 속에 있나요?</h2>
      <p className="mt-2 text-ink-2">
        GitHub 프로필 설정에서 <strong>&quot;Include private contributions on my profile&quot;</strong>을 켜면 비공개
        저장소의 기여 <em>개수</em>도 포함할 수 있어요. 저장소 이름이나 코드는 여전히 보이지 않습니다.
      </p>
      <div className="mt-3 flex flex-wrap gap-3">
        <a
          href="https://github.com/settings/profile"
          target="_blank"
          rel="noreferrer"
          className="rounded-md border border-amber/60 px-3 py-2 text-amber hover:bg-amber/10"
        >
          GitHub 설정 열기 ↗
        </a>
        <a href="/api/auth/login" className="rounded-md bg-amber px-3 py-2 font-bold text-bg hover:brightness-110">
          켜고 다시 분석
        </a>
      </div>
    </section>
  );
}
