import { revalidateTag } from "next/cache";
import { revokeToken } from "@/lib/auth/github-oauth";
import { getSession } from "@/lib/auth/session";
import { track } from "@/lib/events/server";
import { invalidateMeta } from "@/lib/meta-cache";
import { GitHubError } from "@/lib/github/client";
import { collect } from "@/lib/github/collect";
import { analyze } from "@/lib/report/analyze";
import { REANALYZE_COOLDOWN_MS, findReportByGithubId, saveReport } from "@/lib/report/store";
import { CERTIFIED_COUNT_TAG } from "@/lib/stats";

// 헤비 유저(가입 15년+)도 넉넉히 끝나도록
export const maxDuration = 60;

export async function POST() {
  const session = await getSession();
  const token = session.accessToken;
  if (!token || !session.githubId) {
    // 이미 분석을 마치고 토큰을 폐기한 상태라면 결과로 보낸다
    if (session.login) return Response.json({ login: session.login, cached: true });
    return Response.json({ error: "unauthenticated" }, { status: 401 });
  }

  const githubId = session.githubId;
  const started = Date.now();
  try {
    const existing = await findReportByGithubId(githubId);
    const fresh =
      existing && Date.now() - existing.analyzedAt.getTime() < REANALYZE_COOLDOWN_MS;

    let login = session.login!;
    if (!fresh) {
      const report = analyze(await collect(token));
      await saveReport(report);
      login = report.user.login;
      // 첫 인증이면 랜딩의 인증자 수가 늘어난다
      if (!existing) revalidateTag(CERTIFIED_COUNT_TAG, "max");
      invalidateMeta();
    }

    // 토큰은 DB에 남기지 않고, 분석이 끝나면 즉시 폐기한다.
    session.accessToken = undefined;
    session.login = login;
    await session.save();
    await revokeToken(token);

    await track("analysis_complete", { githubId }, { isNew: !existing, cached: Boolean(fresh), ms: Date.now() - started });
    return Response.json({ login, cached: Boolean(fresh) });
  } catch (e) {
    console.error("[analyze] failed", e);
    const reason =
      e instanceof GitHubError ? (e.rateLimited ? "rate_limited" : `github_${e.status}`) : "internal";
    await track("analysis_failed", { githubId }, { reason, ms: Date.now() - started });
    if (e instanceof GitHubError && e.status === 401) {
      session.destroy();
      return Response.json({ error: "token_expired" }, { status: 401 });
    }
    const rateLimited = e instanceof GitHubError && e.rateLimited;
    return Response.json(
      { error: rateLimited ? "rate_limited" : "analysis_failed" },
      { status: rateLimited ? 429 : 500 },
    );
  }
}
