/**
 * DAL da Fase 6: conexão com o Instagram (API da Meta) e sincronização dos números dos posts.
 * Só admin conecta e sincroniza. O token é guardado cifrado e nunca é devolvido por nenhuma função daqui.
 */
import { and, desc, eq, isNotNull } from "drizzle-orm";
import type { Db } from "@/db";
import { conexoesMeta, indicadoresMes, postMetricas, posts, type ConexaoMeta } from "@/db/schema";
import { cifrar, decifrar } from "@/lib/cripto";
import { competenciaDe, hojeISO } from "@/lib/format";
import { buscarInsights, codigoDoLink, lerConta, listarMidias, MetaApiError, type FetchFn, type Metricas } from "@/lib/meta";
import { AcessoNegadoError, type Actor } from "./dal";

function assertAdmin(actor: Actor) {
  if (actor.papel !== "admin") throw new AcessoNegadoError();
}

/** Conexão sem o token (é o que as telas recebem). */
export type ConexaoPublica = Omit<ConexaoMeta, "tokenCifrado">;

function semToken({ tokenCifrado: _t, ...resto }: ConexaoMeta): ConexaoPublica {
  void _t;
  return resto;
}

export async function listConexoes(db: Db, actor: Actor): Promise<ConexaoPublica[]> {
  assertAdmin(actor);
  const linhas = await db.select().from(conexoesMeta);
  return linhas.map(semToken);
}

export async function getConexao(db: Db, actor: Actor, empresaId: string): Promise<ConexaoPublica | null> {
  assertAdmin(actor);
  const [c] = await db.select().from(conexoesMeta).where(eq(conexoesMeta.empresaId, empresaId)).limit(1);
  return c ? semToken(c) : null;
}

/** Testa o token na Meta e, se funcionar, guarda (cifrado) ou troca a conexão da empresa. */
export async function conectarInstagram(
  db: Db,
  actor: Actor,
  dados: { empresaId: string; igUserId: string; token: string },
  fetchFn: FetchFn = fetch
): Promise<ConexaoPublica> {
  assertAdmin(actor);
  const igUserId = dados.igUserId.trim();
  const token = dados.token.trim();
  if (!/^\d{5,25}$/.test(igUserId)) throw new Error("O ID da conta do Instagram tem só números.");
  if (token.length < 20) throw new Error("Token inválido.");
  const conta = await lerConta(fetchFn, igUserId, token); // falha aqui = token/ID errado: nada é gravado
  const valores = {
    igUserId,
    igUsername: conta.username,
    tokenCifrado: cifrar(token),
    status: "ativa" as const,
    ultimoErro: null,
  };
  const [c] = await db
    .insert(conexoesMeta)
    .values({ empresaId: dados.empresaId, ...valores })
    .onConflictDoUpdate({ target: conexoesMeta.empresaId, set: valores })
    .returning();
  return semToken(c);
}

export async function desconectarInstagram(db: Db, actor: Actor, empresaId: string) {
  assertAdmin(actor);
  await db.delete(conexoesMeta).where(eq(conexoesMeta.empresaId, empresaId)); // apaga o token
}

export type ResultadoSync = {
  atualizados: number;
  semMatch: number; // posts publicados com link que não apareceram na Meta
  seguidores: number | null;
  avisos: string[];
};

const igual = (a: Metricas, b: Record<string, number>) => Object.entries(a).every(([k, v]) => b[k] === v);

/**
 * Sincroniza uma empresa: lista os posts recentes da conta, casa com os posts publicados pelo link,
 * grava um registro NOVO por post em post_metricas (fonte "meta"; o histórico manual nunca é apagado)
 * e atualiza os seguidores do mês. Se nada mudou desde a última coleta, não grava de novo.
 */
export async function sincronizarEmpresa(
  db: Db,
  actor: Actor,
  empresaId: string,
  opts: OpcoesSync = {}
): Promise<ResultadoSync> {
  assertAdmin(actor);
  const [conexao] = await db.select().from(conexoesMeta).where(eq(conexoesMeta.empresaId, empresaId)).limit(1);
  if (!conexao) throw new Error("Esta empresa ainda não tem Instagram conectado.");
  return sincronizarConexao(db, conexao, opts);
}

type OpcoesSync = { fetchFn?: FetchFn; agora?: Date; dias?: number };

/**
 * Usado pela rota agendada (autenticada por CRON_SECRET, sem usuário): sincroniza todas as conexões ativas,
 * uma por vez. Uma empresa com erro não impede as outras. Conexões já marcadas com erro esperam um token novo.
 */
export async function sincronizarTodas(db: Db, opts: OpcoesSync = {}) {
  const conexoes = await db.select().from(conexoesMeta).where(eq(conexoesMeta.status, "ativa"));
  const saida: { empresaId: string; ok: boolean; atualizados?: number; erro?: string }[] = [];
  for (const c of conexoes) {
    try {
      const r = await sincronizarConexao(db, c, opts);
      saida.push({ empresaId: c.empresaId, ok: true, atualizados: r.atualizados });
    } catch (e) {
      saida.push({ empresaId: c.empresaId, ok: false, erro: e instanceof Error ? e.message : "erro" });
    }
  }
  return saida;
}

