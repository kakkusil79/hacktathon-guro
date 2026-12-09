# Hackathon Starter

Next.js 16 (App Router) · TypeScript · Tailwind CSS v4 · Prisma 7 (SQLite)

## 시작하기

```bash
npm install            # 의존성 설치 (postinstall 에서 Prisma Client 자동 생성)
cp .env.example .env   # 환경변수 (최초 1회)
npm run db:migrate     # DB 생성 + 마이그레이션 적용
npm run db:seed        # 예제 데이터 넣기
npm run dev            # http://localhost:3000
```

## 스크립트

| 명령 | 설명 |
| --- | --- |
| `npm run dev` | 개발 서버 |
| `npm run build` / `npm start` | 프로덕션 빌드 / 실행 |
| `npm run lint` | ESLint |
| `npm run db:migrate` | 스키마 변경 → 마이그레이션 생성/적용 + Client 생성 |
| `npm run db:push` | 마이그레이션 파일 없이 스키마를 DB에 바로 반영 (빠른 프로토타이핑) |
| `npm run db:generate` | Prisma Client 재생성 |
| `npm run db:seed` | `prisma/seed.ts` 실행 |
| `npm run db:studio` | Prisma Studio (DB GUI) |
| `npm run db:reset` | DB 초기화 후 마이그레이션 재적용 |

## 구조

```
prisma/
  schema.prisma        # 데이터 모델
  seed.ts              # 시드 데이터
  migrations/          # 마이그레이션 기록
prisma.config.ts       # Prisma 설정 (DB URL, seed 명령)
src/
  app/
    page.tsx           # DB 조회 예제 페이지 (Suspense 스트리밍)
    api/posts/route.ts # GET/POST REST API 예제
  lib/prisma.ts        # Prisma Client 싱글톤
  generated/prisma/    # 생성된 Prisma Client (git 제외)
```

## 서버 코드에서 DB 사용

```ts
import { prisma } from "@/lib/prisma";

const users = await prisma.user.findMany();
```

## 참고

- 이 Next.js 버전은 `cacheComponents` 가 켜져 있습니다. 페이지에서 DB를 조회할 때는
  `page.tsx` 예제처럼 `<Suspense>` 로 감싸고 `await connection()` 을 호출하거나,
  캐시할 데이터면 `"use cache"` 를 사용하세요.
- PostgreSQL 등으로 바꾸려면 `schema.prisma` 의 `provider`, `.env` 의 `DATABASE_URL`,
  `src/lib/prisma.ts` 의 어댑터(예: `@prisma/adapter-pg`)를 함께 변경하세요.
