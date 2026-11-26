import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PostCard } from "@/components/PostCard";
import { SiteHeader } from "@/components/SiteHeader";
import { TrackView } from "@/components/TrackView";
import { getSession } from "@/lib/auth/session";
import { ERAS, isEraKey, type EraKey } from "@/lib/eras";
import { listPosts, type FeedSort } from "@/lib/posts/store";

export const metadata: Metadata = {
  title: "자랑 게시판",
  description: "AI 이전, 손으로 쌓아 올린 기여를 자랑하는 곳",
};

type SP = PageProps<"/wall">["searchParams"];

export default function WallPage(props: PageProps<"/wall">) {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-20 pt-6 sm:pt-10">
      <TrackView page="wall" />
      <SiteHeader>
        <Suspense fallback={null}>
          <WriteButton />
        </Suspense>
      </SiteHeader>

      <section className="mt-10">
        <p className="font-mono text-sm text-amber">{"// hall of handcrafted code"}</p>
        <h1 className="mt-2 text-3xl font-black sm:text-4xl">자랑 게시판</h1>
        <p className="mt-2 text-ink-2">AI가 오기 전, 손가락으로 쌓아 올린 기록을 자랑해 주세요. 리스펙은 아낌없이.</p>
      </section>

      <Suspense fallback={<FeedSkeleton />}>
        <Feed searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}

async function WriteButton() {
  const session = await getSession().catch(() => null);
  const href = session?.githubId ? "/wall/new" : "/api/auth/login";
  // 로그인 라우트는 next/link 로 걸면 prefetch 가 OAuth state 를 덮어쓴다 → 일반 <a>
  return (
    <a href={href} className="rounded-md bg-phosphor px-4 py-2 text-sm font-bold text-bg hover:brightness-110">
      내 기록 자랑하기
    </a>
  );
}

function parse(sp: Awaited<SP>) {
  const sort: FeedSort = sp.sort === "popular" ? "popular" : "latest";
  const era: EraKey | undefined = isEraKey(sp.era) ? sp.era : undefined;
  const pageNum = Number(typeof sp.page === "string" ? sp.page : 1);
  const page = Number.isInteger(pageNum) && pageNum > 0 && pageNum <= 1000 ? pageNum : 1;
  return { sort, era, page };
}

function href(q: { sort: FeedSort; era?: EraKey; page?: number }) {
  const p = new URLSearchParams();
  if (q.sort !== "latest") p.set("sort", q.sort);
  if (q.era) p.set("era", q.era);
  if (q.page && q.page > 1) p.set("page", String(q.page));
  const s = p.toString();
  return s ? `/wall?${s}` : "/wall";
}

async function Feed({ searchParams }: { searchParams: SP }) {
  const { sort, era, page } = parse(await searchParams);
  const session = await getSession().catch(() => null);
  const { posts, hasMore } = await listPosts({ sort, era, page, viewerId: session?.githubId });

  const chip = (active: boolean) =>
    `rounded-full border px-3 py-1.5 text-sm transition-colors ${
      active ? "border-phosphor bg-phosphor text-bg font-semibold" : "border-line text-ink-2 hover:border-phosphor"
    }`;

  return (
    <>
      <nav aria-label="정렬과 필터" className="mt-8 flex flex-wrap items-center gap-2">
        <Link href={href({ sort: "latest", era })} className={chip(sort === "latest")} aria-current={sort === "latest" ? "page" : undefined}>
          최신순
        </Link>
        <Link href={href({ sort: "popular", era })} className={chip(sort === "popular")} aria-current={sort === "popular" ? "page" : undefined}>
          리스펙순
        </Link>
        <span className="mx-1 h-5 w-px bg-line" aria-hidden />
        <Link href={href({ sort })} className={chip(!era)}>
          전체
        </Link>
        {ERAS.map((e) => (
          <Link key={e.key} href={href({ sort, era: e.key })} className={chip(era === e.key)}>
            {e.label}
          </Link>
        ))}
      </nav>

      {posts.length === 0 ? (
        <div className="mt-10 rounded-xl border border-dashed border-line p-10 text-center">
          <p className="text-4xl" aria-hidden>🏛️</p>
          <p className="mt-3 font-bold">아직 발굴된 유적이 없어요</p>
          <p className="mt-1 text-sm text-ink-2">첫 번째로 자랑해 주세요.</p>
          <a href={session?.githubId ? "/wall/new" : "/api/auth/login"} className="mt-5 inline-block rounded-md bg-phosphor px-4 py-2 font-bold text-bg">
            내 기록 자랑하기
          </a>
        </div>
      ) : (
        <ul className="mt-6 grid gap-4 md:grid-cols-2">
          {posts.map((p) => (
            <li key={p.id}>
              <PostCard post={p} loggedIn={Boolean(session?.githubId)} />
            </li>
          ))}
        </ul>
      )}

      {(page > 1 || hasMore) && (
        <nav aria-label="페이지" className="mt-8 flex justify-center gap-3 text-sm">
          {page > 1 && (
            <Link href={href({ sort, era, page: page - 1 })} className="rounded-md border border-line px-4 py-2 hover:border-phosphor">
              ← 이전
            </Link>
          )}
          {hasMore && (
            <Link href={href({ sort, era, page: page + 1 })} className="rounded-md border border-line px-4 py-2 hover:border-phosphor">
              다음 →
            </Link>
          )}
        </nav>
      )}
    </>
  );
}

function FeedSkeleton() {
  return (
    <div aria-busy className="mt-8 grid gap-4 md:grid-cols-2">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="h-64 animate-pulse rounded-xl bg-surface" />
      ))}
    </div>
  );
}
