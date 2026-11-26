"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { ERAS, type EraKey } from "@/lib/eras";

export function EraTabs({ basePath, active }: { basePath: string; active: EraKey }) {
  const navRef = useRef<HTMLElement>(null);
  // 탭이 5개라 모바일에선 가로 스크롤 — 선택된 탭이 가려지지 않게 보이는 위치로
  useEffect(() => {
    const nav = navRef.current;
    const el = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (nav && el) nav.scrollLeft = el.offsetLeft - (nav.clientWidth - el.clientWidth) / 2;
  }, [active]);

  return (
    <nav ref={navRef} aria-label="시대 선택" className="flex gap-1 overflow-x-auto rounded-lg border border-line bg-surface p-1 font-mono text-sm">
      {ERAS.map((era) => {
        const isActive = era.key === active;
        return (
          <Link
            key={era.key}
            href={era.key === "ba" ? basePath : `${basePath}?era=${era.key}`}
            aria-current={isActive ? "page" : undefined}
            scroll={false}
            className={`min-w-[4.75rem] flex-1 shrink-0 rounded-md px-2 py-2 text-center transition-colors ${
              isActive
                ? "bg-phosphor text-bg font-semibold"
                : "text-ink-2 hover:bg-surface-2 hover:text-ink"
            }`}
          >
            <span className="block">{era.label}</span>
            <span className={`block whitespace-nowrap text-[11px] ${isActive ? "text-bg/80" : "text-muted"}`}>{era.title}</span>
          </Link>
        );
      })}
    </nav>
  );
}
