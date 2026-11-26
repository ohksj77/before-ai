"use client";

import { useEffect, useRef } from "react";
import { track } from "@/lib/events/client";
import type { EventProps } from "@/lib/events/names";

/** 마운트 시 page_view 1회 */
export function TrackView({ page, props }: { page: string; props?: EventProps }) {
  const sent = useRef(false);
  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    track("page_view", { page, ...props });
  }, [page, props]);
  return null;
}

/** 이 요소가 화면에 들어오면 1회 기록 (리포트 완주율 등) */
export function TrackSeen({ name, props }: { name: "report_end_reached"; props?: EventProps }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        track(name, props);
        io.disconnect();
      }
    });
    io.observe(el);
    return () => io.disconnect();
  }, [name, props]);
  return <div ref={ref} aria-hidden />;
}
