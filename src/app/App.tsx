import {
  Component,
  lazy,
  Suspense,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  House,
  Dumbbell,
  Utensils,
  Activity,
  Ellipsis,
  WifiOff,
  Check,
  Download,
  LockKeyhole,
} from "lucide-react";
import { useLiveQuery } from "dexie-react-hooks";
import { db, seed, put, record, setSetting } from "../database/db";
import { useMeta, AppContext } from "./context";
import { AvatarEditor, initialAvatar } from "../features/saiyan/Creator";
import { Card, Field, Header } from "../components/UI";
import Home from "../features/home/Home";
import { rollover, applyInactivity, highLevel } from "../services/workout";
import { startSync } from "../sync/cloud";
import { registerSW } from "virtual:pwa-register";
import LocalLock from "../components/LocalLock";
const Workout = lazy(() => import("../features/workout/Workout"));
const Nutrition = lazy(() => import("../features/nutrition/Nutrition"));
const Body = lazy(() => import("../features/body/Body"));
const Settings = lazy(() => import("../features/settings/Settings"));
const Saiyan = lazy(() => import("../features/saiyan/Saiyan"));
const navigation = [
  { name: "Home", icon: House },
  { name: "Allenamento", icon: Dumbbell },
  { name: "Alimentazione", icon: Utensils },
  { name: "Fisico", icon: Activity },
  { name: "Altro", icon: Ellipsis },
];
export default function App() {
  const [ready, setReady] = useState(false),
    [error, setError] = useState(""),
    [page, setPage] = useState(location.hash.slice(1) || "Home"),
    [message, setMessage] = useState(""),
    [online, setOnline] = useState(navigator.onLine),
    [update, setUpdate] = useState<() => void>();
  const onboarded = useMeta("onboarded", false),
    theme = useMeta("theme", "dark"),
    accent = useMeta("accent", "#b8ec86");
  const pending = useLiveQuery(() => db.queue.count()) ?? 0;
  const pinConfig = useMeta("pin", null);
  const [unlocked, setUnlocked] = useState(false);
  const [install, setInstall] = useState<any>();
  useEffect(() => {
    void seed()
      .then(() => setReady(true))
      .catch((e) => setError(String(e)));
    const offline = () => setOnline(navigator.onLine);
    window.addEventListener("online", offline);
    window.addEventListener("offline", offline);
    const hash = () =>
      setPage(decodeURIComponent(location.hash.slice(1)) || "Home");
    window.addEventListener("hashchange", hash);
    const installListener = (e: Event) => {
      e.preventDefault();
      setInstall(e);
    };
    window.addEventListener("beforeinstallprompt", installListener);
    const rejection = (e: PromiseRejectionEvent) => {
      setMessage("Operazione non salvata: " + String(e.reason));
    };
    window.addEventListener("unhandledrejection", rejection);
    let interval = setInterval(() => {
      if (!document.hidden)
        void rollover()
          .then(() => applyInactivity())
          .then(highLevel)
          .catch((e) => setMessage(String(e)));
    }, 60000);
    const stop = startSync();
    const swUpdate = registerSW({
      onNeedRefresh() {
        setUpdate(() => () => void swUpdate(true));
      },
      onOfflineReady() {
        setMessage("App pronta per l’utilizzo offline");
      },
    });
    return () => {
      window.removeEventListener("online", offline);
      window.removeEventListener("offline", offline);
      window.removeEventListener("hashchange", hash);
      window.removeEventListener("beforeinstallprompt", installListener);
      window.removeEventListener("unhandledrejection", rejection);
      clearInterval(interval);
      stop();
    };
  }, []);
  useEffect(() => {
    if (ready && onboarded)
      void rollover()
        .then(() => applyInactivity())
        .then(highLevel)
        .catch((e) => setMessage(String(e)));
  }, [ready, onboarded]);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.setProperty("--accent", accent);
  }, [theme, accent]);
  useEffect(() => {
    if (message) {
      const t = setTimeout(() => setMessage(""), 6000);
      return () => clearTimeout(t);
    }
  }, [message]);
  const navigate = (s: string) => {
    location.hash = s;
    setPage(s);
    window.scrollTo(0, 0);
  };
  if (error)
    return (
      <main>
        <h1>Archivio locale non disponibile</h1>
        <p>{error}</p>
        <p>
          Verifica spazio e autorizzazioni del browser. I dati non vengono
          cancellati.
        </p>
      </main>
    );
  if (!ready)
    return (
      <div className="loading">
        MATTIA GYM <span>Preparazione archivio locale…</span>
      </div>
    );
  if (onboarded && pinConfig && !unlocked)
    return <LocalLock config={pinConfig} onUnlock={() => setUnlocked(true)} />;
  return (
    <AppContext.Provider value={{ notify: setMessage, navigate }}>
      <ErrorBoundary>
        {!onboarded ? (
          <Onboarding />
        ) : (
          <div className="app-shell">
            <aside className="sidebar">
              <a href="#Home" className="brand">
                <div className="brand-mark">
                  M<span>4</span>
                </div>
                <div>
                  MATTIA<span>GYM / 4.0</span>
                </div>
              </a>
              <div className="sidebar-label">IL TUO QUOTIDIANO</div>
              <nav>
                {navigation.map(({ name, icon: Icon }) => (
                  <button
                    key={name}
                    onClick={() => navigate(name)}
                    className={
                      page === name || (page === "Saiyan" && name === "Home")
                        ? "active"
                        : ""
                    }
                  >
                    <Icon size={21} />
                    {name}
                    {page === name && <i />}
                  </button>
                ))}
              </nav>
              <div className="sidebar-bottom">
                <div className="sidebar-note">
                  <span>✦</span>
                  <b>
                    La tua evoluzione
                    <br />
                    comincia da qui.
                  </b>
                  <p>Un allenamento alla volta.</p>
                </div>
                <p className="local-status">
                  <span className={online ? "status-dot" : ""}>
                    {online ? <Check size={14} /> : <WifiOff size={14} />}
                  </span>
                  {online ? "Archivio locale pronto" : "Modalità offline"}
                </p>
                <small>{pending} operazioni cloud pendenti</small>
              </div>
            </aside>
            <div className="content-shell">
              <header className="topbar">
                <a href="#Home" className="mobile-brand">
                  MATTIA <b>GYM 4.0</b>
                </a>
                <span className="desktop-top-label">
                  ALLENAMENTO. EQUILIBRIO. EVOLUZIONE.
                </span>
                <div className="topbar-right">
                  {pinConfig && (
                    <button
                      className="icon-button"
                      aria-label="Blocca app"
                      onClick={() => setUnlocked(false)}
                    >
                      <LockKeyhole size={18} />
                    </button>
                  )}
                  <span className="local-pill">
                    {online ? <Check size={14} /> : <WifiOff size={14} />}{" "}
                    {online ? "Salvataggio locale" : "Offline"}
                  </span>
                  {install && (
                    <button
                      aria-label="Installa app"
                      className="icon-button"
                      onClick={() => void install.prompt()}
                    >
                      <Download size={18} />
                    </button>
                  )}
                  <span className="profile-initial">M</span>
                </div>
              </header>
              {update && (
                <div className="update-banner">
                  <span>
                    Nuova versione pronta. I dati locali sono conservati.
                  </span>
                  <button onClick={update}>Aggiorna app</button>
                </div>
              )}
              <main>
                <Suspense
                  fallback={<div className="loading">Caricamento…</div>}
                >
                  {page === "Allenamento" ? (
                    <Workout />
                  ) : page === "Alimentazione" ? (
                    <Nutrition />
                  ) : page === "Fisico" ? (
                    <Body />
                  ) : page === "Altro" ? (
                    <Settings />
                  ) : page === "Saiyan" ? (
                    <Saiyan />
                  ) : (
                    <Home />
                  )}
                </Suspense>
              </main>
            </div>
            <nav className="bottom-nav">
              {navigation.map(({ name, icon: Icon }) => (
                <button
                  key={name}
                  className={
                    page === name || (page === "Saiyan" && name === "Home")
                      ? "active"
                      : ""
                  }
                  onClick={() => navigate(name)}
                >
                  <Icon size={21} />
                  <span>{name}</span>
                </button>
              ))}
            </nav>
          </div>
        )}
        {message && (
          <div role="status" className="toast" onClick={() => setMessage("")}>
            {message}
          </div>
        )}
        <div id="print-report" />
      </ErrorBoundary>
    </AppContext.Provider>
  );
}
function Onboarding() {
  const [avatar, setAvatar] = useState(initialAvatar),
    [step, setStep] = useState(0),
    [weekdays, setWeekdays] = useState([0, 1, 3, 4]),
    [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <div className="onboarding">
      <div className="onboard-brand">
        MATTIA GYM <b>4.0</b>
        <span>LA TUA EVOLUZIONE QUOTIDIANA</span>
      </div>
      <Header
        eyebrow={"PRIMO ACCESSO · " + (step + 1) + " DI 2"}
        title={
          step === 0
            ? "Ogni percorso ha un protagonista."
            : "Quattro giorni. Un impegno con te."
        }
      />
      <p className="muted">
        {step === 0
          ? "Crea il tuo personaggio originale. Potrai cambiarlo quando vuoi."
          : "Configura i giorni una sola volta. Gli esercizi e i dati personali si possono aggiungere dopo."}
      </p>
      {step === 0 ? (
        <AvatarEditor value={avatar} onChange={setAvatar} />
      ) : (
        <Card>
          {weekdays.map((day, i) => (
            <Field key={i} label={"Allenamento " + String.fromCharCode(65 + i)}>
              <select
                value={day}
                onChange={(e) =>
                  setWeekdays(
                    weekdays.map((x, j) =>
                      i === j ? Number(e.target.value) : x,
                    ),
                  )
                }
              >
                {[
                  "Lunedì",
                  "Martedì",
                  "Mercoledì",
                  "Giovedì",
                  "Venerdì",
                  "Sabato",
                  "Domenica",
                ].map((d, j) => (
                  <option value={j} key={d}>
                    {d}
                  </option>
                ))}
              </select>
            </Field>
          ))}
          <p>
            I tuoi dati rimangono nel browser. Configura un backup dopo il primo
            accesso.
          </p>
        </Card>
      )}
      {error && <p className="warning">{error}</p>}
      <div className="button-row">
        {step === 1 && <button onClick={() => setStep(0)}>Indietro</button>}
        <button
          className="primary"
          disabled={busy}
          onClick={async () => {
            if (step === 0) {
              setStep(1);
              return;
            }
            if (new Set(weekdays).size !== 4) {
              setError("Scegli quattro giorni diversi.");
              return;
            }
            setBusy(true);
            try {
              await db.transaction(
                "rw",
                db.records,
                db.queue,
                db.meta,
                async () => {
                  await put(record("avatar_profile", avatar, "avatar"));
                  await put(
                    record("program_versions", {
                      name: "Il mio primo ciclo",
                      effective: new Date().toLocaleDateString("sv-SE"),
                      archived: false,
                      days: weekdays.map((weekday, i) => ({
                        name: "Giorno " + String.fromCharCode(65 + i),
                        weekday,
                        exercises: [],
                      })),
                    }),
                  );
                  await setSetting("onboarded", true);
                },
              );
              location.hash = "Home";
            } catch (e) {
              setError(String(e));
            } finally {
              setBusy(false);
            }
          }}
        >
          {step === 0 ? "Continua" : "Entra nella tua Home"}
        </button>
      </div>
    </div>
  );
}
class ErrorBoundary extends Component<
  { children: ReactNode },
  { error: string }
> {
  state = { error: "" };
  static getDerivedStateFromError(e: Error) {
    return { error: e.message };
  }
  render() {
    return this.state.error ? (
      <main>
        <h1>Impossibile aprire questa schermata</h1>
        <p>{this.state.error}</p>
        <p>I dati locali sono conservati.</p>
        <button onClick={() => location.reload()}>Riapri l'app</button>
      </main>
    ) : (
      this.props.children
    );
  }
}
