import { useState } from "react";
import { Field } from "./UI";
import { verifyPin, type PinConfig } from "../services/pin";
export default function LocalLock({
  config,
  onUnlock,
}: {
  config: PinConfig;
  onUnlock: () => void;
}) {
  const [pin, setPin] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <div className="onboarding">
      <div className="onboard-brand">MATTIA GYM 4.0</div>
      <h1>Il tuo spazio personale.</h1>
      <p>Inserisci il PIN locale per aprire l'interfaccia.</p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          try {
            if (await verifyPin(pin, config)) onUnlock();
            else {
              setError("PIN non corretto");
              setPin("");
            }
          } catch (err) {
            setError(String(err));
          } finally {
            setBusy(false);
          }
        }}
      >
        <Field label="PIN locale">
          <input
            type="password"
            inputMode="numeric"
            pattern="[0-9]{6}"
            maxLength={6}
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            autoFocus
          />
        </Field>
        {error && <p className="warning">{error}</p>}
        <button className="primary" disabled={busy || pin.length !== 6}>
          Sblocca
        </button>
      </form>
      <p className="tiny">
        Il PIN protegge l'interfaccia, non cifra IndexedDB. Per proteggere i
        dati usa il blocco del dispositivo.
      </p>
    </div>
  );
}
