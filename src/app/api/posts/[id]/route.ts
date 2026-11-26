import { getSession } from "@/lib/auth/session";
import { invalidateMeta } from "@/lib/meta-cache";
import { deletePost } from "@/lib/posts/store";

export async function DELETE(_req: Request, ctx: RouteContext<"/api/posts/[id]">) {
  const { id } = await ctx.params;
  const session = await getSession();
  if (!session.githubId) return Response.json({ error: "unauthenticated" }, { status: 401 });
  const ok = await deletePost(id, session.githubId);
  if (ok) invalidateMeta();
  return ok ? Response.json({ ok: true }) : Response.json({ error: "not_found" }, { status: 404 });
}
