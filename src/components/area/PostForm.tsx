import type { Post } from "@/db/schema";
import { PLATAFORMA_LABEL, POST_TIPO_LABEL } from "@/lib/metricas";
import { Field } from "@/components/area/ui";

type Opt = { id: string; nome: string };

const STATUS_LABEL = {
  rascunho: "Rascunho",
  aguardando_aprovacao: "Aguardando aprovação",
  ajuste_pedido: "Ajuste pedido",
  aprovado: "Aprovado",
  agendado: "Agendado",
  publicado: "Publicado",
} as const;

/** Formulário de post (criar e editar). `action` é uma Server Action. */
export function PostForm({
  action,
  post,
  empresas,
  campanhas,
  voltar,
  empresaId,
  botao,
}: {
  action: (fd: FormData) => Promise<void>;
  post?: Post;
  empresas: Opt[];
  campanhas: (Opt & { empresaId: string })[];
  voltar: string;
  empresaId?: string;
  botao: string;
}) {
  return (
    <form action={action} className="a-form">
      {post && <input type="hidden" name="id" value={post.id} />}
      <input type="hidden" name="voltar" value={voltar} />
      <Field label="Empresa" name="empresaId">
        <select name="empresaId" defaultValue={post?.empresaId ?? empresaId ?? ""} required>
          <option value="" disabled>
            Escolha…
          </option>
          {empresas.map((e) => (
            <option key={e.id} value={e.id}>
              {e.nome}
            </option>
          ))}
        </select>
      </Field>
      <div className="a-form inline">
        <Field label="Tipo" name="tipo">
          <select name="tipo" defaultValue={post?.tipo ?? "feed"}>
            {Object.entries(POST_TIPO_LABEL).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Plataforma" name="plataforma">
          <select name="plataforma" defaultValue={post?.plataforma ?? "instagram"}>
            {Object.entries(PLATAFORMA_LABEL).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Status" name="status">
          <select name="status" defaultValue={post?.status ?? "rascunho"}>
            {Object.entries(STATUS_LABEL).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field label="Título interno" name="titulo" defaultValue={post?.titulo} />
      <Field label="Legenda" name="legenda">
        <textarea name="legenda" defaultValue={post?.legenda ?? ""} rows={4} />
      </Field>
      <div className="a-form inline">
        <Field label="Data prevista" name="dataPrevista" type="date" defaultValue={post?.dataPrevista} />
        <Field label="Data publicada" name="dataPublicada" type="date" defaultValue={post?.dataPublicada} hint="Obrigatória se publicado" />
      </div>
      <Field label="Link do post" name="link" defaultValue={post?.link} placeholder="https://instagram.com/p/…" />
      <Field label="Campanha (opcional)" name="campanhaId">
        <select name="campanhaId" defaultValue={post?.campanhaId ?? ""}>
          <option value="">Nenhuma</option>
          {campanhas.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nome}
            </option>
          ))}
        </select>
      </Field>
      <div className="a-form inline">
        <Field label="Print do post (arquivo)" name="printArquivo" hint="PNG/JPG até 4 MB">
          <input type="file" name="printArquivo" accept="image/png,image/jpeg,image/webp,image/gif" />
        </Field>
        <Field label="…ou link do print" name="printUrl" defaultValue={post?.printUrl} />
      </div>
      <div className="a-form inline">
        <Field label="Mídia original (arquivo)" name="midiaArquivo" hint="Imagem ou MP4 até 4 MB">
          <input type="file" name="midiaArquivo" accept="image/png,image/jpeg,image/webp,image/gif,video/mp4" />
        </Field>
        <Field label="…ou link da mídia" name="midiaUrl" defaultValue={post?.midiaUrl} />
      </div>
      <button className="a-btn" type="submit">
        {botao}
      </button>
    </form>
  );
}
