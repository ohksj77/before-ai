"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/** 내 리포트에서 친구 아이디로 대결 시작 */
export function VsStart({ me }: { me: string }) {
  const router = useRouter();
  const [friend, setFriend] = useState("");
  const valid = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,38})$/.test(friend.replace(/^@/, ""));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid) return;
    router.push(`/vs/${encodeURIComponent(me)}/${encodeURIComponent(friend.replace(/^@/, ""))}`);
  }

  return (
    <form onSubmit={submit} className="rounded-xl border border-line bg-surface p-5">
      <label htmlFor="vs-friend" className="font-bold">
        ⚔️ 친구와 수공업 대결
      </label>
      <p className="mt-1 text-sm text-ink-2">친구의 GitHub 아이디를 넣으면 항목별로 겨뤄요. 친구도 인증서가 있어야 해요.</p>
      <div className="mt-3 flex gap-2">
        <input
          id="vs-friend"
          value={friend}
          onChange={(e) => setFriend(e.target.value.trim())}
          placeholder="@friend"
          autoComplete="off"
          className="min-w-0 flex-1 rounded-md border border-line bg-bg px-3 py-2 font-mono text-sm placeholder:text-muted focus:border-phosphor focus:outline-none"
        />
        <button type="submit" disabled={!valid} className="rounded-md bg-phosphor px-4 py-2 text-sm font-bold text-bg disabled:opacity-40">
          대결
        </button>
      </div>
    </form>
  );
}
