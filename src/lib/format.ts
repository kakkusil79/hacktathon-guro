// 날짜는 "YYYY-MM-DD" 로 입력받아 UTC 자정으로 저장하므로, 표시도 UTC 기준으로 합니다.

export function fmtDate(d: Date | null | undefined) {
  if (!d) return "-";
  return d.toISOString().slice(0, 10);
}

/** <input type="date"> 기본값용 */
export function dateInput(d: Date | null | undefined) {
  return d ? d.toISOString().slice(0, 10) : "";
}

export function fmtDateTime(d: Date) {
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(d);
}

export function fmtMoney(n: number, currency = "USD") {
  return `${currency} ${n.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function fmtNum(n: number) {
  return n.toLocaleString("en-US");
}

/** 오늘 날짜 (UTC 자정, 저장된 날짜와 비교용) */
export function today() {
  const now = new Date();
  // 한국 기준 날짜
  const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  return new Date(Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate()));
}

export function daysFromToday(d: Date) {
  return Math.round((d.getTime() - today().getTime()) / 86_400_000);
}

/** D-day 표기: D-3, D-day, D+2 */
export function dday(d: Date | null | undefined) {
  if (!d) return "";
  const n = daysFromToday(d);
  if (n === 0) return "D-day";
  return n > 0 ? `D-${n}` : `D+${-n}`;
}

/** FormData 파싱 헬퍼 */
export function str(fd: FormData, key: string) {
  const v = fd.get(key);
  return typeof v === "string" ? v.trim() : "";
}

export function optStr(fd: FormData, key: string) {
  return str(fd, key) || null;
}

export function optDate(fd: FormData, key: string) {
  const v = str(fd, key);
  return v ? new Date(`${v}T00:00:00Z`) : null;
}

export function num(fd: FormData, key: string) {
  const n = Number(str(fd, key).replace(/,/g, ""));
  return Number.isFinite(n) ? n : 0;
}
