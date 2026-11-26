import { getSession } from "@/lib/auth/session";
import { track } from "@/lib/events/server";
import { toggleLike } from "@/lib/posts/store";

/** 리스펙 토글 — GitHub 로그인 사용자만 (어뷰징 방지) */
export async function POST(_req: Request, ctx: RouteContext<"/api/posts/[id]/like">) {
  const { id } = await ctx.params;
  const session = await getSession();
  if (!session.githubId) return Response.json({ error: "unauthenticated" }, { status: 401 });
  const result = await toggleLike(id, session.githubId);
  if (result) await track("post_like", { githubId: session.githubId }, { liked: result.liked });
  return result ? Response.json(result) : Response.json({ error: "not_found" }, { status: 404 });
}
