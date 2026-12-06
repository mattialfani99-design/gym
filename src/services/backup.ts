import { all, db } from "../database/db";
import type { RecordData } from "../domain/types";
export function download(
  name: string,
  data: string,
  type = "application/json",
) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
async function digest(s: string) {
  return Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)),
    ),
  )
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
export async function exportBackup() {
  const records = await db.records.toArray();
  const settings = (await db.meta.toArray()).filter((m) =>
    ["onboarded", "theme", "game", "cards", "accent", "maxLevel"].includes(
      m.id,
    ),
  );
  const payload = JSON.stringify({ records, settings });
  return JSON.stringify(
    {
      app: "mattia-gym-4",
      schema: 1,
      exportedAt: new Date().toISOString(),
      checksum: await digest(payload),
      payload,
    },
    null,
    2,
  );
}
export async function validateBackup(text: string) {
  const b = JSON.parse(text);
  if (
    b.app !== "mattia-gym-4" ||
    b.schema !== 1 ||
    typeof b.payload !== "string" ||
    (await digest(b.payload)) !== b.checksum
  )
    throw Error("Backup non compatibile o integrità non valida");
  const data = JSON.parse(b.payload);
  if (
    !Array.isArray(data.records) ||
    !Array.isArray(data.settings) ||
    data.records.length > 200000
  )
    throw Error("Struttura non valida");
  const ids = new Set<string>();
  for (const r of data.records) {
    if (
      !r.id ||
      !r.kind ||
      !r.version ||
      !r.createdAt ||
      !r.updatedAt ||
      ids.has(r.id) ||
      r.kind === "body_photos_local"
    )
      throw Error("Record non valido o duplicato");
    ids.add(r.id);
  }
  return data as {
    records: RecordData[];
    settings: { id: string; value: any }[];
  };
}
export async function restoreBackup(text: string) {
  const data = await validateBackup(text);
  await db.transaction("rw", db.records, db.queue, db.meta, async () => {
    for (const r of data.records) {
      const local = await db.records.get(r.id);
      if (!local || r.version > local.version) {
        await db.records.put(r);
        await db.queue.put({
          id: r.id,
          recordId: r.id,
          record: r,
          attempts: 0,
          operationId: crypto.randomUUID(),
        });
      }
    }
    for (const s of data.settings)
      if (
        ["onboarded", "theme", "game", "cards", "accent", "maxLevel"].includes(
          s.id,
        )
      )
        await db.meta.put(s);
  });
}
export async function csvExport(from: string, to: string, kinds: string[]) {
  const records = (await all()).filter(
    (r) => kinds.includes(r.kind) && r.date >= from && r.date <= to,
  );
  const escape = (s: any) => {
    const value = String(s ?? "");
    return (
      '"' +
      (/^[=+@\-\t\r]/.test(value) ? "'" : "") +
      value.replaceAll('"', '""') +
      '"'
    );
  };
  return (
    "\uFEFF" +
    [
      "tipo,data,nome,dati",
      ...records.map((r) =>
        [r.kind, r.date, r.name ?? r.meal ?? "", JSON.stringify(r)]
          .map(escape)
          .join(","),
      ),
    ].join("\r\n")
  );
}
