import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-4 text-center">
      <p className="font-mono text-6xl text-phosphor glow">404</p>
      <h1 className="mt-4 text-xl font-bold">아직 발굴되지 않은 유적입니다</h1>
      <p className="mt-2 text-ink-2">이 사용자는 아직 B.A. 인증서를 만들지 않았어요.</p>
      <Link href="/" className="mt-6 rounded-md bg-phosphor px-5 py-3 font-bold text-bg">
        나의 B.A. 확인하기
      </Link>
    </main>
  );
}
