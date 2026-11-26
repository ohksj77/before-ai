"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function OwnerControls() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function logout() {
    setBusy(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  async function remove() {
    if (!confirm("분석 결과와 공유 링크를 모두 삭제할까요? 되돌릴 수 없어요.")) return;
    setBusy(true);
    const res = await fetch("/api/me", { method: "DELETE" });
    if (res.ok) {
      router.push("/?deleted=1");
      router.refresh();
    } else {
      setBusy(false);
      alert("삭제에 실패했어요. 잠시 후 다시 시도해 주세요.");
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted">
      <a href="/api/auth/login" className="underline underline-offset-4 hover:text-ink">
        다시 분석
      </a>
      <button type="button" disabled={busy} onClick={logout} className="underline underline-offset-4 hover:text-ink">
        로그아웃
      </button>
      <button type="button" disabled={busy} onClick={remove} className="underline underline-offset-4 hover:text-danger">
        내 데이터 전부 삭제
      </button>
    </div>
  );
}
