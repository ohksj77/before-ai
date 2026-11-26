/**
 * 로컬 개발용: OAuth 앱 없이 개인 토큰으로 수집 → 분석 → 로컬 DB 저장.
 *
 *   GITHUB_TOKEN=$(gh auth token) npm run dev:analyze -- [--public] [--dry]
 *
 * --public : 공유 링크 공개 상태로 저장 (/u/{login} 을 로그인 없이 확인)
 * --dry    : DB에 저장하지 않고 리포트 요약만 출력
 */
import { collect } from "../src/lib/github/collect";
import { analyze } from "../src/lib/report/analyze";

for (const f of [".env.local", ".env"]) {
  try {
    process.loadEnvFile(f);
  } catch {}
}

async function main() {
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw new Error("GITHUB_TOKEN 이 필요합니다 (예: GITHUB_TOKEN=$(gh auth token))");
  const args = new Set(process.argv.slice(2));

  const t0 = Date.now();
  const raw = await collect(token);
  const report = analyze(raw);
  console.log(`수집 ${raw.chunks.length}개 청크 · ${Date.now() - t0}ms`);
  console.log(
    JSON.stringify(
      {
        user: report.user.login,
        eraBadge: report.eraBadge,
        genesis: report.genesis,
        eras: Object.fromEntries(
          Object.entries(report.eras).map(([k, v]) => [
            k,
            v && {
              totals: v.totals,
              peakDay: v.peakDay,
              longestStreak: v.longestStreak,
              topLanguages: v.topLanguages.map((l) => `${l.name} ${l.percent}%`),
              topRepos: v.topRepos.map((r) => `${r.name} (${r.commits})`),
              oss: v.oss.repos,
              archetype: v.archetype,
              yearly: v.yearly,
            },
          ]),
        ),
      },
      null,
      2,
    ),
  );

  if (args.has("--dry")) return;
  const { saveReport, setVisibility } = await import("../src/lib/report/store");
  await saveReport(report);
  if (args.has("--public")) await setVisibility(report.user.githubId, true);
  console.log(`저장 완료 → http://localhost:3000/u/${report.user.login}`);
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
