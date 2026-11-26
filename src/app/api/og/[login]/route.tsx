import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import { getEra, isEraKey, type EraKey } from "@/lib/eras";
import { ARCHETYPES, ERA_BADGES, formatDate, formatNumber, heroLabel } from "@/lib/report/copy";
import { DEMO_LOGIN, DEMO_REPORT } from "@/lib/report/demo";
import { findReportByLogin } from "@/lib/report/store";
import type { Report } from "@/lib/report/types";
import { loadCardFonts } from "@/lib/og/fonts";

const C = {
  bg: "#0b0f0c",
  surface: "#111814",
  line: "#24342a",
  ink: "#d7f5dc",
  ink2: "#a3c9ab",
  muted: "#6f8f77",
  phosphor: "#4ef08a",
  amber: "#ffb547",
};

export async function GET(req: NextRequest, ctx: RouteContext<"/api/og/[login]">) {
  const { login: raw } = await ctx.params;
  const login = decodeURIComponent(raw);
  const eraParam = req.nextUrl.searchParams.get("era");
  const era: EraKey = isEraKey(eraParam) ? eraParam : "ba";
  const download = req.nextUrl.searchParams.get("download") === "1";

  let report: Report | null = null;
  if (login === DEMO_LOGIN) {
    report = DEMO_REPORT;
  } else {
    const stored = await findReportByLogin(login).catch(() => null);
    // 비공개 리포트는 내용을 노출하지 않고 기본 카드로 대체
    if (stored?.isPublic) report = stored.report;
  }

  const lines = report ? cardLines(report, era) : null;
  const text = lines ? Object.values(lines).join("") + CARD_LABELS : GENERIC_TEXT;
  const fonts = await loadCardFonts(text + "0123456789,.%·회@#:/-_ ");

  const headers: Record<string, string> = {
    "Cache-Control": report
      ? "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800"
      : "public, max-age=300",
  };
  if (download) {
    headers["Content-Disposition"] = `attachment; filename="before-ai-${report?.user.login ?? "card"}-${era}.png"`;
  }

  return new ImageResponse(lines ? <Card {...lines} avatar={report!.user.avatarUrl} /> : <Generic />, {
    width: 1200,
    height: 630,
    fonts,
    headers,
  });
}

function cardLines(report: Report, era: EraKey) {
  const stats = report.eras[era];
  const def = getEra(era);
  const badge = ERA_BADGES[report.eraBadge];
  return {
    eyebrow: era === "ba" ? "CERTIFICATE OF HANDCRAFTED CODE" : `ERA REPORT · ${def.label}`,
    login: `@${report.user.login}`,
    name: report.user.name ?? report.user.login,
    badge: era === "ba" ? `${badge.title}` : `${def.title} — ${def.tagline}`,
    label: stats ? heroLabel(era) : era === "ba" ? "AI와 함께 태어난 신인류" : "아직 기록이 없어요",
    number: stats ? formatNumber(stats.totals.all) : "AI Native",
    languages: stats?.topLanguages.map((l) => `${l.name} ${l.percent}%`).join(" · ") || "—",
    peak: stats?.peakDay ? `${formatDate(stats.peakDay.date)} · ${stats.peakDay.count}회` : "—",
    archetype: stats ? ARCHETYPES[stats.archetype].title : "—",
    footer: era === "ba" ? "Committed Before ChatGPT · 2022.11.30" : `B.A. Before AI · ${def.label}`,
  };
}

const CARD_LABELS = "주력 언어가장 치열했던 날칭호B.A._before_ai";

const sans = "Noto Sans KR";
const mono = "IBM Plex Mono";

function Card(p: ReturnType<typeof cardLines> & { avatar: string }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        background: C.bg,
        padding: 40,
        fontFamily: sans,
        color: C.ink,
        wordBreak: "keep-all",
      }}
    >
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          border: `2px solid ${C.phosphor}66`,
          borderRadius: 24,
          background: C.surface,
          padding: "36px 52px 28px",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", fontFamily: mono, fontSize: 20, color: C.muted, letterSpacing: 4 }}>
          <span>{p.eyebrow}</span>
          <span style={{ color: C.phosphor }}>B.A._before_ai</span>
        </div>

        <div style={{ display: "flex", alignItems: "center", marginTop: 32, gap: 24 }}>
          {p.avatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.avatar} width={88} height={88} style={{ borderRadius: 16, border: `2px solid ${C.line}` }} alt="" />
          ) : (
            <div style={{ width: 88, height: 88, borderRadius: 16, background: C.line, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 40, color: C.phosphor, fontFamily: mono }}>
              {p.login.slice(1, 2).toUpperCase()}
            </div>
          )}
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: 40, fontWeight: 900 }}>{p.name}</span>
            <span style={{ fontSize: 26, color: C.ink2, fontFamily: mono }}>{p.login}</span>
          </div>
          <div style={{ display: "flex", marginLeft: "auto", border: `2px solid ${C.amber}99`, color: C.amber, borderRadius: 999, padding: "8px 24px", fontSize: 26, maxWidth: 520 }}>
            {p.badge}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", marginTop: 20 }}>
          <span style={{ fontSize: 26, color: C.ink2 }}>{p.label}</span>
          <span style={{ fontSize: 104, lineHeight: 1.05, color: C.phosphor, fontFamily: mono }}>
            {p.number}
          </span>
        </div>

        <div style={{ display: "flex", marginTop: "auto", borderTop: `2px solid ${C.line}`, paddingTop: 20, gap: 40, fontSize: 21 }}>
          <Stat label="주력 언어" value={p.languages} />
          <Stat label="가장 치열했던 날" value={p.peak} />
          <Stat label="칭호" value={p.archetype} />
        </div>
        <span style={{ marginTop: 14, fontFamily: mono, fontSize: 18, color: C.muted }}>{p.footer}</span>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
      <span style={{ color: C.muted }}>{label}</span>
      <span style={{ marginTop: 6 }}>{value}</span>
    </div>
  );
}

const GENERIC_TEXT = "100% 수공업 코드, 증명해 드립니다. ChatGPT 이전 나의 GitHub 기여 인증서 B.A._before_ai";

function Generic() {
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", background: C.bg, padding: 96, fontFamily: sans, color: C.ink }}>
      <span style={{ fontFamily: mono, fontSize: 32, color: C.phosphor }}>B.A._before_ai</span>
      <span style={{ fontSize: 84, fontWeight: 900, marginTop: 24 }}>100% 수공업 코드,</span>
      <span style={{ fontSize: 84, fontWeight: 900, color: C.phosphor }}>증명해 드립니다.</span>
      <span style={{ fontSize: 32, color: C.ink2, marginTop: 32 }}>ChatGPT 이전 나의 GitHub 기여 인증서</span>
    </div>
  );
}
