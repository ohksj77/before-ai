import "server-only";

type Font = { name: string; data: ArrayBuffer; weight: 400 | 700 | 900; style: "normal" };

/**
 * Satori(ImageResponse)는 woff2 를 못 읽고 한글 글리프도 내장돼 있지 않다.
 * Google Fonts CSS API 에 text= 로 실제 쓰인 글자만 요청하면 작은 TTF 서브셋을 받을 수 있다.
 * (User-Agent 없이 요청하면 truetype 을 돌려준다.)
 */
async function loadGoogleFont(family: string, weight: number, text: string): Promise<ArrayBuffer | null> {
  const url = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family)}:wght@${weight}&text=${encodeURIComponent(text)}`;
  try {
    const css = await (await fetch(url, { signal: AbortSignal.timeout(5000) })).text();
    const src = css.match(/src: url\((.+?)\) format\('(opentype|truetype)'\)/)?.[1];
    if (!src) return null;
    const res = await fetch(src, { signal: AbortSignal.timeout(5000) });
    return res.ok ? await res.arrayBuffer() : null;
  } catch {
    return null;
  }
}

export async function loadCardFonts(text: string): Promise<Font[]> {
  // 중복 제거 — URL 길이 절약
  const glyphs = [...new Set(text)].join("");
  const specs = [
    ["Noto Sans KR", 400],
    ["Noto Sans KR", 900],
    ["IBM Plex Mono", 400],
  ] as const;
  const loaded = await Promise.all(specs.map(([f, w]) => loadGoogleFont(f, w, glyphs)));
  return loaded.flatMap((data, i) =>
    data ? [{ name: specs[i][0], data, weight: specs[i][1] as 400 | 900, style: "normal" as const }] : [],
  );
}
