# TradeLink · 서울–청주 무역부 통합관리

서울 무역부(바이어 영업·PO 접수·PI 발행)와 청주 무역부(수출 총괄: 생산·출고·서류·입금)가
메일·전화 대신 하나의 화면에서 오더 진행 상황을 공유하는 사내 시스템입니다. 요구사항: [docs/spec.md](docs/spec.md)

Next.js 16 · TypeScript · Tailwind CSS v4 · Prisma 7 · PostgreSQL

## 주요 화면

| 탭 | 내용 |
| --- | --- |
| 대시보드 | 진행중 오더, PI 미발행, 생산 지연, 출고 대기, 입금 연체 요약 · 납기 임박 · 최근 소통 |
| 오더현황 | 전체 오더 목록(상태 필터·검색), 신규 PO 등록 → **오더 상세** |
| 생산현황 | 생산 등록 대기 / 생산중 / 지연 / 생산완료 |
| 출고·선적 | 출고 대기 / 출고 완료 / 수출 서류 미완료 |
| 입금현황 | 통화별 청구·입금·미수·연체 합계, 선수금 미입금, 연체 목록 |

**오더 상세** 한 화면에서 ① PO → ② PI 발행 → ③ 생산 등록 → ④ 출고·선적·서류 → ⑤ 입금까지 처리하고,
오른쪽 **업무 소통** 란에서 서울↔청주가 메시지를 주고받습니다. 진행 단계는 입력한 내용에 따라 자동으로 바뀝니다.

- PI 번호 입력 → `PI 발행` / 생산 등록번호 → `생산중` / 생산 완료일 → `생산완료`
- 출고일 → `출고완료` / 출고 후 청구 금액이 모두 입금 → `종결`

PI 문서(`/orders/[id]/pi`)는 오더 데이터로 자동 작성되며 인쇄·PDF 저장이 가능합니다.
회사명·주소·은행 정보는 [src/lib/company.ts](src/lib/company.ts) 에서 바꿉니다.

## 로그인 / 보안

- 모든 화면은 로그인 필요 (아이디·비밀번호, 비밀번호는 bcrypt 해시 저장, 12시간 세션)
- 계정이 하나도 없으면 `/setup` 에서 최초 관리자 계정 생성 → 관리자가 **계정관리** 메뉴에서 직원 계정 발급
- 검색엔진 수집 차단(`noindex`)

## 로컬 실행

```bash
npm install
npx prisma dev -d -n tradelink   # 로컬 Postgres 실행 → 출력된 postgres:// 주소를 .env 의 DATABASE_URL 에
cp .env.example .env             # DATABASE_URL, AUTH_SECRET 설정
npm run db:migrate               # 테이블 생성
npm run db:seed                  # 샘플 데이터 (계정: admin / seoul1 / seoul2 / cheongju1, 비번: tradelink1234)
npm run dev                      # http://localhost:3000
```

## 배포 (Vercel)

1. Postgres DB 준비 — 현재 Supabase 사용 (Neon 등 다른 Postgres 도 가능)
2. Vercel 환경변수 등록
   - `DATABASE_URL` : Postgres 연결 주소. Supabase 는 **Session pooler** 주소 뒤에
     `?sslmode=require&schema=tradelink` 를 붙입니다. (`schema` 를 지정하면 같은 DB 를 쓰는
     다른 앱과 섞이지 않도록 TradeLink 테이블이 별도 스키마에 만들어집니다)
   - `AUTH_SECRET` : 32자 이상 랜덤 문자열 (`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`)
3. 재배포 — `vercel-build` 스크립트가 마이그레이션(`prisma migrate deploy`)까지 자동 실행
4. 배포 주소의 `/setup` 에서 관리자 계정 생성 (운영 DB에는 `db:seed` 를 실행하지 마세요)

## 스크립트

| 명령 | 설명 |
| --- | --- |
| `npm run dev` / `build` / `start` | 개발 서버 / 빌드 / 실행 |
| `npm run db:migrate` | 스키마 변경 → 마이그레이션 생성·적용 |
| `npm run db:deploy` | 마이그레이션 적용만 (운영) |
| `npm run db:seed` | 샘플 데이터 (로컬 전용) |
| `npm run db:studio` | DB GUI |
| `npm run db:reset` | 로컬 DB 초기화 |

## 구조

```
prisma/schema.prisma       데이터 모델 (User, Buyer, Order, OrderItem, Shipment, Payment, Comment)
src/proxy.ts               로그인 확인 (미로그인 → /login)
src/actions/               서버 액션 (로그인, 오더 처리, 계정)
src/app/(main)/            로그인 후 화면 (대시보드, 오더, 생산, 출고, 입금, 계정관리)
src/app/login, setup       로그인 / 최초 관리자 설정
src/components/            탭, PO 입력 양식, 공통 UI
src/lib/                   DB 클라이언트, 인증, 날짜·금액 포맷, 회사 정보
```
