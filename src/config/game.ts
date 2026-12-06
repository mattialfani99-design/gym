export const defaultGame = {
  session: 100,
  completion: 50,
  day: 25,
  record: 10,
  recordCap: 30,
  nutrition: 10,
  rest: 10,
  week: 100,
  dailyMission: 20,
  monthlyMission: 400,
  monthlyTargetBase: 8,
  monthlyTargetCap: 16,
  dailyCap: 250,
  weeklyCap: 1200,
  decayRate: 0.0025,
  decayEnabled: false,
  transformLevelLock: false,
};
export const transformations = [
  ["Forma base", 1, 1, "#b3ed78"],
  ["Kaioken", 5, 2, "#ff5252"],
  ["Super Saiyan", 10, 50, "#ffe05c"],
  ["Super Saiyan 2", 18, 100, "#ffd43b"],
  ["Super Saiyan 3", 28, 400, "#ffd43b"],
  ["Super Saiyan 4", 40, 800, "#e84862"],
  ["Super Saiyan God", 55, 1500, "#ff395b"],
  ["Super Saiyan Blue", 70, 2500, "#42d7ff"],
  ["Blue Evolution", 90, 4000, "#297bff"],
  ["Ultra Istinto · Segno", 115, 6000, "#bdc9df"],
  ["Ultra Istinto completo", 145, 10000, "#e5efff"],
  ["Ultra Ego", 175, 12000, "#b666ed"],
  ["Forma Beast", 210, 15000, "#eeeeff"],
  ["Ascendente", 260, 25000, "#83ffd3"],
  ["Infinita", 350, 50000, "#ffffff"],
] as const;
export const shop = [
  {
    id: "outfit-1",
    name: "Esploratore",
    category: "Completi",
    rarity: "Comune",
    price: 100,
    color: "#2474bc",
  },
  {
    id: "outfit-2",
    name: "Guardiano",
    category: "Completi",
    rarity: "Raro",
    price: 450,
    color: "#9b54cf",
  },
  {
    id: "aura-1",
    name: "Fiamma astrale",
    category: "Aure",
    rarity: "Epico",
    price: 1200,
    color: "#ff7b32",
  },
  {
    id: "hair-5",
    name: "Corona solare",
    category: "Capigliature",
    rarity: "Leggendario",
    price: 4000,
    color: "#ffc84f",
  },
  {
    id: "accessory-1",
    name: "Visore orbitale",
    category: "Accessori",
    rarity: "Comune",
    price: 150,
    color: "#70e9c2",
  },
];
export function requiredXP(level: number) {
  return Math.round(150 * Math.pow(level, 1.25));
}
export function levelFromXP(total: number) {
  let level = 1,
    xp = Math.max(0, total);
  while (xp >= requiredXP(level)) {
    xp -= requiredXP(level);
    level++;
  }
  return {
    level,
    current: xp,
    required: requiredXP(level),
    progress: xp / requiredXP(level),
  };
}
