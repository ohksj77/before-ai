"use client";

import type { ClientEvent, EventProps } from "./names";

/** 브라우저 이벤트 전송 — 페이지 이동 중에도 유실되지 않게 sendBeacon 우선 */
export function track(name: ClientEvent, props: EventProps = {}): void {
  try {
    const body = JSON.stringify({ name, props });
    if (navigator.sendBeacon?.("/api/events", new Blob([body], { type: "application/json" }))) return;
    void fetch("/api/events", {
      method: "POST",
      body,
      headers: { "Content-Type": "application/json" },
      keepalive: true,
    });
  } catch {
    // 지표 전송 실패는 무시
  }
}
