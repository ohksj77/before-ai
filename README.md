<div align="center">

# B.A. — Before AI

**ChatGPT가 코드를 짜주기 전, 손으로 쌓아 올린 당신의 커밋을 증명합니다.**

GitHub 로그인 한 번으로 2022년 11월 30일 이전의 기여를<br/>
**'100% 수공업 코드' 인증서**로 만들어 주는 웹 서비스

### [before-ai.dev](https://before-ai.dev)

<img src="docs/images/badge-demo.svg" alt="Before AI 배지 예시" />

</div>

<br/>

<p align="center">
  <img src="docs/images/landing.png" alt="before-ai.dev 첫 화면" width="820" />
</p>

## 왜 만들었나

Copilot도 ChatGPT도 없던 시절, 우리는 스택오버플로우 탭 42개를 띄워 놓고 에러 메시지를 한 글자씩 검색했습니다.
`Initial commit`, `asdf`, `진짜최종_v2_final` — 그 시절의 커밋에는 지금과는 다른 종류의 땀이 배어 있습니다.

**B.A.(Before AI)** 는 그 기록을 통계 나열이 아니라 **자랑하고 싶은 인증서**로 다시 꺼내 보여줍니다.
향수와 자부심, 그리고 약간의 흑역사까지.

## 무엇을 볼 수 있나

<table>
<tr>
<td width="50%" valign="top">

### 📜 수공업 인증서
- **시대 칭호** — 가입 연도로 정해지는 세대<br/>`고대 문명 개척자` · `순수 수공업 장인` · `마지막 낭만 세대` · `AI 네이티브`
- **순수 인력 기여** — 기준일 이전 커밋·PR·이슈·리뷰
- **주력 언어** — 커밋 수로 가중한 그 시절의 언어
- **가장 치열했던 날** · 최장 연속 기록 · 대표 저장소
- **태초의 기록** — 가장 오래된 커밋 메시지를 박제
- **칭호** — `폭주 기관차` `오픈소스 시민` `Initial Commit 수집가` …

</td>
<td width="50%" valign="top">

<img src="docs/images/report-mobile.png" alt="리포트 화면 (모바일)" width="300" />

</td>
</tr>
</table>

### ⏳ 시대 탭 — AI 이후의 나는 어떻게 바뀌었을까
| B.A. | 2023 | 2024 | 2025 | 2026 |
|---|---|---|---|---|
| 수공업 시대 | AI 원년 | 공존의 시대 | 에이전트의 시대 | 현재 진행형 |

같은 형식으로 해마다 넘겨 보며 비교할 수 있습니다. *"AI 원년, B.A. 연평균의 2.1배. 혹시 누가 도와줬나요? 🤖"*

### 📣 자랑하고, 겨루고, 붙이기
| | |
|---|---|
| **공유 카드** | 시대별 OG 이미지 — 카카오톡·LinkedIn에 링크를 보내면 인증서가 썸네일로 |
| **README 배지** | 프로필에 붙이는 카드형 배지 (연도별 기여 스파크라인 + 깜빡이는 커서) |
| **자랑 게시판** | 시대와 자랑 문구를 골라 게시, 서로 👏 리스펙 |
| **VS 모드** | 친구와 항목별 수공업 대결 — `/vs/나/친구` |
| **가입 동기 순위** | *"🏅 2021년 가입 동기 342명 중 상위 12%"* |
| **전체 통계** | 인증자들의 첫 커밋 메시지 명예의 전당, 언어·칭호 분포 |

<p align="center">
  <img src="docs/images/og-card.png" alt="공유 카드 (OG 이미지)" width="600" />
</p>

### 내 README에 배지 달기
인증서 화면의 **GitHub README 배지**에서 마크다운을 복사하세요.

```markdown
[![Before AI](https://before-ai.dev/badge/<github-login>?v=2)](https://before-ai.dev/u/<github-login>)
```

## 개인정보를 대하는 방식

