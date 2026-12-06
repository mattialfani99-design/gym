import { createClient } from "@supabase/supabase-js";
import { db } from "../database/db";
const env = import.meta.env;
export const cloud =
  env.VITE_SUPABASE_URL && env.VITE_SUPABASE_ANON_KEY
    ? createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY)
    : null;
let running = false;
export async function sync() {
  if (!cloud) throw Error("Cloud non configurato");
  if (running) return;
  if (!navigator.onLine) throw Error("Connessione assente");
  running = true;
  try {
    const {
      data: { user },
    } = await cloud.auth.getUser();
    if (!user) throw Error("Accedi al tuo account privato");
    const queue = await db.queue.toArray();
    for (const op of queue) {
      if (!op.operationId) {
        op.operationId = crypto.randomUUID();
        await db.queue.update(op.id, { operationId: op.operationId });
      }
    }
    if (queue.length) {
      try {
        const { error } = await cloud.rpc("apply_gym_batch", {
          p_operations: queue.map((op) => ({
            record_id: op.recordId,
            payload: op.record,
            op_id: op.operationId,
          })),
        });
        if (error) throw error;
        await db.transaction("rw", db.queue, async () => {
          for (const op of queue) {
            const current = await db.queue.get(op.id);
            if (current?.record.version === op.record.version)
              await db.queue.delete(op.id);
          }
        });
      } catch (e) {
        for (const op of queue)
          await db.queue.update(op.id, {
            attempts: op.attempts + 1,
            error: String(e),
          });
        throw e;
      }
    }
    // Full private snapshot avoids cursor races and clock-skew loss. Pending local edits always win.
    const data: { record_id: string; payload: any }[] = [];
    for (let offset = 0; ; offset += 1000) {
      const { data: page, error } = await cloud
        .from("gym_records")
        .select("record_id,payload")
        .eq("owner_id", user.id)
        .order("record_id")
        .range(offset, offset + 999);
      if (error) throw error;
      data.push(...(page ?? []));
      if (!page || page.length < 1000) break;
    }
    await db.transaction("rw", db.records, db.queue, async () => {
      for (const r of data ?? []) {
        if (await db.queue.where("recordId").equals(r.record_id).count())
          continue;
        const local = await db.records.get(r.record_id);
        if (
          !local ||
          r.payload.version > local.version ||
          (r.payload.deleted && !local.deleted)
        )
          await db.records.put(r.payload);
      }
    });
    await db.meta.put({ id: "lastSync", value: new Date().toISOString() });
    await db.meta.put({ id: "syncError", value: null });
    await db.meta.put({
      id: "cloudBytes",
      value: new Blob([JSON.stringify(data)]).size,
    });
  } catch (e) {
    await db.meta.put({ id: "syncError", value: String(e) });
    throw e;
  } finally {
    running = false;
  }
}
export function startSync() {
  const run = () => {
    if (cloud && navigator.onLine && document.visibilityState === "visible")
      void sync().catch(() => {});
  };
  window.addEventListener("online", run);
  document.addEventListener("visibilitychange", run);
  const interval = setInterval(run, 30000);
  run();
  return () => {
    window.removeEventListener("online", run);
    document.removeEventListener("visibilitychange", run);
    clearInterval(interval);
  };
}
