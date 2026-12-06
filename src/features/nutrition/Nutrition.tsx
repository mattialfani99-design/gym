import { useState, useEffect, useRef } from "react";
import { Plus, Utensils, GlassWater, Copy, Pencil, Trash2 } from "lucide-react";
import { useApp, useRecords, useToday } from "../../app/context";
import {
  Card,
  Header,
  Field,
  Num,
  Modal,
  Stat,
  Tabs,
  Empty,
  ConfirmDelete,
} from "../../components/UI";
import { all, put, record, remove, db } from "../../database/db";
import type { Food, RecordData } from "../../domain/types";
import { emptyNutrients, nutrientKeys } from "../../domain/types";
import { nutrition, energy } from "../../domain/metrics";
import { dayKey, fmt } from "../../utils/date";
import { barcodeFood, saveRecipe } from "../../services/food";
import { nutritionReward } from "../../services/workout";
import { matches } from "../../utils/search";
import NutritionInsights from "./NutritionInsights";
const meals = ["Colazione", "Pranzo", "Cena", "Spuntini"];
const labels: Record<string, string> = {
  kcal: "Calorie (kcal)",
  protein: "Proteine (g)",
  carbs: "Carboidrati (g)",
  fat: "Grassi (g)",
  fiber: "Fibre (g)",
  sugar: "Zuccheri (g)",
};
export default function Nutrition() {
  const today = useToday(),
    lastDay = useRef(today);
  const { notify } = useApp();
  const foods = useRecords("food_catalog") as Food[],
    entries = useRecords("food_entries"),
    water = useRecords("water_entries"),
    recipes = useRecords("recipes"),
    templates = useRecords("meal_templates"),
    health = useRecords("health_imports"),
    profile = useRecords("user_profile")[0];
  const [date, setDate] = useState(dayKey()),
    [tab, setTab] = useState("Diario"),
    [add, setAdd] = useState<string>(),
    [editEntry, setEditEntry] = useState<any>(),
    [editFood, setEditFood] = useState<any>(),
    [query, setQuery] = useState(""),
    [barcode, setBarcode] = useState(""),
    [basket, setBasket] = useState<
      { food: Food; grams: number; unit: string; quantity: number }[]
    >([]),
    [recipe, setRecipe] = useState<any>(),
    [recipeConfirm, setRecipeConfirm] = useState(false),
    [del, setDel] = useState<RecordData>(),
    [photo, setPhoto] = useState<string>(),
    [photoText, setPhotoText] = useState(""),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    if (date === lastDay.current) setDate(today);
    lastDay.current = today;
  }, [today]);
  useEffect(
    () => () => {
      if (photo) URL.revokeObjectURL(photo);
    },
    [photo],
  );
  const todays = entries.filter((e) => e.date === date);
  const { totals, missing } = nutrition(
    todays.map((e) => ({ nutrients: e.nutrients, grams: e.grams })),
  );
  const burned = energy(
    profile,
    health.find((h) => h.date === date),
  );
  const hydration = water
    .filter((e) => e.date === date)
    .reduce((n, e) => n + e.ml, 0);
  const [ml, setMl] = useState<number | undefined>(250);
  const results = foods
    .filter((f) =>
      matches(
        f.name + " " + (f.synonyms ?? "") + " " + (f.category ?? ""),
        query,
      ),
    )
    .sort(
      (a, b) =>
        Number(!!b.favorite) - Number(!!a.favorite) ||
        entries.filter((e) => e.foodId === b.id).length -
          entries.filter((e) => e.foodId === a.id).length,
    );
  const newFood = () =>
    setEditFood({
      name: "",
      nutrients: emptyNutrients(),
      source: "Inserimento manuale",
      state: "Crudo",
      unit: "g",
      portions: {},
      estimated: false,
    });
  const saveEntries = async () => {
    if (!basket.length) return;
    setBusy(true);
    try {
      await db.transaction("rw", db.records, db.queue, async () => {
        for (const b of basket) {
          if (!(b.grams > 0)) throw Error("Quantità non valida");
          await put(
            record("food_entries", {
              date,
              meal: add,
              foodId: b.food.id,
              name: b.food.name,
              grams: b.grams,
              nutrients: b.food.nutrients,
              source: b.food.source,
              state: b.food.state,
              estimated: b.food.estimated,
            }),
          );
        }
      });
      await nutritionReward(date);
      setBasket([]);
      setAdd(undefined);
      notify("Alimenti registrati");
    } catch (e) {
      notify(String(e));
    } finally {
      setBusy(false);
    }
  };
  const recipeSave = async () => {
    try {
      if (
        !recipe.name.trim() ||
        !recipe.ingredients.length ||
        !recipe.cookedWeight
      )
        throw Error("Completa nome, ingredienti e peso cotto");
      await saveRecipe(
        recipe.name,
        recipe.ingredients,
        recipe.cookedWeight,
        recipe.id,
      );
      setRecipe(undefined);
      setRecipeConfirm(false);
      notify("Ricetta salvata e registrazioni collegate ricalcolate");
    } catch (e) {
      notify(String(e));
    }
  };
  return (
    <>
      <Header eyebrow="NUTRI LA TUA EVOLUZIONE" title="Alimentazione">
        <input
          aria-label="Data diario"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
      </Header>
      <Tabs
        values={[
          "Diario",
          "Alimenti",
          "Ricette",
          "Pasti abituali",
          "Integratori",
          "Obiettivi e analisi",
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === "Obiettivi e analisi" && <NutritionInsights date={date} />}
      {tab === "Diario" && (
        <>
          <div className="nutrition-summary">
            <Card>
              <span className="eyebrow">ENERGIA DELLA GIORNATA</span>
              <div className="metric-grid">
                <Stat
                  label="Assunte"
                  value={totals.kcal}
                  unit="kcal"
                  detail={todays.length + " registrazioni"}
                />
                <Stat
                  label="Bruciate"
                  value={burned.burned}
                  unit="kcal"
                  detail={burned.source}
                />
                <Stat
                  label="Bilancio registrato"
                  value={
                    totals.kcal != null && burned.burned != null
                      ? totals.kcal - burned.burned
                      : null
                  }
                  unit="kcal"
                />
              </div>
              <div className="macro-grid">
                {["protein", "carbs", "fat"].map((k, i) => (
                  <div key={k}>
                    <i
                      style={{
                        background: ["#aee77e", "#e7b875", "#a7b9f1"][i],
                      }}
                    />
                    <b>{fmt(totals[k], 1)} g</b>
                    <span>{labels[k].split(" (")[0]}</span>
                  </div>
                ))}
              </div>
              <p className="tiny">
                Valori parziali: i pasti non registrati non sono considerati non
                consumati.{" "}
                {Object.keys(missing).length
                  ? "Alcuni nutrienti sono mancanti."
                  : ""}
              </p>
            </Card>
            <Card className="water-card">
              <GlassWater size={28} />
              <h3>Un sorso alla volta</h3>
              <div className="water-value">
                {fmt(hydration / 1000, 2)} <small>litri</small>
              </div>
              <Num
                label="Quantità acqua (ml)"
                value={ml}
                step={50}
                onChange={setMl}
              />
              <button
                onClick={() => {
                  if (ml && ml > 0)
                    void put(record("water_entries", { date, ml })).then(() =>
                      notify("Acqua registrata"),
                    );
                }}
              >
                Aggiungi acqua
              </button>
            </Card>
          </div>
          <div className="meals-grid">
            {meals.map((meal, i) => {
              const items = todays.filter((e) => e.meal === meal);
              const kcal = nutrition(
                items.map((e) => ({ nutrients: e.nutrients, grams: e.grams })),
              ).totals.kcal;
              return (
                <Card key={meal}>
                  <div className="row">
                    <div className="meal-title">
                      <span className="meal-icon">
                        {["☀", "◒", "☾", "✦"][i]}
                      </span>
                      <div>
                        <h3>{meal}</h3>
                        <span className="muted">
                          {items.length
                            ? fmt(kcal) + " kcal"
                            : "Nessuna registrazione"}
                        </span>
                      </div>
                    </div>
                    <button
                      className="icon-button"
                      aria-label={"Aggiungi " + meal}
                      onClick={() => {
                        setAdd(meal);
                        setBasket([]);
                      }}
                    >
                      <Plus />
                    </button>
                  </div>
                  {items.map((e) => (
                    <div className="food-entry" key={e.id}>
                      <div>
                        <b>{e.name}</b>
                        <p>
                          {fmt(e.grams, 1)} g · {e.state} ·{" "}
                          {e.estimated ? "Stimato" : "Registrato"}
                        </p>
                      </div>
                      <div>
                        <span>
                          {fmt(
                            e.nutrients.kcal == null
                              ? null
                              : (e.nutrients.kcal * e.grams) / 100,
                          )}{" "}
                          kcal
                        </span>
                        <button
                          aria-label={"Modifica " + e.name}
                          onClick={() => setEditEntry(e)}
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          aria-label={"Elimina " + e.name}
                          onClick={() => setDel(e)}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  ))}
                  {items.length > 0 && (
                    <div className="button-row">
                      <button
                        onClick={() =>
                          void put(
                            record("meal_templates", {
                              name: meal + " · " + date,
                              entries: items.map((e) => ({
                                foodId: e.foodId,
                                name: e.name,
                                grams: e.grams,
                                nutrients: e.nutrients,
                                source: e.source,
                                state: e.state,
                                estimated: e.estimated,
                              })),
                            }),
                          ).then(() => notify("Pasto salvato come modello"))
                        }
                      >
                        Salva modello
                      </button>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
          <Card>
            <h3>Dettaglio nutrienti registrati</h3>
            {Object.keys(totals).map((k) => (
              <div className="list-row" key={k}>
                <span>{labels[k] ?? k}</span>
                <b>
                  {fmt(totals[k], 1)}{" "}
                  {missing[k] ? (
                    <small className="warning"> · incompleto</small>
                  ) : (
                    ""
                  )}
                </b>
              </div>
            ))}
            <p className="muted">
              Micronutrienti disponibili solo se presenti nella fonte o inseriti
              manualmente. Il diario non diagnostica carenze.
            </p>
          </Card>
        </>
      )}
      {tab === "Alimenti" && (
        <>
          <div className="toolbar">
            <input
              placeholder="Cerca alimento, sinonimo"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button className="primary" onClick={newFood}>
              Alimento personale
            </button>
          </div>
          <Card>
            <div className="form-grid">
              <Field label="Codice a barre · Open Food Facts">
                <input
                  inputMode="numeric"
                  value={barcode}
                  onChange={(e) => setBarcode(e.target.value)}
                />
              </Field>
              <button
                disabled={!navigator.onLine || busy}
                onClick={async () => {
                  setBusy(true);
                  try {
                    const food = await barcodeFood(barcode);
                    setEditFood(food);
                  } catch (e) {
                    notify(String(e));
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                Cerca prodotto online
              </button>
            </div>
            <p className="tiny">
              Open Food Facts · ODbL. Controlla l'etichetta prima di salvare. I
              prodotti salvati sono disponibili offline.
            </p>
          </Card>
          <div className="catalog-grid">
            {results.map((f) => (
              <Card key={f.id}>
                <span className="eyebrow">{f.state}</span>
                <h3>{f.name}</h3>
                <p>
                  {fmt(f.nutrients.kcal)} kcal / 100 {f.unit}
                </p>
                <p className="tiny">
                  {f.source} · fonte:{" "}
                  {f.sourceUpdatedAt ?? "data non dichiarata"} · salvato{" "}
                  {f.updatedAt.slice(0, 10)}
                </p>
                <button onClick={() => setEditFood(f)}>
                  Visualizza / modifica
                </button>
              </Card>
            ))}
          </div>
          {!foods.length && (
            <Card>
              <Empty title="Il tuo catalogo personale">
                Inserisci un alimento o salva un prodotto tramite codice a
                barre. Nessun valore nutrizionale viene inventato.
              </Empty>
            </Card>
          )}
        </>
      )}
      {tab === "Ricette" && (
        <>
          <div className="section-title">
            <h2>La tua cucina</h2>
            <button
              className="primary"
              onClick={() =>
                setRecipe({
                  name: "",
                  ingredients: [],
                  cookedWeight: undefined,
                })
              }
            >
              Nuova ricetta
            </button>
          </div>
          <div className="catalog-grid">
            {recipes.map((r) => (
              <Card key={r.id}>
                <h3>{r.name}</h3>
                <p>
                  {r.ingredients.length} ingredienti · {fmt(r.cookedWeight)} g
                  cotti
                </p>
                <p>{fmt(r.nutrients.kcal)} kcal / 100 g</p>
                <button onClick={() => setRecipe(structuredClone(r))}>
                  Modifica ricetta
                </button>
              </Card>
            ))}
          </div>
        </>
      )}
      {tab === "Pasti abituali" && (
        <Card>
          <h2>Modelli e pasti precedenti</h2>
          {templates.map((t) => (
            <div className="list-row" key={t.id}>
              <div>
                <b>{t.name}</b>
                <p>{t.entries.length} alimenti</p>
              </div>
              <button
                onClick={() => {
                  setAdd("Pranzo");
                  setBasket(
                    t.entries.map((e: any) => ({
                      food: foods.find((f) => f.id === e.foodId) ?? {
                        ...e,
                        id: e.foodId,
                        unit: "g",
                        portions: {},
                      },
                      grams: e.grams,
                      quantity: e.grams,
                      unit: "g",
                    })),
                  );
                }}
              >
                Usa e modifica
              </button>
            </div>
          ))}
          <h3>Ripeti un pasto registrato</h3>
          {Array.from(new Set(entries.map((e) => e.date + "|" + e.meal)))
            .sort()
            .reverse()
            .slice(0, 30)
            .map((key) => {
              const [d, m] = key.split("|");
              return (
                <div className="list-row" key={key}>
                  <span>
                    {d} · {m}
                  </span>
                  <button
                    onClick={() => {
                      setAdd(m);
                      setBasket(
                        entries
                          .filter((e) => e.date === d && e.meal === m)
                          .map((e) => ({
                            food:
                              foods.find((f) => f.id === e.foodId) ??
                              ({
                                ...e,
                                id: e.foodId,
                                unit: "g",
                                portions: {},
                              } as Food),
                            grams: e.grams,
                            quantity: e.grams,
                            unit: "g",
                          })),
                      );
                    }}
                  >
                    <Copy size={16} />
                    Ripeti
                  </button>
                </div>
              );
            })}
        </Card>
      )}
      {tab === "Integratori" && <Supplements date={date} />}
      {add && (
        <Modal
          title={"Aggiungi · " + add}
          onClose={() => {
            setAdd(undefined);
            setPhoto(undefined);
            setPhotoText("");
          }}
        >
          <Field label="Pasto">
            <select value={add} onChange={(e) => setAdd(e.target.value)}>
              {meals.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </Field>
          <Field label="Data della registrazione">
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </Field>
          {new Date().getHours() < 4 && (
            <p className="notice">
              È dopo mezzanotte: verifica la data del pasto.
            </p>
          )}
          <input
            placeholder="Cerca nel catalogo offline"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="food-results">
            {results.map((f) => (
              <button
                key={f.id}
                onClick={() =>
                  setBasket([
                    ...basket,
                    { food: f, grams: 100, quantity: 100, unit: f.unit },
                  ])
                }
              >
                <span>{f.name}</span>
                <small>
                  {fmt(f.nutrients.kcal)} kcal /100{f.unit}
                </small>
                <Plus size={16} />
              </button>
            ))}
          </div>
          <div className="button-row">
            <button onClick={newFood}>Inserimento manuale / descrizione</button>
            <label className="button">
              Foto guidata
              <input
                type="file"
                accept="image/*"
                capture="environment"
                hidden
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    if (photo) URL.revokeObjectURL(photo);
                    setPhoto(URL.createObjectURL(file));
                  }
                }}
              />
            </label>
          </div>
          {photo && (
            <div className="photo-analysis">
              <img src={photo} alt="Pasto da descrivere" />
              <p>
                Analisi guidata sperimentale: nessun riconoscimento automatico.
                Identifica gli ingredienti e scegli quantità minime, medie e
                massime. La foto viene eliminata chiudendo l'analisi.
              </p>
              <Field label="Descrizione ingredienti e quantità">
                <textarea
                  value={photoText}
                  onChange={(e) => setPhotoText(e.target.value)}
                />
              </Field>
              <p>
                Intervallo indicativo del carrello:{" "}
                {fmt(
                  nutrition(
                    basket.map((b) => ({
                      nutrients: b.food.nutrients,
                      grams: b.grams * 0.8,
                    })),
                  ).totals.kcal,
                )}
                –
                {fmt(
                  nutrition(
                    basket.map((b) => ({
                      nutrients: b.food.nutrients,
                      grams: b.grams * 1.2,
                    })),
                  ).totals.kcal,
                )}{" "}
                kcal (±20% scelto convenzionalmente, non stimato dalla foto).
              </p>
              <button
                onClick={() => {
                  URL.revokeObjectURL(photo);
                  setPhoto(undefined);
                  setPhotoText("");
                }}
              >
                Elimina foto e continua
              </button>
            </div>
          )}
          {basket.map((b, i) => (
            <div className="basket-row" key={i}>
              <b>{b.food.name}</b>
              <div className="form-grid">
                <Num
                  label={"Quantità " + b.food.name}
                  value={b.quantity}
                  onChange={(n) =>
                    setBasket(
                      basket.map((x, j) =>
                        i === j
                          ? {
                              ...x,
                              quantity: n ?? 0,
                              grams:
                                (n ?? 0) *
                                (x.unit === b.food.unit
                                  ? 1
                                  : (b.food.portions[x.unit] ?? 0)),
                            }
                          : x,
                      ),
                    )
                  }
                />
                <Field label="Unità">
                  <select
                    value={b.unit}
                    onChange={(e) =>
                      setBasket(
                        basket.map((x, j) =>
                          i === j
                            ? {
                                ...x,
                                unit: e.target.value,
                                grams:
                                  x.quantity *
                                  (e.target.value === b.food.unit
                                    ? 1
                                    : (b.food.portions[e.target.value] ?? 0)),
                              }
                            : x,
                        ),
                      )
                    }
                  >
                    <option>{b.food.unit}</option>
                    {Object.keys(b.food.portions).map((p) => (
                      <option key={p}>{p}</option>
                    ))}
                  </select>
                </Field>
              </div>
              <button
                onClick={() => setBasket(basket.filter((_, j) => i !== j))}
              >
                Rimuovi
              </button>
            </div>
          ))}
          <p className="muted">
            Solo parte commestibile. Nessuna conversione crudo/cotto automatica.
          </p>
          <button
            className="primary wide"
            disabled={
              !basket.length || busy || basket.some((b) => b.grams <= 0)
            }
            onClick={() => {
              if (photo) {
                URL.revokeObjectURL(photo);
                setPhoto(undefined);
              }
              void saveEntries();
            }}
          >
            Conferma {basket.length} alimenti
          </button>
        </Modal>
      )}
      {editFood && (
        <Modal
          title="Alimento · valori per 100 g / ml"
          onClose={() => setEditFood(undefined)}
        >
          <div className="form-grid">
            <Field label="Nome alimento">
              <input
                value={editFood.name}
                onChange={(e) =>
                  setEditFood({ ...editFood, name: e.target.value })
                }
              />
            </Field>
            <Field label="Stato">
              <select
                value={editFood.state}
                onChange={(e) =>
                  setEditFood({ ...editFood, state: e.target.value })
                }
              >
                {["Crudo", "Cotto", "Come venduto"].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </Field>
            <Field label="Unità base">
              <select
                value={editFood.unit}
                onChange={(e) =>
                  setEditFood({ ...editFood, unit: e.target.value })
                }
              >
                <option>g</option>
                <option>ml</option>
              </select>
            </Field>
            <Field label="Fonte">
              <input
                value={editFood.source}
                onChange={(e) =>
                  setEditFood({ ...editFood, source: e.target.value })
                }
              />
            </Field>
            {Object.keys(editFood.nutrients).map((k) => (
              <Num
                key={k}
                label={labels[k] ?? k}
                value={editFood.nutrients[k]}
                step={0.1}
                onChange={(n) =>
                  setEditFood({
                    ...editFood,
                    nutrients: { ...editFood.nutrients, [k]: n ?? null },
                  })
                }
              />
            ))}
            <Field label="Sinonimi">
              <input
                value={editFood.synonyms ?? ""}
                onChange={(e) =>
                  setEditFood({ ...editFood, synonyms: e.target.value })
                }
              />
            </Field>
            <Field label="Categoria">
              <input
                value={editFood.category ?? ""}
                onChange={(e) =>
                  setEditFood({ ...editFood, category: e.target.value })
                }
              />
            </Field>
            <label className="check">
              <input
                type="checkbox"
                checked={!!editFood.favorite}
                onChange={(e) =>
                  setEditFood({ ...editFood, favorite: e.target.checked })
                }
              />
              Preferito
            </label>
            <label className="check">
              <input
                type="checkbox"
                checked={editFood.estimated}
                onChange={(e) =>
                  setEditFood({ ...editFood, estimated: e.target.checked })
                }
              />
              Valori stimati
            </label>
          </div>
          <details>
            <summary>Porzioni specifiche e micronutrienti</summary>
            <p className="tiny">
              Inserisci conversioni solo se conosciute: pezzo, cucchiaio,
              bicchiere o porzione.
            </p>
            {["pezzo", "cucchiaio", "bicchiere", "porzione"].map((p) => (
              <Num
                key={p}
                label={p + " in " + editFood.unit}
                value={editFood.portions[p]}
                onChange={(n) => {
                  const portions = { ...editFood.portions };
                  if (n) portions[p] = n;
                  else delete portions[p];
                  setEditFood({ ...editFood, portions });
                }}
              />
            ))}
            {[
              "vitamina C (mg)",
              "calcio (mg)",
              "ferro (mg)",
              "potassio (mg)",
              "magnesio (mg)",
              "vitamina D (µg)",
            ]
              .filter((k) => !(k in editFood.nutrients))
              .map((k) => (
                <button
                  key={k}
                  onClick={() =>
                    setEditFood({
                      ...editFood,
                      nutrients: { ...editFood.nutrients, [k]: null },
                    })
                  }
                >
                  Aggiungi {k}
                </button>
              ))}
          </details>
          <p className="muted">
            Un campo vuoto indica dato mancante, mai zero. La modifica di un
            alimento normale non altera i pasti già salvati; le ricette hanno
            ricalcolo dedicato.
          </p>
          <button
            className="primary"
            onClick={async () => {
              if (!editFood.name.trim()) return;
              const food = record(
                "food_catalog",
                editFood,
                editFood.id,
              ) as Food;
              await put(food);
              setEditFood(undefined);
              notify("Alimento salvato offline");
            }}
          >
            Salva alimento
          </button>
        </Modal>
      )}
      {editEntry && (
        <Modal
          title="Modifica registrazione"
          onClose={() => setEditEntry(undefined)}
        >
          <h3>{editEntry.name}</h3>
          <Num
            label="Grammi / ml"
            value={editEntry.grams}
            onChange={(n) => setEditEntry({ ...editEntry, grams: n ?? 0 })}
          />
          <Field label="Pasto">
            <select
              value={editEntry.meal}
              onChange={(e) =>
                setEditEntry({ ...editEntry, meal: e.target.value })
              }
            >
              {meals.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </Field>
          <Field label="Data">
            <input
              type="date"
              value={editEntry.date}
              onChange={(e) =>
                setEditEntry({ ...editEntry, date: e.target.value })
              }
            />
          </Field>
          <button
            className="primary"
            onClick={async () => {
              if (editEntry.grams <= 0) return;
              await put(editEntry);
              setEditEntry(undefined);
            }}
          >
            Salva modifica
          </button>
        </Modal>
      )}
      {recipe && (
        <Modal
          title="Ricetta personale"
          onClose={() => {
            setRecipe(undefined);
            setRecipeConfirm(false);
          }}
        >
          <Field label="Nome ricetta">
            <input
              value={recipe.name}
              onChange={(e) => setRecipe({ ...recipe, name: e.target.value })}
            />
          </Field>
          {recipe.ingredients.map((ing: any, i: number) => (
            <div className="basket-row" key={i}>
              <span>{foods.find((f) => f.id === ing.foodId)?.name}</span>
              <Num
                label="Quantità ingrediente (g/ml nello stato dichiarato)"
                value={ing.grams}
                onChange={(n) =>
                  setRecipe({
                    ...recipe,
                    ingredients: recipe.ingredients.map((x: any, j: number) =>
                      i === j ? { ...x, grams: n ?? 0 } : x,
                    ),
                  })
                }
              />
              <button
                onClick={() =>
                  setRecipe({
                    ...recipe,
                    ingredients: recipe.ingredients.filter(
                      (_: any, j: number) => j !== i,
                    ),
                  })
                }
              >
                Rimuovi
              </button>
            </div>
          ))}
          <Field label="Aggiungi ingrediente">
            <select
              value=""
              onChange={(e) => {
                if (e.target.value)
                  setRecipe({
                    ...recipe,
                    ingredients: [
                      ...recipe.ingredients,
                      { foodId: e.target.value, grams: 100 },
                    ],
                  });
              }}
            >
              <option value="">Seleziona alimento</option>
              {foods
                .filter((f) => !f.recipeId)
                .map((f) => (
                  <option value={f.id} key={f.id}>
                    {f.name} · {f.state}
                  </option>
                ))}
            </select>
          </Field>
          <Num
            label="Peso finale cotto (g)"
            value={recipe.cookedWeight}
            onChange={(n) => setRecipe({ ...recipe, cookedWeight: n })}
          />
          {recipeConfirm && (
            <div className="notice">
              <b>Registrazioni storiche da ricalcolare</b>
              {entries
                .filter((e) => e.foodId === "recipe-food:" + recipe.id)
                .map((e) => (
                  <p key={e.id}>
                    {e.date} · {e.meal} · {e.grams} g
                  </p>
                ))}
              <p>
                Le quantità consumate rimangono in grammi di prodotto cotto.
              </p>
            </div>
          )}
          <button
            className="primary"
            onClick={() =>
              recipe.id && !recipeConfirm
                ? setRecipeConfirm(true)
                : void recipeSave()
            }
          >
            {recipe.id && !recipeConfirm
              ? "Verifica impatto sullo storico"
              : "Conferma e salva ricetta"}
          </button>
        </Modal>
      )}
      {del && (
        <ConfirmDelete
          label={del.name}
          onClose={() => setDel(undefined)}
          onDelete={() => remove(del)}
        />
      )}
    </>
  );
}
function Supplements({ date }: { date: string }) {
  const supplements = useRecords("supplements"),
    entries = useRecords("supplement_entries"),
    { notify } = useApp();
  const [edit, setEdit] = useState<any>();
  return (
    <Card>
      <div className="row">
        <h2>Integratori</h2>
        <button
          onClick={() =>
            setEdit({ name: "", dose: "", frequency: "", notes: "" })
          }
        >
          Aggiungi
        </button>
      </div>
      {supplements.map((s) => (
        <div className="list-row" key={s.id}>
          <div>
            <b>{s.name}</b>
            <p>
              {s.dose} · {s.frequency}
            </p>
            <small>{s.notes}</small>
          </div>
          <button
            onClick={() =>
              void put(
                record("supplement_entries", {
                  date,
                  supplementId: s.id,
                  name: s.name,
                  dose: s.dose,
                }),
              ).then(() => notify("Assunzione registrata"))
            }
          >
            Registra assunzione
          </button>
        </div>
      ))}
      <h3>Assunzioni del giorno</h3>
      {entries
        .filter((e) => e.date === date)
        .map((e) => (
          <p key={e.id}>
            {e.name} · {e.dose}
          </p>
        ))}
      {edit && (
        <Modal title="Integratore personale" onClose={() => setEdit(undefined)}>
          {[
            ["name", "Nome"],
            ["dose", "Dosaggio dichiarato"],
            ["frequency", "Frequenza"],
            ["notes", "Note / valori nutrizionali in etichetta"],
          ].map(([key, label]) => (
            <Field key={key} label={label}>
              <input
                value={edit[key]}
                onChange={(e) => setEdit({ ...edit, [key]: e.target.value })}
              />
            </Field>
          ))}
          <button
            className="primary"
            onClick={async () => {
              if (!edit.name) return;
              await put(record("supplements", edit));
              setEdit(undefined);
            }}
          >
            Salva
          </button>
        </Modal>
      )}
    </Card>
  );
}
