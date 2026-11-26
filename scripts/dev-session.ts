/**
 * 로컬 개발 전용: OAuth 없이 특정 사용자의 세션 쿠키를 만든다 (curl/브라우저 테스트용).
 *
 *   npm run dev:session -- <githubId> <login>
 *   → ba_session=... 출력
 */
import { sealData } from "iron-session";

for (const f of [".env.local", ".env"]) {
  try {
    process.loadEnvFile(f);
  } catch {}
}

async function main() {
  if (process.env.NODE_ENV === "production") throw new Error("운영 환경에서는 실행할 수 없습니다");
  const [githubId, login] = process.argv.slice(2);
  if (!githubId || !login) throw new Error("사용법: npm run dev:session -- <githubId> <login>");
  const sealed = await sealData(
    { githubId: Number(githubId), login },
    { password: process.env.SESSION_SECRET!, ttl: 60 * 60 * 24 },
  );
  console.log(`ba_session=${sealed}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
