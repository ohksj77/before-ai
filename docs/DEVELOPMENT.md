# 개발 · 배포 가이드

> ChatGPT가 코드를 짜주기 전, 오직 스택오버플로우와 내 손가락으로 버텨낸 낭만의 시대를 증명합니다.

GitHub 로그인 한 번으로 **2022-11-30(ChatGPT 출시) 이전**의 기여를 '100% 수공업 코드' 인증서로 만들어 주는 웹 서비스.
시대 탭으로 **B.A. / 2023 AI 원년 / 2024 공존의 시대 / 2025 에이전트의 시대 / 2026 현재 진행형**을 넘겨볼 수 있다.

기획 전문: [`PLANNING.md`](PLANNING.md) · 프로젝트 소개: [`README.md`](../README.md)

## 스택

- Next.js 16 (App Router, Cache Components) · TypeScript · Tailwind CSS 4
- PostgreSQL + Drizzle ORM — 분석 결과 장기 캐시
- iron-session — 암호화 쿠키 세션
- `next/og` — 시대별 동적 OG 이미지 / PNG 다운로드
- Vitest — 분석 로직 단위 테스트

## 구조

```
src/lib/eras.ts              시대 정의 + 1년 이하 청크 분할 (수집 단위=연도, 표시 단위=시대)
src/lib/github/collect.ts    GitHub 수집 (GraphQL alias 로 청크 묶음 병렬 질의 + Search API 첫 커밋)
src/lib/report/analyze.ts    순수 함수: 원본 → 시대별 리포트 (테스트 대상)
src/lib/report/copy.ts       모든 문구 — 렌더링 시점에 계산되어 재분석 없이 수정 가능
src/lib/report/store.ts      DB 저장/조회, 공개 전환, 삭제
src/app/api/auth/*           GitHub OAuth (read:user)
src/app/api/analyze          수집→분석→저장 후 토큰 즉시 폐기
src/app/api/og/[login]       OG 이미지 (한글은 Google Fonts 서브셋을 런타임에 로드)
src/app/u/[login]            리포트 페이지 (?era=ba|2023|2024)
src/app/demo                 예시 리포트 (OAuth 없이 UI 확인용)
src/lib/posts/               자랑 게시판 — 스냅샷·입력 검증(순수 함수), 저장소(목록/리스펙/삭제)
src/app/wall                 자랑 게시판 피드 (?sort=popular, ?era=, ?page=)
src/app/wall/new             글 작성 (실시간 미리보기)
src/app/p/[id]               글 상세 + 글 전용 OG 이미지
src/app/api/posts/*          게시 / 내리기 / 리스펙 토글
src/app/stats                전체 통계 (익명 집계, 최소 인원 기준)
src/app/vs/[a]/[b]           VS 모드 + 대결 OG 이미지
src/app/badge/[login]        GitHub README 배지 (SVG, 카드형 기본 · ?style=flat, ?v= 디자인 버전으로 캐시 우회)
src/app/admin                관리자: KPI 지표 + 게시글 숨김/삭제 (ADMIN_GITHUB_IDS)
src/lib/events/              자체 이벤트 수집 (허용 목록, 익명 쿠키)
src/lib/cohort.ts            가입 동기 순위
```

## 로컬 실행

```bash
npm install
docker compose up -d                 # Postgres (localhost:5433)
cp .env.example .env.local           # 값 채우기 (아래 참고)
npm run db:migrate
npm run dev                          # http://localhost:3000
```

### GitHub OAuth App 만들기
1. https://github.com/settings/developers → **New OAuth App**
2. Homepage URL: `http://localhost:3000`
3. Authorization callback URL: `http://localhost:3000/api/auth/callback`
4. Client ID / Secret 을 `.env.local` 의 `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` 에 넣는다.

`SESSION_SECRET` 은 `openssl rand -base64 32` 로 만든다.

카카오톡 공유를 쓰려면 [Kakao Developers](https://developers.kakao.com)에서 앱을 만들고
플랫폼 > Web 에 `http://localhost:3000`(과 운영 도메인)을 등록한 뒤 JavaScript 키를 `NEXT_PUBLIC_KAKAO_JS_KEY` 에 넣는다.
비워 두면 모바일 기본 공유창 → 링크 복사로 대체된다.

`ADMIN_GITHUB_IDS` 에 본인 GitHub 숫자 ID 를 넣으면 `/admin` 에서 지표와 신고를 볼 수 있다
(`gh api user --jq .id` 로 확인).

### OAuth 없이 내 데이터로 확인하기

```bash
GITHUB_TOKEN=$(gh auth token) npm run dev:analyze -- --public   # 로컬 DB에 저장 + 공개
# → http://localhost:3000/u/<내 login>
GITHUB_TOKEN=$(gh auth token) npm run dev:analyze -- --dry      # DB 없이 요약만 출력

npm run dev:seed                     # 자랑 게시판에 가상 글 5개 (github_id < 0)
npm run dev:seed -- --clean          # 가상 글 정리
npm run dev:session -- <githubId> <login>   # 로그인 세션 쿠키 발급 (curl 테스트용)
```

## 검사

```bash
npm test            # 분석 로직 단위 테스트
npm run typecheck
npm run lint
npm run build
```

## 배포 (Vercel + Supabase, 도메인 before-ai.dev)

Vercel 함수 리전은 서울(`icn1`, `vercel.json`) — Supabase 프로젝트도 서울 리전으로 만든다.

1. **Supabase 프로젝트** (Region: Northeast Asia (Seoul))
   - Project Settings > Database > Connection string 에서 두 주소를 복사
     - Transaction pooler (`:6543`) → `DATABASE_URL` (앱, 서버리스용)
     - Session pooler (`:5432`) → `MIGRATION_DATABASE_URL` (마이그레이션용)
2. **운영용 GitHub OAuth App** — Homepage `https://before-ai.dev`, callback `https://before-ai.dev/api/auth/callback`
3. `.env.production.local` 채우기 (템플릿 참고, git·Vercel 업로드 제외됨)
4. 실행
   ```bash
   npx vercel@65.14.0 login                  # 최초 1회
   npm run db:migrate:prod                   # Supabase 에 스키마 + RLS 적용
   npx vercel@65.14.0 link --yes --project before-ai
   npm run deploy:env                        # 운영 환경 변수 업로드 (값은 출력하지 않음)
   npm run deploy                            # 프로덕션 배포
   npx vercel@65.14.0 domains add before-ai.dev
   ```
5. 도메인 DNS — Vercel 이 안내하는 레코드(apex A `76.76.21.21` 또는 네임서버 이전)를 등록. `.dev` 는 HTTPS 전용이며 Vercel 이 인증서를 자동 발급.

### 보안 메모
- Supabase 는 `public` 스키마를 REST(PostgREST)로 노출한다 → 마이그레이션 `0004` 가 **모든 테이블에 RLS 를 켜고 정책을 두지 않아** anon/authenticated 접근을 차단한다. 앱은 소유자(postgres) 연결이라 영향 없음.
- 새 테이블을 추가하면 반드시 RLS 를 켠다.

### 운영 체크리스트
- [ ] OAuth 콜백 URL 이 `APP_URL` 과 정확히 일치
- [ ] `SESSION_SECRET` 운영 전용 (배포 스크립트가 비어 있으면 생성)
- [ ] Kakao Developers 플랫폼 > Web 에 `https://before-ai.dev` 등록
- [ ] 개인정보 처리방침 페이지
