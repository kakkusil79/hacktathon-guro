// 세션 토큰 서명/검증 — proxy(미들웨어)와 서버 코드 양쪽에서 사용 (DB 접근 없음)
import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "tl_session";
export const SESSION_MAX_AGE = 60 * 60 * 12; // 12시간

export type SessionPayload = { uid: number };

function secretKey() {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error("AUTH_SECRET 환경변수가 없거나 너무 짧습니다.");
  }
  return new TextEncoder().encode(secret);
}

export async function signSession(payload: SessionPayload) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(secretKey());
}

export async function verifySession(token: string | undefined) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey());
    return typeof payload.uid === "number" ? { uid: payload.uid } : null;
  } catch {
    return null;
  }
}
