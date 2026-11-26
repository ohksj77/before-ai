import { getEra, isInProgress, type EraKey } from "@/lib/eras";
import { ARCHETYPES, ERA_BADGES, formatDate, formatNumber, heroLabel } from "@/lib/report/copy";
import type { Report } from "@/lib/report/types";
import { Avatar } from "./Avatar";

/** Hero — 공유 가능한 형태의 '수공업 인증서' */
export function CertificateCard({ report, era }: { report: Report; era: EraKey }) {
  const stats = report.eras[era];
  const def = getEra(era);
  const badge = ERA_BADGES[report.eraBadge];
  const { user } = report;

  return (
    <section
      aria-label="수공업 인증서"
      className="@container relative overflow-hidden rounded-xl border border-phosphor/40 bg-surface p-5 shadow-[0_0_40px_-12px_rgba(78,240,138,0.35)] sm:p-8"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 font-mono text-[11px] uppercase tracking-[0.2em] text-muted">
        <span>{era === "ba" ? "Certificate of Handcrafted Code" : `Era Report · ${def.label}`}</span>
        <span>No. {String(user.githubId).padStart(8, "0")}</span>
      </div>

      <div className="mt-5 flex items-center gap-4">
        <Avatar src={user.avatarUrl} login={user.login} />
        <div className="min-w-0">
          <p className="truncate text-lg font-bold">{user.name ?? user.login}</p>
          <p className="truncate font-mono text-sm text-ink-2">@{user.login}</p>
        </div>
      </div>

      {era === "ba" && (
        <p className="mt-6 inline-flex items-center gap-2 rounded-full border border-amber/50 px-3 py-1 text-sm text-amber">
          <span aria-hidden>{badge.emoji}</span>
          {badge.title}
        </p>
      )}
      {era !== "ba" && (
        <p className="mt-6 text-sm text-ink-2">
          {def.title} · <span className="text-muted">{def.tagline}</span>
        </p>
      )}

      {stats ? (
        <>
          <div className="mt-4">
            <p className="text-sm text-ink-2">{heroLabel(era)}</p>
            <p className="glow font-mono text-5xl font-semibold text-phosphor sm:text-6xl">
              {formatNumber(stats.totals.all)}
              <span className="ml-1 text-2xl text-ink-2">회</span>
            </p>
          </div>

          <dl className="mt-6 grid grid-cols-1 gap-4 border-t border-line pt-5 text-sm @xl:grid-cols-3">
            <div>
              <dt className="text-muted">주력 언어</dt>
              <dd className="mt-1">
                {stats.topLanguages.length
                  ? stats.topLanguages.map((l) => `${l.name} ${l.percent}%`).join(" · ")
                  : "—"}
              </dd>
            </div>
            <div>
              <dt className="text-muted">가장 치열했던 날</dt>
              <dd className="mt-1">
                {stats.peakDay ? `${formatDate(stats.peakDay.date)} · ${stats.peakDay.count}회` : "—"}
              </dd>
            </div>
            <div>
              <dt className="text-muted">칭호</dt>
              <dd className="mt-1">
                <span aria-hidden>{ARCHETYPES[stats.archetype].emoji}</span>{" "}
                {ARCHETYPES[stats.archetype].title}
              </dd>
            </div>
          </dl>
        </>
      ) : (
        <p className="mt-6 text-lg">
          {stats === undefined
            ? "아직 분석하지 않은 시대예요."
            : era === "ba"
              ? `${ERA_BADGES.native.emoji} 당신은 AI와 함께 태어난 신인류(AI Native)입니다.`
              : "이 시대에는 아직 기록이 없어요."}
        </p>
      )}

      <p className="mt-6 font-mono text-[11px] text-muted">
        {era === "ba"
          ? "Committed Before ChatGPT · 2022.11.30"
          : isInProgress(def, report.generatedAt)
            ? `${formatDate(def.from!)} – 진행 중 · ${formatDate(report.generatedAt)} 기준`
            : `${formatDate(def.from!)} – ${formatDate(new Date(Date.parse(def.to) - 1).toISOString())}`}
      </p>
    </section>
  );
}
