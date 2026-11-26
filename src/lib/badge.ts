/**
 * README 배지 SVG — 순수 함수 (테스트 대상).
 * shields.io 'flat' 스타일 규격(높이 20, Verdana 11px)을 따르고,
 * textLength 로 글자 폭을 고정해 폰트 차이로 넘치지 않게 한다.
 */

const CHAR_W: Record<string, number> = { " ": 3.9, ".": 3.6, ",": 3.6, "·": 3.6, i: 3, l: 3, I: 4.3, j: 3.4, f: 4, t: 4.4, r: 4.7, m: 10.7, w: 9, M: 9.9, W: 11 };

/** Verdana 11px 기준 근사 폭 */
export function textWidth(s: string): number {
  let w = 0;
  for (const ch of s) {
    if (ch in CHAR_W) w += CHAR_W[ch];
    else if (/[0-9]/.test(ch)) w += 7;
    else if (/[a-z]/.test(ch)) w += 6.6;
    else if (/[A-Z]/.test(ch)) w += 7.5;
    else if (/[ㄱ-힝]/.test(ch)) w += 11; // 한글
    else w += 7;
  }
  return Math.ceil(w);
}

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export interface BadgeInput {
  label: string;
  value: string;
  /** 오른쪽 배경. 흰 글자 대비 4.5:1 이상인 색만 쓴다 */
  color: string;
}

export { BADGE_VERSION, badgePath } from "./badge-path";

export const BADGE_COLORS = {
  verified: "#1a7f4b",
  muted: "#5c6b61",
} as const;

export function renderBadge({ label, value, color }: BadgeInput): string {
  const pad = 6;
  const lw = textWidth(label) + pad * 2;
  const vw = textWidth(value) + pad * 2;
  const w = lw + vw;
  const L = esc(label);
  const V = esc(value);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="20" role="img" aria-label="${L}: ${V}">
<title>${L}: ${V}</title>
<linearGradient id="s" x2="0" y2="100%"><stop offset="0" stop-color="#bbb" stop-opacity=".1"/><stop offset="1" stop-opacity=".1"/></linearGradient>
<clipPath id="r"><rect width="${w}" height="20" rx="3" fill="#fff"/></clipPath>
<g clip-path="url(#r)">
<rect width="${lw}" height="20" fill="#0b0f0c"/>
<rect x="${lw}" width="${vw}" height="20" fill="${color}"/>
<rect width="${w}" height="20" fill="url(#s)"/>
</g>
<g text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" text-rendering="geometricPrecision" font-size="110">
<text x="${(lw / 2) * 10}" y="140" transform="scale(.1)" fill="#4ef08a" textLength="${(lw - pad * 2) * 10}">${L}</text>
<text aria-hidden="true" x="${(lw + vw / 2) * 10}" y="150" fill="#010101" fill-opacity=".3" transform="scale(.1)" textLength="${(vw - pad * 2) * 10}">${V}</text>
<text x="${(lw + vw / 2) * 10}" y="140" transform="scale(.1)" fill="#fff" textLength="${(vw - pad * 2) * 10}">${V}</text>
</g>
</svg>`;
}

/* ------------------------------------------------------------------ */
/* 카드형 배지 (기본)                                                   */
/* ------------------------------------------------------------------ */

const MONO = "ui-monospace,SFMono-Regular,Menlo,Consolas,'Liberation Mono',monospace";
/** 고정폭 글꼴의 글자 폭 ≈ 0.6em — 레이아웃 계산용 */
const monoWidth = (s: string, size: number) => [...s].length * size * 0.6;

export const ERA_BADGE_EN: Record<string, string> = {
  ancient: "ANCIENT PIONEER",
  artisan: "PURE ARTISAN",
  romantic: "LAST ROMANTIC",
  native: "AI NATIVE",
};

export interface CardBadgeInput {
  /** 사용자가 존재하지 않았던 시대면 null (AI Native) */
  total: number | null;
  sinceYear: number | null;
  eraBadge: string;
  yearly: { year: number; contributions: number }[];
}

const C = {
  bg: "#0b0f0c",
  line: "#24342a",
  ink: "#d7f5dc",
  ink2: "#a3c9ab",
  muted: "#6f8f77",
  phosphor: "#4ef08a",
  amber: "#ffb547",
  bar: "#29a862",
};

const W = 420;
const H = 120;

function frame(inner: string, label: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">
<title>${esc(label)}</title>
<defs>
<linearGradient id="edge" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${C.phosphor}" stop-opacity=".75"/><stop offset=".55" stop-color="${C.phosphor}" stop-opacity=".15"/><stop offset="1" stop-color="${C.amber}" stop-opacity=".45"/></linearGradient>
<radialGradient id="halo" cx=".12" cy="0" r=".9"><stop offset="0" stop-color="${C.phosphor}" stop-opacity=".14"/><stop offset="1" stop-color="${C.phosphor}" stop-opacity="0"/></radialGradient>
<pattern id="scan" width="4" height="3" patternUnits="userSpaceOnUse"><rect width="4" height="1" fill="#fff" fill-opacity=".035"/></pattern>
<filter id="glow" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="2.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<clipPath id="card"><rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="12"/></clipPath>
</defs>
<g clip-path="url(#card)">
<rect width="${W}" height="${H}" fill="${C.bg}"/>
<rect width="${W}" height="${H}" fill="url(#halo)"/>
${inner}
<rect width="${W}" height="${H}" fill="url(#scan)"/>
</g>
<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="12" fill="none" stroke="url(#edge)" stroke-width="1.5"/>
</svg>`;
}

