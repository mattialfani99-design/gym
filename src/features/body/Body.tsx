import { useEffect, useState } from "react";
import { Camera, Plus, Scale } from "lucide-react";
import { useApp, useRecords } from "../../app/context";
import {
  Card,
  Header,
  Field,
  Num,
  Modal,
  Chart,
  Stat,
  Tabs,
  ConfirmDelete,
} from "../../components/UI";
import { db, put, record, remove } from "../../database/db";
import { useLiveQuery } from "dexie-react-hooks";
import { dayKey, dayDiff, fmt } from "../../utils/date";
export default function Body() {
  const { notify } = useApp();
  const measures = useRecords("body_measurements").sort((a, b) =>
      a.date.localeCompare(b.date),
    ),
    goals = useRecords("physical_goals");
  const [tab, setTab] = useState("Progressi"),
    [edit, setEdit] = useState<any>(),
    [goal, setGoal] = useState<any>(),
    [del, setDel] = useState<any>(),
    [custom, setCustom] = useState("");
  const [range, setRange] = useState("Mese");
  const last = measures.at(-1),
    first = measures[0];
  const cutoff =
    {
      Settimana: 7,
      Mese: 31,
      Semestre: 183,
      Anno: 366,
      Biennio: 732,
      Tutto: Infinity,
    }[range] ?? Infinity;
  const filtered = measures.filter((m) => dayDiff(m.date, dayKey()) <= cutoff);
  const mean = measures.filter(
    (m) => dayDiff(m.date, dayKey()) < 7 && m.weight != null,
  );
  const activeGoal = goals.find((g) => !g.archived);
  return (
    <>
      <Header eyebrow="I RISULTATI, NEL TEMPO" title="Il tuo fisico">
        <button
          className="primary"
          onClick={() =>
            setEdit(
              measures.find((m) => m.date === dayKey()) ?? {
                date: dayKey(),
                weight: undefined,
                bodyFat: undefined,
                waist: undefined,
                chest: undefined,
                hips: undefined,
                arm: undefined,
                thigh: undefined,
                custom: {},
                notes: "",
              },
            )
          }
        >
          <Plus size={18} /> Registra misure
        </button>
      </Header>
      <Tabs
        values={["Progressi", "Fotografie", "Obiettivi"]}
        value={tab}
        onChange={setTab}
      />
      {tab === "Progressi" && (
        <>
          <div className="stats-strip">
            <Card>
              <Stat
                label="Ultimo peso"
                value={last?.weight}
                unit="kg"
                detail={last?.date ?? "Nessuna misurazione"}
              />
            </Card>
            <Card>
              <Stat
                label="Media ultimi 7 giorni"
                value={
                  mean.length
                    ? mean.reduce((n, m) => n + m.weight, 0) / mean.length
                    : null
                }
                unit="kg"
                detail={mean.length + " pesate disponibili"}
              />
            </Card>
            <Card>
              <Stat
                label="Variazione complessiva"
                value={
                  last?.weight != null && first?.weight != null
                    ? last.weight - first.weight
                    : null
                }
                unit="kg"
              />
            </Card>
          </div>
          <Card>
            <Tabs
              values={[
                "Settimana",
                "Mese",
                "Semestre",
                "Anno",
                "Biennio",
                "Tutto",
              ]}
              value={range}
              onChange={setRange}
            />
            <Chart
              label="Peso corporeo (kg)"
              points={filtered
                .filter((m) => m.weight != null)
                .map((m) => ({ date: m.date, value: m.weight }))}
            />
          </Card>
          <Card>
            <h2>Il diario delle misure</h2>
            {measures
              .slice()
              .reverse()
              .map((m) => (
                <div className="list-row" key={m.id}>
                  <div>
                    <b>{m.date}</b>
                    <p>
                      {fmt(m.weight, 1)} kg · Vita {fmt(m.waist, 1)} cm · Massa
                      grassa {fmt(m.bodyFat, 1)}%
                    </p>
                    <small>{m.notes}</small>
                  </div>
                  <button onClick={() => setEdit(structuredClone(m))}>
                    Dettagli
                  </button>
                </div>
              ))}
            {!measures.length && (
              <p className="muted">
                Aggiungi la tua prima misurazione. Una pesata ufficiale per
                giorno.
              </p>
            )}
          </Card>
        </>
      )}
      {tab === "Fotografie" && <Photos />}
      {tab === "Obiettivi" && (
        <>
          <Card>
            <div className="row">
              <h2>Il prossimo traguardo</h2>
              <button
                onClick={() =>
                  setGoal({
                    name: "",
                    phase: "Massa muscolare",
                    startWeight: last?.weight,
                    targetWeight: undefined,
                    from: dayKey(),
                    notes: "",
                  })
                }
              >
                Nuovo percorso
              </button>
            </div>
            {activeGoal ? (
              <>
                <h3>{activeGoal.name}</h3>
                <p>
                  {activeGoal.phase} · dal {activeGoal.from}
                </p>
                <p>
                  {fmt(activeGoal.startWeight, 1)} →{" "}
                  {fmt(activeGoal.targetWeight, 1)} kg
                </p>
                <p>
                  Progresso peso:{" "}
                  {last?.weight != null &&
                  activeGoal.targetWeight !== activeGoal.startWeight
                    ? fmt(
                        Math.max(
                          0,
                          Math.min(
                            100,
                            ((last.weight - activeGoal.startWeight) /
                              (activeGoal.targetWeight -
                                activeGoal.startWeight)) *
                              100,
                          ),
                        ),
                      ) + "%"
                    : "Dati insufficienti"}
                </p>
                <p className="tiny">
                  Indicatore riferito al peso obiettivo; non misura massa
                  muscolare o composizione.
                </p>
                <button
                  onClick={() =>
                    void put({
                      ...activeGoal,
                      archived: true,
                      endedAt: dayKey(),
                    })
                  }
                >
                  Concludi e archivia percorso
                </button>
              </>
            ) : (
              <p className="muted">
                Scegli massa muscolare, definizione o mantenimento.
              </p>
            )}
          </Card>
          <Card>
            <h3>Percorsi precedenti</h3>
            {goals
              .filter((g) => g.archived)
              .map((g) => (
                <div className="list-row" key={g.id}>
                  <div>
                    <b>{g.name}</b>
                    <p>
                      {g.phase} · {g.from} – {g.endedAt ?? "archiviato"}
                    </p>
                  </div>
                  <span>
                    {fmt(g.startWeight, 1)} → {fmt(g.targetWeight, 1)} kg
                  </span>
                </div>
              ))}
          </Card>
        </>
      )}
      {edit && (
        <Modal title="Misure corporee" onClose={() => setEdit(undefined)}>
          <Field label="Data della pesata ufficiale">
            <input
              type="date"
              value={edit.date}
              onChange={(e) => setEdit({ ...edit, date: e.target.value })}
            />
          </Field>
          <div className="form-grid">
            {[
              ["weight", "Peso (kg)"],
              ["bodyFat", "Massa grassa (%)"],
              ["waist", "Vita (cm)"],
              ["chest", "Torace (cm)"],
              ["hips", "Fianchi (cm)"],
              ["arm", "Braccio (cm)"],
              ["thigh", "Coscia (cm)"],
            ].map(([key, label]) => (
              <Num
                key={key}
                label={label}
                value={edit[key]}
                min={0}
                step={0.1}
                onChange={(n) => setEdit({ ...edit, [key]: n })}
              />
            ))}
            {Object.keys(edit.custom ?? {}).map((key) => (
              <Num
                key={key}
                label={key}
                step={0.1}
                value={edit.custom[key]}
                onChange={(n) =>
                  setEdit({ ...edit, custom: { ...edit.custom, [key]: n } })
                }
              />
            ))}
          </div>
          <div className="toolbar">
            <input
              placeholder="Nome misura personalizzata e unità"
              value={custom}
              onChange={(e) => setCustom(e.target.value)}
            />
            <button
              onClick={() => {
                if (custom.trim())
                  setEdit({
                    ...edit,
                    custom: { ...edit.custom, [custom]: undefined },
                  });
                setCustom("");
              }}
            >
              Aggiungi campo
            </button>
          </div>
          <Field label="Note">
            <textarea
              value={edit.notes}
              onChange={(e) => setEdit({ ...edit, notes: e.target.value })}
            />
          </Field>
          <button
            className="primary"
            onClick={async () => {
              if (
                !edit.date ||
                (edit.weight != null && (edit.weight <= 0 || edit.weight > 600))
              ) {
                notify("Verifica data e peso");
                return;
              }
              const id = "measurement:" + edit.date;
              const old = measures.find((m) => m.date === edit.date);
              if (edit.id && edit.id !== id) {
                notify("Per cambiare data crea una nuova misurazione");
                return;
              }
              await put(record("body_measurements", edit, old?.id ?? id));
              setEdit(undefined);
              notify("Misurazione salvata");
            }}
          >
            Salva misurazione
          </button>
          {edit.id && (
            <button
              className="danger"
              onClick={() => {
                setDel(edit);
                setEdit(undefined);
              }}
            >
              Elimina
            </button>
          )}
        </Modal>
      )}
      {goal && (
        <Modal title="Nuovo percorso fisico" onClose={() => setGoal(undefined)}>
          <Field label="Nome obiettivo">
            <input
              value={goal.name}
              onChange={(e) => setGoal({ ...goal, name: e.target.value })}
            />
          </Field>
          <Field label="Percorso">
            <select
              value={goal.phase}
              onChange={(e) => setGoal({ ...goal, phase: e.target.value })}
            >
              {["Massa muscolare", "Definizione", "Mantenimento"].map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </Field>
          <Num
            label="Peso iniziale (kg)"
            value={goal.startWeight}
            onChange={(n) => setGoal({ ...goal, startWeight: n })}
          />
          <Num
            label="Peso obiettivo (kg)"
            value={goal.targetWeight}
            onChange={(n) => setGoal({ ...goal, targetWeight: n })}
          />
          <p className="muted">
            Confermando archivi il percorso attuale. I fabbisogni non vengono
            modificati automaticamente.
          </p>
          <button
            className="primary"
            onClick={async () => {
              if (!goal.name || !goal.startWeight || !goal.targetWeight) return;
              await db.transaction("rw", db.records, db.queue, async () => {
                if (activeGoal)
                  await put({
                    ...activeGoal,
                    archived: true,
                    endedAt: dayKey(),
                  });
                await put(
                  record("physical_goals", { ...goal, archived: false }),
                );
              });
              setGoal(undefined);
            }}
          >
            Conferma nuovo percorso
          </button>
        </Modal>
      )}
      {del && (
        <ConfirmDelete
          label="la misurazione"
          onClose={() => setDel(undefined)}
          onDelete={() => remove(del)}
        />
      )}
    </>
  );
}
function Photos() {
  const photos =
      useLiveQuery(() => db.photos.orderBy("date").reverse().toArray()) ?? [],
    measures = useRecords("body_measurements"),
    { notify } = useApp();
  const [date, setDate] = useState(dayKey()),
    [view, setView] = useState("Frontale"),
    [selected, setSelected] = useState<string[]>([]),
    [urls, setUrls] = useState<Record<string, string>>({}),
    [del, setDel] = useState<any>();
  useEffect(() => {
    const u: Record<string, string> = {};
    photos.forEach((p) => (u[p.id] = URL.createObjectURL(p.blob)));
    setUrls(u);
    return () => Object.values(u).forEach(URL.revokeObjectURL);
  }, [photos]);
  const upload = async (file: File) => {
    try {
      const bitmap = await createImageBitmap(file);
      const ratio = Math.min(1, 1400 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(bitmap.width * ratio);
      canvas.height = Math.round(bitmap.height * ratio);
      canvas
        .getContext("2d")!
        .drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();
      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(Error("Compressione fallita"))),
          "image/jpeg",
          0.82,
        ),
      );
      await db.photos.put({ id: crypto.randomUUID(), date, view, blob });
      notify("Foto compressa e salvata solo su questo dispositivo");
    } catch (e) {
      notify(String(e));
    }
  };
  return (
    <>
      <Card>
        <div className="row">
          <h2>Stessa luce. Nuova prospettiva.</h2>
          <Camera />
        </div>
        <p>
          Fotografa tutto il corpo, fotocamera alla stessa altezza, stessa
          distanza e illuminazione. Ripeti la posa frontale, laterale e
          posteriore.
        </p>
        <p className="notice">
          Foto esclusivamente locali, escluse da cloud e backup normale.
          Cancellare i dati del browser o perdere il dispositivo può eliminarle
          definitivamente.
        </p>
        <div className="form-grid">
          <Field label="Data foto">
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </Field>
          <Field label="Vista">
            <select value={view} onChange={(e) => setView(e.target.value)}>
              {["Frontale", "Laterale", "Posteriore"].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </Field>
        </div>
        <label className="button primary">
          Aggiungi fotografia
          <input
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              if (e.target.files?.[0]) void upload(e.target.files[0]);
              e.target.value = "";
            }}
          />
        </label>
      </Card>
      {selected.length === 2 && (
        <Card>
          <h3>Confronto affiancato</h3>
          <div className="photo-comparison">
            {selected.map((id) => {
              const p = photos.find((p) => p.id === id)!;
              const m = measures.find((m) => m.date === p.date);
              return (
                <div key={id}>
                  <img src={urls[id]} alt={p.view} />
                  <b>
                    {p.date} · {p.view}
                  </b>
                  <p>
                    {fmt(m?.weight, 1)} kg · Vita {fmt(m?.waist, 1)} cm
                  </p>
                </div>
              );
            })}
          </div>
        </Card>
      )}
      <div className="photo-grid">
        {photos.map((p) => (
          <Card key={p.id}>
            <img src={urls[p.id]} alt={p.view + " " + p.date} />
            <p>
              {p.date} · {p.view}
            </p>
            <label className="check">
              <input
                type="checkbox"
                checked={selected.includes(p.id)}
                onChange={(e) =>
                  setSelected(
                    e.target.checked
                      ? [...selected.slice(-1), p.id]
                      : selected.filter((id) => id !== p.id),
                  )
                }
              />
              Confronta
            </label>
            <button className="danger" onClick={() => setDel(p)}>
              Elimina foto
            </button>
          </Card>
        ))}
      </div>
      {del && (
        <ConfirmDelete
          label="la foto locale"
          onClose={() => setDel(undefined)}
          onDelete={async () => {
            await db.photos.delete(del.id);
            setSelected(selected.filter((id) => id !== del.id));
          }}
        />
      )}
    </>
  );
}
