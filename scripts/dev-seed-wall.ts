/**
 * 로컬 개발 전용: 자랑 게시판에 가상 사용자 글을 채운다.
 *
 *   npm run dev:seed            # 가상 글 생성
 *   npm run dev:seed -- --clean # 가상 사용자(github_id < 0)와 그 글 삭제
 *
 * 가상 사용자는 음수 github_id 를 써서 실제 사용자와 절대 겹치지 않는다.
 */
import { eq, lt } from "drizzle-orm";
import { getDb, schema } from "../src/lib/db";
import { buildSnapshot } from "../src/lib/posts/snapshot";
import { upsertPost } from "../src/lib/posts/store";
import { DEMO_REPORT } from "../src/lib/report/demo";
import { saveReport } from "../src/lib/report/store";
import type { Report } from "../src/lib/report/types";
import type { EraKey } from "../src/lib/eras";

for (const f of [".env.local", ".env"]) {
  try {
    process.loadEnvFile(f);
  } catch {}
}

if (process.env.NODE_ENV === "production") throw new Error("운영 환경에서는 실행할 수 없습니다");

const FAKE: { login: string; name: string; era: EraKey; phrase: string; scale: number; likes: number }[] = [
  { login: "jquery-elder", name: "제이쿼리 장로", era: "ba", phrase: "ba.google", scale: 1.4, likes: 42 },
  { login: "svn-survivor", name: "SVN 생존자", era: "ba", phrase: "ba.final", scale: 0.6, likes: 17 },
  { login: "night-owl", name: "새벽 3시", era: "ba", phrase: "ba.3am", scale: 1, likes: 88 },
  { login: "tab-enjoyer", name: "탭 애호가", era: "2024", phrase: "2024.tab", scale: 0.8, likes: 9 },
  { login: "first-gpt", name: "프롬프트 장인", era: "2023", phrase: "2023.first-paste", scale: 1.1, likes: 23 },
];

function scaled(base: Report, i: number, f: (typeof FAKE)[number]): Report {
  const eras = Object.fromEntries(
    Object.entries(base.eras).map(([k, v]) => [
      k,
      v && {
        ...v,
        totals: Object.fromEntries(Object.entries(v.totals).map(([tk, tv]) => [tk, Math.round(tv * f.scale)])),
      },
    ]),
  ) as Report["eras"];
  return {
    ...base,
    user: { githubId: -(i + 1), login: f.login, name: f.name, avatarUrl: "", createdAt: base.user.createdAt },
    eras,
  };
}

async function main() {
  const db = getDb();
  if (process.argv.includes("--clean")) {
    await db.delete(schema.users).where(lt(schema.users.githubId, 0));
    console.log("가상 사용자와 글을 삭제했습니다.");
    process.exit(0);
  }
  for (const [i, f] of FAKE.entries()) {
    const report = scaled(DEMO_REPORT, i, f);
    await saveReport(report);
    const { id } = await upsertPost({
      githubId: report.user.githubId,
      era: f.era,
      phrase: f.phrase,
      snapshot: buildSnapshot(report, f.era, { includeGenesis: i % 2 === 0 }),
    });
    await db
      .update(schema.posts)
      .set({ likeCount: f.likes, createdAt: new Date(Date.now() - i * 3_600_000 * 7) })
      .where(eq(schema.posts.id, id));
  }
  console.log(`가상 글 ${FAKE.length}개를 만들었습니다 → http://localhost:3000/wall`);
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
