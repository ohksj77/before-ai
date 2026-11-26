import { ImageResponse } from "next/og";
import { loadCardFonts } from "@/lib/og/fonts";
import { ERA_BADGES, formatNumber } from "@/lib/report/copy";
import { findReportByLogin } from "@/lib/report/store";
import type { Report } from "@/lib/report/types";
import { compareReports } from "@/lib/vs";

export const alt = "B.A. 수공업 대결";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const C = { bg: "#0b0f0c", surface: "#111814", line: "#24342a", ink: "#d7f5dc", ink2: "#a3c9ab", muted: "#6f8f77", phosphor: "#4ef08a", amber: "#ffb547" };

export default async function Image({ params }: { params: Promise<{ a: string; b: string }> }) {
  const { a, b } = await params;
  const [ra, rb] = await Promise.all([
    findReportByLogin(decodeURIComponent(a)).catch(() => null),
    findReportByLogin(decodeURIComponent(b)).catch(() => null),
  ]);
  const ok = ra?.isPublic && rb?.isPublic;
  const A = ok ? ra.report : null;
  const B = ok ? rb!.report : null;
  const result = A && B ? compareReports(A, B, "ba") : null;

  const texts = A && B ? [A.user.name ?? "", B.user.name ?? "", A.user.login, B.user.login, ERA_BADGES[A.eraBadge].title, ERA_BADGES[B.eraBadge].title] : [];
  const fonts = await loadCardFonts([...texts, "수공업 대결 순수 인력 기여 WINNER VS B.A._before_ai @0123456789,:회"].join(""));

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: C.bg, padding: 40, fontFamily: "Noto Sans KR", color: C.ink }}>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", border: `2px solid ${C.phosphor}66`, borderRadius: 24, background: C.surface, padding: "36px 52px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontFamily: "IBM Plex Mono", fontSize: 20, color: C.muted, letterSpacing: 3 }}>
            <span>수공업 대결</span>
            <span style={{ color: C.phosphor }}>B.A._before_ai</span>
          </div>
          {A && B && result ? (
            <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "space-between" }}>
              <Fighter r={A} win={result.winner === "a"} />
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                <span style={{ fontFamily: "IBM Plex Mono", fontSize: 110, color: C.phosphor, lineHeight: 1 }}>
                  {`${result.score.a}:${result.score.b}`}
                </span>
                <span style={{ fontSize: 26, color: C.muted, marginTop: 8 }}>VS</span>
              </div>
              <Fighter r={B} win={result.winner === "b"} />
            </div>
          ) : (
            <div style={{ display: "flex", flex: 1, alignItems: "center", fontSize: 72, fontWeight: 900 }}>수공업 대결</div>
          )}
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}

function Fighter({ r, win }: { r: Report; win: boolean }) {
  const ba = r.eras.ba;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 330 }}>
      {r.user.avatarUrl ? (
         
        <img src={r.user.avatarUrl} width={112} height={112} alt="" style={{ borderRadius: 20, border: win ? `4px solid ${C.phosphor}` : `4px solid ${C.line}` }} />
      ) : (
        <div style={{ width: 112, height: 112, borderRadius: 20, background: C.line, display: "flex" }} />
      )}
      <span style={{ fontSize: 34, fontWeight: 900, marginTop: 14 }}>{r.user.name ?? r.user.login}</span>
      <span style={{ fontSize: 22, color: C.ink2, fontFamily: "IBM Plex Mono" }}>{`@${r.user.login}`}</span>
      <span style={{ fontSize: 20, color: C.amber, marginTop: 6 }}>{ERA_BADGES[r.eraBadge].title}</span>
      <span style={{ fontSize: 22, color: C.muted, marginTop: 14 }}>순수 인력 기여</span>
      <span style={{ fontSize: 44, color: win ? C.phosphor : C.ink, fontFamily: "IBM Plex Mono" }}>
        {ba ? `${formatNumber(ba.totals.all)}회` : "—"}
      </span>
      {win ? <span style={{ fontSize: 20, color: C.phosphor, marginTop: 4, letterSpacing: 4 }}>WINNER</span> : null}
    </div>
  );
}
