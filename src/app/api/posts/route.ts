import { getSession } from "@/lib/auth/session";
import { track } from "@/lib/events/server";
import { invalidateMeta } from "@/lib/meta-cache";
import { buildSnapshot, parsePostInput } from "@/lib/posts/snapshot";
import { upsertPost } from "@/lib/posts/store";
import { findReportByGithubId } from "@/lib/report/store";

/** 자랑 게시판에 올리기 (사용자 × 시대당 1개, 다시 올리면 갱신) */
export async function POST(req: Request) {
  const session = await getSession();
  if (!session.githubId) return Response.json({ error: "로그인이 필요해요." }, { status: 401 });

  const input = parsePostInput(await req.json().catch(() => null));
  if (!input.ok) return Response.json({ error: input.error }, { status: 400 });

  const stored = await findReportByGithubId(session.githubId);
  if (!stored) return Response.json({ error: "먼저 인증서를 만들어 주세요." }, { status: 409 });
  if (stored.report.eras[input.era] === undefined) {
    return Response.json({ error: "이 시대는 아직 분석 전이에요. 다시 분석한 뒤 올려 주세요." }, { status: 409 });
  }

  const { id, created } = await upsertPost({
    githubId: session.githubId,
    era: input.era,
    phrase: input.phrase,
    snapshot: buildSnapshot(stored.report, input.era, { includeGenesis: input.includeGenesis }),
  });
  invalidateMeta();
  await track("post_create", { githubId: session.githubId }, { era: input.era, updated: !created });
  return Response.json({ id });
}
