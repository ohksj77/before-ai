"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function ModerationActions({ postId, hidden }: { postId: string; hidden: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function act(action: "hide" | "unhide" | "delete") {
    if (action === "delete" && !confirm("이 글을 영구 삭제할까요?")) return;
    setBusy(true);
    const res = await fetch(`/api/admin/posts/${encodeURIComponent(postId)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    setBusy(false);
    if (res.ok) router.refresh();
    else alert("처리에 실패했어요.");
  }

  const btn = "rounded-md border px-3 py-1.5 text-xs disabled:opacity-40";
  return (
    <div className="flex flex-wrap gap-2">
      {hidden ? (
        <button type="button" disabled={busy} onClick={() => act("unhide")} className={`${btn} border-phosphor/60 text-phosphor`}>
          다시 노출
        </button>
      ) : (
        <button type="button" disabled={busy} onClick={() => act("hide")} className={`${btn} border-amber/60 text-amber`}>
          숨김
        </button>
      )}
      <button type="button" disabled={busy} onClick={() => act("delete")} className={`${btn} border-danger/60 text-danger`}>
        영구 삭제
      </button>
    </div>
  );
}