function header(right: string): string {
  const prompt = "> BEFORE_AI";
  const cx = 18 + monoWidth(prompt, 11) + 11 * 0.6 * 0.4;
  return `<text x="18" y="27" font-family="${MONO}" font-size="11" font-weight="700" fill="${C.phosphor}" letter-spacing="0">${prompt}</text>
<rect x="${cx.toFixed(1)}" y="18" width="6" height="11" fill="${C.phosphor}"><animate attributeName="opacity" values="1;1;0;0" keyTimes="0;.5;.5;1" dur="1.1s" repeatCount="indefinite"/></rect>
<text x="${W - 18}" y="27" text-anchor="end" font-family="${MONO}" font-size="10.5" fill="${C.muted}">${esc(right)}</text>`;
}

/** 연도별 막대 — 최다 연도만 밝게 강조, 첫/마지막 연도 라벨 */
function sparkline(yearly: { year: number; contributions: number }[]): string {
  if (yearly.length < 2) return "";
  const x1 = W - 18;
  const top = 44;
  const base = 90;
  const gap = 2;
  const n = yearly.length;
  // 막대 폭 2~12px. 연도가 적으면 오른쪽 정렬로 모아 두껍게 뭉개지지 않게 한다
  const bw = Math.min(12, Math.max(2, (x1 - 288 - gap * (n - 1)) / n));
  const x0 = x1 - (bw * n + gap * (n - 1));
  const max = Math.max(...yearly.map((y) => y.contributions), 1);
  const peak = yearly.reduce((a, b) => (b.contributions > a.contributions ? b : a));
  const bars = yearly
    .map((y, i) => {
      const h = y.contributions > 0 ? Math.max(2, ((base - top) * y.contributions) / max) : 0;
      if (!h) return "";
      const x = x0 + i * (bw + gap);
      const r = Math.min(2, bw / 2, h);
      // 위쪽만 둥근 막대
      const d = `M${x.toFixed(1)} ${base}V${(base - h + r).toFixed(1)}Q${x.toFixed(1)} ${(base - h).toFixed(1)} ${(x + r).toFixed(1)} ${(base - h).toFixed(1)}H${(x + bw - r).toFixed(1)}Q${(x + bw).toFixed(1)} ${(base - h).toFixed(1)} ${(x + bw).toFixed(1)} ${(base - h + r).toFixed(1)}V${base}Z`;
      return `<path d="${d}" fill="${y.year === peak.year ? C.phosphor : C.bar}"${y.year === peak.year ? ' filter="url(#glow)"' : ""}/>`;
    })
    .join("");
  const yy = (y: number) => `'${String(y).slice(2)}`;
  return `<line x1="${x0}" y1="${base + 0.5}" x2="${x1}" y2="${base + 0.5}" stroke="${C.line}"/>
${bars}
${
    // 막대 영역이 좁으면 양 끝 라벨이 겹치므로 하나로 합친다
    x1 - x0 < 48
      ? `<text x="${x1}" y="${base + 13}" text-anchor="end" font-family="${MONO}" font-size="9" fill="${C.muted}">${yy(yearly[0].year)}–${yy(yearly[n - 1].year)}</text>`
      : `<text x="${x0}" y="${base + 13}" font-family="${MONO}" font-size="9" fill="${C.muted}">${yy(yearly[0].year)}</text>
<text x="${x1}" y="${base + 13}" text-anchor="end" font-family="${MONO}" font-size="9" fill="${C.muted}">${yy(yearly[n - 1].year)}</text>`
  }`;
}

