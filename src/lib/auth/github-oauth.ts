import "server-only";

import { config } from "../config";

/** 최소 권한: read:user 만. repo 스코프는 요구하지 않는다. */
export const OAUTH_SCOPE = "read:user";

export function authorizeUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: config.githubClientId,
    redirect_uri: `${config.appUrl}/api/auth/callback`,
    scope: OAUTH_SCOPE,
    state,
    allow_signup: "false",
  });
  return `https://github.com/login/oauth/authorize?${params}`;
}

export async function exchangeCode(code: string): Promise<string> {
  const res = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: config.githubClientId,
      client_secret: config.githubClientSecret,
      code,
      redirect_uri: `${config.appUrl}/api/auth/callback`,
    }),
    cache: "no-store",
  });
  const json = (await res.json()) as { access_token?: string; error?: string };
  if (!json.access_token) throw new Error(`OAuth 교환 실패: ${json.error ?? res.status}`);
  return json.access_token;
}

export async function fetchIdentity(token: string): Promise<{ id: number; login: string }> {
  const res = await fetch("https://api.github.com/user", {
    headers: {
      Authorization: `bearer ${token}`,
      Accept: "application/vnd.github+json",
      "User-Agent": "pre-ai-days",
    },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`GitHub /user ${res.status}`);
  const { id, login } = (await res.json()) as { id: number; login: string };
  return { id, login };
}

/** 분석이 끝난 토큰을 GitHub 에서 폐기한다 (best-effort). */
export async function revokeToken(token: string): Promise<void> {
  const basic = Buffer.from(`${config.githubClientId}:${config.githubClientSecret}`).toString("base64");
  await fetch(`https://api.github.com/applications/${config.githubClientId}/token`, {
    method: "DELETE",
    headers: {
      Authorization: `Basic ${basic}`,
      Accept: "application/vnd.github+json",
      "User-Agent": "pre-ai-days",
    },
    body: JSON.stringify({ access_token: token }),
    cache: "no-store",
  }).catch(() => undefined);
}
