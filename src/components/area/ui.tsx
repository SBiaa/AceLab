import type { ReactNode } from "react";

type Tone = "ok" | "wait" | "late" | "off";

export function StatusPill({ tone, children }: { tone: Tone; children: ReactNode }) {
  return <span className={`a-pill ${tone}`}>{children}</span>;
}

export const FATURA_PILL: Record<string, { tone: Tone; label: string }> = {
  paga: { tone: "ok", label: "Paga" },
  pendente: { tone: "wait", label: "Aguardando pagamento" },
  atrasada: { tone: "late", label: "Atrasada" },
  cancelada: { tone: "off", label: "Cancelada" },
};

export function ProgressBar({ value, max, label }: { value: number; max: number; label: string }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div
      className={`a-bar${value >= max && max > 0 ? " full" : ""}`}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
    >
      <span style={{ width: `${pct}%` }} />
    </div>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <div className="a-empty">{children}</div>;
}

export function Card({ children, soft = false }: { children: ReactNode; soft?: boolean }) {
  return <section className={`a-card${soft ? " soft" : ""}`}>{children}</section>;
}

export function Field({
  label,
  name,
  type = "text",
  defaultValue,
  required,
  hint,
  placeholder,
  children,
}: {
  label: string;
  name: string;
  type?: string;
  defaultValue?: string | number | null;
  required?: boolean;
  hint?: string;
  placeholder?: string;
  children?: ReactNode;
}) {
  return (
    <label className="a-field">
      {label}
      {children ?? (
        <input name={name} type={type} defaultValue={defaultValue ?? ""} required={required} placeholder={placeholder} />
      )}
      {hint && <span className="a-hint">{hint}</span>}
    </label>
  );
}
