import "server-only";

/** ADMIN_GITHUB_IDS="123,456" — GitHub 숫자 ID (login 은 바뀔 수 있어 쓰지 않는다) */
export function isAdmin(githubId: number | undefined): boolean {
  if (!githubId) return false;
  const ids = (process.env.ADMIN_GITHUB_IDS ?? "")
    .split(",")
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isInteger(n) && n > 0);
  return ids.includes(githubId);
}
