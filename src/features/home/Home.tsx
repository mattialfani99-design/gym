import { Suspense, useEffect, useState } from "react";
import {
  ArrowUpRight,
  SlidersHorizontal,
  Play,
  Plus,
  Flame,
  Dumbbell,
  Activity,
  Scale,
  ChevronRight,
} from "lucide-react";
import {
  useApp,
  useCatalog,
  useMeta,
  useRecords,
  useToday,
} from "../../app/context";
import {
  Card,
  Header,
  Progress,
  Stat,
  Modal,
  Field,
  Num,
  Chart,
} from "../../components/UI";
import { Avatar } from "../saiyan/Creator";
import { levelFromXP, transformations } from "../../config/game";
import { calendar, startWorkout } from "../../services/workout";
import { put, record, setSetting } from "../../database/db";
import { energy, nutrition, volume } from "../../domain/metrics";
import type { Session } from "../../domain/types";
import { dayKey, weekKey, fmt } from "../../utils/date";
export const defaultCards = [
  "allenamento",
  "energia",
  "personaggio",
  "progressi",
];
export default function Home() {
  const today = useToday();
  const { navigate, notify } = useApp();
  const avatar = useRecords("avatar_profile")[0],
    equipment = useRecords("avatar_equipment")[0],
    xp = useRecords("xp_transactions"),
    sessions = useRecords("workout_sessions") as Session[],
    programs = useRecords("program_versions"),
    entries = useRecords("food_entries"),
    measures = useRecords("body_measurements"),
    health = useRecords("health_imports"),
    profiles = useRecords("user_profile"),
    absences = useRecords("workout_absences"),
    nutritionTargets = useRecords("nutrition_targets"),
    catalog = useCatalog();
  const profile = profiles[0];
  const [days, setDays] = useState<any[]>([]),
    [customize, setCustomize] = useState(false),
    [edit, setEdit] = useState<any>();
  const cards = useMeta("cards", defaultCards);
  const [visible, setVisible] = useState<string[]>(cards);
  useEffect(() => setVisible(cards), [cards]);
  useEffect(() => {
    void calendar(today).then(setDays);
  }, [programs, sessions, absences, today]);
  const totalXP = Math.max(
      0,
      xp.reduce((n, t) => n + t.amount, 0),
    ),
    level = levelFromXP(totalXP);
  const daily = nutrition(
    entries
      .filter((e) => e.date === today)
      .map((e) => ({ nutrients: e.nutrients, grams: e.grams })),
  );
  const burn = energy(
    profile,
    health.find((h) => h.date === today),
  );
  const lastWeight = measures
    .filter((m) => m.weight != null)
    .sort((a, b) => b.date.localeCompare(a.date))[0];
  const next =
    days.find(
      (d) =>
        d.date === today &&
        !["Completato", "Recuperato", "Saltato"].includes(d.status),
    ) ?? days.find((d) => !["Completato", "Recuperato"].includes(d.status));
  const completed = days.filter((d) =>
    ["Completato", "Recuperato"].includes(d.status),
  ).length;
  const targets =
    nutritionTargets.find(
      (t) =>
        t.targetType ===
        (days.some((d) => d.date === today) ? "Allenamento" : "Riposo"),
    ) ?? profile;
  const active = sessions.find((s) => s.status === "active");
  const dateLabel = new Date().toLocaleDateString("it-IT", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  const trans =
    transformations.find(
      (t) => t[0] === equipment?.transformation && t[1] <= level.level,
    ) ?? transformations[0];
  const sections: Record<string, React.ReactNode> = {
    allenamento: (
      <Card className="today-card">
        <div className="row">
          <span className="eyebrow">IL PROSSIMO PASSO</span>
          <span className="tag">
            {active
              ? "Sessione in corso"
              : next?.date === today
                ? "Oggi"
                : "Questa settimana"}
          </span>
        </div>
        <div className="today-heading">
          <div className="training-symbol">
            <Dumbbell size={33} />
          </div>
          <div>
            <h2>{active?.name ?? next?.name ?? "Il tuo programma"}</h2>
            <p>
              {active
                ? "Riprendi da dove eri rimasto"
                : next
                  ? `${next.exercises.length} esercizi · ${next.date}`
                  : "Aggiungi i tuoi esercizi e comincia il percorso"}
            </p>
          </div>
        </div>
        <button
          className="primary wide"
          onClick={async () => {
            if (active || !next?.exercises.length) {
              navigate("Allenamento");
              return;
            }
            try {
              await startWorkout(next.name, next.index, next.exercises);
              navigate("Allenamento");
            } catch (e) {
              notify(String(e));
            }
          }}
        >
          <Play size={18} />
          {active
            ? "Riprendi allenamento"
            : next?.exercises.length
              ? "Inizia allenamento"
              : "Configura allenamento"}
        </button>
        <div className="weekly-heading">
          <h3>La tua settimana</h3>
          <span>{completed}/4 completati</span>
        </div>
        <div className="week-days">
          {days.map((d, i) => (
            <div
              key={i}
              className={
                ["Completato", "Recuperato"].includes(d.status)
                  ? "done"
                  : d.date === today
                    ? "today"
                    : ""
              }
            >
              <span>
                {["LUN", "MAR", "MER", "GIO", "VEN", "SAB", "DOM"][d.weekday]}
              </span>
              <b>
                {["Completato", "Recuperato"].includes(d.status)
                  ? "✓"
                  : String.fromCharCode(65 + i)}
              </b>
              <small>{d.status}</small>
            </div>
          ))}
        </div>
      </Card>
    ),
    energia: (
      <Card className="energy-card">
        <div className="row">
          <h2>La tua energia</h2>
          <button
            className="icon-button"
            aria-label="Apri alimentazione"
            onClick={() => navigate("Alimentazione")}
          >
            <ArrowUpRight size={20} />
          </button>
        </div>
        <div className="energy-main">
          <div
            className="energy-ring"
            style={
              {
                "--progress":
                  daily.totals.kcal != null && targets?.kcal
                    ? Math.min(100, (daily.totals.kcal / targets.kcal) * 100) +
                      "%"
                    : "0%",
              } as any
            }
          >
            <div>
              <Flame size={20} />
              <strong>{fmt(daily.totals.kcal)}</strong>
              <span>kcal registrate</span>
            </div>
          </div>
          <div className="energy-details">
            <Stat
              label="Bruciate"
              value={burn.burned}
              unit="kcal"
              detail={burn.source}
            />
            <Stat
              label="Bilancio registrato"
              value={
                daily.totals.kcal != null && burn.burned != null
                  ? daily.totals.kcal - burn.burned
                  : null
              }
              unit="kcal"
            />
          </div>
        </div>
        <div className="macro-bars">
          {[
            ["protein", "Proteine", "#b2e98a"],
            ["carbs", "Carboidrati", "#efbd77"],
            ["fat", "Grassi", "#a2b7e7"],
          ].map(([key, label, color]) => (
            <div key={key}>
              <div className="row">
                <span>{label}</span>
                <b>{fmt(daily.totals[key], 1)} g</b>
              </div>
              <Progress
                value={
                  daily.totals[key] != null && targets?.[key]
                    ? daily.totals[key]! / targets[key]
                    : 0
                }
                color={color}
              />
            </div>
          ))}
        </div>
        <p className="tiny">
          Diario parziale · {entries.filter((e) => e.date === today).length}{" "}
          alimenti registrati
        </p>
      </Card>
    ),
    personaggio: (
      <Card className={"hero-avatar env-" + avatar?.environment}>
        <div className="row">
          <span className="eyebrow">IL TUO POTENZIALE</span>
          <span className="pill">LV. {level.level}</span>
        </div>
        <button
          className="avatar-link"
          aria-label="Apri modalità Saiyan"
          onClick={() => navigate("Saiyan")}
        >
          <Suspense
            fallback={
              <div className="avatar-stage">Caricamento personaggio…</div>
            }
          >
            <Avatar
              profile={{
                ...avatar,
                outfit: equipment?.outfit ?? avatar?.outfit,
                accessory: equipment?.accessory,
                hair: equipment?.hair ?? avatar?.hair,
                ...(trans[1] > 1 ? { hairColor: trans[3] } : {}),
              }}
              color={equipment?.aura ?? trans[3]}
            />
          </Suspense>
        </button>
        <div className="avatar-caption">
          <div>
            <h2>{avatar?.name || "Il tuo guerriero"}</h2>
            <span>{trans[0]}</span>
          </div>
          <button
            className="icon-button"
            aria-label="Apri evoluzione"
            onClick={() => navigate("Saiyan")}
          >
            <ChevronRight />
          </button>
        </div>
        <div className="row tiny">
          <span>ESPERIENZA</span>
          <span>
            {fmt(level.current)} / {fmt(level.required)} XP
          </span>
        </div>
        <Progress value={level.progress} />
        <div className="scouter-mini">
          <span>POTENZA VIRTUALE</span>
          <b>{fmt((100 + 2 * totalXP) * trans[2])}</b>
        </div>
        <p className="tiny">
          Prossimo sblocco:{" "}
          {transformations.find((t) => t[1] > level.level)?.[0] ??
            "Nuovi traguardi"}{" "}
          · progresso simbolico
        </p>
      </Card>
    ),
    progressi: (
      <Card className="progress-card">
        <div className="row">
          <h2>I piccoli passi, nel tempo</h2>
          <button
            className="icon-button"
            aria-label="Apri fisico"
            onClick={() => navigate("Fisico")}
          >
            <ArrowUpRight size={20} />
          </button>
        </div>
        <div className="metric-grid">
          <Stat
            label="Peso corporeo"
            value={lastWeight?.weight}
            unit="kg"
            detail={lastWeight?.date ?? "Prima misurazione da aggiungere"}
          />
          <Stat
            label="Sessioni concluse"
            value={sessions.filter((s) => s.status === "completed").length}
          />
          <Stat
            label="Volume questa settimana"
            value={sessions
              .filter((s) => s.week === weekKey() && s.status === "completed")
              .reduce((n, s) => n + volume(s.sets, catalog), 0)}
            unit="kg"
          />
        </div>
        <Chart
          label="Andamento del peso"
          points={measures
            .filter((m) => m.weight != null)
            .sort((a, b) => a.date.localeCompare(b.date))
            .slice(-20)
            .map((m) => ({ date: m.date, value: m.weight }))}
        />
      </Card>
    ),
  };
  return (
    <>
      <Header
        eyebrow={dateLabel.toUpperCase()}
        title={
          "Ciao" +
          (profile?.name ? ", " + profile.name : "") +
          ". È il tuo momento."
        }
      >
        <button
          className="icon-button"
          aria-label="Personalizza Home"
          onClick={() => setCustomize(true)}
        >
          <SlidersHorizontal size={21} />
        </button>
      </Header>
      <div className="home-intro">
        <span>La forza si costruisce un giorno alla volta.</span>
        <button
          className="text-button"
          onClick={() =>
            setEdit({
              ...profile,
              name: profile?.name ?? "",
              weight: profile?.weight,
              height: profile?.height,
              age: profile?.age,
              sex: profile?.sex ?? "",
              activity: profile?.activity ?? 1.4,
            })
          }
        >
          I tuoi dati <Plus size={15} />
        </button>
      </div>
      <div className="home-grid">
        {visible.map((id) => (
          <div key={id} className={"home-cell cell-" + id}>
            {sections[id]}
          </div>
        ))}
      </div>
      <div className="home-footer">
        <span className="brand-mark small">
          M<span>4</span>
        </span>
        <p>IL TUO UNICO AVVERSARIO È CHI ERI IERI.</p>
        <span>LOCAL FIRST · PRIVATO</span>
      </div>
      {customize && (
        <Modal title="La tua Home" onClose={() => setCustomize(false)}>
          {defaultCards.map((id) => (
            <div className="list-row" key={id}>
              <label className="check">
                <input
                  type="checkbox"
                  checked={visible.includes(id)}
                  onChange={(e) => {
                    const next = e.target.checked
                      ? [...visible, id]
                      : visible.filter((x) => x !== id);
                    setVisible(next);
                    void setSetting("cards", next);
                  }}
                />
                {id}
              </label>
              <button
                disabled={!visible.includes(id) || visible.indexOf(id) === 0}
                onClick={() => {
                  const next = [...visible],
                    i = next.indexOf(id);
                  [next[i], next[i - 1]] = [next[i - 1], next[i]];
                  setVisible(next);
                  void setSetting("cards", next);
                }}
              >
                Sposta prima
              </button>
            </div>
          ))}
          <button
            onClick={() => {
              setVisible(defaultCards);
              void setSetting("cards", defaultCards);
            }}
          >
            Ripristina disposizione
          </button>
        </Modal>
      )}
      {edit && (
        <Modal title="I tuoi dati" onClose={() => setEdit(undefined)}>
          <Field label="Nome">
            <input
              value={edit.name}
              onChange={(e) => setEdit({ ...edit, name: e.target.value })}
            />
          </Field>
          <div className="form-grid">
            {[
              ["weight", "Peso riferimento (kg)"],
              ["height", "Altezza (cm)"],
              ["age", "Età"],
              ["kcal", "Obiettivo calorie (facoltativo)"],
              ["protein", "Proteine obiettivo (g)"],
              ["carbs", "Carboidrati obiettivo (g)"],
              ["fat", "Grassi obiettivo (g)"],
            ].map(([key, label]) => (
              <Num
                key={key}
                label={label}
                value={edit[key]}
                onChange={(n) => setEdit({ ...edit, [key]: n })}
              />
            ))}
            <Field label="Parametro per Mifflin-St Jeor">
              <select
                value={edit.sex}
                onChange={(e) => setEdit({ ...edit, sex: e.target.value })}
              >
                <option value="">Non specificato</option>
                <option value="male">Maschile</option>
                <option value="female">Femminile</option>
              </select>
            </Field>
            <Field label="Coefficiente attività stimato">
              <select
                value={edit.activity}
                onChange={(e) =>
                  setEdit({ ...edit, activity: Number(e.target.value) })
                }
              >
                {[1.2, 1.4, 1.6, 1.8].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Allergie, intolleranze e preferenze">
            <textarea
              value={edit.preferences ?? ""}
              onChange={(e) =>
                setEdit({ ...edit, preferences: e.target.value })
              }
            />
          </Field>
          <p className="muted">
            Fabbisogno stimato con Mifflin-St Jeor. Se registri calorie attive,
            vengono sommate al riposo senza moltiplicare nuovamente per
            attività.
          </p>
          <button
            className="primary"
            onClick={async () => {
              await put(record("user_profile", edit, profile?.id ?? "profile"));
              setEdit(undefined);
              notify("Profilo aggiornato");
            }}
          >
            Conferma e salva dati
          </button>
        </Modal>
      )}
    </>
  );
}
