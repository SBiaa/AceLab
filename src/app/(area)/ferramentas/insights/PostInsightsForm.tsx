import { SubmitButton } from "@/components/area/SubmitButton";
import type { InsightsPerfil, InsightsPost } from "@/db/schema";
import { REDE_LABEL } from "@/lib/insights";
import { METRICAS_POST, POST_TIPO_LABEL } from "@/lib/metricas";

const CAMPOS = ["alcance", "visualizacoes", "curtidas", "comentarios", "salvamentos", "compartilhamentos", "seguidoresGanhos"] as const;
const METRICAS = METRICAS_POST.filter((m) => (CAMPOS as readonly string[]).includes(m.key));

/** Data e hora (São Paulo) para preencher o formulário. */
function partes(d: Date) {
  const f = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(d);
  const v = (t: string) => f.find((p) => p.type === t)?.value ?? "";
  return { data: `${v("year")}-${v("month")}-${v("day")}`, hora: `${v("hour")}:${v("minute")}` };
}

export function PostInsightsForm({
  perfis,
  post,
  perfilPadrao,
  action,
}: {
  perfis: InsightsPerfil[];
  post?: InsightsPost;
  perfilPadrao?: string;
  action: (fd: FormData) => Promise<void>;
}) {
  const quando = partes(post?.publicadoEm ?? new Date());
  return (
    <form action={action} className="a-form">
      {post && <input type="hidden" name="id" value={post.id} />}
      <div className="a-grid c2">
        <label className="a-field">
          Rede
          <select name="perfilId" required defaultValue={post?.perfilId ?? perfilPadrao ?? perfis[0]?.id}>
            {perfis.map((p) => (
              <option key={p.id} value={p.id}>
                {REDE_LABEL[p.rede]} · {p.arroba}
              </option>
            ))}
          </select>
        </label>
        <label className="a-field">
          Formato
          <select name="formato" required defaultValue={post?.formato ?? "reels"}>
            {Object.entries(POST_TIPO_LABEL).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </label>
        <label className="a-field">
          Dia em que postou
          <input type="date" name="data" required defaultValue={quando.data} max={partes(new Date()).data} />
        </label>
        <label className="a-field">
          Hora em que postou
          <input type="time" name="hora" required defaultValue={quando.hora} />
          <span className="a-hint">É com isso que descobrimos seu melhor dia e horário.</span>
        </label>
      </div>
      <label className="a-field">
        Sobre o que era (opcional)
        <input name="tema" maxLength={140} defaultValue={post?.tema ?? ""} placeholder="Ex.: bastidores, promoção, dica, antes e depois" />
      </label>
      <label className="a-field">
        Link do post (opcional)
        <input name="link" type="url" maxLength={500} defaultValue={post?.link ?? ""} placeholder="https://" />
      </label>

      <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
        <legend className="a-label" style={{ marginBottom: 8 }}>
          Resultados (copie dos insights da rede; deixe em branco o que não tiver)
        </legend>
        <div className="a-grid c2">
          {METRICAS.map((m) => (
            <label key={m.key} className="a-field">
              {m.label}
              <input name={m.key} inputMode="numeric" pattern="[0-9.]*" defaultValue={post ? String(post[m.key as (typeof CAMPOS)[number]]) : ""} placeholder="0" />
              <span className="a-hint">{m.ajuda}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="a-row" style={{ justifyContent: "flex-start" }}>
        <SubmitButton pendente="Salvando…">{post ? "Salvar alterações" : "Registrar post"}</SubmitButton>
        {!post && (
          <SubmitButton className="a-btn ghost" name="depois" value="outro" pendente="Salvando…">
            Registrar e adicionar outro
          </SubmitButton>
        )}
      </div>
    </form>
  );
}
