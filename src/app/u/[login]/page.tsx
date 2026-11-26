import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, cache } from "react";
import { ReportSkeleton } from "@/components/ReportSkeleton";
import { ReportView } from "@/components/ReportView";
import { getSession } from "@/lib/auth/session";
import { getEra, isEraKey, type EraKey } from "@/lib/eras";
import { cachedPublicReport } from "@/lib/meta-cache";
import { shareText } from "@/lib/report/copy";
import { findReportByLogin } from "@/lib/report/store";

const load = cache((login: string) => findReportByLogin(login));

function parseEra(v: string | string[] | undefined): EraKey {
  return isEraKey(v) ? v : "ba";
}

export async function generateMetadata(props: PageProps<"/u/[login]">): Promise<Metadata> {
  const { login } = await props.params;
  const era = parseEra((await props.searchParams).era);
  const report = await cachedPublicReport(decodeURIComponent(login));
  if (!report) return { title: "비공개 리포트", robots: { index: false } };

  const title = era === "ba" ? `@${report.user.login}의 수공업 인증서` : `@${report.user.login}의 ${era} · ${getEra(era).title}`;
  const description = shareText(report, era);
  const image = `/api/og/${encodeURIComponent(report.user.login)}?era=${era}`;
  return {
    title,
    description,
    openGraph: { title, description, images: [{ url: image, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default function UserReportPage(props: PageProps<"/u/[login]">) {
  return (
    <Suspense fallback={<ReportSkeleton />}>
      <UserReport {...props} />
    </Suspense>
  );
}

async function UserReport(props: PageProps<"/u/[login]">) {
  const { login: rawLogin } = await props.params;
  const login = decodeURIComponent(rawLogin);
  const era = parseEra((await props.searchParams).era);

  const [stored, session] = await Promise.all([load(login), getSession()]);
  if (!stored) notFound();

  const isOwner = session.githubId === stored.report.user.githubId;
  if (!stored.isPublic && !isOwner) return <PrivateReport />;

  return (
    <ReportView
      report={stored.report}
      era={era}
      basePath={`/u/${encodeURIComponent(stored.report.user.login)}`}
      isOwner={isOwner}
      isPublic={stored.isPublic}
      viewerLogin={!isOwner ? session.login : undefined}
    />
  );
}

function PrivateReport() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-4 text-center">
      <p className="font-mono text-5xl" aria-hidden>🔒</p>
      <h1 className="mt-4 text-xl font-bold">비공개 인증서입니다</h1>
      <p className="mt-2 text-ink-2">주인이 아직 공개하지 않았어요.</p>
      <Link href="/" className="mt-6 rounded-md bg-phosphor px-5 py-3 font-bold text-bg">
        나의 B.A. 확인하기
      </Link>
    </main>
  );
}
