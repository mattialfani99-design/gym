import { beforeAll, beforeEach, describe, it, expect, vi } from "vitest";
import { db, put, record } from "../../src/database/db";
const fake = vi.hoisted(() => ({
  getUser: vi.fn(),
  rpc: vi.fn(),
  page: vi.fn(),
}));
vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    auth: { getUser: fake.getUser },
    rpc: fake.rpc,
    from: () => ({
      select: () => ({ eq: () => ({ order: () => ({ range: fake.page }) }) }),
    }),
  }),
}));
let sync: () => Promise<void>;
beforeAll(async () => {
  vi.stubEnv("VITE_SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("VITE_SUPABASE_ANON_KEY", "test-publishable");
  ({ sync } = await import("../../src/sync/cloud"));
});
beforeEach(async () => {
  await db.records.clear();
  await db.queue.clear();
  await db.meta.clear();
  vi.stubGlobal("navigator", { onLine: true });
  fake.getUser.mockResolvedValue({ data: { user: { id: "owner" } } });
  fake.rpc.mockReset().mockResolvedValue({ error: null });
  fake.page.mockReset().mockResolvedValue({ data: [], error: null });
});
describe("Protocollo sync con trasporto controllato (non cloud reale)", () => {
  it("mantiene identità operazione su retry e coda su errore", async () => {
    await put(record("user_profile", { name: "locale" }, "profile"));
    const id = (await db.queue.get("profile"))!.operationId;
    fake.rpc.mockResolvedValue({ error: Error("Rete interrotta") });
    await expect(sync()).rejects.toThrow("Rete");
    expect((await db.queue.get("profile"))!.operationId).toBe(id);
    expect((await db.queue.get("profile"))!.attempts).toBe(1);
    fake.rpc.mockResolvedValue({ error: null });
    await sync();
    expect(await db.queue.count()).toBe(0);
    expect(fake.rpc.mock.calls[0][1].p_operations[0].op_id).toBe(
      fake.rpc.mock.calls[1][1].p_operations[0].op_id,
    );
  });
  it("una modifica locale durante invio resta pendente e prevale sul remoto", async () => {
    const r = record("user_profile", { name: "iniziale" }, "profile");
    await put(r);
    fake.rpc.mockImplementation(async () => {
      await put({ ...r, name: "durante invio" });
      return { error: null };
    });
    fake.page.mockResolvedValue({
      data: [
        {
          record_id: "profile",
          payload: { ...r, name: "remoto", version: 100 },
        },
      ],
      error: null,
    });
    await sync();
    expect(await db.queue.count()).toBe(1);
    expect((await db.records.get("profile"))!.name).toBe("durante invio");
  });
  it("riceve tombstone e snapshot paginato", async () => {
    const r = record("food_catalog", { name: "rimosso" }, "food");
    await db.records.put({ ...r, version: 10 });
    fake.page.mockResolvedValue({
      data: [
        { record_id: "food", payload: { ...r, deleted: true, version: 2 } },
      ],
      error: null,
    });
    await sync();
    expect((await db.records.get("food"))!.deleted).toBe(true);
    expect(fake.page).toHaveBeenCalledWith(0, 999);
  });
  it("rifiuta sincronizzazione senza autenticazione", async () => {
    fake.getUser.mockResolvedValue({ data: { user: null } });
    await expect(sync()).rejects.toThrow("Accedi");
    expect(fake.rpc).not.toHaveBeenCalled();
  });
});
