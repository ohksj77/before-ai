import { cohortMinUsers, getCohortRank } from "@/lib/cohort";
import type { EraKey } from "@/lib/eras";
import { cohortCopy } from "@/lib/report/copy";
import type { Report } from "@/lib/report/types";

/** "🏅 2021년 가입 동기 342명 중 상위 12%" — 동기가 충분할 때만 */
export async function CohortBadge({ report, era }: { report: Report; era: EraKey }) {
  const stats = report.eras[era];
  if (!stats) return null;
  const year = new Date(report.user.createdAt).getUTCFullYear();
  const rank = await getCohortRank(year, era, stats.totals.all);
  const copy = rank && cohortCopy(rank, cohortMinUsers());
  if (!copy) return null;
  return (
    <p className="flex items-center justify-center gap-2 rounded-xl border border-amber/40 bg-amber/5 px-4 py-3 text-center">
      <span aria-hidden className="text-xl">
        {copy.emoji}
      </span>
      <span className="font-bold text-amber">{copy.text}</span>
    </p>
  );
}
