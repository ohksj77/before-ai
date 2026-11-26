import { ImageResponse } from "next/og";
import { getEra } from "@/lib/eras";
import { loadCardFonts } from "@/lib/og/fonts";
import { phraseText } from "@/lib/posts/phrases";
import { getPost } from "@/lib/posts/store";
import { ARCHETYPES, formatNumber, heroLabel } from "@/lib/report/copy";

export const alt = "B.A. 자랑 게시판 글";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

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

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const found = await getPost(id).catch(() => null);
  // 숨김 글은 썸네일로도 내용을 노출하지 않는다
  const post = found && !found.hidden ? found : null;

  const login = post ? `@${post.snapshot.user.login}` : "";
  const name = post?.snapshot.user.name ?? post?.snapshot.user.login ?? "";
  const message = post ? clip(phraseText(post.phrase), 110) : "100% 수공업 코드, 증명해 드립니다.";
  const era = post ? getEra(post.era) : null;
  const stats = post?.snapshot.stats;
  const statLabel = post ? (stats ? heroLabel(post.era) : "AI와 함께 태어난 신인류") : "";
  const statValue = stats ? `${formatNumber(stats.all)}회` : post ? "AI Native" : "";
  const archetype = stats ? ARCHETYPES[stats.archetype].title : "";
  const eraText = era ? `${era.label} · ${era.title}` : "";

  const fonts = await loadCardFonts(
    [login, name, message, statLabel, statValue, archetype, eraText, "“”…B.A._before_ai 자랑 게시판 리스펙 0123456789"].join(""),
  );

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: C.bg, padding: 40, fontFamily: "Noto Sans KR", color: C.ink }}>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", border: `2px solid ${C.phosphor}66`, borderRadius: 24, background: C.surface, padding: "36px 52px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontFamily: "IBM Plex Mono", fontSize: 20, color: C.muted, letterSpacing: 3 }}>
            <span>자랑 게시판</span>
            <span style={{ color: C.phosphor }}>B.A._before_ai</span>
          </div>

          <div style={{ display: "flex", flex: 1, alignItems: "center" }}>
            {/*
              Satori 는 한글 단어 중간에서 끊거나(keep-all 미지정) 구두점을 다음 줄로 떨어뜨린다(keep-all).
              단어마다 nowrap span 으로 감싸 띄어쓰기 위치에서만 줄바꿈되게 한다.
            */}
            <div style={{ display: "flex", flexWrap: "wrap", columnGap: "0.28em", fontSize: message.length > 60 ? 44 : 56, fontWeight: 900, lineHeight: 1.35 }}>
              {`“${message}”`.split(" ").map((word, i) => (
                // 띄어쓰기 없는 긴 문자열(URL 등)은 카드 밖으로 넘치지 않게 강제 줄바꿈 허용
                <span key={i} style={[...word].length > 16 ? { wordBreak: "break-all" } : { whiteSpace: "nowrap" }}>
                  {word}
                </span>
              ))}
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 20, borderTop: `2px solid ${C.line}`, paddingTop: 24 }}>
            {post?.snapshot.user.avatarUrl ? (
               
              <img src={post.snapshot.user.avatarUrl} width={72} height={72} style={{ borderRadius: 14 }} alt="" />
            ) : null}
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: 30, fontWeight: 900 }}>{name}</span>
              <span style={{ fontSize: 22, color: C.ink2, fontFamily: "IBM Plex Mono" }}>{login}</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", marginLeft: "auto", alignItems: "flex-end" }}>
              <span style={{ fontSize: 20, color: C.amber }}>{eraText}</span>
              <span style={{ fontSize: 22, color: C.muted }}>{statLabel}</span>
              <span style={{ fontSize: 52, color: C.phosphor, fontFamily: "IBM Plex Mono", lineHeight: 1.1 }}>{statValue}</span>
              {archetype ? <span style={{ fontSize: 20, color: C.ink2 }}>{archetype}</span> : null}
            </div>
          </div>
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}

function clip(s: string, max: number): string {
  const one = s.replace(/\s+/g, " ").trim();
  const chars = [...one];
  return chars.length > max ? `${chars.slice(0, max - 1).join("")}…` : one;
}
