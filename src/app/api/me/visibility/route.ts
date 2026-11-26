import { getSession } from "@/lib/auth/session";
import { invalidateMeta } from "@/lib/meta-cache";
import { setVisibility } from "@/lib/report/store";

export async function POST(req: Request) {
  const session = await getSession();
  if (!session.githubId) return Response.json({ error: "unauthenticated" }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as { isPublic?: unknown };
  if (typeof body.isPublic !== "boolean") {
    return Response.json({ error: "isPublic must be boolean" }, { status: 400 });
  }
  await setVisibility(session.githubId, body.isPublic);
  invalidateMeta();
  return Response.json({ isPublic: body.isPublic });
}
