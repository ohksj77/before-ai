/**
 * .env.production.local 의 운영 값을 Vercel(production) 환경 변수로 올린다.
 * 값은 표준입력으로만 전달하고 화면에 출력하지 않는다.
 *
 *   node scripts/deploy-env.mjs          # 올리기
 *   node scripts/deploy-env.mjs --check  # 누락 항목만 확인
 */
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { appendFileSync, existsSync, readFileSync } from "node:fs";

const FILE = ".env.production.local";
const VERCEL = ["vercel@65.14.0"];
const REQUIRED = ["APP_URL", "DATABASE_URL", "GITHUB_CLIENT_ID", "GITHUB_CLIENT_SECRET", "SESSION_SECRET"];
const OPTIONAL = ["ADMIN_GITHUB_IDS", "NEXT_PUBLIC_KAKAO_JS_KEY", "STATS_MIN_USERS", "COHORT_MIN_USERS"];

if (!existsSync(FILE)) {
  console.error(`${FILE} 이 없습니다. .env.example 을 참고해 만들어 주세요.`);
  process.exit(1);
}

function parse(text) {
  const out = {};
  for (const line of text.split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && m[2] !== "") out[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
  return out;
}

let env = parse(readFileSync(FILE, "utf8"));

// 세션 키는 운영 전용으로 새로 만든다 (로컬과 다르게)
if (!env.SESSION_SECRET) {
  appendFileSync(FILE, `\nSESSION_SECRET=${randomBytes(32).toString("base64")}\n`);
  env = parse(readFileSync(FILE, "utf8"));
  console.log("SESSION_SECRET 을 새로 생성해 파일에 추가했습니다.");
}

const problems = [];
for (const k of REQUIRED) if (!env[k]) problems.push(`누락: ${k}`);
if (env.APP_URL && !env.APP_URL.startsWith("https://")) problems.push("APP_URL 은 https:// 로 시작해야 합니다");
if (env.DATABASE_URL && !/:6543\//.test(env.DATABASE_URL)) problems.push("DATABASE_URL 은 Supabase 트랜잭션 풀러(포트 6543) 주소를 권장합니다");
for (const p of problems) console.log(`⚠️  ${p}`);
if (problems.some((p) => p.startsWith("누락"))) process.exit(1);

const keys = [...REQUIRED, ...OPTIONAL].filter((k) => env[k]);
console.log(`올릴 항목: ${keys.join(", ")}`);
if (process.argv.includes("--check")) process.exit(0);

for (const k of keys) {
  // NEXT_PUBLIC_* 는 브라우저에 노출되는 공개 값(예: 카카오 JS 키 — 도메인으로 제한됨) → config,
  // 나머지는 비공개 secret
  const type = k.startsWith("NEXT_PUBLIC_") ? "config" : "secret";
  execFileSync("npx", ["-y", ...VERCEL, "env", "add", k, "--environment", "production", "--type", type, "--yes", "--force"], {
    input: env[k],
    stdio: ["pipe", "ignore", "inherit"],
  });
  console.log(`✓ ${k}`);
}
