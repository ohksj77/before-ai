"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function DeletePostButton({ postId, redirectTo }: { postId: string; redirectTo?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function remove() {
    if (!confirm("이 글을 게시판에서 내릴까요?")) return;
    setBusy(true);
    const res = await fetch(`/api/posts/${encodeURIComponent(postId)}`, { method: "DELETE" });
    if (res.ok) {
      if (redirectTo) router.push(redirectTo);
      router.refresh();
    } else {
      setBusy(false);
      alert("삭제에 실패했어요.");
    }
  }

  return (
    <button type="button" onClick={remove} disabled={busy} className="hover:text-danger">
      내리기
    </button>
  );
}
