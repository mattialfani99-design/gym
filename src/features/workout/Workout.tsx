import { useEffect, useRef, useState } from "react";
import {
  Check,
  Play,
  Plus,
  Clock,
  ChevronLeft,
  ChevronRight,
  Undo2,
  Dumbbell,
} from "lucide-react";
import { useApp, useCatalog, useRecords, useToday } from "../../app/context";
import {
  Card,
  Header,
  Modal,
  Field,
  Num,
  Stepper,
  Progress,
  Tabs,
  Empty,
  Chart,
} from "../../components/UI";
import { all, put, record } from "../../database/db";
import { calendar, startWorkout, finishWorkout } from "../../services/workout";
import type {
  PlanExercise,
  Session,
  TrainingDay,
  WorkoutSet,
} from "../../domain/types";
import { previousSets, timerRemaining, volume } from "../../domain/metrics";
import { dayKey, weekKey, duration, fmt } from "../../utils/date";
import MuscleMap from "../../components/MuscleMap";
import PdfImport from "../../components/PdfImport";
const weekdayNames = [
  "Lunedì",
  "Martedì",
  "Mercoledì",
  "Giovedì",
  "Venerdì",
  "Sabato",
  "Domenica",
];
export default function Workout() {
  const today = useToday();
  const { notify } = useApp();
  const sessions = useRecords("workout_sessions") as Session[],
    programs = useRecords("program_versions"),
    absences = useRecords("workout_absences"),
    catalog = useCatalog();
  const [tab, setTab] = useState("Programma"),
    [days, setDays] = useState<any[]>([]),
    [editor, setEditor] = useState<any>(),
    [skip, setSkip] = useState<any>(),
    [reason, setReason] = useState("Lavoro"),
    [free, setFree] = useState(false),
    [freeIds, setFreeIds] = useState<string[]>([]),
    [view, setView] = useState<Session>(),
    [summary, setSummary] = useState<any>();
  const active = sessions.find((s) => s.status === "active");
  useEffect(() => {
    void calendar(today).then(setDays);
  }, [programs, sessions, absences, today]);
  const program = programs
    .filter((p) => p.effective <= dayKey() && !p.archived)
    .sort(
      (a, b) =>
        b.effective.localeCompare(a.effective) ||
        b.updatedAt.localeCompare(a.updatedAt),
    )[0];
  const [effective, setEffective] = useState(dayKey());
  const begin = async (d: any) => {
    try {
      await startWorkout(d.name, d.index, d.exercises);
    } catch (e) {
      notify(String(e));
    }
  };
  if (active) return <Active session={active} onFinished={setSummary} />;
  return (
    <>
      <Header eyebrow="COSTRUISCI LA TUA COSTANZA" title="Allenamento">
        <button
          className="primary"
          onClick={() => {
            setEditor(
              program?.days ??
                [0, 1, 3, 4].map((weekday, i) => ({
                  name: "Giorno " + String.fromCharCode(65 + i),
                  weekday,
                  exercises: [],
                })),
            );
            setEffective(dayKey());
          }}
        >
          <Plus size={18} /> Modifica programma
        </button>
      </Header>
      <Tabs
        values={["Programma", "Storico", "Statistiche", "Catalogo"]}
        value={tab}
        onChange={setTab}
      />
      {tab === "Programma" && (
        <>
          <div className="section-title">
            <h2>La tua settimana</h2>
            <span className="muted">{weekKey()} · 4 sessioni</span>
          </div>
          {days.length ? (
            <div className="training-grid">
              {days.map((d, i) => (
                <Card
                  key={i}
                  className={
                    d.status === "Completato" || d.status === "Recuperato"
                      ? "completed-card"
                      : ""
                  }
                >
                  <div className="row">
                    <span className="day-letter">
                      {String.fromCharCode(65 + i)}
                    </span>
                    <span
                      className={
                        "tag " +
                        (["Completato", "Recuperato"].includes(d.status)
                          ? "success"
                          : "")
                      }
                    >
                      {d.status}
                    </span>
                  </div>
                  <h2>{d.name}</h2>
                  <p>
                    {weekdayNames[d.weekday]} · {d.exercises.length} esercizi
                  </p>
                  <div className="exercise-preview">
                    {d.exercises.map((e: PlanExercise, j: number) => (
                      <div key={j}>
                        <span>
                          {catalog.find((x) => x.id === e.exerciseId)?.name}
                        </span>
                        <b>
                          {e.sets} × {e.reps}
                        </b>
                      </div>
                    ))}
                  </div>
                  {!["Completato", "Recuperato"].includes(d.status) && (
                    <div className="button-row">
                      <button
                        className="primary"
                        disabled={!d.exercises.length}
                        onClick={() => void begin(d)}
                      >
                        <Play size={16} />
                        {d.status === "Saltato"
                          ? "Recupera questa settimana"
                          : "Inizia"}
                      </button>
                      <button
                        onClick={() => {
                          setSkip(d);
                          setReason("Lavoro");
                        }}
                      >
                        Salta
                      </button>
                    </div>
                  )}
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <Empty title="Il tuo programma prende forma">
                Configura i quattro giorni e aggiungi i tuoi esercizi.
              </Empty>
            </Card>
          )}
          <Card className="row">
            <div>
              <h3>Allenamento libero</h3>
              <p className="muted">
                Storico separato, incluso nelle statistiche. Nessun premio per
                sessioni extra.
              </p>
            </div>
            <button onClick={() => setFree(true)}>Crea sessione</button>
          </Card>
          <Card>
            <h3>Versioni del programma</h3>
            {programs
              .slice()
              .sort((a, b) => b.effective.localeCompare(a.effective))
              .map((p) => (
                <div className="list-row" key={p.id}>
                  <div>
                    <b>{p.name}</b>
                    <p>
                      In vigore dal {p.effective} ·{" "}
                      {p.archived
                        ? "Archiviato"
                        : p.id === program?.id
                          ? "Attuale"
                          : "Versione conservata"}
                    </p>
                  </div>
                  {p.id !== program?.id && !p.archived && (
                    <button onClick={() => void put({ ...p, archived: true })}>
                      Archivia
                    </button>
                  )}
                </div>
              ))}
          </Card>
        </>
      )}
      {tab === "Storico" && (
        <Card>
          <h2>Ogni sessione conta</h2>
          {sessions
            .filter((s) => s.status !== "active")
            .sort((a, b) => b.startedAt - a.startedAt)
            .map((s) => (
              <button
                className="history-row"
                key={s.id}
                onClick={() => setView(s)}
              >
                <span className="history-icon">
                  <Dumbbell size={20} />
                </span>
                <div>
                  <b>{s.name}</b>
                  <p>
                    {s.date} · {s.free ? "Libero · " : ""}
                    {s.status === "cancelled"
                      ? "Annullato"
                      : duration((s.endedAt ?? s.startedAt) - s.startedAt)}
                  </p>
                </div>
                <strong>{fmt(volume(s.sets, catalog))} kg</strong>
                <ChevronRight size={18} />
              </button>
            ))}
          {!sessions.length && (
            <Empty title="Una pagina ancora da scrivere">
              Qui troverai le tue sessioni concluse.
            </Empty>
          )}
        </Card>
      )}
      {tab === "Statistiche" && <WorkoutStats sessions={sessions} />}{" "}
      {tab === "Catalogo" && <Catalog />}
      {editor && (
        <Modal
          title="Programma · nuova versione"
          onClose={() => setEditor(undefined)}
        >
          <Field label="Entrata in vigore">
            <input
              type="date"
              value={effective}
              required
              onChange={(e) => setEffective(e.target.value)}
            />
          </Field>
          <p className="muted">
            Ogni salvataggio conserva la versione precedente. Le sessioni attive
            mantengono la loro scheda.
          </p>
          {(editor as TrainingDay[]).map((d, i) => (
            <div className="editor-day" key={i}>
              <div className="form-grid">
                <Field label={"Giorno " + String.fromCharCode(65 + i)}>
                  <input
                    value={d.name}
                    onChange={(e) =>
                      setEditor(
                        editor.map((x: TrainingDay, j: number) =>
                          i === j ? { ...x, name: e.target.value } : x,
                        ),
                      )
                    }
                  />
                </Field>
                <Field label="Giorno settimana">
                  <select
                    value={d.weekday}
                    onChange={(e) =>
                      setEditor(
                        editor.map((x: TrainingDay, j: number) =>
                          i === j
                            ? { ...x, weekday: Number(e.target.value) }
                            : x,
                        ),
                      )
                    }
                  >
                    {weekdayNames.map((x, j) => (
                      <option value={j} key={x}>
                        {x}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
              {d.exercises.map((ex, j) => (
                <div className="plan-exercise" key={j}>
                  <div className="row">
                    <b>{catalog.find((e) => e.id === ex.exerciseId)?.name}</b>
                    <div className="button-row">
                      <button
                        aria-label="Sposta prima"
                        disabled={j === 0}
                        onClick={() => {
                          const copy = structuredClone(editor);
                          [copy[i].exercises[j - 1], copy[i].exercises[j]] = [
                            copy[i].exercises[j],
                            copy[i].exercises[j - 1],
                          ];
                          setEditor(copy);
                        }}
                      >
                        ↑
                      </button>
                      <button
                        aria-label="Rimuovi esercizio"
                        onClick={() => {
                          const copy = structuredClone(editor);
                          copy[i].exercises.splice(j, 1);
                          setEditor(copy);
                        }}
                      >
                        Rimuovi
                      </button>
                    </div>
                  </div>
                  <div className="form-grid">
                    {[
                      ["sets", "Serie", 1],
                      ["reps", "Ripetizioni per serie", 1],
                      ["rest", "Recupero (secondi)", 5],
                    ].map(([key, label, step]) => (
                      <Num
                        key={key}
                        label={String(label)}
                        value={(ex as any)[key]}
                        min={1}
                        step={Number(step)}
                        onChange={(n) => {
                          const copy = structuredClone(editor);
                          copy[i].exercises[j][key] = n ?? 1;
                          setEditor(copy);
                        }}
                      />
                    ))}
                    <Field label="Variante / macchina">
                      <input
                        value={ex.variant}
                        onChange={(e) => {
                          const copy = structuredClone(editor);
                          copy[i].exercises[j].variant = e.target.value;
                          setEditor(copy);
                        }}
                      />
                    </Field>
                    <Field label="Note">
                      <input
                        value={ex.notes}
                        onChange={(e) => {
                          const copy = structuredClone(editor);
                          copy[i].exercises[j].notes = e.target.value;
                          setEditor(copy);
                        }}
                      />
                    </Field>
                  </div>
                </div>
              ))}
              <Field label="Aggiungi esercizio">
                <select
                  value=""
                  onChange={(e) => {
                    if (!e.target.value) return;
                    const copy = structuredClone(editor);
                    copy[i].exercises.push({
                      exerciseId: e.target.value,
                      sets: 3,
                      reps: 10,
                      rest: 90,
                      notes: "",
                      variant: "",
                    });
                    setEditor(copy);
                  }}
                >
                  <option value="">Seleziona dal catalogo</option>
                  {catalog.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.name}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
          ))}
          <PdfImport
            catalog={catalog}
            onImport={(rows) => {
              const copy = structuredClone(editor);
              copy[0].exercises.push(...rows);
              setEditor(copy);
            }}
          />
          <button
            className="primary"
            onClick={async () => {
              if (
                !effective ||
                new Set(editor.map((d: TrainingDay) => d.weekday)).size !== 4 ||
                editor.some((d: TrainingDay) => !d.name.trim())
              ) {
                notify("Scegli quattro giorni distinti e un nome per ciascuno");
                return;
              }
              if (
                editor.some(
                  (d: TrainingDay) =>
                    new Set(
                      d.exercises.map((e) => e.exerciseId + "|" + e.variant),
                    ).size !== d.exercises.length,
                )
              ) {
                notify(
                  "Lo stesso esercizio richiede varianti distinte per essere inserito più volte.",
                );
                return;
              }
              await put(
                record("program_versions", {
                  name: "Ciclo · " + effective,
                  effective,
                  days: editor,
                  archived: false,
                }),
              );
              setEditor(undefined);
              notify("Nuova versione del programma salvata");
            }}
          >
            Salva nuova versione
          </button>
        </Modal>
      )}
      {skip && (
        <Modal title={"Salta " + skip.name} onClose={() => setSkip(undefined)}>
          <Field label="Motivazione">
            <select value={reason} onChange={(e) => setReason(e.target.value)}>
              {[
                "Lavoro",
                "Mancanza di tempo",
                "Malattia",
                "Infortunio",
                "Impegni personali",
                "Stanchezza",
                "Altro",
              ].map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </Field>
          <Field label="Note facoltative">
            <textarea id="absence-note" />
          </Field>
          <p>Puoi recuperarlo entro domenica di questa stessa settimana.</p>
          <button
            className="primary"
            onClick={async () => {
              await put(
                record(
                  "workout_absences",
                  {
                    date: skip.date,
                    week: weekKey(),
                    dayIndex: skip.index,
                    reason,
                    notes: (
                      document.getElementById(
                        "absence-note",
                      ) as HTMLTextAreaElement
                    ).value,
                  },
                  "absence:" + weekKey() + ":" + skip.index,
                ),
              );
              setSkip(undefined);
              notify("Assenza registrata");
            }}
          >
            Registra assenza
          </button>
        </Modal>
      )}
      {free && (
        <Modal title="Sessione libera" onClose={() => setFree(false)}>
          {catalog.map((e) => (
            <label className="check" key={e.id}>
              <input
                type="checkbox"
                checked={freeIds.includes(e.id)}
                onChange={(ev) =>
                  setFreeIds(
                    ev.target.checked
                      ? [...freeIds, e.id]
                      : freeIds.filter((id) => id !== e.id),
                  )
                }
              />
              {e.name}
            </label>
          ))}
          <button
            className="primary"
            disabled={!freeIds.length}
            onClick={() =>
              void startWorkout(
                "Allenamento libero",
                -1,
                freeIds.map((exerciseId) => ({
                  exerciseId,
                  sets: 3,
                  reps: 10,
                  rest: 90,
                  notes: "",
                  variant: "",
                })),
                true,
              ).then(() => setFree(false))
            }
          >
            Inizia sessione libera
          </button>
        </Modal>
      )}
      {(view || summary) && (
        <Modal
          title={summary ? "Allenamento concluso" : "Riepilogo sessione"}
          onClose={() => {
            setView(undefined);
            setSummary(undefined);
          }}
        >
          {summary ? (
            <>
              <div className="celebration">✦</div>
              <h2>Un passo in più.</h2>
              <p>
                {summary.xp} XP accreditati · {summary.zeni} Zeni accreditati
              </p>
              <p>
                {summary.records} record personali ·{" "}
                {summary.complete
                  ? "Scheda completata"
                  : "Sessione parziale salvata"}
              </p>
              <p className="muted">
                Livello {summary.levelBefore} → {summary.levelAfter}. I limiti
                giornalieri e settimanali sono già applicati.
              </p>
            </>
          ) : (
            view && (
              <>
                <p>
                  {view.date} ·{" "}
                  {duration((view.endedAt ?? view.startedAt) - view.startedAt)}{" "}
                  · {view.sets.filter((s) => s.done).length} serie completate
                </p>
                <h3>{fmt(volume(view.sets, catalog))} kg volume allenante</h3>
                <p>Riscaldamento: {fmt(volume(view.sets, catalog, true))} kg</p>
                {view.exercises.map((ex, i) => (
                  <div key={i}>
                    <h3>{catalog.find((e) => e.id === ex.exerciseId)?.name}</h3>
                    {view.sets
                      .filter((s) => s.exerciseId === ex.exerciseId)
                      .map((s, j) => (
                        <p key={s.id}>
                          {j + 1}. {s.weight ?? "—"} kg × {s.reps ?? "—"} rip.{" "}
                          {s.left != null || s.right != null
                            ? `S ${s.left ?? "—"} / D ${s.right ?? "—"}`
                            : ""}{" "}
                          · {s.type} · {s.done ? "Completata" : "Parziale"}{" "}
                          {s.notes}
                        </p>
                      ))}
                  </div>
                ))}
                <p>{view.notes}</p>
                <p>{view.interruptionReason}</p>
                <p className="muted">
                  Sessione conclusa: i dati non sono modificabili.
                </p>
              </>
            )
          )}
        </Modal>
      )}
    </>
  );
}

function Active({
  session: s,
  onFinished,
}: {
  session: Session;
  onFinished: (r: any) => void;
}) {
  const { notify } = useApp(),
    catalog = useCatalog(),
    history = useRecords("workout_sessions") as Session[];
  const [now, setNow] = useState(Date.now()),
    [finish, setFinish] = useState(false),
    [reason, setReason] = useState(""),
    [stats, setStats] = useState(false),
    [swap, setSwap] = useState(false),
    [undo, setUndo] = useState<Session>(),
    [busy, setBusy] = useState(false);
  const currentRef = useRef(s);
  currentRef.current = s;
  const soundRef = useRef<AudioContext | null>(null),
    lastAlarm = useRef<number | undefined>(undefined);
  const ex = s.exercises[s.cursor],
    definition = catalog.find((e) => e.id === ex.exerciseId)!,
    sets = s.sets.filter(
      (x) => x.exerciseId === ex.exerciseId && x.variant === ex.variant,
    );
  const previous = previousSets(history, ex.exerciseId, ex.variant);
  const remaining = timerRemaining(s.timer, now);
  const update = async (p: Partial<Session>, keepUndo = true) => {
    if (keepUndo) setUndo(structuredClone(currentRef.current));
    const next = { ...currentRef.current, ...p };
    currentRef.current = next;
    try {
      await put(next);
    } catch (e) {
      notify(String(e));
    }
  };
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 500);
    let lock: any;
    const wake = async () => {
      try {
        lock = await (navigator as any).wakeLock?.request("screen");
      } catch {}
    };
    void wake();
    document.addEventListener("visibilitychange", wake);
    return () => {
      clearInterval(t);
      void lock?.release();
      document.removeEventListener("visibilitychange", wake);
    };
  }, []);
  useEffect(() => {
    if (
      s.timer?.deadline &&
      remaining === 0 &&
      lastAlarm.current !== s.timer.deadline
    ) {
      lastAlarm.current = s.timer.deadline;
      navigator.vibrate?.([150, 80, 150]);
      try {
        const context = soundRef.current;
        if (context) {
          const osc = context.createOscillator(),
            gain = context.createGain();
          osc.connect(gain);
          gain.connect(context.destination);
          osc.frequency.value = 740;
          gain.gain.setValueAtTime(0.12, context.currentTime);
          gain.gain.exponentialRampToValueAtTime(
            0.001,
            context.currentTime + 0.5,
          );
          osc.start();
          osc.stop(context.currentTime + 0.5);
        }
      } catch {}
      notify("Recupero terminato");
    }
  }, [remaining, s.timer?.deadline]);
  const change = (id: string, key: string, value: any) =>
    void update({
      sets: currentRef.current.sets.map((x) =>
        x.id === id ? { ...x, [key]: value } : x,
      ),
    });
  const go = (cursor: number) => {
    const times = { ...s.exerciseTimes };
    times[ex.exerciseId] =
      (times[ex.exerciseId] ?? 0) + Date.now() - s.cursorSince;
    void update({ cursor, exerciseTimes: times, cursorSince: Date.now() });
  };
  const timer = (op: string) => {
    const old = s.timer ?? {
      deadline: null,
      remaining: ex.rest,
      planned: ex.rest,
      startedAt: null,
    };
    if (op === "start") {
      try {
        soundRef.current ??= new AudioContext();
        void soundRef.current.resume();
      } catch {}
      void update(
        {
          timer: {
            ...old,
            deadline: Date.now() + (remaining || ex.rest) * 1000,
            remaining: remaining || ex.rest,
            planned: old.planned || ex.rest,
            startedAt: old.startedAt ?? Date.now(),
          },
        },
        false,
      );
    } else if (op === "pause")
      void update({ timer: { ...old, deadline: null, remaining } }, false);
    else if (op === "reset")
      void update(
        {
          timer: {
            deadline: null,
            remaining: ex.rest,
            planned: ex.rest,
            startedAt: null,
          },
        },
        false,
      );
    else {
      const next = Math.max(0, remaining + (op === "plus" ? 15 : -15));
      void update(
        {
          timer: {
            ...old,
            deadline: old.deadline ? Date.now() + next * 1000 : null,
            remaining: next,
          },
        },
        false,
      );
    }
  };
  const done = s.sets.filter((x) => x.done).length;
  return (
    <>
      <Header
        eyebrow="SESSIONE IN CORSO · SALVATAGGIO AUTOMATICO"
        title={s.name}
      >
        <span className="pill">
          <Clock size={15} />
          {duration(now - s.startedAt)}
        </span>
      </Header>
      <div className="active-top">
        <Progress value={done / s.sets.length} />
        <span>
          {done}/{s.sets.length} serie
        </span>
        <button
          disabled={!undo}
          onClick={() => {
            if (undo) {
              void update(undo, false);
              setUndo(undefined);
            }
          }}
        >
          <Undo2 size={16} /> Annulla
        </button>
      </div>
      <div className="workout-layout">
        <div>
          <Card>
            <label className="check">
              <input
                type="checkbox"
                checked={s.warmup}
                onChange={(e) => void update({ warmup: e.target.checked })}
              />
              Riscaldamento effettuato
            </label>
            {s.warmup && (
              <input
                placeholder="Descrizione facoltativa"
                value={s.warmupNote}
                onChange={(e) => void update({ warmupNote: e.target.value })}
              />
            )}
          </Card>
          <Card className="active-exercise">
            <div className="row">
              <span className="eyebrow">
                ESERCIZIO {s.cursor + 1} DI {s.exercises.length}
              </span>
              <span className="tag">{definition?.muscle}</span>
            </div>
            <h2>{definition?.name ?? ex.exerciseId}</h2>
            <p className="muted">
              {ex.sets} serie × {ex.reps} ripetizioni · {ex.rest}s recupero ·{" "}
              {ex.variant || definition?.equipment}
            </p>
            {definition?.equipment === "Manubri" && (
              <p className="notice">
                Peso del singolo manubrio
                {definition.unilateral ? " · registra entrambi i lati" : ""}.
              </p>
            )}
            {definition?.equipment === "Corpo libero" && (
              <p className="notice">
                Registra solo il sovraccarico aggiunto; il peso corporeo non
                viene stimato.
              </p>
            )}
            <p>{ex.notes}</p>
            <div className="button-row">
              <button onClick={() => setStats(true)}>Ultime 5 sessioni</button>
              <button onClick={() => setSwap(true)}>Sostituisci</button>
              <button
                disabled={s.cursor === 0}
                onClick={() => {
                  const exercises = structuredClone(s.exercises);
                  [exercises[s.cursor - 1], exercises[s.cursor]] = [
                    exercises[s.cursor],
                    exercises[s.cursor - 1],
                  ];
                  void update({ exercises, cursor: s.cursor - 1 });
                }}
              >
                Sposta prima
              </button>
            </div>
            {sets.map((set, i) => {
              const prev = previous[0]?.sets.filter(
                (x) =>
                  x.exerciseId === ex.exerciseId && x.variant === ex.variant,
              )[i];
              return (
                <div
                  className={"set-row " + (set.done ? "set-done" : "")}
                  key={set.id}
                >
                  <div className="row">
                    <b>Serie {i + 1}</b>
                    <span className="muted">
                      Precedente:{" "}
                      {prev
                        ? `${prev.weight ?? "—"} kg × ${prev.reps ?? "—"}`
                        : "nessuna"}
                    </span>
                    <button
                      className={"set-check " + (set.done ? "checked" : "")}
                      aria-label={"Completa serie " + (i + 1)}
                      onClick={() => change(set.id, "done", !set.done)}
                    >
                      <Check size={20} />
                    </button>
                  </div>
                  <div className="set-values">
                    <Stepper
                      label="Peso (kg)"
                      value={set.weight}
                      step={definition?.increment ?? 2.5}
                      onChange={(n) => change(set.id, "weight", n)}
                    />
                    {definition?.unilateral ? (
                      <>
                        <Stepper
                          label="Rip. sinistra"
                          value={set.left}
                          onChange={(n) => change(set.id, "left", n)}
                        />
                        <Stepper
                          label="Rip. destra"
                          value={set.right}
                          onChange={(n) => change(set.id, "right", n)}
                        />
                      </>
                    ) : (
                      <Stepper
                        label="Ripetizioni"
                        value={set.reps}
                        onChange={(n) => change(set.id, "reps", n)}
                      />
                    )}
                  </div>
                  <details>
                    <summary>RPE, RIR, tipo e note</summary>
                    <div className="form-grid">
                      {definition?.unilateral && (
                        <>
                          <Num
                            label="Peso sinistro (kg, se diverso)"
                            value={set.leftWeight}
                            step={definition.increment}
                            onChange={(n) => change(set.id, "leftWeight", n)}
                          />
                          <Num
                            label="Peso destro (kg, se diverso)"
                            value={set.rightWeight}
                            step={definition.increment}
                            onChange={(n) => change(set.id, "rightWeight", n)}
                          />
                        </>
                      )}
                      <Num
                        label="RPE (1–10)"
                        min={1}
                        max={10}
                        value={set.rpe}
                        onChange={(n) => change(set.id, "rpe", n)}
                      />
                      <Num
                        label="RIR"
                        max={20}
                        value={set.rir}
                        onChange={(n) => change(set.id, "rir", n)}
                      />
                      <Field label="Tipologia">
                        <select
                          value={set.type}
                          onChange={(e) =>
                            change(set.id, "type", e.target.value)
                          }
                        >
                          {[
                            "Normale",
                            "Riscaldamento",
                            "Drop set",
                            "Rest-pause",
                          ].map((t) => (
                            <option key={t}>{t}</option>
                          ))}
                        </select>
                      </Field>
                      <Field label="Note serie">
                        <input
                          value={set.notes}
                          onChange={(e) =>
                            change(set.id, "notes", e.target.value)
                          }
                        />
                      </Field>
                    </div>
                  </details>
                </div>
              );
            })}
            <button
              className="wide"
              onClick={() =>
                void update({
                  sets: [
                    ...s.sets,
                    {
                      id: crypto.randomUUID(),
                      exerciseId: ex.exerciseId,
                      variant: ex.variant,
                      notes: "",
                      type: "Normale",
                      done: false,
                    },
                  ],
                })
              }
            >
              <Plus size={18} /> Aggiungi serie
            </button>
            <div className="exercise-nav">
              <button
                disabled={s.cursor === 0}
                onClick={() => go(s.cursor - 1)}
              >
                <ChevronLeft />
                Precedente
              </button>
              <button
                disabled={s.cursor === s.exercises.length - 1}
                onClick={() => go(s.cursor + 1)}
              >
                Successivo
                <ChevronRight />
              </button>
            </div>
          </Card>
        </div>
        <aside>
          <Card className="timer-card">
            <span className="eyebrow">IL TUO RECUPERO</span>
            <div className="timer-number">
              {duration((s.timer ? remaining : ex.rest) * 1000)}
            </div>
            <p>
              Previsto {ex.rest}s
              {s.timer?.startedAt
                ? " · Trascorso " + duration(now - s.timer.startedAt)
                : ""}
            </p>
            <div className="button-row">
              <button onClick={() => timer("minus")}>−15s</button>
              <button
                className="primary"
                onClick={() => timer(s.timer?.deadline ? "pause" : "start")}
              >
                {s.timer?.deadline ? "Pausa" : "Avvia"}
              </button>
              <button onClick={() => timer("plus")}>+15s</button>
            </div>
            <button className="text-button" onClick={() => timer("reset")}>
              Riavvia recupero
            </button>
            <p className="tiny">
              Su iOS il segnale a schermo bloccato non è garantito. Il tempo
              viene ricostruito alla riapertura.
            </p>
          </Card>
          <Card>
            <h3>La sessione</h3>
            {s.exercises.map((e, i) => (
              <button
                className={
                  "session-exercise " + (i === s.cursor ? "selected" : "")
                }
                key={i}
                onClick={() => go(i)}
              >
                <span>{i + 1}</span>
                {catalog.find((c) => c.id === e.exerciseId)?.name}
                <small>
                  {
                    s.sets.filter(
                      (x) => x.exerciseId === e.exerciseId && x.done,
                    ).length
                  }
                  /{s.sets.filter((x) => x.exerciseId === e.exerciseId).length}
                </small>
              </button>
            ))}
            <p className="muted">
              Tempo esercizio:{" "}
              {duration(
                (s.exerciseTimes[ex.exerciseId] ?? 0) + now - s.cursorSince,
              )}
            </p>
            <Field label="Note sessione">
              <textarea
                value={s.notes}
                onChange={(e) => void update({ notes: e.target.value })}
              />
            </Field>
            <button className="primary wide" onClick={() => setFinish(true)}>
              Concludi allenamento
            </button>
          </Card>
        </aside>
      </div>
      {finish && (
        <Modal title="Concludi la sessione" onClose={() => setFinish(false)}>
          <p>
            {s.sets.filter((x) => !x.done).length} serie non confermate su{" "}
            {s.sets.length}.
          </p>
          <p>
            I valori parziali vengono conservati. Dopo la conclusione la
            sessione non sarà modificabile.
          </p>
          <Field label="Motivo dell'interruzione (facoltativo)">
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </Field>
          <div className="button-row">
            <button
              className="primary"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  const r = await finishWorkout(
                    currentRef.current,
                    catalog,
                    reason,
                  );
                  onFinished(r);
                } catch (e) {
                  notify(String(e));
                } finally {
                  setBusy(false);
                }
              }}
            >
              Salva e concludi
            </button>
            <button
              className="danger"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                await update({
                  status: "cancelled",
                  endedAt: Date.now(),
                  interruptionReason: reason,
                });
                setBusy(false);
                notify("Sessione annullata e conservata nello storico");
              }}
            >
              Annulla sessione
            </button>
          </div>
        </Modal>
      )}
      {stats && (
        <Modal
          title="Confronto sessioni precedenti"
          onClose={() => setStats(false)}
        >
          {previous.length ? (
            previous.map((p) => (
              <div key={p.id}>
                <h3>{p.date}</h3>
                {p.sets
                  .filter(
                    (x) =>
                      x.exerciseId === ex.exerciseId &&
                      x.variant === ex.variant,
                  )
                  .map((x, i) => (
                    <p key={x.id}>
                      Serie {i + 1}: {x.weight ?? "—"} kg × {x.reps ?? "—"} ·
                      RPE {x.rpe ?? "—"} · {x.type}
                    </p>
                  ))}
              </div>
            ))
          ) : (
            <p>Nessuna sessione per questa variante.</p>
          )}
        </Modal>
      )}
      {swap && (
        <Modal title="Sostituzione temporanea" onClose={() => setSwap(false)}>
          <p>
            Lo storico resta separato per esercizio e variante. La scheda
            originale viene conservata.
          </p>
          {catalog
            .filter(
              (e) =>
                definition?.alternatives.includes(e.id) ||
                e.muscle === definition?.muscle,
            )
            .filter(
              (e) =>
                e.id !== ex.exerciseId &&
                !s.exercises.some((x) => x.exerciseId === e.id),
            )
            .map((e) => (
              <button
                className="wide"
                key={e.id}
                onClick={() => {
                  const exercises = structuredClone(s.exercises);
                  exercises[s.cursor] = {
                    ...ex,
                    exerciseId: e.id,
                    variant: "",
                  };
                  void update({
                    exercises,
                    sets: s.sets.map((x) =>
                      x.exerciseId === ex.exerciseId
                        ? {
                            ...x,
                            exerciseId: e.id,
                            variant: "",
                            weight: undefined,
                            reps: undefined,
                            left: undefined,
                            right: undefined,
                            done: false,
                          }
                        : x,
                    ),
                  });
                  setSwap(false);
                }}
              >
                {e.name}
              </button>
            ))}
        </Modal>
      )}
    </>
  );
}

