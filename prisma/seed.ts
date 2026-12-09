// 로컬 확인용 샘플 데이터 — 운영 DB에는 실행하지 마세요.
// (운영은 /setup 에서 관리자 생성 후, 관리자 메뉴 "샘플 데이터"에서 만들 수 있습니다)
import "dotenv/config";
import bcrypt from "bcryptjs";
import { prisma } from "../src/lib/prisma";
import { createSampleData } from "../src/lib/sample-data";

async function main() {
  if ((await prisma.user.count()) === 0) {
    const hash = await bcrypt.hash("tradelink1234", 10);
    await prisma.user.createMany({
      data: [
        { loginId: "admin", name: "관리자", dept: "CHEONGJU", role: "ADMIN", passwordHash: hash },
        { loginId: "seoul1", name: "김서울", dept: "SEOUL", passwordHash: hash },
        { loginId: "seoul2", name: "이영업", dept: "SEOUL", passwordHash: hash },
        { loginId: "cheongju1", name: "박청주", dept: "CHEONGJU", passwordHash: hash },
      ],
    });
    console.log("계정 생성 — admin / seoul1 / seoul2 / cheongju1, 비밀번호: tradelink1234");
  }

  const users = await prisma.user.findMany({ where: { active: true, role: "MEMBER" } });
  const n = await createSampleData(prisma, {
    seoul: users.filter((u) => u.dept === "SEOUL").map((u) => u.id),
    cheongju: users.filter((u) => u.dept === "CHEONGJU").map((u) => u.id),
  });
  console.log(n ? `샘플 오더 ${n}건 생성` : "샘플 오더가 이미 있어 건너뜁니다.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
