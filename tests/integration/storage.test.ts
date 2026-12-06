import { beforeEach, describe, it, expect } from "vitest";
import {
  all,
  db,
  put,
  record,
  remove,
  setSetting,
} from "../../src/database/db";
import {
  startWorkout,
  finishWorkout,
  reward,
  buy,
  rollover,
  calendar,
  applyInactivity,
} from "../../src/services/workout";
import {
  exportBackup,
  validateBackup,
  restoreBackup,
} from "../../src/services/backup";
import { saveRecipe } from "../../src/services/food";
import { exercises } from "../../src/config/catalog";
import { dayKey, weekKey } from "../../src/utils/date";
import { defaultGame } from "../../src/config/game";
beforeEach(async () => {
  await db.records.clear();
  await db.queue.clear();
  await db.meta.clear();
  await db.photos.clear();
});
const plan = [
  { exerciseId: "bench", sets: 1, reps: 10, rest: 90, notes: "", variant: "" },
];
describe("Persistenza e atomicità", () => {
  it("salva il record e la coda, mantiene tombstone", async () => {
    const r = record("food_catalog", { name: "Prova" });
    await put(r);
    await put({ ...r, name: "Aggiornato" });
    expect(await db.queue.count()).toBe(1);
    expect((await db.records.get(r.id))?.version).toBe(2);
    await remove((await db.records.get(r.id))!);
    expect(await all("food_catalog")).toHaveLength(0);
    expect((await db.queue.get(r.id))?.record.deleted).toBe(true);
  });
  it("sessione recuperabile, conclusa immutabile e accredito unico", async () => {
    let s = await startWorkout("A", 0, plan);
    s = {
      ...s,
      sets: s.sets.map((x) => ({ ...x, weight: 50, reps: 10, done: true })),
      timer: {
        deadline: Date.now() + 60000,
        planned: 90,
        remaining: 60,
        startedAt: Date.now(),
      },
    };
    await put(s);
    const restored = (await db.records.get(s.id))!;
    expect(restored.timer.deadline).toBeGreaterThan(Date.now());
    expect((await startWorkout("B", 1, plan)).id).toBe(s.id);
    await finishWorkout(s, exercises);
    expect(await all("xp_transactions")).toHaveLength(2);
    expect((await all("zeni_transactions"))[0].amount).toBe(35);
    await expect(finishWorkout(s, exercises)).rejects.toThrow();
    await expect(put({ ...s, notes: "Tentativo modifica" })).rejects.toThrow(
      "immutabile",
    );
    expect(await all("xp_transactions")).toHaveLength(2);
  });
  it("allenamento libero incluso nello storico senza premi extra", async () => {
    const s = await startWorkout("Libero", -1, plan, true);
    await finishWorkout(
      {
        ...s,
        sets: s.sets.map((x) => ({ ...x, weight: 20, reps: 8, done: true })),
      },
      exercises,
    );
    expect(await all("workout_sessions")).toHaveLength(1);
    expect(await all("zeni_transactions")).toHaveLength(0);
  });
  it("premi deduplicati e cap giornaliero", async () => {
    await db.transaction("rw", db.records, db.queue, db.meta, async () => {
      await reward("a", 200, "A", true);
      await reward("a", 200, "A", true);
      await reward("b", 200, "B", true);
    });
    expect(
      (await all("xp_transactions")).reduce((n, t) => n + t.amount, 0),
    ).toBe(250);
    expect(
      (await all("zeni_transactions")).reduce((n, t) => n + t.amount, 0),
    ).toBe(50);
  });
  it("acquisti atomici non duplicati e saldo non negativo", async () => {
    await put(record("zeni_transactions", { amount: 200 }, "seed"));
    await buy("outfit-1");
    await expect(buy("outfit-1")).rejects.toThrow("già posseduto");
    await expect(buy("outfit-2")).rejects.toThrow("insufficienti");
    expect(
      (await all("zeni_transactions")).reduce((n, t) => n + t.amount, 0),
    ).toBe(100);
    expect(await all("avatar_inventory")).toHaveLength(1);
  });
});
describe("Ricette e backup", () => {
  it("missione mensile automatica con target fisso e premio unico", async () => {
    await setSetting("game", {
      ...defaultGame,
      dailyCap: 5000,
      weeklyCap: 10000,
      monthlyTargetBase: 1,
    });
    const s = await startWorkout("A", 0, plan);
    const result = await finishWorkout(
      { ...s, sets: s.sets.map((x) => ({ ...x, reps: 10, done: true })) },
      exercises,
    );
    expect(result.xp).toBe(595);
    const mission = (await all("missions"))[0];
    expect(mission.target).toBe(1);
    const next = await startWorkout("B", 1, plan);
    await finishWorkout(
      { ...next, sets: next.sets.map((x) => ({ ...x, reps: 10, done: true })) },
      exercises,
    );
    expect(
      (await all("xp_transactions")).filter(
        (t) => t.id === "reward:" + mission.id,
      ),
    ).toHaveLength(1);
    expect((await all("mission_progress"))[0].count).toBe(2);
  });
  it("ricalcola i pasti che usano una ricetta", async () => {
    const food = record("food_catalog", {
      name: "Ingrediente",
      nutrients: {
        kcal: 200,
        protein: 10,
        carbs: 20,
        fat: 2,
        fiber: null,
        sugar: 0,
      },
      portions: {},
      state: "Crudo",
      unit: "g",
      source: "Manuale",
      estimated: false,
    });
    await put(food);
    const r = await saveRecipe(
      "Ricetta",
      [{ foodId: food.id, grams: 100 }],
      200,
    );
    await put(
      record("food_entries", {
        date: dayKey(),
        meal: "Pranzo",
        foodId: "recipe-food:" + r.id,
        grams: 50,
        nutrients: r.nutrients,
      }),
    );
    await saveRecipe("Ricetta", [{ foodId: food.id, grams: 200 }], 200, r.id);
    expect((await all("food_entries"))[0].nutrients.kcal).toBe(200);
    expect((await all("food_entries"))[0].grams).toBe(50);
  });
  it("backup con checksum esclude foto, rollback su file corrotto", async () => {
    await put(record("user_profile", { name: "Test" }));
    await db.photos.put({
      id: "photo",
      date: dayKey(),
      view: "Frontale",
      blob: new Blob(["private"]),
    });
    const backup = await exportBackup();
    const data = await validateBackup(backup);
    expect(data.records).toHaveLength(1);
    expect(backup).not.toContain("private");
    const b = JSON.parse(backup);
    b.payload = b.payload.replace("Test", "Oops");
    await expect(restoreBackup(JSON.stringify(b))).rejects.toThrow();
    await db.records.clear();
    await restoreBackup(backup);
    expect((await all("user_profile"))[0].name).toBe("Test");
    expect(await db.photos.count()).toBe(1);
  });
});
describe("Settimane e inattività", () => {
  const days = [0, 1, 3, 4].map((weekday, i) => ({
    name: "Giorno " + i,
    weekday,
    exercises: plan,
  }));
  it("rollover idempotente e nessun XP assenze", async () => {
    await put(
      record("program_versions", {
        days,
        effective: "2026-01-01",
        archived: false,
      }),
    );
    await setSetting("lastRollover", "2026-11-30");
    await rollover("2026-12-07");
    await rollover("2026-12-07");
    expect(await all("workout_absences")).toHaveLength(4);
    expect(await all("xp_transactions")).toHaveLength(0);
    expect(
      (await calendar("2026-12-07")).every((d) => d.status === "Programmato"),
    ).toBe(true);
  });
  it("recupero appartiene solo alla settimana corrente", async () => {
    await put(
      record("program_versions", {
        days,
        effective: "2026-01-01",
        archived: false,
      }),
    );
    await put(
      record("workout_absences", {
        date: dayKey(),
        week: weekKey(),
        dayIndex: 0,
        reason: "Lavoro",
      }),
    );
    const s = await startWorkout("A", 0, plan);
    await finishWorkout(
      { ...s, sets: s.sets.map((x) => ({ ...x, reps: 10, done: true })) },
      exercises,
    );
    expect((await calendar())[0].status).toBe("Recuperato");
    expect((await calendar("2027-01-04"))[0].status).toBe("Programmato");
  });
  it("penalità deterministiche, riposo e malattia esclusi", async () => {
    await put(
      record("program_versions", {
        days,
        effective: "2026-01-01",
        archived: false,
      }),
    );
    await put(
      record("workout_sessions", {
        status: "completed",
        date: "2026-11-01",
        sets: [{ done: true }],
      }),
    );
    await put(record("xp_transactions", { amount: 1000, date: "2026-11-01" }));
    await put(
      record("suspensions", {
        from: "2026-11-16",
        to: "2026-11-17",
        reason: "Malattia",
      }),
    );
    await setSetting("game", { ...defaultGame, decayEnabled: true });
    await applyInactivity("2026-12-04");
    const tx = await all("xp_transactions");
    expect(tx.filter((t) => t.amount < 0).map((t) => t.date)).toEqual([
      "2026-12-03",
      "2026-12-04",
    ]);
    await applyInactivity("2026-12-04");
    expect(await all("xp_transactions")).toHaveLength(tx.length);
  });
});
