import type { Artigo } from "@/db/schema";
import { SubmitButton } from "./SubmitButton";

const DICA_MARKDOWN = "## Subtítulo · **negrito** · *itálico* · [link](https://…) · - item de lista · > citação · ![legenda](https://link-da-imagem)";

function isoDia(d: Date | null | undefined) {
  if (!d) return "";
  // Dia no fuso de Brasília.
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(d);
}

/** Formulário de artigo do blog (novo e edição). */
export function ArtigoForm({ action, artigo }: { action: (fd: FormData) => Promise<void>; artigo?: Artigo }) {
  return (
    <form action={action} className="a-form">
      {artigo && <input type="hidden" name="id" value={artigo.id} />}

      <label className="a-field">
        Título
        <input name="titulo" defaultValue={artigo?.titulo ?? ""} required maxLength={160} placeholder="Ex.: 5 erros que fazem seu negócio sumir do Google" />
      </label>

      <label className="a-field">
        Endereço (opcional)
        <input name="slug" defaultValue={artigo?.slug ?? ""} maxLength={80} placeholder="gerado a partir do título" />
        <span className="a-hint">Fica em acelab.com.br/blog/<b>endereço</b>. Evite mudar depois de publicar, pra não quebrar links já compartilhados.</span>
      </label>

      <label className="a-field">
        Resumo
        <textarea name="resumo" defaultValue={artigo?.resumo ?? ""} rows={2} maxLength={300} />
        <span className="a-hint">Aparece na lista do blog e quando o link é compartilhado (WhatsApp, Google). Até 300 caracteres.</span>
      </label>

      <label className="a-field">
        Texto
        <textarea name="conteudo" defaultValue={artigo?.conteudo ?? ""} rows={22} style={{ fontFamily: "ui-monospace, Consolas, monospace", fontSize: 14, lineHeight: 1.6 }} />
        <span className="a-hint">{DICA_MARKDOWN}. Deixe uma linha em branco entre parágrafos.</span>
      </label>

      <div className="a-form inline">
        <label className="a-field">
          Imagem de capa
          <input type="file" name="capaArquivo" accept="image/png,image/jpeg,image/webp,image/gif" />
        </label>
        <label className="a-field">
          ou link da capa
          <input name="capaUrl" type="url" placeholder="https://…" />
        </label>
      </div>
      {artigo?.capaUrl && (
        <div className="a-row" style={{ justifyContent: "flex-start", gap: 12 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={artigo.capaUrl} alt="" style={{ width: 120, height: 68, objectFit: "cover", borderRadius: 8 }} />
          <label className="a-hint">
            <input type="checkbox" name="removerCapa" value="1" /> remover capa
          </label>
        </div>
      )}

      <div className="a-form inline">
        <label className="a-field">
          Situação
          <select name="status" defaultValue={artigo?.status ?? "rascunho"}>
            <option value="rascunho">Rascunho (só você vê)</option>
            <option value="publicado">Publicado no site</option>
          </select>
        </label>
        <label className="a-field">
          Data de publicação
          <input type="date" name="publicadoEm" defaultValue={isoDia(artigo?.publicadoEm)} />
          <span className="a-hint">Em branco = hoje. Data futura agenda o artigo.</span>
        </label>
      </div>

      <SubmitButton pendente="Salvando…">{artigo ? "Salvar artigo" : "Criar artigo"}</SubmitButton>
    </form>
  );
}
