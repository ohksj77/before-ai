import { randomBytes } from "node:crypto";
import type { NextRequest } from "next/server";
import { authorizeUrl } from "@/lib/auth/github-oauth";
import { getSession, pushOAuthState } from "@/lib/auth/session";
import { config } from "@/lib/config";
import { getOrCreateAnonId, track } from "@/lib/events/server";

export async function GET(req: NextRequest) {
  // OAuth 콜백은 APP_URL 로 돌아온다. 다른 호스트(예: 192.168.x.x, 127.0.0.1)에서 시작하면
  // state 쿠키가 다른 호스트에 저장돼 콜백에서 찾지 못하므로, 먼저 APP_URL 호스트로 옮긴다.
  // 프록시(Vercel) 뒤에서는 nextUrl.host 가 내부 호스트일 수 있으므로 전달된 Host 헤더를 쓴다
  const appHost = new URL(config.appUrl).host;
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? req.nextUrl.host;
  if (host !== appHost) {
    return Response.redirect(`${config.appUrl}/api/auth/login`, 302);
  }

  const session = await getSession();
  const state = randomBytes(16).toString("hex");
  pushOAuthState(session, state);
  await session.save();
  await track("login_start", { githubId: session.githubId, anonId: await getOrCreateAnonId() });
  return Response.redirect(authorizeUrl(state), 302);
}
