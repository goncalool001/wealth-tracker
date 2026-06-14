/** Today as YYYY-MM-DD (local date). */
export function todayIso(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

/** Current month as YYYY-MM (local). */
export function currentMonth(): string {
  return todayIso().slice(0, 7);
}
