import { Suspense, useState } from "react";
import { useApp, useMeta, useRecords } from "../../app/context";
import { Card, Header, Modal, Progress, Tabs } from "../../components/UI";
import { Avatar, AvatarEditor, initialAvatar } from "./Creator";
import {
  defaultGame,
  levelFromXP,
  shop,
  transformations,
} from "../../config/game";
import { put, record } from "../../database/db";
import { buy, claimRest } from "../../services/workout";
import { fmt, dayKey } from "../../utils/date";
export default function Saiyan() {
  const { notify } = useApp();
  const avatars = useRecords("avatar_profile"),
    avatar = avatars[0];
  const xp = useRecords("xp_transactions"),
    zeni = useRecords("zeni_transactions"),
    inventory = useRecords("avatar_inventory"),
    equipment = useRecords("avatar_equipment")[0];
  const [tab, setTab] = useState("Evoluzione"),
    [edit, setEdit] = useState<any>(),
    [preview, setPreview] = useState<any>(),
    [rarity, setRarity] = useState("Tutte");
  const net = Math.max(
      0,
      xp.reduce((n, t) => n + t.amount, 0),
    ),
    level = levelFromXP(net),
    balance = zeni.reduce((n, t) => n + t.amount, 0);
  const savedGame = useMeta("game", defaultGame),
    maxLevel = useMeta("maxLevel", 1);
  const cfg = { ...defaultGame, ...savedGame };
  const allowed = cfg.transformLevelLock
    ? level.level
    : Math.max(level.level, maxLevel);
  const transformation =
    transformations.find(
      (t) => t[0] === equipment?.transformation && t[1] <= allowed,
    ) ?? transformations[0];
  const [item, setItem] = useState<(typeof shop)[number]>();
  const sessions = useRecords("workout_sessions");
  const missions = useRecords("missions"),
    progress = useRecords("mission_progress");
  const monthly = missions.find((m) => m.period === dayKey().slice(0, 7)),
    monthlyProgress = progress.find((m) => m.missionId === monthly?.id);
  const [busy, setBusy] = useState(false);
  const equip = async (data: any) => {
    await put(
      record(
        "avatar_equipment",
        { ...equipment, ...data },
        equipment?.id ?? "equipment",
      ),
    );
    notify("Equipaggiamento aggiornato");
  };
  const model = {
    ...avatar,
    ...(equipment?.outfit ? { outfit: equipment.outfit } : {}),
    ...(equipment?.hair != null ? { hair: equipment.hair } : {}),
    accessory: equipment?.accessory,
    ...(transformation[1] > 1 ? { hairColor: transformation[3] } : {}),
    ...preview,
  };
  return (
    <>
      <Header eyebrow="IL TUO PERCORSO, LA TUA ENERGIA" title="Universo Saiyan">
        <span className="pill">{fmt(balance)} Zeni</span>
      </Header>
      <div className="saiyan-layout">
        <Card className={"character-card env-" + avatar?.environment}>
          <div className="row">
            <span className="pill">LIVELLO {level.level}</span>
            <button onClick={() => setEdit({ ...initialAvatar, ...avatar })}>
              Personalizza
            </button>
          </div>
          <Suspense fallback={<p>Caricamento 3D…</p>}>
            <Avatar
              profile={model}
              large
              color={preview?.aura ?? equipment?.aura ?? transformation[3]}
            />
          </Suspense>
          <h2>{avatar?.name || "Il tuo guerriero"}</h2>
          <p>{transformation[0]}</p>
          <div className="scouter">
            POTENZA VIRTUALE{" "}
            <strong>{fmt((100 + 2 * net) * transformation[2])}</strong>
          </div>
          <Progress value={level.progress} />
          <p className="muted">
            {fmt(level.current)} / {fmt(level.required)} XP ·{" "}
            {fmt(level.required - level.current)} al prossimo livello
          </p>
          <p className="tiny">Statistiche simboliche di gioco.</p>
          <div className="virtual-stats">
            {[
              [
                "Forza",
                Math.round(
                  Math.log1p(
                    sessions
                      .filter((s) => s.status === "completed")
                      .flatMap((s) => s.sets)
                      .reduce((n, s) => n + (s.weight ?? 0) * (s.reps ?? 0), 0),
                  ) * 10,
                ),
              ],
              [
                "Resistenza",
                sessions
                  .filter((s) => s.status === "completed")
                  .reduce(
                    (n, s) => n + s.sets.filter((x: any) => x.done).length,
                    0,
                  ),
              ],
              ["Disciplina", xp.filter((t) => t.amount > 0).length],
              ["Recupero", xp.filter((t) => t.id.startsWith("rest:")).length],
            ].map(([label, value]) => (
              <div key={label}>
                <span>{label}</span>
                <b>{value}</b>
              </div>
            ))}
          </div>
          <button
            onClick={() =>
              void equip({
                outfit: null,
                aura: null,
                hair: null,
                accessory: false,
              })
            }
          >
            Equipaggiamento iniziale
          </button>
        </Card>
        <div>
          <Tabs
            values={["Evoluzione", "Negozio", "Missioni", "Registro"]}
            value={tab}
            onChange={setTab}
          />
          {tab === "Evoluzione" && (
            <Card>
              <h2>Oltre i tuoi limiti</h2>
              <p className="muted">
                Le trasformazioni si conquistano con il livello.
              </p>
              <div className="evolution-tree">
                {transformations.map((t) => (
                  <button
                    key={t[0]}
                    className={
                      "evolution " + (t[1] <= allowed ? "unlocked" : "locked")
                    }
                    disabled={t[1] > allowed}
                    onClick={() => void equip({ transformation: t[0] })}
                  >
                    <i
                      style={{
                        background: t[1] <= allowed ? t[3] : "var(--line)",
                      }}
                    />
                    <div>
                      <b>{t[1] <= allowed ? t[0] : "Sagoma · " + t[0]}</b>
                      <span>
                        Livello {t[1]} · {fmt(t[2])}×
                      </span>
                    </div>
                    {t[0] === transformation[0] && (
                      <span className="tag">Attiva</span>
                    )}
                  </button>
                ))}
              </div>
            </Card>
          )}
          {tab === "Negozio" && (
            <>
              <Tabs
                values={["Tutte", "Comune", "Raro", "Epico", "Leggendario"]}
                value={rarity}
                onChange={setRarity}
              />
              <div className="shop-grid">
                {shop
                  .filter((i) => rarity === "Tutte" || i.rarity === rarity)
                  .map((i) => {
                    const owned = inventory.some((x) => x.assetId === i.id);
                    return (
                      <Card key={i.id}>
                        <div
                          className="item-silhouette"
                          style={{ color: i.color }}
                        >
                          ✦
                        </div>
                        <span className="eyebrow">
                          {i.rarity} · {i.category}
                        </span>
                        <h3>{i.name}</h3>
                        <p>{owned ? "Posseduto" : fmt(i.price) + " Zeni"}</p>
                        <button
                          onClick={() => {
                            setPreview(
                              i.category === "Completi"
                                ? { outfit: i.color }
                                : i.category === "Aure"
                                  ? { aura: i.color }
                                  : i.category === "Capigliature"
                                    ? { hair: 5 }
                                    : { accessory: true },
                            );
                            setItem(i);
                          }}
                        >
                          {owned ? "Equipaggia" : "Anteprima"}
                        </button>
                      </Card>
                    );
                  })}
              </div>
              {preview && (
                <button
                  onClick={() => {
                    setPreview(undefined);
                    setItem(undefined);
                  }}
                >
                  Chiudi anteprima
                </button>
              )}
              {item && (
                <Card>
                  <h3>{item.name}</h3>
                  <button
                    className="primary"
                    disabled={
                      busy ||
                      (!inventory.some((x) => x.assetId === item.id) &&
                        balance < item.price)
                    }
                    onClick={async () => {
                      setBusy(true);
                      try {
                        if (!inventory.some((x) => x.assetId === item.id))
                          await buy(item.id);
                        const data = preview?.aura
                          ? { aura: preview.aura }
                          : preview;
                        await equip(data);
                        setItem(undefined);
                        setPreview(undefined);
                      } catch (e) {
                        notify(String(e));
                      } finally {
                        setBusy(false);
                      }
                    }}
                  >
                    {inventory.some((x) => x.assetId === item.id)
                      ? "Conferma equipaggiamento"
                      : "Conferma acquisto · " + fmt(item.price) + " Zeni"}
                  </button>
                </Card>
              )}
            </>
          )}
          {tab === "Missioni" && (
            <Card>
              <h2>La costanza è energia</h2>
              <div className="list-row">
                <div>
                  <b>Il tuo allenamento</b>
                  <p>
                    Completa la sessione programmata. Fino a {cfg.dailyMission}{" "}
                    XP missione, una volta al giorno.
                  </p>
                </div>
                <span className="tag">Sport</span>
              </div>
              <div className="list-row">
                <div>
                  <b>Diario significativo</b>
                  <p>
                    Registra almeno 3 pasti distinti · {cfg.nutrition} XP, una
                    volta al giorno.
                  </p>
                </div>
                <span>
                  {xp.some((t) => t.id === "nutrition:" + dayKey())
                    ? "Completata"
                    : "In corso"}
                </span>
              </div>
              <div className="list-row">
                <div>
                  <b>Quattro passi avanti</b>
                  <p>
                    Completa i quattro giorni della settimana · fino a{" "}
                    {cfg.week} XP.
                  </p>
                </div>
              </div>
              <div className="list-row">
                <div>
                  <b>Recuperare è allenarsi</b>
                  <p>
                    Registra il riposo solo nei giorni senza allenamento ·{" "}
                    {cfg.rest}
                    XP.
                  </p>
                </div>
                <button
                  onClick={() =>
                    void claimRest().then(() =>
                      notify(
                        "Riposo verificato; premio assegnato se previsto oggi",
                      ),
                    )
                  }
                >
                  Registra riposo
                </button>
              </div>
              <div className="list-row">
                <div>
                  <b>Costanza mensile</b>
                  <p>
                    {monthlyProgress?.count ?? 0} /{" "}
                    {monthly?.target ??
                      Math.min(
                        cfg.monthlyTargetCap,
                        cfg.monthlyTargetBase +
                          Math.floor(level.level / 10) * 2,
                      )}{" "}
                    sessioni previste · fino a{" "}
                    {monthly?.reward ?? cfg.monthlyMission} XP. Target fissato
                    al primo allenamento del mese in base al livello.
                  </p>
                </div>
                <span className="tag">
                  {xp.some(
                    (t) =>
                      t.id === "reward:mission-month:" + dayKey().slice(0, 7),
                  )
                    ? "Completata"
                    : "Mensile"}
                </span>
              </div>
              <p className="muted">
                Nessuna penalità per missioni non completate. Si applicano i
                limiti giornalieri e settimanali. Allenamenti liberi esclusi
                dalle missioni di costanza.
              </p>
            </Card>
          )}
          {tab === "Registro" && (
            <Card>
              <h2>Registro energia</h2>
              {xp
                .slice()
                .reverse()
                .map((t) => (
                  <div className="list-row" key={t.id}>
                    <div>
                      <b>{t.reason}</b>
                      <p>{t.date}</p>
                    </div>
                    <strong>
                      {t.amount > 0 ? "+" : ""}
                      {t.amount} XP
                    </strong>
                  </div>
                ))}
              {!xp.length && (
                <p>La tua storia comincia dal primo allenamento.</p>
              )}
            </Card>
          )}
        </div>
      </div>
      {edit && (
        <Modal title="Il tuo personaggio" onClose={() => setEdit(undefined)}>
          <AvatarEditor value={edit} onChange={setEdit} />
          <button
            className="primary"
            onClick={async () => {
              await put(record("avatar_profile", edit, avatar?.id ?? "avatar"));
              setEdit(undefined);
              notify("Personaggio salvato");
            }}
          >
            Salva aspetto
          </button>
        </Modal>
      )}
    </>
  );
}
