/**
 * Seed de desenvolvimento: 3 planos + 1 empresa de teste com assinatura em condição especial.
 * Idempotente (pode rodar de novo). Use no branch "dev": npm run db:seed
 * Nunca rode contra produção sem querer: o script recusa se DATABASE_URL_MAIN == DATABASE_URL.
 */
import { loadEnv } from "./_env";
import { and, eq } from "drizzle-orm";
import { createDb } from "../src/db";
import {
  arquivos,
  assinaturas,
  entregas,
  pedidos,
  campanhaMetricas,
  campanhas,
  empresaUsuarios,
  empresas,
  indicadoresMes,
  metas,
  planoItens,
  planos,
  postMetricas,
  posts,
  usuarios,
  type PlanoItemTipo,
} from "../src/db/schema";

type Item = { tipo: PlanoItemTipo; qtd: number | null; desc?: string };

const base: Item[] = [
  { tipo: "google_meu_negocio", qtd: null, desc: "Perfil organizado e atualizado" },
  { tipo: "whatsapp_business", qtd: null, desc: "Catálogo e mensagens automáticas" },
  { tipo: "identidade_visual", qtd: null, desc: "Identidade visual básica" },
  { tipo: "relatorio", qtd: 1, desc: "Um relatório por mês" },
];
const emAlta: Item[] = [
  ...base,
  { tipo: "peca_extra", qtd: 1, desc: "1 peça gráfica extra por mês" },
  { tipo: "video_curto", qtd: 4, desc: "Até 4 vídeos curtos editados" },
  { tipo: "trafego_pago", qtd: null, desc: "Anúncios pagos gerenciados" },
];

const PLANOS: { nome: string; preco: number; descricao: string; ordem: number; itens: Item[] }[] = [
  {
    nome: "No Mapa",
    preco: 50000,
    ordem: 1,
    descricao: "Sua presença organizada no Google, WhatsApp, Instagram e Facebook.",
    // [DEFINIR] divisão exata entre feed e stories
    itens: [...base, { tipo: "post_feed", qtd: 12, desc: "12 posts por mês (feed + stories)" }],
  },
  {
    nome: "Em Alta",
    preco: 90000,
    ordem: 2,
    descricao: "Tudo do No Mapa + mais conteúdo, vídeos e anúncios pagos.",
    itens: [...emAlta, { tipo: "post_feed", qtd: 20, desc: "20 posts por mês (feed, stories e reels)" }],
  },
  {
    nome: "No Topo",
    preco: 150000,
    ordem: 3,
    descricao: "Tudo do Em Alta + site, identidade completa, impressos e reunião de estratégia.",
    itens: [
      ...emAlta.map((i) => (i.tipo === "video_curto" ? { ...i, qtd: 8, desc: "Até 8 vídeos curtos editados" } : i.tipo === "identidade_visual" ? { ...i, desc: "Identidade visual completa + manual" } : i)),
      { tipo: "post_feed", qtd: 20, desc: "20 posts por mês (feed, stories e reels)" },
      { tipo: "site", qtd: 1, desc: "Site ou landing page no 1º mês" },
      { tipo: "impressos", qtd: null, desc: "Materiais impressos" },
      { tipo: "reuniao", qtd: 1, desc: "Reunião mensal de estratégia" },
    ],
  },
];

