"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { PostCard } from "@/components/PostCard";
import { ERAS, type EraKey } from "@/lib/eras";
import { phrasesFor } from "@/lib/posts/phrases";
import { buildSnapshot } from "@/lib/posts/snapshot";
import { formatNumber } from "@/lib/report/copy";
import type { Report } from "@/lib/report/types";

interface Props {
  report: Report;
  initialEra: EraKey;
  existing: { id: string; era: EraKey; phrase: string }[];
}

export function Composer({ report, initialEra, existing }: Props) {
  const router = useRouter();
  const existingByEra = useMemo(() => new Map(existing.map((p) => [p.era, p])), [existing]);
  const [era, setEra] = useState<EraKey>(initialEra);
  const [phrase, setPhrase] = useState(() => existingByEra.get(initialEra)?.phrase ?? phrasesFor(initialEra)[0].key);
  const [includeGenesis, setIncludeGenesis] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const options = phrasesFor(era);
  const prior = existingByEra.get(era);
  const hasGenesis = era === "ba" && Boolean(report.genesis.oldestCommit);
  const notAnalyzed = report.eras[era] === undefined;

  function pickEra(next: EraKey) {
    setEra(next);
    // 이미 올린 글이 있으면 그 문구를, 없으면 그 시대 첫 문구를 선택
    setPhrase(existingByEra.get(next)?.phrase ?? phrasesFor(next)[0].key);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch("/api/posts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ era, phrase, includeGenesis: hasGenesis && includeGenesis }),
    });
    const json = (await res.json().catch(() => ({}))) as { id?: string; error?: string };
    if (!res.ok || !json.id) {
      setError(json.error ?? "게시에 실패했어요. 잠시 후 다시 시도해 주세요.");
      setBusy(false);
      return;
    }
    router.push(`/p/${encodeURIComponent(json.id)}`);
  }

  const preview = {
    id: "preview",
    era,
    phrase,
    snapshot: buildSnapshot(report, era, { includeGenesis: hasGenesis && includeGenesis }),
    likeCount: 0,
    likedByViewer: false,
    createdAt: new Date(),
  };

  const card = (active: boolean) =>
    `cursor-pointer rounded-lg border p-3 transition-colors ${
      active ? "border-phosphor bg-phosphor/10" : "border-line bg-surface hover:border-phosphor/50"
    }`;

  return (
    <form onSubmit={submit} className="mt-8 space-y-6">
      <fieldset>
        <legend className="font-bold">어느 시대를 자랑할까요?</legend>
        <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
          {ERAS.map((e) => {
            const stats = report.eras[e.key];
            const active = era === e.key;
            return (
              <label key={e.key} className={`${card(active)} text-center`}>
                <input type="radio" name="era" value={e.key} checked={active} onChange={() => pickEra(e.key)} className="sr-only" />
                <span className="block font-mono font-semibold">{e.label}</span>
                <span className="block text-xs text-muted">{e.title}</span>
                <span className="mt-1 block font-mono text-sm text-phosphor">
                  {stats ? `${formatNumber(stats.totals.all)}회` : stats === undefined ? "분석 전" : e.key === "ba" ? "AI Native" : "—"}
                </span>
                {existingByEra.has(e.key) && <span className="mt-1 block text-[11px] text-amber">게시됨</span>}
              </label>
            );
          })}
        </div>
      </fieldset>

      <fieldset>
        <legend className="font-bold">자랑 문구 고르기</legend>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {options.map((o) => (
            <label key={o.key} className={`${card(phrase === o.key)} flex items-center gap-2 text-sm`}>
              <input type="radio" name="phrase" value={o.key} checked={phrase === o.key} onChange={() => setPhrase(o.key)} className="sr-only" />
              <span aria-hidden className={phrase === o.key ? "text-phosphor" : "text-muted"}>
                {phrase === o.key ? "●" : "○"}
              </span>
              {o.text}
            </label>
          ))}
        </div>
      </fieldset>

      {hasGenesis && (
        <label className="flex items-start gap-3 text-sm">
          <input
            type="checkbox"
            checked={includeGenesis}
            onChange={(e) => setIncludeGenesis(e.target.checked)}
            className="mt-1 accent-[var(--phosphor)]"
          />
          <span>
            첫 커밋 메시지도 함께 박제하기
            <span className="block font-mono text-xs text-muted">&quot;{report.genesis.oldestCommit!.message}&quot;</span>
          </span>
        </label>
      )}

      <div>
        <p className="font-bold">미리보기</p>
        <div className="mt-3">
          <PostCard post={preview} loggedIn variant="preview" />
        </div>
      </div>

      {notAnalyzed && (
        <p className="text-sm text-amber">
          이 시대는 아직 분석 전이에요.{" "}
          <a href="/api/auth/login" className="underline underline-offset-4">
            다시 분석
          </a>
          한 뒤 올릴 수 있어요.
        </p>
      )}
      {prior && <p className="text-sm text-amber">이 시대에 이미 올린 글이 있어요. 게시하면 내용이 바뀌고 리스펙은 유지돼요.</p>}
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={busy || notAnalyzed}
        className="w-full rounded-md bg-phosphor px-6 py-4 text-lg font-bold text-bg hover:brightness-110 disabled:opacity-40"
      >
        {busy ? "게시 중..." : prior ? "바꿔서 다시 게시" : "게시판에 자랑하기"}
      </button>
      <p className="text-center text-xs text-muted">게시글은 누구나 볼 수 있어요. 언제든 내릴 수 있습니다.</p>
    </form>
  );
}
