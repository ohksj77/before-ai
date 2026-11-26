/**
 * 카카오톡 공유 버튼 모양 — 카카오 공유 버튼 가이드의 노란 배경(#FEE500) + 검정 85% 글자.
 * 로고 대신 말풍선 모양 기호를 쓴다.
 */
export const kakaoButtonClass =
  "flex flex-1 min-w-[8rem] items-center justify-center gap-1.5 rounded-md bg-[#FEE500] px-4 py-3 text-sm font-semibold text-black/85 hover:brightness-95 transition";

export function KakaoButtonLabel() {
  return (
    <>
      <svg aria-hidden viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
        <path d="M12 3C6.48 3 2 6.58 2 11c0 2.86 1.88 5.37 4.7 6.78-.2.73-.74 2.68-.85 3.1-.13.52.19.51.4.37.17-.11 2.62-1.78 3.68-2.5.67.1 1.36.15 2.07.15 5.52 0 10-3.58 10-8S17.52 3 12 3z" />
      </svg>
      카카오톡 공유
    </>
  );
}
