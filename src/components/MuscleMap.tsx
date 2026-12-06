import { useState } from "react";
import { Card } from "./UI";
import type { Exercise, Session } from "../domain/types";
const secondary: Record<string, string[]> = {
  bench: ["Spalle", "Tricipiti"],
  "dumbbell-bench": ["Spalle", "Tricipiti"],
  pushup: ["Tricipiti", "Spalle"],
  squat: ["Femorali", "Addome"],
  legpress: ["Femorali"],
  row: ["Bicipiti", "Spalle"],
  pulley: ["Bicipiti"],
  lat: ["Bicipiti"],
  press: ["Tricipiti"],
  rdl: ["Dorso"],
  crunch: [],
};
export default function MuscleMap({
  sessions,
  catalog,
}: {
  sessions: Session[];
  catalog: Exercise[];
}) {
  const [selected, setSelected] = useState("Petto");
  const counts: Record<string, { primary: number; secondary: number }> = {};
  const add = (m: string, type: "primary" | "secondary") => {
    counts[m] ??= { primary: 0, secondary: 0 };
    counts[m][type]++;
  };
  for (const s of sessions)
    for (const set of s.sets.filter(
      (s) => s.done && s.type !== "Riscaldamento",
    )) {
      const exercise = catalog.find((e) => e.id === set.exerciseId);
      if (!exercise) continue;
      add(exercise.muscle, "primary");
      for (const m of secondary[exercise.id] ?? []) add(m, "secondary");
    }
  const max = Math.max(
    1,
    ...Object.values(counts).map((c) => c.primary + c.secondary * 0.5),
  );
  function region(muscle: string, path: string, key: string) {
    const c = counts[muscle],
      load = (c?.primary ?? 0) + (c?.secondary ?? 0) * 0.5;
    return (
      <path
        key={key}
        d={path}
        fill={load ? "var(--accent)" : "var(--line)"}
        fillOpacity={load ? 0.25 + (0.75 * load) / max : 1}
        stroke={selected === muscle ? "var(--text)" : "var(--bg)"}
        strokeWidth={selected === muscle ? 2 : 1}
        onClick={() => setSelected(muscle)}
        tabIndex={0}
        role="button"
        aria-label={muscle}
        onKeyDown={(e) => e.key === "Enter" && setSelected(muscle)}
      />
    );
  }
  return (
    <Card>
      <h2>Mappa del lavoro muscolare</h2>
      <p className="muted">
        Tocca un gruppo per distinguere serie primarie e coinvolgimento
        secondario.
      </p>
      <div className="muscle-map">
        <svg
          viewBox="0 0 360 310"
          role="img"
          aria-label="Mappa anatomica schematica frontale e posteriore"
        >
          {[0, 180].map((x, i) => (
            <g key={x} transform={"translate(" + x + ",0)"}>
              <circle cx="90" cy="30" r="17" fill="var(--line)" />
              <path
                d="M80 49H100L110 60 128 68 142 100 149 143 137 148 126 116 118 104 117 155 108 173 116 222 112 277 96 277 90 223 84 277 68 277 64 222 72 173 63 155 62 104 54 116 43 148 31 143 38 100 52 68 70 60Z"
                fill="var(--line)"
              />
              {region(
                "Spalle",
                "M66 64Q44 66 40 95L56 100 67 83ZM114 64Q136 66 140 95L124 100 113 83Z",
                "shoulders",
              )}
              {i === 0 ? (
                <>
                  {region(
                    "Petto",
                    "M70 66 88 68 88 101 65 96 62 82ZM92 68 110 66 118 82 115 96 92 101Z",
                    "chest",
                  )}
                  {region(
                    "Addome",
                    "M70 103 88 108 88 151 75 158ZM92 108 110 103 105 158 92 151Z",
                    "abs",
                  )}
                  {region(
                    "Bicipiti",
                    "M42 100 55 105 50 126 37 124ZM138 100 125 105 130 126 143 124Z",
                    "biceps",
                  )}
                  {region(
                    "Quadricipiti",
                    "M75 170 88 174 85 223 72 225 68 199ZM92 174 105 170 112 199 108 225 95 223Z",
                    "quad",
                  )}
                </>
              ) : (
                <>
                  {region(
                    "Dorso",
                    "M68 68 88 71 88 151 73 143 63 95ZM92 71 112 68 117 95 107 143 92 151Z",
                    "back",
                  )}
                  {region(
                    "Tricipiti",
                    "M42 100 55 105 50 126 37 124ZM138 100 125 105 130 126 143 124Z",
                    "tri",
                  )}
                  {region(
                    "Femorali",
                    "M75 170 88 174 85 223 72 225 68 199ZM92 174 105 170 112 199 108 225 95 223Z",
                    "ham",
                  )}
                </>
              )}
              {region(
                "Polpacci",
                "M70 232 84 230 82 262 73 267ZM96 230 110 232 107 267 98 262Z",
                "calves",
              )}
              <text
                x="90"
                y="302"
                textAnchor="middle"
                fill="var(--muted)"
                fontSize="11"
              >
                {i === 0 ? "FRONTALE" : "POSTERIORE"}
              </text>
            </g>
          ))}
        </svg>
        <div>
          <h3>{selected}</h3>
          <p>
            <strong>{counts[selected]?.primary ?? 0}</strong> serie primarie
          </p>
          <p>
            <strong>{counts[selected]?.secondary ?? 0}</strong> serie secondarie
          </p>
          <p className="tiny">
            La tinta pesa il coinvolgimento secondario al 50% per sola
            visualizzazione. Non è una misura fisiologica e non aggiunge volume
            al totale.
          </p>
        </div>
      </div>
    </Card>
  );
}
