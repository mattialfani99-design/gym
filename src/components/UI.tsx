import {
  useState,
  cloneElement,
  isValidElement,
  useId,
  type ReactElement,
  type ReactNode,
} from "react";
import { X, Plus, Minus } from "lucide-react";
import { fmt } from "../utils/date";
export function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <section className={"card " + className}>{children}</section>;
}
export function Header({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
      </div>
      {children}
    </div>
  );
}
export function Empty({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="empty">
      <div className="empty-orbit">✦</div>
      <h3>{title}</h3>
      <p>{children}</p>
    </div>
  );
}
export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {isValidElement(children)
        ? cloneElement(children as ReactElement<any>, {
            id,
            "aria-label": label,
          })
        : children}
    </div>
  );
}
export function Num({
  label,
  value,
  onChange,
  min = 0,
  max,
  step = 1,
}: {
  label: string;
  value?: number | null;
  onChange: (n: number | undefined) => void;
  min?: number;
  max?: number;
  step?: number;
}) {
  return (
    <Field label={label}>
      <input
        type="number"
        inputMode="decimal"
        min={min}
        max={max}
        step={step}
        value={value ?? ""}
        onChange={(e) => {
          const n = e.target.value === "" ? undefined : Number(e.target.value);
          if (
            n == null ||
            (Number.isFinite(n) && n >= min && (max == null || n <= max))
          )
            onChange(n);
        }}
      />
    </Field>
  );
}
export function Stepper({
  label,
  value,
  onChange,
  step = 1,
}: {
  label: string;
  value?: number;
  onChange: (n: number | undefined) => void;
  step?: number;
}) {
  return (
    <div className="stepper">
      <span>{label}</span>
      <div>
        <button
          aria-label={"Diminuisci " + label}
          onClick={() => onChange(Math.max(0, (value ?? 0) - step))}
        >
          <Minus size={16} />
        </button>
        <input
          aria-label={label}
          type="number"
          inputMode="decimal"
          min="0"
          step={step}
          value={value ?? ""}
          onChange={(e) =>
            onChange(
              e.target.value === ""
                ? undefined
                : Math.max(0, Number(e.target.value)),
            )
          }
        />
        <button
          aria-label={"Aumenta " + label}
          onClick={() => onChange((value ?? 0) + step)}
        >
          <Plus size={16} />
        </button>
      </div>
    </div>
  );
}
export function Modal({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-heading">
          <h2>{title}</h2>
          <button className="icon-button" aria-label="Chiudi" onClick={onClose}>
            <X />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}
export function Progress({ value, color }: { value: number; color?: string }) {
  return (
    <div className="progress">
      <i
        style={{
          width: Math.min(100, Math.max(0, value * 100)) + "%",
          background: color,
        }}
      />
    </div>
  );
}
export function Stat({
  label,
  value,
  unit,
  detail,
}: {
  label: string;
  value: number | null | undefined;
  unit?: string;
  detail?: string;
}) {
  return (
    <div className="stat">
      <span>{label}</span>
      <div>
        {fmt(value, 1)}
        <small>{unit}</small>
      </div>
      {detail && <small>{detail}</small>}
    </div>
  );
}
export function Tabs({
  values,
  value,
  onChange,
}: {
  values: string[];
  value: string;
  onChange: (s: string) => void;
}) {
  return (
    <div className="tabs">
      {values.map((v) => (
        <button
          key={v}
          className={v === value ? "selected" : ""}
          onClick={() => onChange(v)}
        >
          {v}
        </button>
      ))}
    </div>
  );
}
export function Chart({
  points,
  label,
}: {
  points: { date: string; value: number }[];
  label: string;
}) {
  const [selected, select] = useState<number>();
  const max = Math.max(1, ...points.map((p) => p.value)),
    min = Math.min(0, ...points.map((p) => p.value));
  const xy = (p: { value: number }, i: number) =>
    `${20 + (i * 560) / Math.max(1, points.length - 1)},${150 - ((p.value - min) / (max - min || 1)) * 125}`;
  return (
    <div className="chart">
      <div className="row">
        <b>{label}</b>
        <span>
          {selected != null && points[selected]
            ? points[selected].date + " · " + fmt(points[selected].value, 1)
            : "Tocca un punto"}
        </span>
      </div>
      {points.length ? (
        <svg viewBox="0 0 600 180" role="img" aria-label={label}>
          <path d="M20 150H580M20 85H580M20 25H580" className="gridline" />
          <polyline
            points={points.map(xy).join(" ")}
            fill="none"
            stroke="var(--accent)"
            strokeWidth="3"
          />
          {points.map((p, i) => (
            <g
              key={i}
              onClick={() => select(i)}
              tabIndex={0}
              role="button"
              aria-label={p.date + ": " + p.value}
              onKeyDown={(e) => e.key === "Enter" && select(i)}
            >
              <circle
                cx={Number(xy(p, i).split(",")[0])}
                cy={Number(xy(p, i).split(",")[1])}
                r="14"
                fill="transparent"
              />
              <circle
                cx={Number(xy(p, i).split(",")[0])}
                cy={Number(xy(p, i).split(",")[1])}
                r={selected === i ? 6 : 3}
                fill="var(--accent)"
              />
            </g>
          ))}
        </svg>
      ) : (
        <p className="muted">Il grafico apparirà con le prime registrazioni.</p>
      )}
    </div>
  );
}
export function ConfirmDelete({
  onDelete,
  onClose,
  label,
}: {
  onDelete: () => Promise<void>;
  onClose: () => void;
  label: string;
}) {
  const [stage, setStage] = useState(0),
    [busy, setBusy] = useState(false);
  return (
    <Modal title="Conferma eliminazione" onClose={onClose}>
      <p>Eliminare {label}?</p>
      <p className="muted">
        L'operazione verrà eseguita dopo 5 secondi. Puoi annullarla chiudendo
        questa finestra.
      </p>
      <button
        className="danger"
        disabled={busy}
        onClick={() =>
          stage === 0 ? setStage(1) : (setBusy(true), setStage(2))
        }
      >
        {stage === 0
          ? "Conferma eliminazione"
          : stage === 1
            ? "Conferma nuovamente"
            : "In attesa…"}
      </button>
      {stage === 2 && <Delayed onRun={onDelete} onClose={onClose} />}
    </Modal>
  );
}
import { useEffect } from "react";
function Delayed({
  onRun,
  onClose,
}: {
  onRun: () => Promise<void>;
  onClose: () => void;
}) {
  useEffect(() => {
    const t = setTimeout(() => void onRun().then(onClose), 5000);
    return () => clearTimeout(t);
  }, []);
  return <button onClick={onClose}>Annulla eliminazione</button>;
}
