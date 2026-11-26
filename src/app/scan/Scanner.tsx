"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { SCAN_MESSAGES } from "@/lib/report/copy";

const ERRORS: Record<string, string> = {
  unauthenticated: "로그인이 필요해요.",
  token_expired: "GitHub 인증이 만료됐어요. 다시 로그인해 주세요.",
  rate_limited: "GitHub API 한도에 걸렸어요. 몇 분 뒤 다시 시도해 주세요.",
  analysis_failed: "분석 중 문제가 생겼어요. 다시 시도해 주세요.",
};

export function Scanner() {
  const router = useRouter();
  const [lines, setLines] = useState<string[]>([SCAN_MESSAGES[0]]);
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  // 로딩 마이크로 카피 순환
  useEffect(() => {
    if (error) return;
    let i = 1;
    const id = setInterval(() => {
      setLines((prev) => [...prev.slice(-5), SCAN_MESSAGES[i % SCAN_MESSAGES.length]]);
      i++;
    }, 900);
    return () => clearInterval(id);
  }, [error]);

  useEffect(() => {
    if (started.current) return; // StrictMode 이중 실행 방지
    started.current = true;
    (async () => {
      try {
        const res = await fetch("/api/analyze", { method: "POST" });
        const json = (await res.json()) as { login?: string; error?: string };
        if (!res.ok || !json.login) {
          setError(ERRORS[json.error ?? ""] ?? ERRORS.analysis_failed);
          return;
        }
        router.replace(`/u/${encodeURIComponent(json.login)}`);
      } catch {
        setError(ERRORS.analysis_failed);
      }
    })();
  }, [router]);

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-4">
      <div className="rounded-xl border border-line bg-surface p-5 font-mono text-sm shadow-[0_0_40px_-12px_rgba(78,240,138,0.35)]">
        <p className="text-muted">ba@retro-scan:~$ ./time-machine --to 2022-11-30</p>
        <ul className="mt-3 space-y-1" aria-live="polite">
          {lines.map((l, i) => (
            <li key={`${i}-${l}`} className={i === lines.length - 1 && !error ? "text-phosphor glow cursor" : "text-ink-2"}>
              {"> "}
              {l}
            </li>
          ))}
        </ul>
        {error && (
          <div className="mt-4 border-t border-line pt-4">
            <p className="text-danger">ERROR: {error}</p>
            <a href="/api/auth/login" className="mt-3 inline-block rounded-md bg-phosphor px-4 py-2 font-bold text-bg">
              다시 시도
            </a>
          </div>
        )}
      </div>
    </main>
  );
}
