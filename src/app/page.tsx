import Link from "next/link";
import { Suspense } from "react";
import { CertificateCard } from "@/components/CertificateCard";
import { TrackView } from "@/components/TrackView";
import { CertifiedCounter, CertifiedCounterFallback } from "@/components/CertifiedCounter";
import { getSession } from "@/lib/auth/session";
import { DEMO_REPORT } from "@/lib/report/demo";

const ERRORS: Record<string, string> = {
  cancelled: "GitHub 로그인이 취소됐어요.",
  state: "보안 확인에 실패했어요. 다시 시도해 주세요.",
  oauth: "GitHub 로그인 중 문제가 생겼어요. 다시 시도해 주세요.",
};

export default function Home(props: PageProps<"/">) {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-20 pt-8 sm:pt-16">
      <TrackView page="landing" />
      <header className="flex items-center justify-between">
        <span className="font-mono text-lg font-semibold text-phosphor glow">
          B.A.<span className="text-muted">_before_ai</span>
        </span>
        <div className="flex items-center gap-5">
          <Link href="/wall" className="text-sm text-ink-2 hover:text-ink">
            자랑 게시판
          </Link>
          <Link href="/stats" className="text-sm text-ink-2 hover:text-ink">
            통계
          </Link>
          <Suspense fallback={null}>
            <MyReportLink />
          </Suspense>
        </div>
      </header>

      <Suspense fallback={null}>
        <Notice searchParams={props.searchParams} />
      </Suspense>

      <div className="mt-12 grid items-center gap-12 lg:grid-cols-[1.1fr_1fr]">
        <section>
          <Suspense fallback={<CertifiedCounterFallback />}>
            <CertifiedCounter />
          </Suspense>
          <p className="mt-6 font-mono text-sm text-amber">{"// since 2008 · until 2022.11.30"}</p>
          <h1 className="mt-4 text-4xl font-black leading-tight sm:text-5xl">
            100% 수공업 코드,
            <br />
            <span className="text-phosphor glow">증명해 드립니다.</span>
          </h1>
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-ink-2">
            ChatGPT가 코드를 짜주기 전, 오직 스택오버플로우와 내 손가락으로 버텨낸 낭만의 시대. GitHub 로그인
            한 번이면 그 시절 당신의 기여를 인증서로 만들어 드려요.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a
              href="/api/auth/login"
              className="inline-flex items-center justify-center gap-2 rounded-md bg-phosphor px-6 py-4 text-lg font-bold text-bg hover:brightness-110"
            >
              <GitHubMark />
              GitHub로 시작하기
            </a>
            <Link
              href="/demo"
              className="inline-flex items-center justify-center rounded-md border border-line px-6 py-4 text-lg hover:border-phosphor"
            >
              예시 보기
            </Link>
          </div>

          <ul className="mt-8 space-y-2 text-sm text-ink-2">
            <li>✓ 공개 프로필 읽기 권한(<code className="font-mono text-ink">read:user</code>)만 요청해요</li>
            <li>✓ 코드는 읽지도 저장하지도 않아요. 토큰은 분석 직후 폐기돼요</li>
            <li>✓ 공유 링크는 기본 비공개, 언제든 삭제할 수 있어요</li>
          </ul>
        </section>

        <div aria-label="인증서 예시" className="rotate-[-1.5deg]">
          <CertificateCard report={DEMO_REPORT} era="ba" />
        </div>
      </div>

      <section className="mt-24 grid gap-4 sm:grid-cols-3">
        {[
          ["🏛️ 시대 칭호", "가입 연도로 정해지는 당신의 세대. 고대 문명 개척자부터 마지막 낭만 세대까지."],
          ["📜 태초의 기록", "가장 오래된 커밋 메시지를 박제합니다. asdf, test, 진짜최종… 무엇이 나올까요?"],
          ["⏳ 시대 탭", "B.A. → 2023 AI 원년 → 2024 공존의 시대. AI 이후 나는 어떻게 바뀌었을까?"],
        ].map(([title, body]) => (
          <div key={title} className="rounded-xl border border-line bg-surface p-5">
            <h2 className="font-bold">{title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-2">{body}</p>
          </div>
        ))}
      </section>
    </main>
  );
}

/** 세션을 읽으므로 Suspense 안에서 스트리밍된다 */
async function MyReportLink() {
  // 환경 변수 미설정(로컬 첫 실행 등)이어도 랜딩은 열려야 한다
  const session = await getSession().catch(() => null);
  if (!session?.login) return null;
  return (
    <Link href={`/u/${encodeURIComponent(session.login)}`} className="text-sm text-ink-2 underline underline-offset-4">
      내 인증서 보기
    </Link>
  );
}

async function Notice({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  const sp = await searchParams;
  const error = typeof sp.error === "string" ? ERRORS[sp.error] : undefined;
  const deleted = sp.deleted === "1";
  if (!error && !deleted) return null;
  return (
    <p role="alert" className="mt-6 rounded-md border border-amber/40 bg-amber/10 px-4 py-3 text-sm text-amber">
      {error ?? "모든 데이터를 삭제했어요. 그동안 고마웠어요."}
    </p>
  );
}

function GitHubMark() {
  return (
    <svg aria-hidden viewBox="0 0 16 16" width="20" height="20" fill="currentColor">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}
