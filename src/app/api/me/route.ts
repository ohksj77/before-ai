import { revalidateTag } from "next/cache";
import { getSession } from "@/lib/auth/session";
import { invalidateMeta } from "@/lib/meta-cache";
import { deleteUser } from "@/lib/report/store";
import { CERTIFIED_COUNT_TAG } from "@/lib/stats";

/** "내 데이터 전부 삭제" */
export async function DELETE() {
  const session = await getSession();
  if (!session.githubId) return Response.json({ error: "unauthenticated" }, { status: 401 });
  await deleteUser(session.githubId);
  revalidateTag(CERTIFIED_COUNT_TAG, "max");
  invalidateMeta();
  session.destroy();
  return Response.json({ ok: true });
}
