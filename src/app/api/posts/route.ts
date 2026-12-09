import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const posts = await prisma.post.findMany({
    include: { author: { select: { id: true, name: true, email: true } } },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(posts);
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    title?: string;
    content?: string;
    authorEmail?: string;
  } | null;

  if (!body?.title || !body.authorEmail) {
    return NextResponse.json(
      { error: "title and authorEmail are required" },
      { status: 400 },
    );
  }

  const post = await prisma.post.create({
    data: {
      title: body.title,
      content: body.content,
      author: {
        connectOrCreate: {
          where: { email: body.authorEmail },
          create: { email: body.authorEmail },
        },
      },
    },
  });
  return NextResponse.json(post, { status: 201 });
}
