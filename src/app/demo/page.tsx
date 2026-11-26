import type { Metadata } from "next";
import { Suspense } from "react";
import { ReportSkeleton } from "@/components/ReportSkeleton";
import { ReportView } from "@/components/ReportView";
import { isEraKey } from "@/lib/eras";
import { DEMO_REPORT } from "@/lib/report/demo";

export const metadata: Metadata = { title: "예시 인증서" };

export default function DemoPage(props: PageProps<"/demo">) {
  return (
    <Suspense fallback={<ReportSkeleton />}>
      <Demo searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Demo({ searchParams }: { searchParams: PageProps<"/demo">["searchParams"] }) {
  const { era } = await searchParams;
  return (
    <ReportView
      report={DEMO_REPORT}
      era={isEraKey(era) ? era : "ba"}
      basePath="/demo"
      isOwner={false}
      isPublic
      demo
    />
  );
}
