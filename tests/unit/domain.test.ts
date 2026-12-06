import { describe, it, expect } from "vitest";
import { levelFromXP, requiredXP } from "../../src/config/game";
import {
  nutrition,
  recipeNutrients,
  mifflin,
  energy,
  timerRemaining,
  volume,
} from "../../src/domain/metrics";
import { dayDiff, weekKey, addDays } from "../../src/utils/date";
import { exercises } from "../../src/config/catalog";
import type { Food, WorkoutSet } from "../../src/domain/types";
describe("Calendario locale", () => {
  it("settimana lunedì–domenica a cavallo anno", () => {
    expect(weekKey("2027-01-03")).toBe("2026-12-28");
    expect(weekKey("2027-01-04")).toBe("2027-01-04");
  });
  it("giorni anche attraverso ora legale", () => {
    expect(dayDiff("2026-03-28", "2026-03-30")).toBe(2);
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });
});
describe("Progressione", () => {
  it("parte dal livello uno senza limite prefissato", () => {
    expect(levelFromXP(0).level).toBe(1);
    expect(levelFromXP(150).level).toBe(2);
    expect(levelFromXP(-50).level).toBe(1);
    expect(levelFromXP(1e9).level).toBeGreaterThan(350);
  });
  it("confini esatti e curva crescente", () => {
    let total = 0;
    for (let i = 1; i < 400; i++) {
      expect(levelFromXP(total).level).toBe(i);
      expect(requiredXP(i + 1)).toBeGreaterThan(requiredXP(i));
      total += requiredXP(i);
    }
  });
});
describe("Nutrizione", () => {
  it("distingue sconosciuto da zero", () => {
    const { totals, missing } = nutrition([
      {
        nutrients: {
          kcal: 100,
          protein: null,
          carbs: 0,
          fat: 2,
          fiber: null,
          sugar: null,
        },
        grams: 150,
      },
    ]);
    expect(totals.kcal).toBe(150);
    expect(totals.carbs).toBe(0);
    expect(totals.protein).toBeNull();
    expect(missing.protein).toBe(1);
  });
  it("non inventa nutrienti su diario vuoto", () =>
    expect(nutrition([]).totals.kcal).toBeNull());
  it("ricette riferite al peso finale cotto e incompletezza propagata", () => {
    const food = {
      nutrients: {
        kcal: 200,
        protein: 10,
        carbs: 20,
        fat: 5,
        fiber: null,
        sugar: 0,
      },
    } as Food;
    const n = recipeNutrients([{ food, grams: 200 }], 400);
    expect(n.kcal).toBe(100);
    expect(n.protein).toBe(5);
    expect(n.fiber).toBeNull();
    expect(() => recipeNutrients([], 0)).toThrow();
  });
  it("Mifflin e nessun doppio conteggio calorie", () => {
    expect(mifflin(80, 180, 30, "male")).toBe(1780);
    expect(
      energy(
        { weight: 80, height: 180, age: 30, sex: "male", activity: 1.6 } as any,
        { active: 500 } as any,
      ).burned,
    ).toBe(2280);
    expect(
      energy(undefined, {
        active: 500,
        resting: 1700,
        source: "Apple Salute",
      } as any).burned,
    ).toBe(2200);
    expect(energy(undefined, undefined).burned).toBeNull();
  });
});
describe("Timer assoluto", () => {
  it("ricostruisce dopo blocco e separa pausa", () => {
    expect(
      timerRemaining(
        { deadline: 100000, remaining: 90, planned: 90, startedAt: 10000 },
        40000,
      ),
    ).toBe(60);
    expect(
      timerRemaining(
        { deadline: 100000, remaining: 90, planned: 90, startedAt: 10000 },
        200000,
      ),
    ).toBe(0);
    expect(
      timerRemaining(
        { deadline: null, remaining: 23, planned: 90, startedAt: 10000 },
        200000,
      ),
    ).toBe(23);
  });
});
describe("Volume", () => {
  const base = { id: "s", variant: "", notes: "", done: true, type: "Normale" };
  it("manubri per singolo arto e lati distinti", () => {
    expect(
      volume(
        [
          { ...base, exerciseId: "dumbbell-bench", weight: 20, reps: 10 },
        ] as WorkoutSet[],
        exercises,
      ),
    ).toBe(400);
    expect(
      volume(
        [
          { ...base, exerciseId: "row", weight: 20, left: 10, right: 8 },
        ] as WorkoutSet[],
        exercises,
      ),
    ).toBe(360);
  });
  it("esclude riscaldamento e non aggiunge pesi mancanti", () => {
    const sets = [
      { ...base, exerciseId: "bench", reps: 10 },
      {
        ...base,
        exerciseId: "bench",
        weight: 20,
        reps: 10,
        type: "Riscaldamento",
      },
    ] as WorkoutSet[];
    expect(volume(sets, exercises)).toBe(0);
    expect(volume(sets, exercises, true)).toBe(200);
  });
  it("conserva carichi differenti per ciascun lato", () => {
    expect(
      volume(
        [
          {
            ...base,
            exerciseId: "row",
            leftWeight: 20,
            rightWeight: 22,
            left: 10,
            right: 8,
          },
        ] as WorkoutSet[],
        exercises,
      ),
    ).toBe(376);
  });
});
