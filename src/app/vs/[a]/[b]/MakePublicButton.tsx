"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function MakePublicButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function go() {
    setBusy(true);
    const res = await fetch("/api/me/visibility", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPublic: true }),
    });
    if (res.ok) router.refresh();
    else setBusy(false);
  }
  return (
    <button type="button" onClick={go} disabled={busy} className="rounded-md bg-phosphor px-5 py-3 font-bold text-bg disabled:opacity-50">
      공개로 바꾸고 겨루기
    </button>
  );
}
