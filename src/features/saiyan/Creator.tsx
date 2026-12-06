import { lazy, Suspense, useState } from "react";
import { Field, Num } from "../../components/UI";
export const Avatar = lazy(() => import("./Avatar"));
export const initialAvatar = {
  name: "",
  hair: 0,
  hairColor: "#17201b",
  eyes: "#30472b",
  skin: "#c98f67",
  build: 0.5,
  face: "Angolare",
  beard: false,
  scar: false,
  accessory: false,
  outfit: "#d67b35",
  environment: "Orbita",
};
export function AvatarEditor({
  value,
  onChange,
}: {
  value: typeof initialAvatar;
  onChange: (p: typeof initialAvatar) => void;
}) {
  const set = (key: string, v: any) => onChange({ ...value, [key]: v });
  return (
    <div className="avatar-editor">
      <Suspense fallback={<div className="avatar-stage">Caricamento 3D…</div>}>
        <Avatar profile={value} large />
      </Suspense>
      <div className="form-grid">
        <Field label="Nome del personaggio">
          <input
            value={value.name}
            maxLength={40}
            onChange={(e) => set("name", e.target.value)}
          />
        </Field>
        <Field label="Capigliatura">
          <select
            value={value.hair}
            onChange={(e) => set("hair", Number(e.target.value))}
          >
            {["Ascendente", "Selvaggia", "Lunga", "Corta", "Meteora"].map(
              (h, i) => (
                <option value={i} key={h}>
                  {h}
                </option>
              ),
            )}
          </select>
        </Field>
        {[
          ["hairColor", "Capelli"],
          ["skin", "Carnagione"],
          ["eyes", "Occhi"],
          ["outfit", "Completo iniziale"],
        ].map(([key, label]) => (
          <Field key={key} label={label}>
            <input
              type="color"
              value={(value as any)[key]}
              onChange={(e) => set(key, e.target.value)}
            />
          </Field>
        ))}
        <Field label="Corporatura simbolica">
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={value.build}
            onChange={(e) => set("build", Number(e.target.value))}
          />
        </Field>
        <Field label="Volto">
          <select
            value={value.face}
            onChange={(e) => set("face", e.target.value)}
          >
            <option>Angolare</option>
            <option>Ovale</option>
          </select>
        </Field>
        {[
          ["beard", "Barba"],
          ["scar", "Cicatrice"],
        ].map(([key, label]) => (
          <label className="check" key={key}>
            <input
              type="checkbox"
              checked={(value as any)[key]}
              onChange={(e) => set(key, e.target.checked)}
            />
            {label}
          </label>
        ))}
        <Field label="Ambientazione">
          <select
            value={value.environment}
            onChange={(e) => set("environment", e.target.value)}
          >
            <option>Orbita</option>
            <option>Terra</option>
            <option>Tempio</option>
          </select>
        </Field>
      </div>
    </div>
  );
}
