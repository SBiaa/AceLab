import type { ReactNode } from "react";

export type Tone = "ok" | "wait" | "late" | "off" | "info";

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

/** Cabeçalho de página: título, frase de apoio e ações à direita. */
export function PageHeader({ titulo, sub, children }: { titulo: string; sub?: ReactNode; children?: ReactNode }) {
  return (
    <div className="a-pagehead">
      <div className="a-stack" style={{ gap: 6 }}>
        <h1>{titulo}</h1>
        {sub && <p className="a-muted">{sub}</p>}
      </div>
      {children && <div className="a-pagehead-act">{children}</div>}
    </div>
  );
}

/** Variação em relação ao mês anterior, com seta e cor. */
export function Delta({ pct }: { pct: number | null }) {
  if (pct === null) return <span className="a-hint">Sem mês anterior para comparar</span>;
  const sobe = pct >= 0;
  return (
    <span className={`a-delta ${sobe ? "up" : "down"}`}>
      <span aria-hidden="true">{sobe ? "↑" : "↓"}</span> {Math.abs(pct)}%
      <span className="a-delta-txt"> {sobe ? "a mais" : "a menos"} que no mês passado</span>
    </span>
  );
}

/** Um número de destaque com rótulo e contexto. */
export function StatTile({ label, value, children }: { label: string; value: ReactNode; children?: ReactNode }) {
  return (
    <div className="a-stat">
      <span className="a-label">{label}</span>
      <p className="a-stat-v">{value}</p>
      {children}
    </div>
  );
}
