import type { NextRequest } from "next/server";
import { exchangeCode, fetchIdentity } from "@/lib/auth/github-oauth";
import { consumeOAuthState, getSession } from "@/lib/auth/session";
import { config } from "@/lib/config";
import { track } from "@/lib/events/server";

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  const session = await getSession();
  const home = (error: string) => Response.redirect(`${config.appUrl}/?error=${error}`, 302);

  // 사용자가 동의 화면에서 취소한 경우 등
  if (!code) return home("cancelled");
  if (!state || !consumeOAuthState(session, state)) {
    await session.save(); // 만료된 state 정리 반영
    return home("state");
  }

  try {
    const token = await exchangeCode(code);
    const { id, login } = await fetchIdentity(token);
    session.accessToken = token;
    session.githubId = id;
    session.login = login;
    await session.save();
    await track("login_success", { githubId: id });
  } catch (e) {
    console.error("[oauth] callback failed", e);
    return home("oauth");
  }

  return Response.redirect(`${config.appUrl}/scan`, 302);
}