개발자들이 안심하고 로그인할 수 있어야 공유도 일어납니다.

- **`read:user` 권한만** 요청합니다. 저장소 접근 권한(`repo`)은 요구하지 않습니다.
- **코드는 읽지도 저장하지도 않습니다.** 기여 수·저장소 이름 같은 메타데이터만 집계합니다.
- GitHub 토큰은 **분석 직후 GitHub에서 폐기**하고, DB에 저장하지 않습니다.
- 비공개 저장소는 GitHub이 익명 집계한 **개수만** 사용하고, 이름은 노출하지 않습니다.
- 공유 링크는 **기본 비공개**이며, 언제든 데이터를 전부 삭제할 수 있습니다.
- 전체 통계는 인증자가 충분히 모일 때만 공개하고, 첫 커밋 메시지는 **3명 이상이 같은 경우만** 보여줍니다.

## 어떻게 만들었나

```
GitHub GraphQL ──(연도 청크 병렬 수집)──▶ 순수 함수 분석기 ──▶ PostgreSQL(JSON 리포트 캐시)
     │                                                              │
     └ Search API (가장 오래된 커밋)                                  ▼
                                               Next.js 서버 컴포넌트 · OG 이미지 · SVG 배지
```

- **수집 단위는 연도, 표시 단위는 시대** — `contributionsCollection`은 1년 단위로만 조회되므로 시대 경계와 달력 연도로 기간을 쪼개고, GraphQL alias로 묶어 병렬로 질의합니다. 가입 5년 차 계정 기준 수집이 약 3초면 끝납니다.
- **불변 데이터 캐싱** — 지나간 시대의 기록은 바뀌지 않으므로, 한 번 분석한 결과는 GitHub API 호출 없이 다시 보여줍니다.
- **문구와 데이터 분리** — 리포트에는 숫자만 저장하고 문구는 렌더링 시점에 만들어, 카피를 고쳐도 재분석이 필요 없습니다.
- **작성자 현지 날짜** — 커밋 시각에 담긴 시간대(`+09:00`)를 그대로 써서, 새벽 커밋이 전날로 밀리지 않습니다.
- **Supabase 보안** — 모든 테이블에 RLS를 켜서 자동 REST API 노출을 막고, 앱은 서버에서만 DB에 접근합니다.

### 기술 스택
| 영역 | 사용 |
|---|---|
| 웹 | Next.js 16 (App Router · Cache Components) · React 19 · TypeScript · Tailwind CSS 4 |
| 데이터 | PostgreSQL (Supabase) · Drizzle ORM · postgres.js |
| 인증 | GitHub OAuth (`read:user`) · iron-session |
| 이미지 | `next/og` (Satori) — 한글은 Google Fonts 서브셋을 런타임에 로드 · 직접 그린 SVG 배지 |
| 공유 | Kakao JS SDK (버전 고정 + SRI) · Web Share API |
| 배포 | Vercel (서울 `icn1`) · Supabase (서울) |
| 테스트 | Vitest — 수집 기간 분할, 집계, 비교, 배지 렌더링 등 43개 |

## 직접 실행해 보기

```bash
npm install
docker compose up -d            # 로컬 PostgreSQL
cp .env.example .env.local      # GitHub OAuth App 등 값 채우기
npm run db:migrate
npm run dev                     # http://localhost:3000
```

OAuth 앱 없이 내 GitHub 데이터로 바로 확인하려면:

```bash
GITHUB_TOKEN=$(gh auth token) npm run dev:analyze -- --public
```

자세한 개발·배포 방법은 [`docs/DEVELOPMENT.md`](docs/DEVELOPMENT.md), 기획 의도와 결정 과정은 [`docs/PLANNING.md`](docs/PLANNING.md)에 정리돼 있습니다.

---

<div align="center">
<sub>ChatGPT 출시일(2022-11-30, UTC)을 기준으로 합니다. 숫자는 GitHub 공개 기여와 익명 집계된 비공개 기여 수의 합입니다.</sub>
</div>
