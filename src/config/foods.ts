// Piccolo catalogo verificato; valori per 100 g di parte commestibile.
// USDA SR28 (2015) e SR Legacy (2019), pubblico dominio / CC0.
export const essentialFoods = [
  {
    id: "usda-09040",
    name: "Banana, cruda",
    state: "Crudo",
    synonyms: "banane banana fruit frutta",
    sourceCode: "NDB 09040 / FDC 173944",
    sourceUrl: "https://fdc.nal.usda.gov/food-details/173944/nutrients",
    nutrients: {
      kcal: 89,
      protein: 1.09,
      carbs: 22.84,
      fat: 0.33,
      fiber: 2.6,
      sugar: 12.23,
    },
  },
  {
    id: "usda-20038",
    name: "Avena, chicchi crudi",
    state: "Crudo",
    synonyms: "oats cereali avena",
    sourceCode: "NDB 20038 · SR28",
    sourceUrl:
      "https://www.ars.usda.gov/ARSUserFiles/80400535/Data/SR/SR28/reports/sr28fg20.pdf#page=183",
    nutrients: {
      kcal: 389,
      protein: 16.89,
      carbs: 66.27,
      fat: 6.9,
      fiber: 10.6,
      sugar: null,
      "calcio (mg)": 54,
      "ferro (mg)": 4.72,
      "magnesio (mg)": 177,
      "potassio (mg)": 429,
    },
  },
  {
    id: "usda-20445",
    name: "Riso bianco a chicco lungo, cotto senza sale",
    state: "Cotto",
    synonyms: "rice riso bollito carboidrati",
    sourceCode: "NDB 20445 · SR28",
    sourceUrl:
      "https://www.ars.usda.gov/ARSUserFiles/80400535/Data/SR/SR28/reports/sr28fg20.pdf#page=334",
    nutrients: {
      kcal: 130,
      protein: 2.69,
      carbs: 28.17,
      fat: 0.28,
      fiber: 0.4,
      sugar: 0.05,
    },
  },
];
