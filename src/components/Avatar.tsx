/* eslint-disable @next/next/no-img-element -- GitHub 아바타는 외부 URL, 최적화 불필요 */
export function Avatar({ src, login, size = 56 }: { src: string; login: string; size?: number }) {
  if (!src) {
    return (
      <div
        aria-hidden
        className="grid place-items-center rounded-md border border-line bg-surface-2 font-mono text-phosphor"
        style={{ width: size, height: size, fontSize: size * 0.4 }}
      >
        {login.replace(/[^a-z0-9]/gi, "").slice(0, 1).toUpperCase() || "?"}
      </div>
    );
  }
  return (
    <img
      src={src}
      alt=""
      width={size}
      height={size}
      className="rounded-md border border-line"
      style={{ width: size, height: size }}
    />
  );
}
