/**
 * 가로 막대 분포 (단일 시리즈 → 범례 없음, 제목이 설명).
 * 값은 막대 옆에 직접 라벨, 막대 끝 4px 라운드, 행 간격으로 막대 사이 여백 확보.
 */
export function BarList({
  title,
  items,
  unit = "명",
  caption,
}: {
  title: string;
  items: { label: string; value: number; hint?: string }[];
  unit?: string;
  caption?: string;
}) {
  if (items.length === 0) return null;
  const max = Math.max(...items.map((i) => i.value), 1);
  const total = items.reduce((s, i) => s + i.value, 0);
  return (
    <figure className="rounded-xl border border-line bg-surface p-5">
      <figcaption className="font-bold">{title}</figcaption>
      {caption && <p className="mt-1 text-xs text-muted">{caption}</p>}
      <ul className="mt-4 space-y-2.5">
        {items.map((i) => (
          <li key={i.label} className="grid grid-cols-[minmax(0,9rem)_1fr] items-center gap-3 text-sm sm:grid-cols-[minmax(0,12rem)_1fr]">
            <span className="truncate text-ink-2" title={i.label}>
              {i.label}
            </span>
            <span className="flex items-center gap-2">
              <span
                className="block h-3 rounded-r-[4px] bg-bar"
                style={{ width: `${Math.max((i.value / max) * 100, 1.5)}%` }}
                aria-hidden
              />
              <span className="shrink-0 font-mono text-xs text-ink-2">
                {i.value.toLocaleString("ko-KR")}
                {unit}
                {total > 0 && unit === "명" && <span className="text-muted"> · {Math.round((i.value / total) * 100)}%</span>}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </figure>
  );
}
