import type {
  Food,
  Nutrients,
  RecordData,
  Session,
  WorkoutSet,
  Exercise,
} from "./types";
import { emptyNutrients, nutrientKeys } from "./types";
export function volume(
  sets: WorkoutSet[],
  catalog: Exercise[],
  warmup = false,
) {
  return sets
    .filter((s) => (s.type === "Riscaldamento") === warmup)
    .reduce((n, s) => {
      const e = catalog.find((e) => e.id === s.exerciseId);
      if (e?.unilateral)
        return (
          n +
          (s.leftWeight ?? s.weight ?? 0) * (s.left ?? 0) +
          (s.rightWeight ?? s.weight ?? 0) * (s.right ?? 0)
        );
      if (s.weight == null) return n;
      const reps = e?.unilateral
        ? (s.left ?? 0) + (s.right ?? 0)
        : (s.reps ?? 0) * (e?.limbs ?? 1);
      return n + s.weight * reps;
    }, 0);
}
export function nutrition(items: { nutrients: Nutrients; grams: number }[]): {
  totals: Nutrients;
  missing: Record<string, number>;
} {
  const totals = emptyNutrients(),
    missing: Record<string, number> = {};
  const keys = new Set([
    ...nutrientKeys,
    ...items.flatMap((i) => Object.keys(i.nutrients)),
  ]);
  for (const k of keys) {
    let n = 0,
      count = 0;
    for (const i of items) {
      if (i.nutrients[k] == null) {
        missing[k] = (missing[k] ?? 0) + 1;
      } else {
        n += (i.nutrients[k]! * i.grams) / 100;
        count++;
      }
    }
    totals[k] = count ? n : null;
  }
  return { totals, missing };
}
export function recipeNutrients(
  ingredients: { food: Food; grams: number }[],
  cookedWeight: number,
) {
  if (cookedWeight <= 0) throw Error("Peso finale non valido");
  const { totals, missing } = nutrition(
    ingredients.map((i) => ({ nutrients: i.food.nutrients, grams: i.grams })),
  );
  for (const k of Object.keys(totals))
    totals[k] = missing[k]
      ? null
      : totals[k] == null
        ? null
        : (totals[k]! * 100) / cookedWeight;
  return totals;
}
export function mifflin(
  weight: number,
  height: number,
  age: number,
  sex: "male" | "female",
) {
  return 10 * weight + 6.25 * height - 5 * age + (sex === "male" ? 5 : -161);
}
export function energy(
  profile: RecordData | undefined,
  health: RecordData | undefined,
) {
  if (health?.resting != null && health?.active != null)
    return {
      burned: health.resting + health.active,
      source: health.source === "Apple Salute" ? "Importato" : "Manuale",
    };
  if (!profile?.weight || !profile?.height || !profile?.age || !profile?.sex)
    return { burned: null, source: "Dati mancanti" };
  const rmr = mifflin(profile.weight, profile.height, profile.age, profile.sex);
  return {
    burned: Math.round(
      health?.active != null
        ? rmr + health.active
        : rmr * (profile.activity ?? 1.4),
    ),
    source: "Stimato",
  };
}
export function previousSets(
  sessions: Session[],
  exerciseId: string,
  variant: string,
) {
  return sessions
    .filter(
      (s) =>
        s.status === "completed" &&
        s.sets.some(
          (x) => x.exerciseId === exerciseId && x.variant === variant,
        ),
    )
    .sort((a, b) => b.startedAt - a.startedAt)
    .slice(0, 5);
}
export function timerRemaining(timer: Session["timer"], now = Date.now()) {
  return timer?.deadline != null
    ? Math.max(0, Math.ceil((timer.deadline - now) / 1000))
    : (timer?.remaining ?? 0);
}
