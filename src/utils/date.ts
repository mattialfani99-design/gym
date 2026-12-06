export function dayKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
export function parseDay(day: string) {
  return new Date(day + "T12:00:00");
}
export function addDays(day: string, n: number) {
  const d = parseDay(day);
  d.setDate(d.getDate() + n);
  return dayKey(d);
}
export function weekKey(day = dayKey()) {
  const d = parseDay(day);
  return addDays(day, -((d.getDay() + 6) % 7));
}
export function dayDiff(a: string, b: string) {
  return Math.round((Date.UTC(...parts(b)) - Date.UTC(...parts(a))) / 86400000);
}
function parts(s: string): [number, number, number] {
  const [y, m, d] = s.split("-").map(Number);
  return [y, m - 1, d];
}
export const fmt = (n: number | undefined | null, d = 0) =>
  n == null ? "—" : n.toLocaleString("it-IT", { maximumFractionDigits: d });
export function duration(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
