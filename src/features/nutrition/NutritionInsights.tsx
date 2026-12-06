import { useState } from "react";
import { useApp, useRecords } from "../../app/context";
import { Card, Field, Num, Chart, Progress } from "../../components/UI";
import { put, record } from "../../database/db";
import { energy, nutrition } from "../../domain/metrics";
import { dayKey, fmt } from "../../utils/date";
export default function NutritionInsights({ date }: { date: string }) {
  const entries = useRecords("food_entries"),
    targets = useRecords("nutrition_targets"),
    health = useRecords("health_imports"),
    profile = useRecords("user_profile")[0],
    programs = useRecords("program_versions");
  const { notify } = useApp();
  const [type, setType] = useState("Allenamento"),
    [draft, setDraft] = useState<any>(),
    [from, setFrom] = useState(dayKey().slice(0, 7) + "-01"),
    [to, setTo] = useState(dayKey());
  const stored = targets.find((t) => t.targetType === type);
  const target = draft ??
    stored ?? {
      kcal: undefined,
      protein: undefined,
      carbs: undefined,
      fat: undefined,
      water: undefined,
      references: {},
    };
  const daily = nutrition(
    entries
      .filter((e) => e.date === date)
      .map((e) => ({ nutrients: e.nutrients, grams: e.grams })),
  );
  const dates = Array.from(
    new Set(
      entries.filter((e) => e.date >= from && e.date <= to).map((e) => e.date),
    ),
  ).sort();
  const points = dates.map((date) => {
    const totals = nutrition(
      entries
        .filter((e) => e.date === date)
        .map((e) => ({ nutrients: e.nutrients, grams: e.grams })),
    ).totals;
    return {
      date,
      totals,
      burned: energy(
        profile,
        health.find((h) => h.date === date),
      ).burned,
    };
  });
  const program = programs
    .filter((p) => p.effective <= date && !p.archived)
    .sort((a, b) => b.effective.localeCompare(a.effective))[0];
  const todayType = program?.days.some(
    (d: any) => d.weekday === (new Date(date + "T12:00:00").getDay() + 6) % 7,
  )
    ? "Allenamento"
    : "Riposo";
  const todayTarget = targets.find((t) => t.targetType === todayType);
  return (
    <>
      <Card>
        <h2>Obiettivi distinti, confermati da te</h2>
        <p className="muted">
          Per {date}: {todayType.toLowerCase()}. Le modifiche non vengono
          applicate automaticamente in base al peso o al calendario.
        </p>
        <Field label="Tipo giornata">
          <select
            value={type}
            onChange={(e) => {
              setType(e.target.value);
              setDraft(undefined);
            }}
          >
            <option>Allenamento</option>
            <option>Riposo</option>
          </select>
        </Field>
        <div className="form-grid">
          {[
            ["kcal", "Calorie obiettivo (kcal)"],
            ["protein", "Proteine obiettivo (g)"],
            ["carbs", "Carboidrati obiettivo (g)"],
            ["fat", "Grassi obiettivo (g)"],
            ["water", "Acqua obiettivo (ml)"],
          ].map(([key, label]) => (
            <Num
              key={key}
              label={label}
              value={target[key]}
              onChange={(n) => setDraft({ ...target, [key]: n })}
            />
          ))}
        </div>
        <details>
          <summary>Riferimenti micronutrienti personali</summary>
          <p className="tiny">
            Inserisci riferimenti concordati con un professionista; non sono
            prescrizioni dell'app.
          </p>
          {[
            "vitamina C (mg)",
            "calcio (mg)",
            "ferro (mg)",
            "magnesio (mg)",
            "potassio (mg)",
            "vitamina D (µg)",
          ].map((k) => (
            <Num
              key={k}
              label={k}
              step={0.1}
              value={target.references?.[k]}
              onChange={(n) =>
                setDraft({
                  ...target,
                  references: { ...target.references, [k]: n },
                })
              }
            />
          ))}
        </details>
        <button
          className="primary"
          onClick={async () => {
            await put(
              record(
                "nutrition_targets",
                { ...target, targetType: type },
                stored?.id ?? "target:" + type,
              ),
            );
            setDraft(undefined);
            notify("Obiettivi confermati");
          }}
        >
          Conferma obiettivi {type.toLowerCase()}
        </button>
      </Card>
      <Card>
        <h2>Quanto resta nei pasti di oggi</h2>
        {["kcal", "protein", "carbs", "fat"].map((k) => (
          <div className="list-row" key={k}>
            <span>{k}</span>
            <b>
              {todayTarget?.[k] != null && daily.totals[k] != null
                ? fmt(Math.max(0, todayTarget[k] - daily.totals[k]!), 1)
                : "—"}{" "}
              {k === "kcal" ? "kcal" : "g"}
            </b>
          </div>
        ))}
        {Object.entries(todayTarget?.references ?? {}).map(([k, ref]) => {
          const value = daily.totals[k],
            ratio =
              value != null && Number(ref) > 0 ? value / Number(ref) : null;
          return (
            <div key={k}>
              <p>
                {k}: {ratio != null ? fmt(ratio * 100) + "%" : "dato mancante"}
                {daily.missing[k] ? " · incompleto" : ""}
              </p>
              <Progress value={ratio ?? 0} />
            </div>
          );
        })}
        <p className="tiny">
          Le percentuali descrivono soltanto i dati registrati. Nessuna diagnosi
          di carenza.
        </p>
      </Card>
      <Card>
        <h2>Bilancio nel tempo</h2>
        <div className="form-grid">
          <Field label="Dal">
            <input
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
          </Field>
          <Field label="Al">
            <input
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </Field>
        </div>
        <Chart
          label="Calorie assunte registrate (kcal)"
          points={points
            .filter((p) => p.totals.kcal != null)
            .map((p) => ({ date: p.date, value: p.totals.kcal! }))}
        />
        <Chart
          label="Bilancio parziale giornaliero (kcal)"
          points={points
            .filter((p) => p.totals.kcal != null && p.burned != null)
            .map((p) => ({ date: p.date, value: p.totals.kcal! - p.burned! }))}
        />
        <p className="muted">
          Sono inclusi solo giorni con registrazioni. La media del periodo non
          rappresenta giorni senza pasti registrati e non viene usata per
          correggere automaticamente i fabbisogni.
        </p>
      </Card>
    </>
  );
}
