import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { useApp, useMeta, useRecords } from "../../app/context";
import { Card, Header, Field, Num, Modal, Tabs } from "../../components/UI";
import { db, put, record, setSetting } from "../../database/db";
import {
  download,
  exportBackup,
  restoreBackup,
  validateBackup,
  csvExport,
} from "../../services/backup";
import { defaultGame } from "../../config/game";
import { dayKey, fmt } from "../../utils/date";
import { cloud, sync } from "../../sync/cloud";
import { createPin } from "../../services/pin";
export default function Settings() {
  const [newPin, setNewPin] = useState("");
  const pinConfigured = useMeta("pin", null);
  const { notify } = useApp();
  const theme = useMeta("theme", "dark"),
    accent = useMeta("accent", "#b8ec86"),
    game = useMeta("game", defaultGame),
    lastSync = useMeta("lastSync", null),
    syncError = useMeta("syncError", null),
    cloudBytes = useMeta("cloudBytes", 0),
    queue = useLiveQuery(() => db.queue.toArray()) ?? [];
  const records = useRecords();
  const [tab, setTab] = useState("Preferenze"),
    [gameEdit, setGameEdit] = useState({ ...defaultGame, ...game }),
    [backup, setBackup] = useState<string>(),
    [backupCount, setBackupCount] = useState(0),
    [busy, setBusy] = useState(false),
    [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [query, setQuery] = useState(""),
    [kind, setKind] = useState(""),
    [from, setFrom] = useState(dayKey().slice(0, 7) + "-01"),
    [to, setTo] = useState(dayKey()),
    [suspension, setSuspension] = useState<any>(),
    [healthEdit, setHealthEdit] = useState<any>(),
    [importConfirm, setImportConfirm] = useState<any>();
  const [storage, setStorage] = useState<any>();
  const suspensions = useRecords("suspensions");
  const run = async (fn: () => Promise<any>, message: string) => {
    setBusy(true);
    try {
      await fn();
      notify(message);
    } catch (e) {
      notify(String(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <Header eyebrow="IL TUO SPAZIO PERSONALE" title="Altro" />
      <Tabs
        values={[
          "Preferenze",
          "Dati e backup",
          "Cloud",
          "Salute",
          "Ricerca",
          "Informazioni",
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === "Preferenze" && (
        <>
          <Card>
            <h2>Fallo tuo</h2>
            <div className="form-grid">
              <Field label="Tema">
                <select
                  value={theme}
                  onChange={(e) => void setSetting("theme", e.target.value)}
                >
                  <option value="dark">Scuro</option>
                  <option value="light">Chiaro</option>
                  <option value="saiyan">Saiyan</option>
                </select>
              </Field>
              <Field label="Colore accento">
                <input
                  type="color"
                  value={accent}
                  onChange={(e) => void setSetting("accent", e.target.value)}
                />
              </Field>
            </div>
          </Card>
          <Card>
            <h2>Recupero protetto</h2>
            <p>
              Una sospensione dichiarata per malattia o infortunio esclude le
              relative giornate dal decadimento degli XP.
            </p>
            <button
              onClick={() =>
                setSuspension({
                  from: dayKey(),
                  to: dayKey(),
                  reason: "Malattia",
                })
              }
            >
              Registra sospensione
            </button>
            {suspensions.map((s) => (
              <p key={s.id}>
                {s.from} – {s.to} · {s.reason}
              </p>
            ))}
          </Card>
          <Card>
            <h2>Blocco locale facoltativo</h2>
            <p>
              Il PIN blocca soltanto l'interfaccia: non cifra il database e non
              sostituisce la sicurezza del dispositivo. Per recuperarlo serve
              rimuovere la voce “pin” nei metadati IndexedDB dagli strumenti del
              browser, senza eliminare l'archivio.
            </p>
            <Field label="Nuovo PIN di sei cifre">
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={newPin}
                onChange={(e) => setNewPin(e.target.value)}
              />
            </Field>
            <div className="button-row">
              <button
                disabled={newPin.length !== 6 || busy}
                onClick={() =>
                  void run(async () => {
                    await setSetting("pin", await createPin(newPin));
                    setNewPin("");
                  }, "PIN attivato")
                }
              >
                Conferma PIN
              </button>
              {pinConfigured && (
                <button onClick={() => void setSetting("pin", null)}>
                  Disattiva PIN
                </button>
              )}
            </div>
          </Card>
          <Card>
            <h2>Regole di gioco configurabili</h2>
            <p className="muted">
              Valori iniziali proposti, non canonici. La modifica vale per i
              prossimi accrediti. Gli acquisti e le transazioni già registrati
              restano conservati.
            </p>
            <div className="form-grid">
              {Object.entries(gameEdit)
                .filter(([, v]) => typeof v === "number")
                .map(([key, v]) => (
                  <Num
                    key={key}
                    label={key}
                    value={v as number}
                    step={key === "decayRate" ? 0.0005 : 1}
                    onChange={(n) =>
                      setGameEdit({ ...gameEdit, [key]: n ?? 0 })
                    }
                  />
                ))}
            </div>
            <label className="check">
              <input
                type="checkbox"
                checked={gameEdit.decayEnabled}
                onChange={(e) =>
                  setGameEdit({ ...gameEdit, decayEnabled: e.target.checked })
                }
              />
              Confermo il decadimento per inattività dopo 14 giorni
            </label>
            <label className="check">
              <input
                type="checkbox"
                checked={gameEdit.transformLevelLock}
                onChange={(e) =>
                  setGameEdit({
                    ...gameEdit,
                    transformLevelLock: e.target.checked,
                  })
                }
              />
              Confermo il blocco temporaneo delle forme sotto il livello
              richiesto
            </label>
            <p className="tiny">
              Il normale riposo programmato è escluso. Le sospensioni dichiarate
              proteggono i giorni indicati.
            </p>
            <button
              className="primary"
              onClick={() =>
                void setSetting("game", gameEdit).then(() =>
                  notify("Regole confermate"),
                )
              }
            >
              Conferma regole
            </button>
          </Card>
        </>
      )}
      {tab === "Dati e backup" && (
        <>
          <Card>
            <h2>Una copia della tua storia</h2>
            <p>
              Backup JSON con verifica SHA-256, fotografie escluse. Il file
              contiene dati personali in chiaro: conservalo in un luogo privato.
            </p>
            <div className="button-row">
              <button
                className="primary"
                disabled={busy}
                onClick={() =>
                  void run(
                    async () =>
                      download(
                        "mattia-gym-backup-" + dayKey() + ".json",
                        await exportBackup(),
                      ),
                    "Backup esportato",
                  )
                }
              >
                Esporta backup completo
              </button>
              <label className="button">
                Importa backup
                <input
                  type="file"
                  accept=".json"
                  hidden
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file)
                      void run(async () => {
                        const text = await file.text();
                        const data = await validateBackup(text);
                        setBackupCount(data.records.length);
                        setBackup(text);
                      }, "Integrità verificata. Controlla il ripristino.");
                    e.target.value = "";
                  }}
                />
              </label>
            </div>
            <p className="muted">
              Il ripristino unisce i dati, conserva le foto locali e preferisce
              i record locali di pari versione. Prima di importare viene salvata
              una copia di sicurezza locale.
            </p>
          </Card>
          <Card>
            <h2>Esportazione per periodo</h2>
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
            <div className="button-row">
              <button
                onClick={() =>
                  void csvExport(from, to, [
                    "workout_sessions",
                    "food_entries",
                    "body_measurements",
                  ]).then((csv) =>
                    download(
                      "mattia-gym-" + from + "-" + to + ".csv",
                      csv,
                      "text/csv;charset=utf-8",
                    ),
                  )
                }
              >
                Esporta CSV
              </button>
              <button
                onClick={() => {
                  const rows = records.filter(
                    (r) =>
                      [
                        "workout_sessions",
                        "food_entries",
                        "body_measurements",
                      ].includes(r.kind) &&
                      r.date >= from &&
                      r.date <= to,
                  );
                  const print = document.getElementById("print-report")!;
                  print.replaceChildren();
                  const h = document.createElement("h1");
                  h.textContent = "Mattia Gym 4.0 · " + from + " / " + to;
                  print.append(h);
                  rows.forEach((r) => {
                    const p = document.createElement("p");
                    p.textContent =
                      r.date +
                      " · " +
                      r.kind +
                      " · " +
                      (r.name ?? r.meal ?? r.weight + " kg");
                    print.append(p);
                  });
                  window.print();
                }}
              >
                Stampa / salva PDF
              </button>
            </div>
          </Card>
          <Card>
            <h2>Spazio sul dispositivo</h2>
            <button
              onClick={() =>
                void navigator.storage?.estimate().then(setStorage)
              }
            >
              Verifica spazio
            </button>
            <button
              onClick={() =>
                void navigator.storage
                  ?.persist?.()
                  .then((ok) =>
                    notify(
                      ok
                        ? "Persistenza concessa"
                        : "Persistenza non concessa dal browser",
                    ),
                  )
              }
            >
              Richiedi persistenza locale
            </button>
            {storage && (
              <p>
                {fmt(storage.usage / 1048576, 1)} MB utilizzati di{" "}
                {fmt(storage.quota / 1048576)} MB concessi dal browser.
              </p>
            )}
            <p className="muted">
              Lo storico non viene eliminato automaticamente per liberare
              spazio.
            </p>
          </Card>
        </>
      )}
      {tab === "Cloud" && (
        <>
          <Card>
            <h2>Cloud privato</h2>
            <span className="pill">
              {cloud ? "Configurato" : "Da configurare"}
            </span>
            <p>
              Supabase gratuito opzionale. Nessuna registrazione pubblica
              nell'app. Crea un solo utente nel tuo progetto e applica le regole
              SQL incluse nel repository.
            </p>
            {cloud ? (
              <>
                <div className="form-grid">
                  <Field label="Email privata">
                    <input
                      type="email"
                      autoComplete="username"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </Field>
                  <Field label="Password">
                    <input
                      type="password"
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                  </Field>
                </div>
                <div className="button-row">
                  <button
                    disabled={busy}
                    onClick={() =>
                      void run(async () => {
                        const { error } = await cloud!.auth.signInWithPassword({
                          email,
                          password,
                        });
                        if (error) throw error;
                        setPassword("");
                        await sync();
                      }, "Accesso e sincronizzazione completati")
                    }
                  >
                    Accedi
                  </button>
                  <button
                    onClick={() =>
                      void run(async () => {
                        const { error } = await cloud!.auth.signOut({
                          scope: "global",
                        });
                        if (error) throw error;
                      }, "Sessioni cloud revocate")
                    }
                  >
                    Revoca tutte le sessioni
                  </button>
                </div>
              </>
            ) : (
              <p className="notice">
                Configura VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY prima della
                build. Mai inserire chiavi amministrative.
              </p>
            )}
            <div className="list-row">
              <span>Ultima sincronizzazione</span>
              <b>
                {lastSync
                  ? new Date(lastSync).toLocaleString("it-IT")
                  : "Mai eseguita"}
              </b>
            </div>
            <div className="list-row">
              <span>Operazioni pendenti</span>
              <b>{queue.length}</b>
            </div>
            <div className="list-row">
              <span>Dati applicativi cloud stimati</span>
              <b>{fmt(cloudBytes / 1048576, 2)} MB / 500 MB piano gratuito</b>
            </div>
            {cloudBytes > 450 * 1048576 && (
              <p className="warning">
                Spazio applicativo stimato quasi esaurito. Controlla la
                dashboard Supabase per la quota effettiva.
              </p>
            )}
            {syncError && <p className="warning">{syncError}</p>}
            {queue
              .filter((q) => q.error)
              .map((q) => (
                <p className="tiny" key={q.id}>
                  {q.recordId} · {q.attempts} tentativi · {q.error}
                </p>
              ))}
            <button
              className="primary"
              disabled={!cloud || busy || !navigator.onLine}
              onClick={() => void run(sync, "Sincronizzazione completata")}
            >
              Sincronizza / ripristina dal cloud
            </button>
            <p className="tiny">
              Sincronizzazione automatica ogni 30 secondi e al ritorno online
              con app visibile. Foto escluse. Il contatore non include indici,
              metadati o altre tabelle Supabase.
            </p>
          </Card>
        </>
      )}
      {tab === "Salute" && (
        <>
          <Card>
            <h2>Apple Salute e Watch</h2>
            <p>
              Safari e una PWA non accedono direttamente a HealthKit. Puoi
              importare un JSON preparato da Comandi Rapidi usando lo schema
              documentato. Non è attiva alcuna connessione automatica con Apple
              Watch.
            </p>
            <div className="button-row">
              <label className="button">
                Importa JSON Apple Salute
                <input
                  type="file"
                  accept=".json"
                  hidden
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file)
                      void run(async () => {
                        const data = JSON.parse(await file.text());
                        if (!Array.isArray(data) || data.length > 50000)
                          throw Error("Formato non valido");
                        for (const d of data) {
                          if (
                            !/^\d{4}-\d{2}-\d{2}$/.test(d.date) ||
                            !d.externalId ||
                            typeof d.externalId !== "string"
                          )
                            throw Error("Data o externalId mancante");
                          for (const [k, v] of Object.entries(d)) {
                            if (
                              k !== "date" &&
                              k !== "externalId" &&
                              (typeof v !== "number" ||
                                !Number.isFinite(v) ||
                                v < 0)
                            )
                              throw Error("Valore non valido: " + k);
                          }
                        }
                        setImportConfirm(data);
                      }, "File validato. Conferma la provenienza.");
                    e.target.value = "";
                  }}
                />
              </label>
              <button
                onClick={() =>
                  setHealthEdit({
                    date: dayKey(),
                    active: undefined,
                    resting: undefined,
                    steps: undefined,
                    source: "Manuale",
                  })
                }
              >
                Inserimento manuale separato
              </button>
            </div>
          </Card>
          <Card>
            <h3>Dati registrati</h3>
            {records
              .filter((r) => r.kind === "health_imports")
              .sort((a, b) => b.date.localeCompare(a.date))
              .slice(0, 30)
              .map((r) => (
                <div className="list-row" key={r.id}>
                  <div>
                    <b>
                      {r.date} · {r.source}
                    </b>
                    <p>
                      Attive {fmt(r.active)} kcal · Riposo {fmt(r.resting)} kcal
                      · Passi {fmt(r.steps)}
                    </p>
                  </div>
                  {r.source === "Manuale" ? (
                    <button onClick={() => setHealthEdit(r)}>Modifica</button>
                  ) : (
                    <span className="tag">Importato · immutabile</span>
                  )}
                </div>
              ))}
          </Card>
        </>
      )}
      {tab === "Ricerca" && (
        <Card>
          <h2>Cerca nella tua storia</h2>
          <div className="form-grid">
            <Field label="Testo, esercizio, alimento o note">
              <input value={query} onChange={(e) => setQuery(e.target.value)} />
            </Field>
            <Field label="Categoria">
              <select value={kind} onChange={(e) => setKind(e.target.value)}>
                <option value="">Tutte</option>
                {Array.from(new Set(records.map((r) => r.kind)))
                  .sort()
                  .map((k) => (
                    <option key={k}>{k}</option>
                  ))}
              </select>
            </Field>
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
          {records
            .filter(
              (r) =>
                (!kind || r.kind === kind) &&
                (!r.date || (r.date >= from && r.date <= to)) &&
                JSON.stringify(r).toLowerCase().includes(query.toLowerCase()),
            )
            .slice(0, 100)
            .map((r) => (
              <details key={r.id}>
                <summary>
                  {r.date ?? r.updatedAt.slice(0, 10)} ·{" "}
                  {r.name ?? r.reason ?? r.kind}
                </summary>
                <pre>{JSON.stringify(r, null, 2)}</pre>
              </details>
            ))}
        </Card>
      )}
      {tab === "Informazioni" && (
        <Card>
          <span className="eyebrow">MATTIA GYM / 4.0</span>
          <h2>La tua evoluzione quotidiana.</h2>
          <p>
            Applicazione personale con salvataggio locale. Geometrie, icone di
            app e suoni sintetizzati originali; icone interfaccia Lucide ISC.
          </p>
          <h3>Installazione su iPhone</h3>
          <p>
            Apri il sito HTTPS in Safari, condividi, poi “Aggiungi alla
            schermata Home”. Dopo il primo caricamento online le funzioni locali
            e il personaggio sono disponibili offline.
          </p>
          <h3>Fonti</h3>
          <p>
            <a
              href="https://world.openfoodfacts.org/terms-of-use"
              target="_blank"
              rel="noreferrer"
            >
              Open Food Facts · ODbL
            </a>
            . Catalogo essenziale USDA verificato (3 alimenti, pubblico dominio
            / CC0). CREA non incluso; i prodotti commerciali richiedono verifica
            dell'etichetta.
          </p>
          <h3>Limiti espliciti</h3>
          <p>
            Notifiche push e promemoria esterni, OCR dei PDF scansionati,
            riconoscimento AI dei pasti e avatar GLB professionali non sono
            implementati in questa versione. Il rapporto di copertura nel
            repository distingue funzioni disponibili e lavoro restante.
          </p>
          <p className="tiny">
            Nessun dato Apple Watch simulato. Il database non è cifrato dal PIN.
            La protezione dipende dal dispositivo e dalle regole cloud.
          </p>
        </Card>
      )}
      {backup && (
        <Modal
          title="Conferma ripristino backup"
          onClose={() => setBackup(undefined)}
        >
          <p>
            Integrità verificata · {backupCount} record. Le fotografie sono
            escluse.
          </p>
          <button
            className="primary"
            disabled={busy}
            onClick={() =>
              void run(async () => {
                await db.meta.put({
                  id: "preRestoreBackup",
                  value: await exportBackup(),
                });
                await restoreBackup(backup);
                setBackup(undefined);
              }, "Ripristino completato")
            }
          >
            Conferma unione dei dati
          </button>
        </Modal>
      )}
      {suspension && (
        <Modal
          title="Sospendi gli obiettivi"
          onClose={() => setSuspension(undefined)}
        >
          <Field label="Dal">
            <input
              type="date"
              value={suspension.from}
              onChange={(e) =>
                setSuspension({ ...suspension, from: e.target.value })
              }
            />
          </Field>
          <Field label="Al">
            <input
              type="date"
              value={suspension.to}
              onChange={(e) =>
                setSuspension({ ...suspension, to: e.target.value })
              }
            />
          </Field>
          <Field label="Motivo">
            <select
              value={suspension.reason}
              onChange={(e) =>
                setSuspension({ ...suspension, reason: e.target.value })
              }
            >
              <option>Malattia</option>
              <option>Infortunio</option>
            </select>
          </Field>
          <button
            className="primary"
            onClick={() =>
              void run(async () => {
                if (suspension.from > suspension.to)
                  throw Error("Intervallo non valido");
                await put(record("suspensions", suspension));
                setSuspension(undefined);
              }, "Sospensione registrata")
            }
          >
            Conferma sospensione
          </button>
        </Modal>
      )}
      {healthEdit && (
        <Modal
          title="Dati salute manuali"
          onClose={() => setHealthEdit(undefined)}
        >
          <Field label="Data">
            <input
              type="date"
              value={healthEdit.date}
              onChange={(e) =>
                setHealthEdit({ ...healthEdit, date: e.target.value })
              }
            />
          </Field>
          {[
            ["active", "Calorie attive"],
            ["resting", "Calorie a riposo"],
            ["steps", "Passi"],
            ["distance", "Distanza (km)"],
            ["heartRate", "Frequenza cardiaca (bpm)"],
            ["restingHeartRate", "FC a riposo (bpm)"],
            ["sleep", "Sonno (ore)"],
            ["hrv", "HRV (ms)"],
            ["vo2max", "VO₂max"],
          ].map(([key, label]) => (
            <Num
              key={key}
              label={label}
              value={healthEdit[key]}
              onChange={(n) => setHealthEdit({ ...healthEdit, [key]: n })}
            />
          ))}
          <button
            className="primary"
            onClick={() =>
              void run(async () => {
                await put(
                  record(
                    "health_imports",
                    { ...healthEdit, source: "Manuale" },
                    healthEdit.id ?? "manual-health:" + healthEdit.date,
                  ),
                );
                setHealthEdit(undefined);
              }, "Dati manuali salvati")
            }
          >
            Salva dati manuali
          </button>
        </Modal>
      )}
      {importConfirm && (
        <Modal
          title="Conferma origine dei dati"
          onClose={() => setImportConfirm(undefined)}
        >
          <p>
            Importare {importConfirm.length} giornate? Confermi che provengono
            da Apple Salute. Gli importi sono deduplicati per externalId e non
            modificabili nell'interfaccia.
          </p>
          <button
            className="primary"
            onClick={() =>
              void run(async () => {
                await db.transaction("rw", db.records, db.queue, async () => {
                  for (const r of importConfirm) {
                    const id = "health:" + r.externalId;
                    if (!(await db.records.get(id)))
                      await put(
                        record(
                          "health_imports",
                          { ...r, source: "Apple Salute" },
                          id,
                        ),
                      );
                  }
                });
                setImportConfirm(undefined);
              }, "Dati importati")
            }
          >
            Conferma importazione
          </button>
        </Modal>
      )}
    </>
  );
}
