import { all, db, put, record } from "../database/db";
import type {
  Exercise,
  PlanExercise,
  RecordData,
  Session,
  TrainingDay,
} from "../domain/types";
import { dayKey, weekKey, addDays, dayDiff } from "../utils/date";
import { defaultGame, levelFromXP, shop } from "../config/game";
export async function activeProgram(date = dayKey()) {
  return (await all("program_versions"))
    .filter((p) => p.effective <= date && !p.archived)
    .sort(
      (a, b) =>
        b.effective.localeCompare(a.effective) ||
        b.updatedAt.localeCompare(a.updatedAt),
    )[0];
}
export async function startWorkout(
  name: string,
  dayIndex: number,
  exercises: PlanExercise[],
  free = false,
) {
  return db.transaction("rw", db.records, db.queue, async () => {
    const active = (await all("workout_sessions")).find(
      (s) => s.status === "active",
    );
    if (active) return active as Session;
    if (!exercises.length)
      throw Error("Aggiungi almeno un esercizio alla scheda");
    const history = (await all("workout_sessions"))
      .filter((s) => s.status === "completed")
      .sort((a, b) => b.startedAt - a.startedAt);
    const s = record("workout_sessions", {
      date: dayKey(),
      week: weekKey(),
      dayIndex,
      name,
      status: "active",
      startedAt: Date.now(),
      exercises: structuredClone(exercises),
      sets: exercises.flatMap((e) => {
        const prev = history.find((s) =>
          s.sets.some(
            (x: any) =>
              x.exerciseId === e.exerciseId && x.variant === e.variant,
          ),
        );
        const sets =
          prev?.sets.filter(
            (x: any) =>
              x.exerciseId === e.exerciseId &&
              x.variant === e.variant &&
              x.type !== "Riscaldamento",
          ) ?? [];
        return Array.from({ length: e.sets }, (_, i) => ({
          id: crypto.randomUUID(),
          exerciseId: e.exerciseId,
          variant: e.variant,
          weight: sets[i]?.weight,
          reps: sets[i]?.reps,
          left: sets[i]?.left,
          right: sets[i]?.right,
          leftWeight: sets[i]?.leftWeight,
          rightWeight: sets[i]?.rightWeight,
          notes: "",
          type: "Normale",
          done: false,
        }));
      }),
      cursor: 0,
      exerciseTimes: {},
      cursorSince: Date.now(),
      warmup: false,
      warmupNote: "",
      notes: "",
      free,
    }) as Session;
    await put(s);
    return s;
  });
}
export async function reward(
  id: string,
  xp: number,
  reason: string,
  sport = false,
  date = dayKey(),
) {
  if (await db.records.get(id)) return;
  const transactions = await all("xp_transactions");
  const cfg = { ...defaultGame, ...(await db.meta.get("game"))?.value };
  const daily = transactions
    .filter((t) => t.date === date && t.amount > 0)
    .reduce((n, t) => n + t.amount, 0);
  const weekly = transactions
    .filter((t) => weekKey(t.date) === weekKey(date) && t.amount > 0)
    .reduce((n, t) => n + t.amount, 0);
  const amount = Math.max(
    0,
    Math.min(xp, cfg.dailyCap - daily, cfg.weeklyCap - weekly),
  );
  await put(record("xp_transactions", { amount, reason, date, sport }, id));
  if (sport && amount > 0)
    await put(
      record(
        "zeni_transactions",
        { amount: Math.floor(amount / 5), reason, date },
        "zeni:" + id,
      ),
    );
}
export async function finishWorkout(
  session: Session,
  catalog: Exercise[],
  reason = "",
) {
  return db.transaction("rw", db.records, db.queue, db.meta, async () => {
    const netBefore = (await all("xp_transactions")).reduce(
      (n, t) => n + t.amount,
      0,
    );
    const zeniBefore = (await all("zeni_transactions")).reduce(
      (n, t) => n + t.amount,
      0,
    );
    const levelBefore = levelFromXP(netBefore).level;
    const current = (await db.records.get(session.id)) as Session;
    if (current?.status !== "active") throw Error("Sessione già conclusa");
    if (
      !session.sets.some(
        (s) => s.done || s.reps != null || s.left != null || s.right != null,
      )
    )
      throw Error("Registra almeno una serie prima di concludere");
    const cfg = { ...defaultGame, ...(await db.meta.get("game"))?.value };
    const done = session.sets.filter(
      (s) =>
        s.done &&
        s.type !== "Riscaldamento" &&
        ((s.reps ?? 0) > 0 || (s.left ?? 0) > 0 || (s.right ?? 0) > 0),
    );
    let records = 0;
    const history = (await all("workout_sessions")).filter(
      (s) => s.status === "completed",
    );
    for (const e of session.exercises) {
      const sets = done.filter(
        (s) => s.exerciseId === e.exerciseId && s.variant === e.variant,
      );
      const past = history
        .flatMap((s) => s.sets)
        .filter(
          (s: any) =>
            s.exerciseId === e.exerciseId && s.variant === e.variant && s.done,
        );
      const max = (a: any[], key: string) =>
        Math.max(
          0,
          ...a.map((s) =>
            key === "weight"
              ? Math.max(s.weight ?? 0, s.leftWeight ?? 0, s.rightWeight ?? 0)
              : (s[key] ?? 0),
          ),
        );
      if (
        past.length &&
        (max(sets, "weight") > max(past, "weight") ||
          max(sets, "reps") > max(past, "reps"))
      ) {
        records++;
        await put(
          record("personal_records", {
            date: session.date,
            sessionId: session.id,
            exerciseId: e.exerciseId,
            weight: max(sets, "weight"),
            reps: max(sets, "reps"),
          }),
        );
      }
    }
    const expected = session.exercises.reduce((n, e) => n + e.sets, 0);
    const complete = session.exercises.every(
      (e) =>
        done.filter(
          (s) => s.exerciseId === e.exerciseId && s.variant === e.variant,
        ).length >= e.sets,
    );
    const valid = done.length > 0;
    const xp = valid
      ? Math.round(
          cfg.session * Math.min(1, done.length / Math.max(1, expected)),
        ) +
        Math.round(
          cfg.completion * Math.min(1, done.length / Math.max(1, expected)),
        ) +
        (complete ? cfg.day : 0) +
        Math.min(cfg.recordCap, records * cfg.record)
      : 0;
    const elapsed = Date.now() - session.cursorSince;
    const exerciseTimes = { ...session.exerciseTimes };
    const eid = session.exercises[session.cursor]?.exerciseId;
    if (eid) exerciseTimes[eid] = (exerciseTimes[eid] ?? 0) + elapsed;
    await put({
      ...session,
      status: "completed",
      endedAt: Date.now(),
      notes: session.notes,
      interruptionReason: reason,
      exerciseTimes,
      personalRecords: records,
      xp,
      late: session.week !== weekKey(),
    });
    // Extra/free sessions do not generate currency or XP; only first valid scheduled session per slot.
    const eligible =
      !session.free &&
      session.week === weekKey() &&
      !history.some(
        (s) =>
          s.week === session.week &&
          s.dayIndex === session.dayIndex &&
          s.sets.some((x: any) => x.done),
      );
    if (eligible && valid)
      await reward(
        "workout:" + session.week + ":" + session.dayIndex,
        xp,
        "Allenamento · " + session.name,
        true,
        session.date,
      );
    const completed = (await all("workout_sessions")).filter(
      (s) =>
        s.week === session.week &&
        s.status === "completed" &&
        !s.free &&
        s.sets.some((x: any) => x.done),
    );
    if (new Set(completed.map((s) => s.dayIndex)).size === 4)
      await reward(
        "week:" + session.week,
        cfg.week,
        "Settimana completata",
        false,
        session.date,
      );
    if (eligible && valid) {
      await reward(
        "mission-day:" + session.date,
        cfg.dailyMission,
        "Missione giornaliera · sessione prevista",
        false,
        session.date,
      );
      const month = session.date.slice(0, 7),
        missionId = "mission-month:" + month;
      let mission = await db.records.get(missionId);
      if (!mission) {
        mission = record(
          "missions",
          {
            period: month,
            name: "Costanza mensile",
            target: Math.min(
              cfg.monthlyTargetCap,
              cfg.monthlyTargetBase + Math.floor(levelBefore / 10) * 2,
            ),
            reward: cfg.monthlyMission,
          },
          missionId,
        );
        await put(mission);
      }
      const monthly = (await all("workout_sessions")).filter(
        (s) =>
          !s.free &&
          !s.late &&
          s.status === "completed" &&
          s.date.startsWith(month) &&
          s.sets.some(
            (x: any) =>
              x.done &&
              ((x.reps ?? 0) > 0 || (x.left ?? 0) > 0 || (x.right ?? 0) > 0),
          ),
      );
      const count = new Set(monthly.map((s) => s.week + ":" + s.dayIndex)).size;
      await put(
        record(
          "mission_progress",
          { missionId, period: month, count, target: mission.target },
          "progress:" + missionId,
        ),
      );
      if (count >= mission.target)
        await reward(
          "reward:" + missionId,
          mission.reward,
          "Missione mensile · costanza",
          false,
          session.date,
        );
    }
    const netAfter = (await all("xp_transactions")).reduce(
      (n, t) => n + t.amount,
      0,
    );
    const zeniAfter = (await all("zeni_transactions")).reduce(
      (n, t) => n + t.amount,
      0,
    );
    const levelAfter = levelFromXP(netAfter).level;
    await db.meta.put({
      id: "maxLevel",
      value: Math.max(levelAfter, (await db.meta.get("maxLevel"))?.value ?? 1),
    });
    return {
      xp: netAfter - netBefore,
      zeni: zeniAfter - zeniBefore,
      levelBefore,
      levelAfter,
      records,
      complete,
    };
  });
}
export async function calendar(date = dayKey()) {
  const program = await activeProgram(date);
  const week = weekKey(date),
    sessions = await all("workout_sessions"),
    absences = await all("workout_absences");
  return ((program?.days ?? []) as TrainingDay[]).map((day, i) => {
    const scheduled = addDays(week, day.weekday);
    const completed = sessions.find(
      (s) =>
        s.week === week &&
        s.dayIndex === i &&
        s.status === "completed" &&
        !s.free &&
        !s.late &&
        s.sets.some((x: any) => x.done),
    );
    const active = sessions.find(
      (s) =>
        s.week === week && s.dayIndex === i && s.status === "active" && !s.free,
    );
    const absence = absences.find((a) => a.week === week && a.dayIndex === i);
    return {
      ...day,
      index: i,
      date: scheduled,
      status: completed
        ? absence
          ? "Recuperato"
          : "Completato"
        : active
          ? "In corso"
          : absence
            ? "Saltato"
            : scheduled < date
              ? "Non effettuato"
              : "Programmato",
      absence,
    };
  });
}
export async function rollover(today = dayKey()) {
  const program = await activeProgram(today);
  if (!program) return;
  const last = (await db.meta.get("lastRollover"))?.value ?? today;
  let week = weekKey(last);
  const current = weekKey(today);
  while (week < current) {
    for (let i = 0; i < 4; i++) {
      const id = "absence:" + week + ":" + i;
      const sessions = await all("workout_sessions");
      if (
        !sessions.some(
          (s) =>
            s.week === week &&
            s.dayIndex === i &&
            s.status === "completed" &&
            s.sets.some((x: any) => x.done),
        ) &&
        !(await db.records.get(id))
      )
        await put(
          record(
            "workout_absences",
            {
              week,
              date: addDays(week, program.days[i]?.weekday ?? i),
              dayIndex: i,
              reason: "Non effettuato",
              automatic: true,
            },
            id,
          ),
        );
    }
    week = addDays(week, 7);
  }
  await db.meta.put({ id: "lastRollover", value: today });
}
export async function applyInactivity(today = dayKey()) {
  const cfg = { ...defaultGame, ...(await db.meta.get("game"))?.value };
  if (!cfg.decayEnabled) return;
  const sessions = (await all("workout_sessions"))
    .filter((s) => s.status === "completed" && s.sets.some((x: any) => x.done))
    .sort((a, b) => b.date.localeCompare(a.date));
  if (!sessions.length) return;
  const suspensions = await all("suspensions");
  const start = addDays(sessions[0].date, 1);
  let inactiveDays = 0;
  for (let date = start; date <= today; date = addDays(date, 1)) {
    if (suspensions.some((s) => s.from <= date && s.to >= date)) {
      inactiveDays = 0;
      continue;
    }
    inactiveDays++;
    if (inactiveDays <= 14) continue;
    const p = await activeProgram(date);
    const weekday = (new Date(date + "T12:00:00").getDay() + 6) % 7;
    if (!p?.days.some((d: TrainingDay) => d.weekday === weekday)) continue;
    await db.transaction("rw", db.records, db.queue, async () => {
      const id = "decay:" + date;
      if (await db.records.get(id)) return;
      const net = (await all("xp_transactions"))
        .filter((t) => t.date <= date)
        .reduce((n, t) => n + t.amount, 0);
      await put(
        record(
          "xp_transactions",
          {
            amount: -Math.min(
              Math.max(0, net),
              Math.floor(
                Math.max(0, net) * Math.max(0, Math.min(1, cfg.decayRate)),
              ),
            ),
            date,
            reason: "Inattività programmata",
            sport: false,
          },
          id,
        ),
      );
    });
  }
}
export async function buy(itemId: string) {
  const item = shop.find((i) => i.id === itemId);
  if (!item) throw Error("Oggetto inesistente");
  await db.transaction("rw", db.records, db.queue, async () => {
    const id = "inventory:" + item.id;
    if (await db.records.get(id)) throw Error("Oggetto già posseduto");
    const balance = (await all("zeni_transactions")).reduce(
      (n, t) => n + t.amount,
      0,
    );
    if (balance < item.price) throw Error("Zeni insufficienti");
    await put(record("avatar_inventory", { assetId: item.id }, id));
    await put(
      record(
        "zeni_transactions",
        { amount: -item.price, date: dayKey(), reason: item.name },
        "purchase:" + item.id,
      ),
    );
  });
}
export async function nutritionReward(date: string) {
  await db.transaction("rw", db.records, db.queue, db.meta, async () => {
    const cfg = { ...defaultGame, ...(await db.meta.get("game"))?.value };
    const entries = (await all("food_entries")).filter((e) => e.date === date);
    if (new Set(entries.map((e) => e.meal)).size >= 3)
      await reward(
        "nutrition:" + date,
        cfg.nutrition,
        "Diario significativo",
        false,
        date,
      );
  });
}
export async function claimRest(date = dayKey()) {
  await db.transaction("rw", db.records, db.queue, db.meta, async () => {
    const cfg = { ...defaultGame, ...(await db.meta.get("game"))?.value };
    const p = await activeProgram(date);
    const weekday = (new Date(date + "T12:00:00").getDay() + 6) % 7;
    if (p && !p.days.some((d: TrainingDay) => d.weekday === weekday))
      await reward("rest:" + date, cfg.rest, "Riposo registrato", false, date);
  });
}
export async function highLevel() {
  const total = (await all("xp_transactions")).reduce(
    (n, t) => n + t.amount,
    0,
  );
  const level = levelFromXP(total).level;
  const old = (await db.meta.get("maxLevel"))?.value ?? 1;
  await db.meta.put({ id: "maxLevel", value: Math.max(level, old) });
  return level;
}
