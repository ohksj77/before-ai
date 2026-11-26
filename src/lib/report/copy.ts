/**
 * 모든 사용자 노출 문구. 렌더링 시점에 계산되므로 여기만 고치면 전체 반영된다.
 * 원칙: 시대 비교·감소 지표는 항상 유머 톤. 평가처럼 읽히면 공유하지 않는다.
 */
import { getEra, type EraKey } from "../eras";
import type { ArchetypeKey, EraBadgeKey, EraStats, Report } from "./types";

export const ERA_BADGES: Record<EraBadgeKey, { title: string; description: string; emoji: string }> = {
  ancient: {
    emoji: "🏛️",
    title: "고대 문명 개척자",
    description: "jQuery와 SVN의 폐허 위에 GitHub를 세운 1세대",
  },
  artisan: {
    emoji: "🔨",
    title: "순수 수공업 장인",
    description: "스택오버플로우 탭 42개로 프로덕션을 지켜낸 세대",
  },
  romantic: {
    emoji: "🌅",
    title: "마지막 낭만 세대",
    description: "AI가 오기 직전, 마지막으로 손으로 코드를 짠 세대",
  },
  native: {
    emoji: "🤖",
    title: "AI 네이티브",
    description: "당신은 AI와 함께 태어난 신인류입니다",
  },
};

export const ARCHETYPES: Record<ArchetypeKey, { emoji: string; title: string; description: string }> = {
  "dark-matter": {
    emoji: "🕶️",
    title: "비밀 결사대 (Dark Matter Developer)",
    description: "보이지 않는 곳에서 세상을 굴린 개발자. 기록은 없어도 서버는 기억합니다.",
  },
  berserker: {
    emoji: "🚂",
    title: "폭주 기관차",
    description: "하루에 수십 번 커밋하던 그날, 무슨 일이 있었는지는 묻지 않겠습니다.",
  },
  "oss-citizen": {
    emoji: "🌍",
    title: "오픈소스 시민",
    description: "남의 저장소에 PR을 보내며 세상을 조금씩 고친 사람",
  },
  "streak-master": {
    emoji: "📅",
    title: "꾸준함의 화신",
    description: "잔디를 하루도 거르지 않은 정원사",
  },
  "initial-collector": {
    emoji: "🏗️",
    title: "Initial Commit 수집가",
    description: "시작한 프로젝트는 많고, 끝낸 프로젝트는… 다음에 이야기하죠.",
  },
  "one-well": {
    emoji: "⛏️",
    title: "한 우물 장인",
    description: "하나의 프로젝트에 청춘을 바친 사람",
  },
  steady: {
    emoji: "🧱",
    title: "묵묵한 벽돌공",
    description: "화려하진 않아도 한 줄 한 줄 손으로 쌓아 올린 사람",
  },
};

export const SCAN_MESSAGES = [
  "2022년 11월 30일로 타임머신 가동 중...",
  "StackOverflow 탭 42개 복원 중...",
  "순수 인력(100% Organic) 커밋 검증 중...",
  "jQuery 유적 발굴 중...",
  "`진짜최종_v2_final` 커밋 찾는 중...",
  "새벽 3시의 커밋 로그 해독 중...",
  "Copilot 없던 시절의 Tab 키 상태 점검 중...",
];

/** 시대 탭 대표 숫자 라벨 */
export function heroLabel(era: EraKey): string {
  return era === "ba" ? "순수 인력 기여" : `${getEra(era).title}의 기여`;
}

export function eraHeadline(era: EraKey, stats: EraStats | null | undefined, report: Report): string {
  if (stats === undefined) return "이 시대는 아직 분석 전이에요. 다시 분석하면 볼 수 있어요.";
  if (!stats) {
    return era === "ba"
      ? "당신은 AI와 함께 태어난 신인류(AI Native)입니다."
      : "이 시대에는 아직 기록이 없어요.";
  }
  const n = stats.totals.all.toLocaleString("ko-KR");
  switch (era) {
    case "ba": {
      const since = new Date(stats.from).getUTCFullYear();
      return `${since}년부터 2022년 11월까지, AI 없이 ${n}번의 기여를 쌓았습니다.`;
    }
    case "2023": {
      const ba = report.eras.ba;
      if (!ba) return `AI 원년, ${n}번의 기여로 출발했습니다.`;
      return `AI 원년, ${n}번의 기여. ${compareCopy(ba, stats)}`;
    }
    case "2024":
      return `공존의 시대, ${n}번의 기여. Tab 키는 무사하신가요?`;
    case "2025":
      return `에이전트의 시대, ${n}번의 기여. 이 중 몇 개는 에이전트가 올렸을까요? 🤖`;
    case "2026":
      return `${formatDate(report.generatedAt)}까지 ${n}번의 기여. 올해의 역사는 아직 쓰이는 중입니다.`;
  }
}