function footer(badge: string, tail: string, color: string): string {
  const pw = monoWidth(badge, 9.5) + 16;
  return `<rect x="18" y="92" width="${pw.toFixed(1)}" height="17" rx="8.5" fill="${color}" fill-opacity=".08" stroke="${color}" stroke-opacity=".7"/>
<text x="${(18 + pw / 2).toFixed(1)}" y="104" text-anchor="middle" font-family="${MONO}" font-size="9.5" font-weight="700" fill="${color}">${esc(badge)}</text>
<text x="${(18 + pw + 8).toFixed(1)}" y="104" font-family="${MONO}" font-size="9.5" fill="${C.muted}">${esc(tail)}</text>`;
}

export function renderCardBadge(input: CardBadgeInput): string {
  const badge = ERA_BADGE_EN[input.eraBadge] ?? "HANDCRAFTED";
  const since = input.sinceYear ? `since ${input.sinceYear}` : "";

  if (input.total === null) {
    return frame(
      `${header(since)}
<text x="18" y="64" font-family="${MONO}" font-size="28" font-weight="700" fill="${C.phosphor}" filter="url(#glow)">AI NATIVE</text>
<text x="18" y="80" font-family="${MONO}" font-size="10.5" fill="${C.ink2}">born with AI · no B.A. records</text>
${footer("AI NATIVE", "joined after 2022.11.30", C.amber)}`,
      "Before AI: AI Native",
    );
  }

  const num = input.total.toLocaleString("en-US");
  const size = num.length > 7 ? 28 : 34;
  const unitX = 18 + monoWidth(num, size) + 8;
  return frame(
    `${header(since)}
<text x="18" y="74" font-family="${MONO}" font-size="${size}" font-weight="700" fill="${C.phosphor}" filter="url(#glow)">${num}</text>
<text x="${unitX.toFixed(1)}" y="62" font-family="${MONO}" font-size="10.5" fill="${C.ink2}">handcrafted</text>
<text x="${unitX.toFixed(1)}" y="75" font-family="${MONO}" font-size="10.5" fill="${C.ink2}">contributions</text>
${sparkline(input.yearly)}
${footer(badge, "committed before ChatGPT", C.amber)}`,
    `Before AI: ${num} handcrafted contributions before ChatGPT`,
  );
}

export function renderUnverifiedCard(host: string): string {
  return frame(
    `${header("")}
<text x="18" y="68" font-family="${MONO}" font-size="22" font-weight="700" fill="${C.ink2}">not verified yet</text>
<text x="18" y="86" font-family="${MONO}" font-size="10.5" fill="${C.muted}">prove your handcrafted era → ${esc(host)}</text>
${footer("UNVERIFIED", "", C.muted)}`,
    "Before AI: not verified",
  );
}
