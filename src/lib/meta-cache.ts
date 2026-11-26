import "server-only";

import { cacheLife, cacheTag, revalidateTag } from "next/cache";
import type { EraKey } from "./eras";
import { phraseText } from "./posts/phrases";
import { getPost } from "./posts/store";
import { findReportByLogin } from "./report/store";
import type { Report } from "./report/types";

/**
 * 페이지 메타데이터(OG 제목·설명)용 캐시.
 * generateMetadata 가 매 요청 DB 를 기다리지 않도록 하고,
 * 공개 전환·재분석·게시·숨김 시 invalidateMeta() 로 갱신한다.
 */
const META_TAG = "page-meta";

export function invalidateMeta(): void {
  revalidateTag(META_TAG, "max");
}

/** 공개 리포트만 돌려준다 (비공개는 null) */
export async function cachedPublicReport(login: string): Promise<Report | null> {
  "use cache";
  cacheTag(META_TAG);
  cacheLife("minutes");
  const r = await findReportByLogin(login).catch(() => null);
  return r?.isPublic ? r.report : null;
}

/** 숨김 처리되지 않은 글의 메타 정보 */
export async function cachedPostMeta(
  id: string,
): Promise<{ era: EraKey; message: string; login: string } | null> {
  "use cache";
  cacheTag(META_TAG);
  cacheLife("minutes");
  const p = await getPost(id).catch(() => null);
  return p && !p.hidden ? { era: p.era, message: phraseText(p.phrase), login: p.snapshot.user.login } : null;
}
