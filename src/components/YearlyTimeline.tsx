"use client";

import { useState } from "react";

interface Point {
  year: number;
  contributions: number;
}

/**
 * 연도별 기여 막대 차트 (단일 시리즈 → 범례 없음, 제목이 시리즈를 설명).
 * - 막대 위쪽만 4px 라운드, 막대 사이 2px 이상 간격
 * - 최고 연도만 직접 라벨, 나머지는 hover/focus 툴팁
 * - 표 보기 제공
 */
export function YearlyTimeline({ data, title }: { data: Point[]; title: string }) {
  const [hover, setHover] = useState<number | null>(null);
  if (data.length === 0) return null;

  const max = Math.max(...data.map((d) => d.contributions), 1);
  const peak = data.reduce((a, b) => (b.contributions > a.contributions ? b : a));
  const active = hover === null ? null : data[hover];

  return (
    <figure className="rounded-xl border border-line bg-surface p-5">
      <figcaption className="flex items-baseline justify-between gap-2">
        <span className="font-bold">{title}</span>
        <span className="font-mono text-xs text-muted" aria-live="polite">
          {active ? `${active.year}년 · ${active.contributions.toLocaleString("ko-KR")}회` : "막대에 올려 보세요"}
        </span>
      </figcaption>

      <div className="relative mt-6 h-40" onMouseLeave={() => setHover(null)}>
        {/* 기준선 */}
        <div className="absolute inset-x-0 bottom-0 border-t border-line" />
        <div className="absolute inset-0 flex items-end gap-[3px]">
          {data.map((d, i) => {
            const h = Math.max((d.contributions / max) * 100, d.contributions > 0 ? 2 : 0);
            const isPeak = d.year === peak.year;
            return (
              <button
                key={d.year}
                type="button"
                className="group relative flex h-full flex-1 items-end focus:outline-none"
                onMouseEnter={() => setHover(i)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
                aria-label={`${d.year}년 ${d.contributions}회`}
              >
                {isPeak && (
                  <span
                    className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap font-mono text-[11px] text-ink-2"
                    style={{ bottom: `calc(${h}% + 4px)` }}
                  >
                    {d.contributions.toLocaleString("ko-KR")}
                  </span>
                )}
                <span
                  className={`block w-full rounded-t-[4px] bg-bar transition-opacity ${
                    hover !== null && hover !== i ? "opacity-50" : ""
                  } group-focus-visible:outline group-focus-visible:outline-2 group-focus-visible:outline-phosphor`}
                  style={{ height: `${h}%` }}
                />
              </button>
            );
          })}
        </div>
      </div>
      <div className="mt-2 flex gap-[3px] font-mono text-[10px] text-muted">
        {data.map((d, i) => (
          <span key={d.year} className="flex-1 text-center">
            {data.length <= 8 || i % 2 === 0 || i === data.length - 1 ? `'${String(d.year).slice(2)}` : ""}
          </span>
        ))}
      </div>

      <details className="mt-4 text-sm text-ink-2">
        <summary className="cursor-pointer text-muted hover:text-ink">표로 보기</summary>
        <table className="mt-2 w-full font-mono text-xs">
          <thead>
            <tr className="text-muted">
              <th className="py-1 text-left font-normal">연도</th>
              <th className="py-1 text-right font-normal">기여</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.year} className="border-t border-line">
                <td className="py-1">{d.year}</td>
                <td className="py-1 text-right">{d.contributions.toLocaleString("ko-KR")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
