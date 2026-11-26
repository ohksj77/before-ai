import "server-only";

import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { getDb, schema } from "../db";
import type { EventName, EventProps } from "./names";

export const ANON_COOKIE = "ba_aid";

/** 익명 방문자 ID (1st-party 쿠키, 무작위 UUID). 없으면 발급한다. */
export async function getOrCreateAnonId(): Promise<string> {
  const store = await cookies();
  const existing = store.get(ANON_COOKIE)?.value;
  if (existing && /^[0-9a-f-]{36}$/.test(existing)) return existing;
  const id = randomUUID();
  store.set(ANON_COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  return id;
}

/** 이벤트 기록. 지표 수집 실패가 사용자 요청을 깨뜨리면 안 되므로 에러는 삼킨다. */
export async function track(
  name: EventName,
  who: { githubId?: number; anonId?: string },
  props: EventProps = {},
): Promise<void> {
  const actor = who.githubId ? `gh:${who.githubId}` : who.anonId ? `anon:${who.anonId}` : null;
  if (!actor) return;
  try {
    await getDb()
      .insert(schema.events)
      .values({ name, actor, githubId: who.githubId ?? null, props });
  } catch (e) {
    console.error("[events] track failed", name, e);
  }
}
