export const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
export function distance(a: string, b: string) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++)
      next[j] = Math.min(
        next[j - 1] + 1,
        row[j] + 1,
        row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    row = next;
  }
  return row[b.length];
}
export function matches(text: string, query: string) {
  const hay = normalize(text),
    q = normalize(query);
  if (!q || hay.includes(q)) return true;
  return q
    .split(/\s+/)
    .every((word) =>
      hay
        .split(/\s+/)
        .some(
          (w) =>
            w.includes(word) || (word.length >= 4 && distance(w, word) <= 1),
        ),
    );
}
