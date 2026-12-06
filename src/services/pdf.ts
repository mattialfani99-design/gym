import type { Exercise, PlanExercise } from "../domain/types";
import { normalize } from "../utils/search";
export function parsePlanText(text: string, catalog: Exercise[]) {
  return text
    .split("\n")
    .map((line) => {
      const normalized = normalize(line);
      const exercise = catalog
        .slice()
        .sort((a, b) => b.name.length - a.name.length)
        .find(
          (e) =>
            normalized.includes(normalize(e.name)) ||
            normalized.split(/\W+/).includes(e.id),
        );
      if (!exercise) return null;
      const counts = line.match(
          /(\d{1,2})\s*[x×]\s*(\d{1,3})(?:\s*[-–]\s*\d+)?/i,
        ),
        rest = line.match(
          /(?:rec(?:upero)?\.?\s*[:=]?\s*)(\d+)\s*(s|sec|secondi|min|')?/i,
        );
      return {
        exerciseId: exercise.id,
        sets: counts ? Number(counts[1]) : 3,
        reps: counts ? Number(counts[2]) : 10,
        rest: rest
          ? Number(rest[1]) *
            (rest[2]?.startsWith("min") || rest[2] === "'" ? 60 : 1)
          : 90,
        variant: "",
        notes: counts
          ? line.trim()
          : "DA VERIFICARE: serie e ripetizioni non riconosciute. " +
            line.trim(),
      } as PlanExercise;
    })
    .filter((e): e is PlanExercise => e !== null);
}
export async function extractPdf(file: File) {
  if (file.size > 20 * 1024 * 1024)
    throw Error("PDF troppo grande (massimo 20 MB)");
  const pdfjs = await import("pdfjs-dist");
  const worker = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url"))
    .default;
  pdfjs.GlobalWorkerOptions.workerSrc = worker;
  const doc = await pdfjs.getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
    isEvalSupported: false,
  }).promise;
  try {
    if (doc.numPages > 60) throw Error("Massimo 60 pagine");
    const lines: string[] = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      let current = "",
        y: number | undefined;
      for (const item of content.items) {
        if (!("str" in item)) continue;
        const nextY = Math.round(item.transform[5]);
        if (y != null && Math.abs(nextY - y) > 4) {
          lines.push(current);
          current = "";
        }
        current += item.str + " ";
        y = nextY;
        if (item.hasEOL) {
          lines.push(current);
          current = "";
          y = undefined;
        }
      }
      if (current) lines.push(current);
    }
    if (!lines.join("").trim())
      throw Error(
        "PDF privo di testo: scansione o immagine, OCR non disponibile",
      );
    return lines.join("\n");
  } finally {
    await doc.destroy();
  }
}