/** B.A. 연평균 대비 2023 — 증감 모두 유머로 처리 */
function compareCopy(ba: EraStats, current: EraStats): string {
  const years = Math.max(
    (Date.parse(ba.to) - Date.parse(ba.from)) / (365.25 * 86_400_000),
    1,
  );
  const baPerYear = ba.totals.all / years;
  if (baPerYear < 1) return "새 시대가 열렸습니다.";
  const ratio = current.totals.all / baPerYear;
  if (ratio >= 1.5) return `B.A. 연평균의 ${ratio.toFixed(1)}배. 혹시 누가 도와줬나요? 🤖`;
  if (ratio <= 0.5) return "커밋이 줄었다면… 비밀 결사대로 전직하셨군요. 🕶️";
  return "AI가 와도 내 페이스는 내가 지킨다.";
}

export function shareText(report: Report, era: EraKey): string {
  const stats = report.eras[era];
  if (era === "ba") {
    if (!stats) return "나는 AI와 함께 태어난 AI Native 개발자 🤖 #BeforeAI";
    const badge = ERA_BADGES[report.eraBadge];
    return `ChatGPT 이전, 순수 인력으로 ${stats.totals.all.toLocaleString("ko-KR")}번 기여했습니다. ${badge.emoji} ${badge.title} #BeforeAI`;
  }
  const title = getEra(era).title;
  const n = stats?.totals.all.toLocaleString("ko-KR") ?? "0";
  return `나의 ${era} — ${title}: ${n}번의 기여${era === "2026" ? " (진행 중)" : ""} #BeforeAI`;
}

/**
 * 날짜 문자열의 '그 자리' 날짜를 그대로 쓴다.
 * 커밋 author date 는 작성자 시간대 오프셋(+09:00 등)을 담고 있어서,
 * UTC 로 변환하면 새벽 커밋이 전날로 밀린다.
 */
export function formatDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (m) return `${m[1]}년 ${Number(m[2])}월 ${Number(m[3])}일`;
  const d = new Date(iso);
  return `${d.getUTCFullYear()}년 ${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일`;
}

export function formatNumber(n: number): string {
  return n.toLocaleString("ko-KR");
}

export function relativeTime(date: Date | string, now: Date = new Date()): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const sec = Math.max(0, Math.floor((now.getTime() - d.getTime()) / 1000));
  if (sec < 60) return "방금";
  if (sec < 3600) return `${Math.floor(sec / 60)}분 전`;
  if (sec < 86_400) return `${Math.floor(sec / 3600)}시간 전`;
  if (sec < 86_400 * 7) return `${Math.floor(sec / 86_400)}일 전`;
  return formatDate(d.toISOString());
}

export function postShareText(login: string, message: string | undefined): string {
  const text = message ?? "";
  const quote = text.length > 80 ? `${text.slice(0, 79)}…` : text;
  return `"${quote}" — @${login}의 B.A. 수공업 인증서 #BeforeAI`;
}

/**
 * 가입 동기 순위 문구. 상위 절반만 '상위 X%'로, 나머지는 함께한다는 톤으로 — 평가처럼 읽히지 않게.
 * 동기 수가 기준 미만이면 null.
 */
export function cohortCopy(
  rank: { year: number; size: number; above: number },
  minSize: number,
): { emoji: string; text: string } | null {
  if (rank.size < Math.max(minSize, 1)) return null;
  const top = Math.max(1, Math.ceil(((rank.above + 1) / rank.size) * 100));
  const cohort = `${rank.year}년 가입 동기 ${rank.size.toLocaleString("ko-KR")}명`;
  if (rank.above === 0) return { emoji: "👑", text: `${cohort} 중 1위` };
  if (top <= 50) return { emoji: "🏅", text: `${cohort} 중 상위 ${top}%` };
  return { emoji: "🤝", text: `${cohort}과 함께 쌓아 올린 기록` };
}
