/**
 * Cliente mínimo da Instagram Graph API (login pelo Facebook), só leitura.
 * - O token vai no cabeçalho Authorization (nunca na URL, para não cair em log).
 * - `fetch` é injetável para os testes não dependerem da Meta.
 * - Nomes de métricas conferidos na documentação da Meta em 19/11/2026 (veja README); a Meta troca isso com frequência.
 */

export const GRAPH_VERSION = process.env.META_GRAPH_VERSION || "v27.0";
const HOST = "graph.facebook.com";
const BASE = `https://${HOST}/${GRAPH_VERSION}`;

export type FetchFn = typeof fetch;
export type TipoMidia = "FEED" | "REELS" | "STORY";

export type MidiaIG = {
  id: string;
  permalink: string;
  tipo: TipoMidia;
  timestamp: string;
};

/** Erro da API com o código da Meta (190 = token inválido/expirado). */
export class MetaApiError extends Error {
  constructor(
    message: string,
    public codigo?: number,
    public status?: number
  ) {
    super(message);
  }
  get tokenInvalido() {
    return this.codigo === 190 || this.status === 401;
  }
}

async function get(fetchFn: FetchFn, urlOuCaminho: string, token: string): Promise<Record<string, unknown>> {
  const url = urlOuCaminho.startsWith("https://") ? urlOuCaminho : `${BASE}${urlOuCaminho}`;
  // Só seguimos links de paginação que apontam para a própria Graph API.
  if (new URL(url).host !== HOST) throw new MetaApiError("Endereço inesperado na resposta da Meta.");
  const r = await fetchFn(url, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
  const corpo = (await r.json().catch(() => ({}))) as Record<string, unknown>;
  if (!r.ok || corpo.error) {
    const e = (corpo.error ?? {}) as { message?: string; code?: number };
    throw new MetaApiError(e.message ?? `Erro ${r.status} na API da Meta`, e.code, r.status);
  }
  return corpo;
}

// ───────── conta ─────────

export async function lerConta(fetchFn: FetchFn, igUserId: string, token: string) {
  const c = await get(fetchFn, `/${encodeURIComponent(igUserId)}?fields=username,followers_count`, token);
  return {
    username: typeof c.username === "string" ? c.username : null,
    seguidores: typeof c.followers_count === "number" ? c.followers_count : null,
  };
}

// ───────── mídias ─────────

function tipoDe(m: Record<string, unknown>, padrao: TipoMidia): TipoMidia {
  const t = m.media_product_type;
  if (t === "REELS" || t === "STORY" || t === "FEED") return t;
  return padrao;
}

async function listar(fetchFn: FetchFn, caminho: string, token: string, padrao: TipoMidia, paginasMax = 5): Promise<MidiaIG[]> {
  const saida: MidiaIG[] = [];
  let proxima: string | undefined = caminho;
  for (let i = 0; proxima && i < paginasMax; i++) {
    const pagina: Record<string, unknown> = await get(fetchFn, proxima, token);
    for (const m of (pagina.data as Record<string, unknown>[] | undefined) ?? []) {
      if (typeof m.id === "string" && typeof m.permalink === "string") {
        saida.push({ id: m.id, permalink: m.permalink, tipo: tipoDe(m, padrao), timestamp: String(m.timestamp ?? "") });
      }
    }
    proxima = ((pagina.paging as { next?: string } | undefined)?.next) || undefined;
  }
  return saida;
}

const CAMPOS = "id,permalink,media_product_type,timestamp";

/** Posts do feed e reels desde `desdeUnix` (segundos). */
export function listarMidias(fetchFn: FetchFn, igUserId: string, token: string, desdeUnix: number) {
  return listar(fetchFn, `/${encodeURIComponent(igUserId)}/media?fields=${CAMPOS}&since=${desdeUnix}&limit=50`, token, "FEED");
}

// ───────── insights ─────────

export type Metricas = {
  alcance?: number;
  visualizacoes?: number;
  curtidas?: number;
  comentarios?: number;
  salvamentos?: number;
  compartilhamentos?: number;
  visitasPerfil?: number;
  seguidoresGanhos?: number;
};

/** Métrica da Meta → coluna nossa. Só entra o que a Meta devolve de fato (o resto fica de fora, não vira zero inventado). */
const COLUNA: Record<string, keyof Metricas> = {
  reach: "alcance",
  views: "visualizacoes",
  likes: "curtidas",
  comments: "comentarios",
  saved: "salvamentos",
  shares: "compartilhamentos",
  profile_visits: "visitasPerfil",
  follows: "seguidoresGanhos",
};

/** Quais métricas cada formato aceita (reels não têm visitas ao perfil nem novos seguidores; stories não têm curtidas). */
export const METRICAS_POR_TIPO: Record<TipoMidia, string[]> = {
  FEED: ["reach", "views", "likes", "comments", "saved", "shares", "profile_visits", "follows"],
  REELS: ["reach", "views", "likes", "comments", "saved", "shares"],
  STORY: ["reach", "views", "shares", "profile_visits", "follows"],
};

/** Lê a resposta de /insights (valores `values[0].value` ou `total_value.value`). */
export function lerInsights(resposta: Record<string, unknown>): Metricas {
  const saida: Metricas = {};
  for (const item of (resposta.data as Record<string, unknown>[] | undefined) ?? []) {
    const coluna = COLUNA[String(item.name)];
    if (!coluna) continue;
    const valor =
      (item.total_value as { value?: unknown } | undefined)?.value ?? (item.values as { value?: unknown }[] | undefined)?.[0]?.value;
    if (typeof valor === "number" && Number.isFinite(valor)) saida[coluna] = Math.max(0, Math.round(valor));
  }
  return saida;
}

/**
 * Busca os números de uma mídia. Pede tudo de uma vez; se a Meta recusar alguma métrica para aquela mídia
 * (acontece, por exemplo, com stories de poucas visualizações), tenta uma por uma e guarda o que vier.
 */
export async function buscarInsights(fetchFn: FetchFn, mediaId: string, tipo: TipoMidia, token: string): Promise<Metricas> {
  const nomes = METRICAS_POR_TIPO[tipo];
  const id = encodeURIComponent(mediaId);
  try {
    return lerInsights(await get(fetchFn, `/${id}/insights?metric=${nomes.join(",")}`, token));
  } catch (e) {
    if (e instanceof MetaApiError && e.tokenInvalido) throw e;
  }
  const juntas: Metricas = {};
  for (const nome of nomes) {
    try {
      Object.assign(juntas, lerInsights(await get(fetchFn, `/${id}/insights?metric=${nome}`, token)));
    } catch (e) {
      if (e instanceof MetaApiError && e.tokenInvalido) throw e;
    }
  }
  return juntas;
}

/** Código curto do post no link do Instagram (…/p/ABC123/, …/reel/ABC123/). Serve de chave de casamento. */
export function codigoDoLink(link: string | null | undefined): string | null {
  if (!link) return null;
  const m = link.match(/instagram\.com\/(?:[^/?#]+\/)?(?:p|reel|reels|tv)\/([A-Za-z0-9_-]+)/i);
  return m ? m[1] : null;
}
