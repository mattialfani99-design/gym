import { test, expect } from "@playwright/test";
test("PIN locale facoltativo e riapertura protetta", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Continua", exact: true }).click();
  await page.getByRole("button", { name: "Entra nella tua Home" }).click();
  await page
    .locator(".bottom-nav")
    .getByRole("button", { name: "Altro", exact: true })
    .click();
  await page.getByLabel("Nuovo PIN di sei cifre").fill("246810");
  await page.getByRole("button", { name: "Conferma PIN", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Il tuo spazio personale." }),
  ).toBeVisible();
  await page.getByLabel("PIN locale", { exact: true }).fill("111111");
  await page.getByRole("button", { name: "Sblocca", exact: true }).click();
  await expect(
    page.getByText("PIN non corretto", { exact: true }),
  ).toBeVisible();
  await page.getByLabel("PIN locale", { exact: true }).fill("246810");
  await page.getByRole("button", { name: "Sblocca", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Altro", exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Il tuo spazio personale." }),
  ).toBeVisible();
});
test("primo accesso, sessione ripristinata, timer e salvataggio definitivo", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Ogni percorso ha un protagonista." }),
  ).toBeVisible();
  await page.getByLabel("Nome del personaggio").fill("Guerriero test");
  await page.getByRole("button", { name: "Continua", exact: true }).click();
  await page.getByRole("button", { name: "Entra nella tua Home" }).click();
  await expect(
    page.getByRole("heading", { name: "Ciao. È il tuo momento." }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Configura allenamento", exact: true })
    .click();
  await page.getByRole("button", { name: "Modifica programma" }).click();
  const dialog = page.getByRole("dialog");
  await dialog
    .getByLabel("Aggiungi esercizio", { exact: true })
    .nth(0)
    .selectOption("bench");
  await dialog.getByLabel("Serie", { exact: true }).fill("1");
  await dialog.getByRole("button", { name: "Salva nuova versione" }).click();
  await page
    .getByRole("button", { name: "Inizia", exact: true })
    .first()
    .click();
  await expect(
    page.getByRole("heading", { name: "Panca piana", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("spinbutton", { name: "Peso (kg)", exact: true })
    .fill("40");
  await page
    .getByRole("spinbutton", { name: "Ripetizioni", exact: true })
    .fill("10");
  await page.getByRole("button", { name: "Completa serie 1" }).click();
  await page.getByRole("button", { name: "Avvia", exact: true }).click();
  await page.waitForTimeout(1200);
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Panca piana", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("spinbutton", { name: "Peso (kg)", exact: true }),
  ).toHaveValue("40");
  await expect(
    page.getByRole("button", { name: "Pausa", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Concludi allenamento", exact: true })
    .click();
  await page.getByRole("button", { name: "Salva e concludi" }).click();
  await expect(
    page.getByRole("dialog", { name: "Allenamento concluso" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Chiudi", exact: true }).click();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Ogni percorso ha un protagonista." }),
  ).toHaveCount(0);
  expect(errors).toEqual([]);
  await page.screenshot({
    path: "test-results/workout-mobile.png",
    fullPage: true,
  });
});
test("alimento con valori mancanti, pasto, ricetta e foto locale", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Continua", exact: true }).click();
  await page.getByRole("button", { name: "Entra nella tua Home" }).click();
  await page
    .locator(".bottom-nav")
    .getByRole("button", { name: "Alimentazione", exact: true })
    .click();
  await page.getByRole("button", { name: "Alimenti", exact: true }).click();
  await page
    .getByRole("button", { name: "Alimento personale", exact: true })
    .click();
  await page
    .getByLabel("Nome alimento", { exact: true })
    .fill("Alimento di test");
  await page.getByLabel("Calorie (kcal)", { exact: true }).fill("200");
  await page.getByLabel("Proteine (g)", { exact: true }).fill("10");
  await page
    .getByRole("button", { name: "Salva alimento", exact: true })
    .click();
  await page.getByRole("button", { name: "Diario", exact: true }).click();
  await page
    .getByRole("button", { name: "Aggiungi Colazione", exact: true })
    .click();
  await page.getByRole("button", { name: /Alimento di test/ }).click();
  await page.getByRole("button", { name: "Conferma 1 alimenti" }).click();
  await expect(
    page.getByText("Alimento di test", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("incompleto", { exact: false }).first(),
  ).toBeVisible();
  await page.getByRole("button", { name: "Ricette", exact: true }).click();
  await page.getByRole("button", { name: "Nuova ricetta" }).click();
  await page.getByLabel("Nome ricetta").fill("Ricetta test");
  await page
    .getByLabel("Aggiungi ingrediente")
    .selectOption({ label: "Alimento di test · Crudo" });
  await page.getByLabel("Peso finale cotto (g)").fill("200");
  await page.getByRole("button", { name: "Conferma e salva ricetta" }).click();
  await expect(
    page.getByRole("heading", { name: "Ricetta test", exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Alimentazione", exact: true }),
  ).toBeVisible();
});
test("PWA cache, avatar 3D e apertura offline senza overflow", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Continua", exact: true }).click();
  await page.getByRole("button", { name: "Entra nella tua Home" }).click();
  await expect(page.locator(".avatar-stage canvas")).toBeVisible();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await page.screenshot({
    path: "test-results/home-mobile.png",
    fullPage: true,
    scale: "css",
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
  await context.setOffline(true);
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Ciao. È il tuo momento." }),
  ).toBeVisible();
  await expect(page.locator(".avatar-stage canvas")).toBeVisible();
  await expect(page.getByText("Offline", { exact: true })).toBeVisible();
  await context.setOffline(false);
});

function fixturePdf() {
  const text =
    "BT /F1 14 Tf 50 750 Td (Panca piana 3 x 10 recupero 90 s) Tj ET";
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    "<< /Length " + text.length + " >>\nstream\n" + text + "\nendstream",
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((s, i) => {
    offsets.push(Buffer.byteLength(pdf));
    pdf += i + 1 + " 0 obj\n" + s + "\nendobj\n";
  });
  const xref = Buffer.byteLength(pdf);
  pdf +=
    "xref\n0 6\n0000000000 65535 f \n" +
    offsets
      .slice(1)
      .map((n) => String(n).padStart(10, "0") + " 00000 n \n")
      .join("") +
    "trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n" +
    xref +
    "\n%%EOF";
  return Buffer.from(pdf);
}
test("importazione PDF reale con worker locale e revisione", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Continua", exact: true }).click();
  await page.getByRole("button", { name: "Entra nella tua Home" }).click();
  await page
    .getByRole("button", { name: "Configura allenamento", exact: true })
    .click();
  await page.getByRole("button", { name: "Modifica programma" }).click();
  await page
    .getByText("Importazione assistita da PDF", { exact: true })
    .click();
  await page
    .locator('input[accept="application/pdf,.pdf"]')
    .setInputFiles({
      name: "scheda.pdf",
      mimeType: "application/pdf",
      buffer: fixturePdf(),
    });
  await expect(page.getByLabel("Testo della scheda, modificabile")).toHaveValue(
    /Panca piana 3 x 10/,
  );
  await page
    .getByRole("button", { name: "Aggiungi righe al giorno A, poi verifica" })
    .click();
  await expect(page.getByLabel("Serie", { exact: true })).toHaveValue("3");
  await expect(
    page.getByLabel("Ripetizioni per serie", { exact: true }),
  ).toHaveValue("10");
  await page.getByRole("button", { name: "Salva nuova versione" }).click();
  await expect(page.getByText("Panca piana", { exact: true })).toBeVisible();
});
test("misure, foto locali, backup e ripristino", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Continua", exact: true }).click();
  await page.getByRole("button", { name: "Entra nella tua Home" }).click();
  await page
    .locator(".bottom-nav")
    .getByRole("button", { name: "Fisico", exact: true })
    .click();
  await page.getByRole("button", { name: "Registra misure" }).click();
  await page.getByLabel("Peso (kg)", { exact: true }).fill("80");
  await page.getByRole("button", { name: "Salva misurazione" }).click();
  await page.getByRole("button", { name: "Fotografie", exact: true }).click();
  await page
    .locator('input[type="file"]')
    .setInputFiles("public/icons/icon-512.png");
  await expect(page.locator(".photo-grid img")).toHaveCount(1);
  await page.reload();
  await page.getByRole("button", { name: "Fotografie", exact: true }).click();
  await expect(page.locator(".photo-grid img")).toHaveCount(1);
  await page
    .locator(".bottom-nav")
    .getByRole("button", { name: "Altro", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Dati e backup", exact: true })
    .click();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Esporta backup completo" }).click();
  const downloaded = await download;
  await downloaded.saveAs("test-results/backup-e2e.json");
  await page
    .locator('input[type="file"]')
    .setInputFiles("test-results/backup-e2e.json");
  await expect(
    page.getByRole("dialog", { name: "Conferma ripristino backup" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Conferma unione dei dati" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
test("layout desktop e navigazione senza overflow", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/");
  await page.getByRole("button", { name: "Continua", exact: true }).click();
  await page.getByRole("button", { name: "Entra nella tua Home" }).click();
  await expect(page.locator(".sidebar")).toBeVisible();
  await expect(page.locator(".avatar-stage canvas")).toBeVisible();
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({
    path: "test-results/home-desktop.png",
    fullPage: true,
    scale: "css",
  });
  for (const name of [
    "Allenamento",
    "Alimentazione",
    "Fisico",
    "Altro",
    "Home",
  ]) {
    await page
      .locator(".sidebar nav")
      .getByRole("button", { name, exact: true })
      .click();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBeTruthy();
  }
});
