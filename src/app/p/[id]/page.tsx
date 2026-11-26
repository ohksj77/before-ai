import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, cache } from "react";
import { DeletePostButton } from "@/components/DeletePostButton";
import { TrackView } from "@/components/TrackView";
import { isAdmin } from "@/lib/auth/admin";
import { PostCard } from "@/components/PostCard";
import { PostShare } from "@/components/PostShare";
import { SiteHeader } from "@/components/SiteHeader";
import { getSession } from "@/lib/auth/session";
import { getEra } from "@/lib/eras";
import { cachedPostMeta } from "@/lib/meta-cache";
import { phraseText } from "@/lib/posts/phrases";
import { getPost } from "@/lib/posts/store";
import { postShareText } from "@/lib/report/copy";
import { findReportByGithubId } from "@/lib/report/store";

const load = cache((id: string) => getPost(id));

export async function generateMetadata(props: PageProps<"/p/[id]">): Promise<Metadata> {
  const { id } = await props.params;
  const post = await cachedPostMeta(id);
  if (!post) return { title: "글을 찾을 수 없어요", robots: { index: false } };
  const { login } = post;
  const title = `@${login}의 ${getEra(post.era).label} 자랑`;
  const description = postShareText(login, post.message);
  return {
    title,
    description,
    openGraph: { title, description, type: "article" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default function PostPage(props: PageProps<"/p/[id]">) {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 pb-20 pt-6 sm:pt-10">
      <SiteHeader />
      <Suspense fallback={<div className="mt-10 h-96 animate-pulse rounded-xl bg-surface" />}>
        <PostDetail params={props.params} />
      </Suspense>
    </main>
  );
}

async function PostDetail({ params }: { params: PageProps<"/p/[id]">["params"] }) {
  const { id } = await params;
  const session = await getSession().catch(() => null);
  const viewerId = session?.githubId;
  const post = viewerId ? await getPost(id, viewerId) : await load(id);
  if (!post) notFound();

  const isAuthor = viewerId === post.githubId;
  // 숨김 글은 작성자·관리자만 볼 수 있다
  if (post.hidden && !isAuthor && !isAdmin(viewerId)) {
    return (
      <div className="mt-10 rounded-xl border border-line bg-surface p-8 text-center">
        <p className="text-4xl" aria-hidden>🙈</p>
        <p className="mt-3 font-bold">숨김 처리된 글이에요</p>
        <p className="mt-1 text-sm text-ink-2">운영 정책에 따라 게시판에서 내려간 글이에요.</p>
        <Link href="/wall" className="mt-5 inline-block text-sm text-ink-2 underline underline-offset-4">
          자랑 게시판으로
        </Link>
      </div>
    );
  }
  const report = await findReportByGithubId(post.githubId);
  const { login } = post.snapshot.user;
  const path = `/p/${encodeURIComponent(post.id)}`;

  return (
    <div className="mt-10 space-y-6">
      <TrackView page="post" props={{ era: post.era, author: isAuthor }} />
      {post.hidden && (
        <p role="status" className="rounded-md border border-danger/50 bg-danger/10 px-4 py-3 text-sm text-danger">
          관리자가 게시판에서 숨긴 글이에요. 작성자와 관리자에게만 보여요.
        </p>
      )}
      <PostCard
        post={post}
        loggedIn={Boolean(viewerId)}
        variant="detail"
        actions={
          isAuthor ? <DeletePostButton postId={post.id} redirectTo="/wall" /> : undefined
        }
      />

      <section aria-label="공유" className="rounded-xl border border-line bg-surface p-5">
        <h2 className="font-bold">{isAuthor ? "내 자랑 퍼뜨리기" : "이 자랑 공유하기"}</h2>
        <div className="mt-3">
          <PostShare
            path={path}
            title={`@${login}의 ${getEra(post.era).label} 자랑`}
            text={postShareText(login, phraseText(post.phrase))}
            imagePath={`${path}/opengraph-image`}
            buttonTitle="자랑 보러 가기"
          />
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <Link href="/wall" className="text-ink-2 hover:text-ink">
          ← 자랑 게시판
        </Link>
        <div className="flex flex-wrap gap-3">
          {(report?.isPublic || isAuthor) && (
            <Link
              href={`/u/${encodeURIComponent(login)}${post.era === "ba" ? "" : `?era=${post.era}`}`}
              className="text-ink-2 underline underline-offset-4 hover:text-ink"
            >
              @{login}의 인증서 전체 보기
            </Link>
          )}
          {isAuthor ? (
            <Link href={`/wall/new?era=${post.era}`} className="text-ink-2 underline underline-offset-4 hover:text-ink">
              수정하기
            </Link>
          ) : (
            <a href="/api/auth/login" className="rounded-md bg-phosphor px-4 py-2 font-bold text-bg">
              나도 자랑하기
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
