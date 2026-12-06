import { all, db, put, record } from "../database/db";
import { emptyNutrients } from "../domain/types";
import type { Food } from "../domain/types";
import { recipeNutrients } from "../domain/metrics";
export async function barcodeFood(code: string): Promise<Food> {
  if (!/^\d{8,14}$/.test(code)) throw Error("Codice a barre non valido");
  const response = await fetch(
    "https://world.openfoodfacts.org/api/v2/product/" +
      encodeURIComponent(code) +
      ".json?fields=product_name,nutriments,last_modified,quantity",
  );
  if (!response.ok) throw Error("Servizio alimentare non disponibile");
  const json = await response.json();
  if (json.status !== 1) throw Error("Prodotto non trovato");
  const p = json.product,
    n = p.nutriments;
  const nutrients = {
    ...emptyNutrients(),
    kcal: n["energy-kcal_100g"] ?? null,
    protein: n.proteins_100g ?? null,
    carbs: n.carbohydrates_100g ?? null,
    fat: n.fat_100g ?? null,
    fiber: n.fiber_100g ?? null,
    sugar: n.sugars_100g ?? null,
  };
  return record(
    "food_catalog",
    {
      name: p.product_name || code,
      nutrients,
      source: "Open Food Facts · ODbL",
      sourceUrl: "https://world.openfoodfacts.org/product/" + code,
      sourceUpdatedAt: p.last_modified
        ? new Date(p.last_modified * 1000).toISOString()
        : null,
      state: "Come venduto",
      unit: "g",
      portions: {},
      estimated: false,
      barcode: code,
    },
    "off:" + code,
  ) as Food;
}
export async function saveRecipe(
  name: string,
  ingredients: { foodId: string; grams: number }[],
  cookedWeight: number,
  id?: string,
) {
  const foods = (await all("food_catalog")) as Food[];
  const mapped = ingredients.map((i) => {
    const food = foods.find((f) => f.id === i.foodId);
    if (!food) throw Error("Ingrediente mancante");
    return { food, grams: i.grams };
  });
  const nutrients = recipeNutrients(mapped, cookedWeight);
  const recipe = record(
    "recipes",
    { name, ingredients, cookedWeight, nutrients },
    id,
  );
  await db.transaction("rw", db.records, db.queue, async () => {
    await put(recipe);
    await put(
      record(
        "food_catalog",
        {
          name,
          nutrients,
          source: "Ricetta personale",
          state: "Cotto",
          unit: "g",
          portions: {},
          estimated: false,
          recipeId: recipe.id,
        },
        "recipe-food:" + recipe.id,
      ),
    );
    for (const entry of (await all("food_entries")).filter(
      (e) => e.foodId === "recipe-food:" + recipe.id,
    ))
      await put({ ...entry, nutrients, name });
  });
  return recipe;
}
