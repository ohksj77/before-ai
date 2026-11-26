import { isAdmin } from "@/lib/auth/admin";
import { getSession } from "@/lib/auth/session";
import { invalidateMeta } from "@/lib/meta-cache";
import { adminDeletePost, setPostHidden } from "@/lib/posts/store";

/** 관리자 모더레이션: { action: "hide" | "unhide" | "delete" } */
export async function POST(req: Request, ctx: RouteContext<"/api/admin/posts/[id]">) {
  const session = await getSession();
  // 관리자 엔드포인트의 존재 자체를 드러내지 않는다
  if (!isAdmin(session.githubId)) return Response.json({ error: "not_found" }, { status: 404 });

  const { id } = await ctx.params;
  const { action } = (await req.json().catch(() => ({}))) as { action?: unknown };
  let ok = false;
  if (action === "hide") ok = await setPostHidden(id, true);
  else if (action === "unhide") ok = await setPostHidden(id, false);
  else if (action === "delete") ok = await adminDeletePost(id);
  else return Response.json({ error: "invalid action" }, { status: 400 });
  if (ok) invalidateMeta();

  return ok ? Response.json({ ok: true }) : Response.json({ error: "not_found" }, { status: 404 });
}
