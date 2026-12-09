import { Suspense } from "react";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-2xl flex-col gap-8 px-6 py-16">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Hackathon Starter</h1>
        <p className="text-zinc-500">
          Next.js · TypeScript · Tailwind CSS · Prisma
        </p>
      </header>

      <Suspense
        fallback={<p className="text-sm text-zinc-400">Loading posts…</p>}
      >
        <PostList />
      </Suspense>

      <footer className="text-sm text-zinc-500">
        API 예제: <code>GET/POST /api/posts</code>
      </footer>
    </main>
  );
}

// DB를 요청마다 조회하는 동적 영역 (Suspense로 스트리밍)
async function PostList() {
  await connection();

  const posts = await prisma.post.findMany({
    include: { author: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold">Posts ({posts.length})</h2>
      {posts.length === 0 ? (
        <p className="rounded-lg border border-dashed border-zinc-300 p-6 text-sm text-zinc-500 dark:border-zinc-700">
          아직 데이터가 없습니다. <code>npm run db:seed</code> 를 실행해 보세요.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {posts.map((post) => (
            <li
              key={post.id}
              className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-medium">{post.title}</h3>
                {!post.published && (
                  <span className="rounded bg-zinc-100 px-2 py-0.5 text-xs text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                    draft
                  </span>
                )}
              </div>
              {post.content && (
                <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                  {post.content}
                </p>
              )}
              <p className="mt-2 text-xs text-zinc-400">
                by {post.author.name ?? post.author.email}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
