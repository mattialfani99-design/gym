import { useState } from "react";
import { Field } from "./UI";
import type { Exercise, PlanExercise } from "../domain/types";
import { parsePlanText, extractPdf } from "../services/pdf";
export default function PdfImport({
  catalog,
  onImport,
}: {
  catalog: Exercise[];
  onImport: (rows: PlanExercise[]) => void;
}) {
  const [text, setText] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const rows = parsePlanText(text, catalog);
  return (
    <details>
      <summary>Importazione assistita da PDF</summary>
      <p>
        Estrazione locale, senza invio del documento. Le scansioni richiedono
        trascrizione manuale. Verifica sempre esercizi, serie, ripetizioni e
        recuperi prima di salvare il programma.
      </p>
      <label className="button">
        Scegli scheda PDF
        <input
          type="file"
          accept="application/pdf,.pdf"
          hidden
          disabled={busy}
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            setBusy(true);
            setError("");
            try {
              setText(await extractPdf(file));
            } catch (err) {
              setError(String(err));
            } finally {
              setBusy(false);
              e.target.value = "";
            }
          }}
        />
      </label>
      {busy && <p>Estrazione del testo…</p>}
      {error && <p className="warning">{error}</p>}
      <Field label="Testo della scheda, modificabile">
        <textarea
          value={text}
          placeholder="Panca piana 3 x 10 recupero 90 s"
          onChange={(e) => setText(e.target.value)}
        />
      </Field>
      <p>
        {rows.length} righe riconosciute nel catalogo. I valori non riconosciuti
        vengono segnalati nelle note. Intervalli di ripetizioni: viene proposto
        il minimo da verificare.
      </p>
      <button
        disabled={!rows.length}
        onClick={() => {
          onImport(rows);
          setText("");
        }}
      >
        Aggiungi righe al giorno A, poi verifica
      </button>
    </details>
  );
}
