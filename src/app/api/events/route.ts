import { getSession } from "@/lib/auth/session";
import { isBot, isClientEvent, sanitizeProps } from "@/lib/events/names";
import { getOrCreateAnonId, track } from "@/lib/events/server";

export async function POST(req: Request) {
  if (isBot(req.headers.get("user-agent"))) return new Response(null, { status: 204 });
  const text = await req.text();
  if (text.length > 2048) return new Response(null, { status: 413 });

  let body: { name?: unknown; props?: unknown };
  try {
    body = JSON.parse(text);
  } catch {
    return new Response(null, { status: 400 });
  }
  if (!isClientEvent(body.name)) return new Response(null, { status: 400 });

  const [session, anonId] = await Promise.all([getSession().catch(() => null), getOrCreateAnonId()]);
  await track(body.name, { githubId: session?.githubId, anonId }, sanitizeProps(body.props));
  return new Response(null, { status: 204 });
}