function Catalog() {
  const catalog = useCatalog(),
    { notify } = useApp();
  const [query, setQuery] = useState(""),
    [edit, setEdit] = useState<any>();
  return (
    <>
      <div className="toolbar">
        <input
          placeholder="Cerca esercizio o muscolo"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button
          className="primary"
          onClick={() =>
            setEdit({
              name: "",
              muscle: "Petto",
              equipment: "Bilanciere",
              increment: 2.5,
              limbs: 1,
              description: "",
              alternatives: [],
              unilateral: false,
            })
          }
        >
          Nuovo esercizio
        </button>
      </div>
      <div className="catalog-grid">
        {catalog
          .filter((e) =>
            (e.name + e.muscle).toLowerCase().includes(query.toLowerCase()),
          )
          .map((e) => (
            <Card key={e.id}>
              <div className="exercise-illustration">
                <Dumbbell size={42} />
              </div>
              <span className="eyebrow">
                {e.muscle} · {e.equipment}
              </span>
              <h3>{e.name}</h3>
              <p>{e.description}</p>
              <p className="muted">
                ID: {e.id} · incremento {e.increment} kg
              </p>
              <button onClick={() => setEdit(e)}>Configura</button>
            </Card>
          ))}
      </div>
      {edit && (
        <Modal title="Catalogo esercizi" onClose={() => setEdit(undefined)}>
          <Field label="Nome">
            <input
              value={edit.name}
              onChange={(e) => setEdit({ ...edit, name: e.target.value })}
            />
          </Field>
          <Field label="Muscolo primario">
            <input
              value={edit.muscle}
              onChange={(e) => setEdit({ ...edit, muscle: e.target.value })}
            />
          </Field>
          <Field label="Attrezzatura">
            <select
              value={edit.equipment}
              onChange={(e) => setEdit({ ...edit, equipment: e.target.value })}
            >
              {[
                "Bilanciere",
                "Manubri",
                "Macchina",
                "Cavo",
                "Corpo libero",
              ].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </Field>
          <Num
            label="Incremento kg"
            min={0.1}
            step={0.5}
            value={edit.increment}
            onChange={(n) => setEdit({ ...edit, increment: n ?? 1 })}
          />
          <Num
            label="Arti simultanei (volume manubri)"
            min={1}
            max={2}
            value={edit.limbs}
            onChange={(n) => setEdit({ ...edit, limbs: n ?? 1 })}
          />
          <label className="check">
            <input
              type="checkbox"
              checked={edit.unilateral}
              onChange={(e) =>
                setEdit({ ...edit, unilateral: e.target.checked })
              }
            />
            Unilaterale · registra i due lati
          </label>
          <Field label="Descrizione">
            <textarea
              value={edit.description}
              onChange={(e) =>
                setEdit({ ...edit, description: e.target.value })
              }
            />
          </Field>
          <button
            className="primary"
            onClick={async () => {
              if (!edit.name.trim() || edit.increment <= 0) return;
              await put(record("exercise_catalog", edit, edit.id));
              setEdit(undefined);
              notify("Esercizio salvato");
            }}
          >
            Salva esercizio
          </button>
        </Modal>
      )}
    </>
  );
}
function WorkoutStats({ sessions }: { sessions: Session[] }) {
  const catalog = useCatalog(),
    absences = useRecords("workout_absences");
  const [from, setFrom] = useState(dayKey().slice(0, 7) + "-01"),
    [to, setTo] = useState(dayKey()),
    [otherFrom, setOtherFrom] = useState(""),
    [otherTo, setOtherTo] = useState("");
  const completed = sessions.filter(
      (s) => s.status === "completed" && s.date >= from && s.date <= to,
    ),
    compare = sessions.filter(
      (s) =>
        s.status === "completed" && s.date >= otherFrom && s.date <= otherTo,
    );
  const muscle = catalog.reduce<Record<string, number>>((acc, e) => {
    acc[e.muscle] =
      (acc[e.muscle] ?? 0) +
      completed
        .flatMap((s) => s.sets)
        .filter(
          (s) => s.exerciseId === e.id && s.done && s.type !== "Riscaldamento",
        ).length;
    return acc;
  }, {});
  return (
    <>
      <Card>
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
          <Field label="Confronta dal">
            <input
              type="date"
              value={otherFrom}
              onChange={(e) => setOtherFrom(e.target.value)}
            />
          </Field>
          <Field label="Confronta al">
            <input
              type="date"
              value={otherTo}
              onChange={(e) => setOtherTo(e.target.value)}
            />
          </Field>
        </div>
        <div className="metric-grid">
          <div>
            <strong>{completed.length}</strong>
            <p>Sessioni · confronto {compare.length}</p>
          </div>
          <div>
            <strong>
              {fmt(completed.reduce((n, s) => n + volume(s.sets, catalog), 0))}{" "}
              kg
            </strong>
            <p>
              Volume · confronto{" "}
              {fmt(compare.reduce((n, s) => n + volume(s.sets, catalog), 0))} kg
            </p>
          </div>
        </div>
        <Chart
          label="Volume allenante / sessione (kg)"
          points={completed
            .sort((a, b) => a.date.localeCompare(b.date))
            .map((s) => ({ date: s.date, value: volume(s.sets, catalog) }))}
        />
      </Card>
      <MuscleMap sessions={completed} catalog={catalog} />
      <div className="two-columns">
        <Card>
          <h2>Serie per gruppo muscolare</h2>
          {Object.entries(muscle).map(([m, n]) => (
            <div className="list-row" key={m}>
              <span>{m}</span>
              <b>{n}</b>
            </div>
          ))}
          <p className="tiny">
            Conteggio del muscolo primario. Il totale del volume conta ogni
            serie una sola volta.
          </p>
        </Card>
        <Card>
          <h2>Assenze e motivazioni</h2>
          {absences
            .filter((a) => a.date >= from && a.date <= to)
            .map((a) => (
              <div className="list-row" key={a.id}>
                <span>{a.date}</span>
                <b>{a.reason}</b>
              </div>
            ))}
          <p className="muted">
            Le assenze recuperate rimangono nel registro delle motivazioni.
          </p>
        </Card>
      </div>
    </>
  );
}