async function sincronizarConexao(db: Db, conexao: ConexaoMeta, opts: OpcoesSync): Promise<ResultadoSync> {
  const empresaId = conexao.empresaId;
  const fetchFn = opts.fetchFn ?? fetch;
  const agora = opts.agora ?? new Date();

  const resultado: ResultadoSync = { atualizados: 0, semMatch: 0, seguidores: null, avisos: [] };
  try {
    const token = decifrar(conexao.tokenCifrado);
    const desde = Math.floor((agora.getTime() - (opts.dias ?? 45) * 86400_000) / 1000);
    const midias = await listarMidias(fetchFn, conexao.igUserId, token, desde);
    const porCodigo = new Map(midias.map((m) => [codigoDoLink(m.permalink), m]));

    const candidatos = await db
      .select()
      .from(posts)
      .where(and(eq(posts.empresaId, empresaId), eq(posts.status, "publicado"), eq(posts.plataforma, "instagram"), isNotNull(posts.link)));

    for (const post of candidatos) {
      const codigo = codigoDoLink(post.link);
      const midia = codigo ? porCodigo.get(codigo) : undefined;
      if (!midia) {
        resultado.semMatch++;
        continue;
      }
      if (post.metaMediaId !== midia.id) await db.update(posts).set({ metaMediaId: midia.id }).where(eq(posts.id, post.id));
      const m = await buscarInsights(fetchFn, midia.id, midia.tipo, token);
      if (Object.keys(m).length === 0) {
        resultado.avisos.push(`Sem números disponíveis para o post "${post.titulo ?? post.id.slice(0, 8)}".`);
        continue;
      }
      const [ultima] = await db
        .select()
        .from(postMetricas)
        .where(eq(postMetricas.postId, post.id))
        .orderBy(desc(postMetricas.coletadoEm))
        .limit(1);
      // Campos que a Meta não devolveu herdam o último valor conhecido (ex.: cliques no link, que ela não informa por post).
      const base = ultima ?? {};
      if (ultima && igual(m, ultima as unknown as Record<string, number>)) continue;
      await db.insert(postMetricas).values({
        postId: post.id,
        alcance: m.alcance ?? base.alcance ?? 0,
        visualizacoes: m.visualizacoes ?? base.visualizacoes ?? 0,
        curtidas: m.curtidas ?? base.curtidas ?? 0,
        comentarios: m.comentarios ?? base.comentarios ?? 0,
        salvamentos: m.salvamentos ?? base.salvamentos ?? 0,
        compartilhamentos: m.compartilhamentos ?? base.compartilhamentos ?? 0,
        visitasPerfil: m.visitasPerfil ?? base.visitasPerfil ?? 0,
        cliquesLink: base.cliquesLink ?? 0,
        seguidoresGanhos: m.seguidoresGanhos ?? base.seguidoresGanhos ?? 0,
        fonte: "meta",
        coletadoEm: agora,
      });
      resultado.atualizados++;
    }

    const conta = await lerConta(fetchFn, conexao.igUserId, token);
    if (conta.seguidores != null) {
      resultado.seguidores = conta.seguidores;
      const competencia = competenciaDe(hojeISO(agora));
      await db
        .insert(indicadoresMes)
        .values({ empresaId, competencia, seguidores: conta.seguidores, atualizadoEm: agora })
        .onConflictDoUpdate({
          target: [indicadoresMes.empresaId, indicadoresMes.competencia],
          set: { seguidores: conta.seguidores, atualizadoEm: agora },
        });
    }
    await db
      .update(conexoesMeta)
      .set({ status: "ativa", ultimoErro: null, ultimaSincronizacao: agora })
      .where(eq(conexoesMeta.id, conexao.id));
    return resultado;
  } catch (e) {
    // Só um token recusado (190/401) desliga a conexão: ele não se resolve sozinho e exige um token novo.
    // Falha passageira (Meta fora do ar, limite de chamadas, rede) só registra o motivo; a próxima coleta tenta de novo.
    const tokenRuim = e instanceof MetaApiError && e.tokenInvalido;
    const msg =
      e instanceof MetaApiError
        ? tokenRuim
          ? "Token expirado ou sem permissão. Gere um novo."
          : `Falha temporária na Meta: ${e.message}`
        : "Falha na sincronização (tentaremos de novo na próxima coleta).";
    await db
      .update(conexoesMeta)
      .set(tokenRuim ? { status: "erro", ultimoErro: msg } : { ultimoErro: msg })
      .where(eq(conexoesMeta.id, conexao.id));
    throw new Error(msg);
  }
}
