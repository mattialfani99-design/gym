import Dexie, { type Table } from "dexie";
import type { RecordData } from "../domain/types";
import { essentialFoods } from "../config/foods";
export class GymDB extends Dexie {
  records!: Table<RecordData, string>;
  queue!: Table<
    {
      id: string;
      recordId: string;
      record: RecordData;
      attempts: number;
      operationId?: string;
      error?: string;
    },
    string
  >;
  photos!: Table<
    { id: string; date: string; view: string; blob: Blob; weight?: number },
    string
  >;
  meta!: Table<{ id: string; value: any }, string>;
  constructor(name = "mattia-gym-4") {
    super(name);
    this.version(1).stores({
      records: "id,kind,updatedAt,[kind+date]",
      queue: "id,recordId",
      photos: "id,date,view",
      meta: "id",
    });
  }
}
export const db = new GymDB();
export function record(
  kind: string,
  data: Record<string, any>,
  id: string = crypto.randomUUID(),
): RecordData {
  const now = new Date().toISOString();
  return { ...data, id, kind, createdAt: now, updatedAt: now, version: 1 };
}
export async function put(r: RecordData) {
  await db.transaction("rw", db.records, db.queue, async () => {
    const old = await db.records.get(r.id);
    if (old?.kind === "workout_sessions" && old.status !== "active")
      throw Error("La sessione conclusa è immutabile");
    const next = {
      ...r,
      createdAt: old?.createdAt ?? r.createdAt,
      updatedAt: new Date().toISOString(),
      version: (old?.version ?? 0) + 1,
    };
    await db.records.put(next);
    await db.queue.put({
      id: next.id,
      recordId: next.id,
      record: next,
      attempts: 0,
      operationId: crypto.randomUUID(),
    });
  });
}
export async function remove(r: RecordData) {
  await put({ ...r, deleted: true });
}
export async function all(kind?: string) {
  const a = kind
    ? await db.records.where("kind").equals(kind).toArray()
    : await db.records.toArray();
  return a.filter((r) => !r.deleted);
}
export async function setting(key: string, fallback: any) {
  return (await db.meta.get(key))?.value ?? fallback;
}
export async function setSetting(key: string, value: any) {
  await db.meta.put({ id: key, value });
}
export async function seed() {
  if (!(await db.meta.get("schema"))) {
    await db.meta.put({ id: "schema", value: 1 });
    await db.meta.put({ id: "device", value: crypto.randomUUID() });
  }
  if (!(await db.meta.get("essentialFoodsV1"))) {
    await db.transaction("rw", db.records, db.queue, db.meta, async () => {
      for (const f of essentialFoods)
        if (!(await db.records.get(f.id)))
          await put(
            record(
              "food_catalog",
              {
                ...f,
                source: "USDA · " + f.sourceCode,
                sourceUpdatedAt:
                  f.id === "usda-09040" ? "2019-04-01" : "2015 · SR28",
                verifiedAt: "2026-12-06",
                unit: "g",
                portions: {},
                estimated: false,
              },
              f.id,
            ),
          );
      await db.meta.put({ id: "essentialFoodsV1", value: true });
    });
  }
}
