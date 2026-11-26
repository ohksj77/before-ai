import { connection } from "next/server";
import { getCertifiedCount } from "@/lib/stats";

/** "지금까지 N명이 인증했어요" — 랜딩 소셜 프루프 */
export async function CertifiedCounter() {
  // 빌드가 운영 DB 상태에 의존하지 않도록 요청 시점에 계산 (결과는 'use cache' 로 재사용)
  await connection();
  const n = await getCertifiedCount();
  if (n === null) return null;

  return (
    <p className="inline-flex items-center gap-2.5 rounded-full border border-line bg-surface px-4 py-2 text-sm text-ink-2">
      <span aria-hidden className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-phosphor opacity-60 motion-reduce:animate-none" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-phosphor" />
      </span>
      {n > 0 ? (
        <span>
          지금까지{" "}
          <strong className="glow font-mono text-base text-phosphor">{n.toLocaleString("ko-KR")}명</strong>의
          개발자가 수공업을 인증했어요
        </span>
      ) : (
        <span>첫 번째 수공업 인증자가 되어 보세요</span>
      )}
    </p>
  );
}

export function CertifiedCounterFallback() {
  return <p aria-hidden className="h-[38px] w-72 animate-pulse rounded-full bg-surface" />;
}
