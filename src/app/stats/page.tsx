import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { BarList } from "@/components/BarList";
import { SiteHeader } from "@/components/SiteHeader";
import { TrackView } from "@/components/TrackView";
import { getEra, isEraKey } from "@/lib/eras";
import { ARCHETYPES, ERA_BADGES } from "@/lib/report/copy";
import type { ArchetypeKey, EraBadgeKey } from "@/lib/report/types";
import { MESSAGE_MIN_USERS, getGlobalStats, statsMinUsers } from "@/lib/stats";

export const metadata: Metadata = {
  title: "수공업 시대 통계",
  description: "인증자들의 AI 이전 기록을 모아 보면 — 첫 커밋, 주력 언어, 시대 칭호 분포",
};

export default function StatsPage() {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 pb-20 pt-6 sm:pt-10">
      <TrackView page="stats" />
      <SiteHeader />
      <section className="mt-10">
        <p className="font-mono text-sm text-amber">{"// SELECT * FROM handcrafted_era"}</p>
        <h1 className="mt-2 text-3xl font-black sm:text-4xl">수공업 시대 통계</h1>
        <p className="mt-2 text-ink-2">인증한 개발자들의 AI 이전 기록을 모았어요. 모든 수치는 익명 집계입니다.</p>
      </section>
      <Suspense fallback={<div className="mt-8 h-96 animate-pulse rounded-xl bg-surface" />}>
        <Stats />
      </Suspense>
    </main>
  );
}

async function Stats() {
  // 빌드 시점에 운영 DB 를 조회하지 않도록 요청 시점에 계산 (결과는 'use cache' 로 재사용)
  await connection();
  const s = await getGlobalStats();
  const min = statsMinUsers();

  if (!s) {
    return <p className="mt-8 text-ink-2">통계를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.</p>;
  }
  if (s.users < min) {
    return (
      <div className="mt-8 rounded-xl border border-dashed border-line p-10 text-center">
        <p className="text-4xl" aria-hidden>📊</p>
        <p className="mt-3 font-bold">인증자 {min}명이 모이면 공개돼요</p>
        <p className="mt-1 text-sm text-ink-2">
          지금 {s.users}명 · 소수일 때 개인이 드러나지 않도록 기다리는 중이에요.
        </p>
        <Link href="/" className="mt-5 inline-block rounded-md bg-phosphor px-4 py-2 font-bold text-bg">
          내 기록 보태기
        </Link>
      </div>
    );
  }

  const initialShare =
    s.firstCommitTotal > 0
      ? Math.round(((s.firstCommits.find((c) => c.key === "initial commit")?.n ?? 0) / s.firstCommitTotal) * 100)
      : 0;

  return (
    <div className="mt-8 space-y-6">
      <section aria-label="요약" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Tile label="인증한 개발자" value={`${s.users.toLocaleString("ko-KR")}명`} />
        <Tile label="모두의 B.A. 기여" value={`${s.baTotal.toLocaleString("ko-KR")}회`} />
        <Tile label="1인당 B.A. 평균" value={`${s.baAvg.toLocaleString("ko-KR")}회`} />
        <Tile label="하루 최다 기여 기록" value={`${s.maxPeakDay.toLocaleString("ko-KR")}회`} hint={`최장 연속 ${s.maxStreak}일`} />
      </section>

      {s.firstCommits.length > 0 && (
        <section className="rounded-xl border border-line bg-surface p-5">
          <h2 className="font-bold">첫 커밋 메시지 명예의 전당</h2>
          <p className="mt-1 text-xs text-muted">
            {MESSAGE_MIN_USERS}명 이상이 똑같이 쓴 메시지만 보여줘요
            {initialShare > 0 && ` · 인증자의 ${initialShare}%가 "Initial commit"으로 시작했어요`}
          </p>
          <ol className="mt-4 space-y-2 font-mono text-sm">
            {s.firstCommits.map((c, i) => (
              <li key={c.key} className="flex items-baseline gap-3 rounded-md bg-bg/60 px-3 py-2">
                <span className="w-5 text-muted">{i + 1}</span>
                <span className="min-w-0 flex-1 truncate text-phosphor">&quot;{c.key}&quot;</span>
                <span className="text-ink-2">{c.n.toLocaleString("ko-KR")}명</span>
              </li>
            ))}
          </ol>
        </section>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <BarList
          title="시대 칭호 분포"
          caption="GitHub 가입 연도 기준"
          items={s.badges.map((b) => {
            const badge = ERA_BADGES[b.key as EraBadgeKey];
            return { label: badge ? `${badge.emoji} ${badge.title}` : b.key, value: b.n };
          })}
        />
        <BarList
          title="B.A. 주력 언어"
          caption="각자 B.A. 시대 1위 언어"
          items={s.languages.map((l) => ({ label: l.key, value: l.n }))}
        />
        <BarList
          title="B.A. 칭호 분포"
          items={s.archetypes.map((a) => {
            const arch = ARCHETYPES[a.key as ArchetypeKey];
            return { label: arch ? `${arch.emoji} ${arch.title}` : a.key, value: a.n };
          })}
        />
        <BarList
          title="가입 연도별 인증자"
          items={s.joinYears.map((y) => ({ label: `${y.key}년`, value: y.n }))}
        />
      </div>

      {s.eraAvg.length > 0 && (
        <BarList
          title="AI 이후, 1인당 연간 평균 기여"
          caption="해당 연도에 활동한 인증자 기준"
          unit="회"
          items={s.eraAvg.map((e) => ({
            label: isEraKey(e.era) ? `${e.era} · ${getEra(e.era).title}` : e.era,
            value: e.avg,
          }))}
        />
      )}

      <p className="text-center text-sm text-ink-2">
        나도 통계에 보태고 싶다면 →{" "}
        <Link href="/" className="text-phosphor underline underline-offset-4">
          내 B.A. 확인하기
        </Link>
      </p>
    </div>
  );
}

function Tile({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl border border-line bg-surface p-4">
      <p className="text-xs text-muted">{label}</p>
      <p className="glow mt-1 font-mono text-xl font-semibold text-phosphor sm:text-2xl">{value}</p>
      {hint && <p className="mt-1 text-xs text-ink-2">{hint}</p>}
    </div>
  );
}
