import { createHash } from "node:crypto";
import type { NextRequest } from "next/server";
import { BADGE_COLORS, renderBadge, renderCardBadge, renderUnverifiedCard } from "@/lib/badge";
import { findReportByLogin } from "@/lib/report/store";

/**
 * GitHub README 배지.
 *   카드형(기본): [![Before AI](https://<domain>/badge/<login>)](https://<domain>/u/<login>)
 *   작은 배지:    https://<domain>/badge/<login>?style=flat
 * 공개 리포트만 숫자를 보여준다. 검증 가능한 사실만 쓴다 ("100% Human" 같은 주장 금지).
 */
export async function GET(req: NextRequest, ctx: RouteContext<"/badge/[login]">) {
  const { login } = await ctx.params;
  const flat = req.nextUrl.searchParams.get("style") === "flat";
  const stored = await findReportByLogin(decodeURIComponent(login).replace(/\.svg$/, "")).catch(() => null);
  const report = stored?.isPublic ? stored.report : null;
  const ba = report?.eras.ba;

  let svg: string;
  if (flat) {
    svg =
      report && ba
        ? renderBadge({ label: "Committed Before ChatGPT", value: `${ba.totals.all.toLocaleString("en-US")} contributions`, color: BADGE_COLORS.verified })
        : report && ba === null
          ? renderBadge({ label: "Before AI", value: "AI Native", color: BADGE_COLORS.verified })
          : renderBadge({ label: "Before AI", value: "not verified", color: BADGE_COLORS.muted });
  } else if (report) {
    svg = renderCardBadge({
      total: ba ? ba.totals.all : null,
      sinceYear: ba ? new Date(ba.from).getUTCFullYear() : new Date(report.user.createdAt).getUTCFullYear(),
      eraBadge: report.eraBadge,
      yearly: ba?.yearly ?? [],
    });
  } else {
    svg = renderUnverifiedCard(req.nextUrl.host);
  }

  // 내용 해시 ETag — 바뀌지 않았으면 304 로 가볍게 응답
  const etag = `"${createHash("sha1").update(svg).digest("base64url").slice(0, 16)}"`;
  const headers = {
    "Content-Type": "image/svg+xml; charset=utf-8",
    ETag: etag,
    // 브라우저는 5분만 보관(재분석·디자인 변경이 빨리 보이게), CDN·GitHub camo 는 1시간
    "Cache-Control": report
      ? "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400"
      : "public, max-age=60, s-maxage=300",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'",
  };
  if (req.headers.get("if-none-match") === etag) return new Response(null, { status: 304, headers });
  return new Response(svg, { headers });
}
