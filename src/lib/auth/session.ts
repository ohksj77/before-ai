import "server-only";

import { getIronSession, type SessionOptions } from "iron-session";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { config } from "../config";
export { consumeOAuthState, pushOAuthState } from "./oauth-state";

export interface SessionData {
  githubId?: number;
  login?: string;
  /** OAuth 콜백 ~ 분석 완료 사이에만 존재. 분석 후 즉시 폐기한다. */
  accessToken?: string;
  /**
   * CSRF 방지용 OAuth state. 탭 여러 개·로그인 버튼 연타로 시작된 흐름이
   * 서로를 깨뜨리지 않도록 최근 것 몇 개를 함께 보관한다.
   */
  oauthStates?: { s: string; t: number }[];
}

function options(): SessionOptions {
  return {
    password: config.sessionSecret,
    cookieName: "ba_session",
    ttl: 60 * 60 * 24 * 30,
    cookieOptions: {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
    },
  };
}

export async function getSession() {
  // iron-session 은 만료 확인에 현재 시각을 쓴다 → 요청 시점 렌더링임을 명시
  await connection();
  return getIronSession<SessionData>(await cookies(), options());
}
