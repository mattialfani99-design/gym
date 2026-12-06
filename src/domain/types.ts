export type RecordData = {
  id: string;
  createdAt: string;
  updatedAt: string;
  version: number;
  kind: string;
  [key: string]: any;
};
export type Exercise = {
  id: string;
  name: string;
  muscle: string;
  equipment: string;
  description: string;
  increment: number;
  limbs: number;
  unilateral?: boolean;
  alternatives: string[];
};
export type PlanExercise = {
  exerciseId: string;
  sets: number;
  reps: number;
  rest: number;
  notes: string;
  variant: string;
};
export type TrainingDay = {
  name: string;
  weekday: number;
  exercises: PlanExercise[];
};
export type WorkoutSet = {
  id: string;
  exerciseId: string;
  variant: string;
  weight?: number;
  reps?: number;
  left?: number;
  right?: number;
  leftWeight?: number;
  rightWeight?: number;
  rpe?: number;
  rir?: number;
  notes: string;
  type: "Normale" | "Riscaldamento" | "Drop set" | "Rest-pause";
  done: boolean;
};
export type Session = RecordData & {
  kind: "workout_sessions";
  date: string;
  week: string;
  dayIndex: number;
  name: string;
  status: "active" | "completed" | "cancelled";
  startedAt: number;
  endedAt?: number;
  exercises: PlanExercise[];
  sets: WorkoutSet[];
  cursor: number;
  timer?: {
    deadline: number | null;
    remaining: number;
    planned: number;
    startedAt: number | null;
  };
  exerciseTimes: Record<string, number>;
  cursorSince: number;
  warmup: boolean;
  warmupNote: string;
  notes: string;
  free: boolean;
};
export type Nutrients = {
  kcal: number | null;
  protein: number | null;
  carbs: number | null;
  fat: number | null;
  fiber: number | null;
  sugar: number | null;
  [key: string]: number | null;
};
export type Food = RecordData & {
  kind: "food_catalog";
  name: string;
  nutrients: Nutrients;
  source: string;
  sourceUrl?: string;
  state: string;
  unit: string;
  portions: Record<string, number>;
  estimated: boolean;
};
export const nutrientKeys = [
  "kcal",
  "protein",
  "carbs",
  "fat",
  "fiber",
  "sugar",
] as const;
export const emptyNutrients = (): Nutrients => ({
  kcal: null,
  protein: null,
  carbs: null,
  fat: null,
  fiber: null,
  sugar: null,
});
