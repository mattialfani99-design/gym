import { describe, it, expect } from "vitest";
import { parsePlanText } from "../../src/services/pdf";
import { exercises } from "../../src/config/catalog";
import { matches } from "../../src/utils/search";
describe("Importazione assistita e ricerca", () => {
  it("riconosce esercizi, serie, ripetizioni e minuti", () => {
    const rows = parsePlanText(
      "Panca piana 4 x 8 recupero 2 min\nSquat 3×10 rec 90 s\nTesto non associato",
      exercises,
    );
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({
      exerciseId: "bench",
      sets: 4,
      reps: 8,
      rest: 120,
    });
    expect(rows[1]).toMatchObject({
      exerciseId: "squat",
      sets: 3,
      reps: 10,
      rest: 90,
    });
  });
  it("segnala esplicitamente le quantità non riconosciute", () => {
    const rows = parsePlanText("Panca piana secondo programma", exercises);
    expect(rows[0].notes).toContain("DA VERIFICARE");
  });
  it("trova sinonimi e un errore di digitazione", () => {
    expect(matches("Banana cruda banane frutta", "bananna")).toBe(true);
    expect(matches("Avena chicchi cereali", "avena")).toBe(true);
    expect(matches("Riso cotto", "pollo")).toBe(false);
  });
});
