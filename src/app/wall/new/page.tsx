import type { Metadata } from "next";
import { Suspense } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { getSession } from "@/lib/auth/session";
import { isEraKey } from "@/lib/eras";
import { listPostsByUser } from "@/lib/posts/store";
import { findReportByGithubId } from "@/lib/report/store";
import { Composer } from "./Composer";

export const metadata: Metadata = { title: "자랑하기", robots: { index: false } };

export default function NewPostPage(props: PageProps<"/wall/new">) {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 pb-20 pt-6 sm:pt-10">
      <SiteHeader />
      <h1 className="mt-10 text-3xl font-black">게시판에 자랑하기</h1>
      <p className="mt-2 text-ink-2">시대와 자랑 문구를 골라 주세요. 게시하는 순간의 기록이 그대로 박제돼요.</p>
      <Suspense fallback={<div className="mt-8 h-96 animate-pulse rounded-xl bg-surface" />}>
        <ComposeLoader searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}

async function ComposeLoader({ searchParams }: { searchParams: PageProps<"/wall/new">["searchParams"] }) {
  const { era } = await searchParams;
  const session = await getSession();
  if (!session.githubId) {
    return (
      <Gate text="GitHub로 로그인하면 내 기록을 자랑할 수 있어요." cta="GitHub로 시작하기" href="/api/auth/login" />
    );
  }
  const [stored, existing] = await Promise.all([
    findReportByGithubId(session.githubId),
    listPostsByUser(session.githubId),
  ]);
  if (!stored) {
    return <Gate text="먼저 내 인증서를 만들어 주세요." cta="인증서 만들기" href="/api/auth/login" />;
  }

  return (
    <Composer
      report={stored.report}
      initialEra={isEraKey(era) ? era : "ba"}
      existing={existing.map((p) => ({ id: p.id, era: p.era, phrase: p.phrase }))}
    />
  );
}

function Gate({ text, cta, href }: { text: string; cta: string; href: string }) {
  return (
    <div className="mt-8 rounded-xl border border-line bg-surface p-8 text-center">
      <p className="text-ink-2">{text}</p>
      {/* 로그인 라우트 — prefetch 방지를 위해 일반 <a> */}
      <a href={href} className="mt-5 inline-block rounded-md bg-phosphor px-5 py-3 font-bold text-bg">
        {cta}
      </a>
    </div>
  );
}