async function main() {
  loadEnv();
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL não configurada");
  if (process.env.DATABASE_URL_MAIN && process.env.DATABASE_URL_MAIN === url) {
    throw new Error("DATABASE_URL aponta para o branch main (produção). Use o branch dev.");
  }
  const db = createDb(url);

  const ids: Record<string, string> = {};
  for (const p of PLANOS) {
    let [row] = await db.select().from(planos).where(eq(planos.nome, p.nome)).limit(1);
    if (!row) {
      [row] = await db
        .insert(planos)
        .values({ nome: p.nome, precoMensalCentavos: p.preco, descricao: p.descricao, ordem: p.ordem })
        .returning();
      await db.insert(planoItens).values(p.itens.map((i) => ({ planoId: row.id, tipo: i.tipo, quantidadeMes: i.qtd, descricao: i.desc })));
      console.log(`Plano criado: ${p.nome}`);
    }
    ids[p.nome] = row.id;
  }

  // Empresa de teste
  let [emp] = await db.select().from(empresas).where(eq(empresas.nome, "Padaria Exemplo (teste)")).limit(1);
  if (!emp) {
    [emp] = await db
      .insert(empresas)
      .values({ nome: "Padaria Exemplo (teste)", segmento: "Alimentação", instagram: "[DEFINIR]", whatsapp: "[DEFINIR]" })
      .returning();
    await db.insert(assinaturas).values({
      empresaId: emp.id,
      planoId: ids["Em Alta"],
      valorAcordadoCentavos: 70000,
      inicio: new Date().toISOString().slice(0, 7) + "-01",
      diaVencimento: 10,
      status: "ativa",
      condicaoEspecial: "[DEFINIR] Ex.: valor promocional nos 3 primeiros meses (dado de teste)",
    });
    console.log("Empresa de teste criada.");
  }

  const emailTeste = "cliente.teste@exemplo.local";
  let [u] = await db.select().from(usuarios).where(eq(usuarios.email, emailTeste)).limit(1);
  if (!u) {
    [u] = await db.insert(usuarios).values({ email: emailTeste, name: "Cliente Teste", papel: "cliente" }).returning();
  }
  const [vinculo] = await db
    .select()
    .from(empresaUsuarios)
    .where(and(eq(empresaUsuarios.empresaId, emp.id), eq(empresaUsuarios.usuarioId, u.id)))
    .limit(1);
  if (!vinculo) await db.insert(empresaUsuarios).values({ empresaId: emp.id, usuarioId: u.id });

  // Membro grátis (papel "lead") para testar Ferramentas/Insights e os bloqueios por nível.
  const emailMembro = "membro.teste@exemplo.local";
  const [membro] = await db.select({ id: usuarios.id }).from(usuarios).where(eq(usuarios.email, emailMembro)).limit(1);
  if (!membro) await db.insert(usuarios).values({ email: emailMembro, name: "Membro Teste", papel: "lead" });

  // Fase 2: posts publicados (este mês e o anterior), métricas e uma campanha de exemplo
  const [jaTemPost] = await db.select({ id: posts.id }).from(posts).where(eq(posts.empresaId, emp.id)).limit(1);
  if (!jaTemPost) {
    const hoje = new Date();
    const ym = (d: Date) => d.toISOString().slice(0, 7);
    const mesAtual = ym(hoje);
    const mesPassado = ym(new Date(Date.UTC(hoje.getUTCFullYear(), hoje.getUTCMonth() - 1, 1)));
    const [camp] = await db
      .insert(campanhas)
      .values({ empresaId: emp.id, nome: "Campanha de exemplo (teste)", objetivo: "Receber mais conversas no WhatsApp", inicio: mesAtual + "-01", verbaCentavos: 30000, status: "ativa" })
      .returning();
    await db.insert(campanhaMetricas).values({ campanhaId: camp.id, investidoCentavos: 8000, alcance: 5400, cliques: 210, conversasWhatsapp: 38 });
    const exemplos: [string, "feed" | "carrossel" | "reels" | "story", string, number][] = [
      ["Promoção de sábado (teste)", "feed", mesAtual + "-03", 820],
      ["Bastidores da fornada (teste)", "reels", mesAtual + "-06", 2150],
      ["Cardápio da semana (teste)", "carrossel", mesAtual + "-09", 640],
      ["Post do mês passado (teste)", "feed", mesPassado + "-15", 900],
    ];
    for (const [titulo, tipo, data, alcance] of exemplos) {
      const [po] = await db.insert(posts).values({ empresaId: emp.id, titulo, tipo, status: "publicado", dataPublicada: data, dataPrevista: data, legenda: "[DEFINIR] legenda de exemplo" }).returning();
      await db.insert(postMetricas).values({ postId: po.id, alcance, visualizacoes: Math.round(alcance * 1.4), curtidas: Math.round(alcance * 0.06), salvamentos: Math.round(alcance * 0.02), compartilhamentos: Math.round(alcance * 0.01), visitasPerfil: Math.round(alcance * 0.03) });
    }
    console.log("Posts e campanha de exemplo criados.");
  }

  // Fase 3: posts aguardando aprovação, metas e indicadores do mês atual
  const [jaTemAprov] = await db
    .select({ id: posts.id })
    .from(posts)
    .where(and(eq(posts.empresaId, emp.id), eq(posts.status, "aguardando_aprovacao")))
    .limit(1);
  if (!jaTemAprov) {
    const base = new Date();
    const dia = (n: number) => new Date(base.getTime() + n * 86400000).toISOString().slice(0, 10);
    await db.insert(posts).values([
      { empresaId: emp.id, titulo: "Oferta de fim de semana (teste)", tipo: "feed", status: "aguardando_aprovacao", dataPrevista: dia(2), legenda: "[DEFINIR] legenda de exemplo" },
      { empresaId: emp.id, titulo: "Story do cardápio (teste)", tipo: "story", status: "aguardando_aprovacao", dataPrevista: dia(9), legenda: "[DEFINIR] legenda de exemplo" },
    ]);
    const mesCompetencia = base.toISOString().slice(0, 7) + "-01";
    await db
      .insert(indicadoresMes)
      .values({ empresaId: emp.id, competencia: mesCompetencia, seguidores: 1240, avaliacoesGoogle: 14, notaGoogle: 47, cliquesWhatsapp: 86, agendamentos: 9 })
      .onConflictDoNothing();
    await db
      .insert(metas)
      .values([
        { empresaId: emp.id, competencia: mesCompetencia, indicador: "avaliacoes_google", alvo: 20 },
        { empresaId: emp.id, competencia: mesCompetencia, indicador: "seguidores", alvo: 1300 },
        { empresaId: emp.id, competencia: mesCompetencia, indicador: "alcance", alvo: 5000 },
      ])
      .onConflictDoNothing();
    console.log("Aprovação, indicadores e metas de exemplo criados.");
  }

  // Fase 4: pedido, arquivos da marca e entregas de exemplo
  const [jaTemPedido] = await db.select({ id: pedidos.id }).from(pedidos).where(eq(pedidos.empresaId, emp.id)).limit(1);
  if (!jaTemPedido) {
    await db.insert(pedidos).values([
      { empresaId: emp.id, usuarioId: u.id, tipo: "arte", titulo: "Arte da promoção de sábado (teste)", descricao: "Preciso de um post com o preço novo do pão." },
      {
        empresaId: emp.id, usuarioId: u.id, tipo: "duvida", titulo: "Posso trocar o horário de funcionamento? (teste)",
        status: "concluido", resposta: "Já atualizamos no Google e no Instagram ✦",
        criadoEm: new Date(Date.now() - 3 * 86400000), respondidoEm: new Date(Date.now() - 3 * 86400000 + 2 * 3600000), concluidoEm: new Date(Date.now() - 2 * 86400000),
      },
    ]);
    await db.insert(arquivos).values([
      { empresaId: emp.id, categoria: "logo", nome: "Logo principal [DEFINIR]", url: "https://example.com/logo.png" },
      { empresaId: emp.id, categoria: "manual", nome: "Manual da marca [DEFINIR]", url: "https://example.com/manual.pdf" },
    ]);
    const d = (n: number) => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);
    await db.insert(entregas).values([
      { empresaId: emp.id, data: d(5), tipo: "Google", titulo: "Atualizamos seu Google Meu Negócio (teste)" },
      { empresaId: emp.id, data: d(12), tipo: "Impressos", titulo: "Entregamos 500 panfletos (teste)" },
    ]);
    console.log("Pedidos, arquivos e entregas de exemplo criados.");
  }

  console.log(`Seed pronto. Cliente de teste: ${emailTeste} (o link de acesso aparece no terminal do "npm run dev").`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
