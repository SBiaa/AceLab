import {
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
  boolean,
} from "drizzle-orm/pg-core";

/**
 * Convenções:
 * - Dinheiro sempre em centavos (integer).
 * - `competencia` é sempre o dia 1 do mês (date, string "YYYY-MM-01").
 * - Datas `date` usam mode "string" para evitar problemas de fuso.
 * - Faturas "atrasadas" NÃO são gravadas: derivam de vencimento < hoje e status = pendente.
 */

export const papelEnum = pgEnum("papel", ["admin", "cliente", "lead"]);
export const empresaStatusEnum = pgEnum("empresa_status", ["ativa", "pausada", "encerrada"]);
export const assinaturaStatusEnum = pgEnum("assinatura_status", [
  "ativa",
  "teste",
  "pausada",
  "encerrada",
]);
export const faturaStatusEnum = pgEnum("fatura_status", ["pendente", "paga", "cancelada"]);
export const planoItemTipoEnum = pgEnum("plano_item_tipo", [
  "post_feed",
  "story",
  "reels",
  "video_curto",
  "peca_extra",
  "trafego_pago",
  "relatorio",
  "reuniao",
  "site",
  "identidade_visual",
  "impressos",
  "google_meu_negocio",
  "whatsapp_business",
]);

// ───────────── Usuários e Auth.js (as chaves TS seguem o que o adapter espera) ─────────────

export const usuarios = pgTable("usuarios", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("nome"),
  email: text("email").notNull().unique(),
  emailVerified: timestamp("email_verificado_em", { mode: "date", withTimezone: true }),
  image: text("imagem"),
  telefone: text("telefone"),
  papel: papelEnum("papel").notNull().default("cliente"),
  /** Hash scrypt da senha (nunca a senha). Nulo = ainda não criou senha. */
  senhaHash: text("senha_hash"),
  convidadoEm: timestamp("convidado_em", { withTimezone: true }),
  criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
});

export const contas = pgTable(
  "contas",
  {
    userId: uuid("usuario_id")
      .notNull()
      .references(() => usuarios.id, { onDelete: "cascade" }),
    type: text("tipo").notNull(),
    provider: text("provedor").notNull(),
    providerAccountId: text("provedor_conta_id").notNull(),
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: text("token_type"),
    scope: text("scope"),
    id_token: text("id_token"),
    session_state: text("session_state"),
  },
  (t) => [primaryKey({ columns: [t.provider, t.providerAccountId] })]
);

export const sessoes = pgTable("sessoes", {
  sessionToken: text("token").primaryKey(),
  userId: uuid("usuario_id")
    .notNull()
    .references(() => usuarios.id, { onDelete: "cascade" }),
  expires: timestamp("expira_em", { mode: "date", withTimezone: true }).notNull(),
});

export const tokensVerificacao = pgTable(
  "tokens_verificacao",
  {
    identifier: text("identificador").notNull(),
    token: text("token").notNull(),
    expires: timestamp("expira_em", { mode: "date", withTimezone: true }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.identifier, t.token] })]
);

// ───────────── Empresas ─────────────

export const empresas = pgTable("empresas", {
  id: uuid("id").primaryKey().defaultRandom(),
  nome: text("nome").notNull(),
  segmento: text("segmento"),
  instagram: text("instagram"),
  googleUrl: text("google_url"),
  whatsapp: text("whatsapp"),
  logoUrl: text("logo_url"),
  status: empresaStatusEnum("status").notNull().default("ativa"),
  criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
});

export const empresaUsuarios = pgTable(
  "empresa_usuarios",
  {
    empresaId: uuid("empresa_id")
      .notNull()
      .references(() => empresas.id, { onDelete: "cascade" }),
    usuarioId: uuid("usuario_id")
      .notNull()
      .references(() => usuarios.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.empresaId, t.usuarioId] })]
);

// ───────────── Planos ─────────────

export const planos = pgTable("planos", {
  id: uuid("id").primaryKey().defaultRandom(),
  nome: text("nome").notNull(),
  precoMensalCentavos: integer("preco_mensal_centavos").notNull(),
  descricao: text("descricao"),
  ordem: integer("ordem").notNull().default(0),
  ativo: boolean("ativo").notNull().default(true),
});

export const planoItens = pgTable("plano_itens", {
  id: uuid("id").primaryKey().defaultRandom(),
  planoId: uuid("plano_id")
    .notNull()
    .references(() => planos.id, { onDelete: "cascade" }),
  tipo: planoItemTipoEnum("tipo").notNull(),
  /** null = sem limite / não contável */
  quantidadeMes: integer("quantidade_mes"),
  descricao: text("descricao"),
});

// ───────────── Assinaturas e faturas ─────────────

export const assinaturas = pgTable("assinaturas", {
  id: uuid("id").primaryKey().defaultRandom(),
  empresaId: uuid("empresa_id")
    .notNull()
    .references(() => empresas.id, { onDelete: "cascade" }),
  /** null = acordo personalizado */
  planoId: uuid("plano_id").references(() => planos.id, { onDelete: "set null" }),
  valorAcordadoCentavos: integer("valor_acordado_centavos").notNull(),
  inicio: date("inicio", { mode: "string" }).notNull(),
  fim: date("fim", { mode: "string" }),
  diaVencimento: integer("dia_vencimento").notNull().default(10),
  status: assinaturaStatusEnum("status").notNull().default("ativa"),
  condicaoEspecial: text("condicao_especial"),
  contratoUrl: text("contrato_url"),
  criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
});

export const assinaturaExtras = pgTable("assinatura_extras", {
  id: uuid("id").primaryKey().defaultRandom(),
  assinaturaId: uuid("assinatura_id")
    .notNull()
    .references(() => assinaturas.id, { onDelete: "cascade" }),
  tipo: planoItemTipoEnum("tipo").notNull(),
  quantidade: integer("quantidade").notNull().default(1),
  valorCentavos: integer("valor_centavos").notNull().default(0),
  descricao: text("descricao"),
});

export const faturas = pgTable(
  "faturas",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    assinaturaId: uuid("assinatura_id")
      .notNull()
      .references(() => assinaturas.id, { onDelete: "cascade" }),
    competencia: date("competencia", { mode: "string" }).notNull(),
    descricao: text("descricao").notNull(),
    valorCentavos: integer("valor_centavos").notNull(),
    vencimento: date("vencimento", { mode: "string" }).notNull(),
    status: faturaStatusEnum("status").notNull().default("pendente"),
    pagoEm: timestamp("pago_em", { withTimezone: true }),
    pixCopiaCola: text("pix_copia_cola"),
    comprovanteUrl: text("comprovante_url"),
    // Preparado para integração automática (Asaas, Mercado Pago) numa fase futura.
    provedor: text("provedor"),
    provedorId: text("provedor_id"),
    payloadWebhook: jsonb("payload_webhook"),
    criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique("faturas_assinatura_competencia_uq").on(t.assinaturaId, t.competencia)]
);

// ───────────── Fase 2: campanhas, posts e métricas ─────────────

export const postTipoEnum = pgEnum("post_tipo", ["feed", "carrossel", "reels", "story", "video"]);
export const plataformaEnum = pgEnum("plataforma", ["instagram", "facebook", "tiktok", "google"]);
export const postStatusEnum = pgEnum("post_status", [
  "rascunho",
  "aguardando_aprovacao",
  "ajuste_pedido",
  "aprovado",
  "agendado",
  "publicado",
]);
export const campanhaStatusEnum = pgEnum("campanha_status", ["planejada", "ativa", "pausada", "encerrada"]);

export const campanhas = pgTable("campanhas", {
  id: uuid("id").primaryKey().defaultRandom(),
  empresaId: uuid("empresa_id")
    .notNull()
    .references(() => empresas.id, { onDelete: "cascade" }),
  nome: text("nome").notNull(),
  objetivo: text("objetivo"),
  plataforma: plataformaEnum("plataforma").notNull().default("instagram"),
  inicio: date("inicio", { mode: "string" }),
  fim: date("fim", { mode: "string" }),
  verbaCentavos: integer("verba_centavos"),
  status: campanhaStatusEnum("status").notNull().default("ativa"),
  criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
});

/** Cada atualização semanal é um NOVO registro (histórico). A tela mostra o mais recente. */
export const campanhaMetricas = pgTable("campanha_metricas", {
  id: uuid("id").primaryKey().defaultRandom(),
  campanhaId: uuid("campanha_id")
    .notNull()
    .references(() => campanhas.id, { onDelete: "cascade" }),
  coletadoEm: timestamp("coletado_em", { withTimezone: true }).notNull().defaultNow(),
  investidoCentavos: integer("investido_centavos").notNull().default(0),
  alcance: integer("alcance").notNull().default(0),
  cliques: integer("cliques").notNull().default(0),
  conversasWhatsapp: integer("conversas_whatsapp").notNull().default(0),
  leads: integer("leads").notNull().default(0),
  custoPorResultadoCentavos: integer("custo_por_resultado_centavos"),
});

export const posts = pgTable("posts", {
  id: uuid("id").primaryKey().defaultRandom(),
  empresaId: uuid("empresa_id")
    .notNull()
    .references(() => empresas.id, { onDelete: "cascade" }),
  campanhaId: uuid("campanha_id").references(() => campanhas.id, { onDelete: "set null" }),
  tipo: postTipoEnum("tipo").notNull().default("feed"),
  plataforma: plataformaEnum("plataforma").notNull().default("instagram"),
  titulo: text("titulo"),
  legenda: text("legenda"),
  midiaUrl: text("midia_url"),
  printUrl: text("print_url"),
  dataPrevista: date("data_prevista", { mode: "string" }),
  dataPublicada: date("data_publicada", { mode: "string" }),
  link: text("link"),
  /** Fase 6: id da mídia no Instagram, preenchido pela sincronização (casado pelo link do post). */
  metaMediaId: text("meta_media_id"),
  status: postStatusEnum("status").notNull().default("rascunho"),
  criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
});

export const metricaFonteEnum = pgEnum("metrica_fonte", ["manual", "meta"]);

export const postMetricas = pgTable("post_metricas", {
  id: uuid("id").primaryKey().defaultRandom(),
  postId: uuid("post_id")
    .notNull()
    .references(() => posts.id, { onDelete: "cascade" }),
  coletadoEm: timestamp("coletado_em", { withTimezone: true }).notNull().defaultNow(),
  alcance: integer("alcance").notNull().default(0),
  visualizacoes: integer("visualizacoes").notNull().default(0),
  curtidas: integer("curtidas").notNull().default(0),
  comentarios: integer("comentarios").notNull().default(0),
  salvamentos: integer("salvamentos").notNull().default(0),
  compartilhamentos: integer("compartilhamentos").notNull().default(0),
  visitasPerfil: integer("visitas_perfil").notNull().default(0),
  cliquesLink: integer("cliques_link").notNull().default(0),
  seguidoresGanhos: integer("seguidores_ganhos").notNull().default(0),
  /** Fase 6: "manual" (Rotina semanal) ou "meta" (sincronização automática). */
  fonte: metricaFonteEnum("fonte").notNull().default("manual"),
});

export const indicadoresMes = pgTable(
  "indicadores_mes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    empresaId: uuid("empresa_id")
      .notNull()
      .references(() => empresas.id, { onDelete: "cascade" }),
    competencia: date("competencia", { mode: "string" }).notNull(),
    seguidores: integer("seguidores"),
    avaliacoesGoogle: integer("avaliacoes_google"),
    notaGoogle: integer("nota_google_x10"), // nota x10 (4,7 => 47)
    cliquesWhatsapp: integer("cliques_whatsapp"),
    agendamentos: integer("agendamentos"),
    observacao: text("observacao"),
    atualizadoEm: timestamp("atualizado_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique("indicadores_empresa_competencia_uq").on(t.empresaId, t.competencia)]
);

export type Post = typeof posts.$inferSelect;
export type PostTipo = (typeof postTipoEnum.enumValues)[number];
export type PostMetrica = typeof postMetricas.$inferSelect;
export type Campanha = typeof campanhas.$inferSelect;
export type CampanhaMetrica = typeof campanhaMetricas.$inferSelect;
// ───────────── Fase 3: aprovação, metas e relatório ─────────────

export const comentarioAcaoEnum = pgEnum("comentario_acao", ["aprovou", "pediu_ajuste", "comentou"]);
export const metaIndicadorEnum = pgEnum("meta_indicador", [
  "seguidores",
  "avaliacoes_google",
  "cliques_whatsapp",
  "agendamentos",
  "alcance",
]);

/** Quem aprovou / pediu ajuste e quando (nunca é apagado: trilha de auditoria). */
export const postComentarios = pgTable("post_comentarios", {
  id: uuid("id").primaryKey().defaultRandom(),
  postId: uuid("post_id")
    .notNull()
    .references(() => posts.id, { onDelete: "cascade" }),
  usuarioId: uuid("usuario_id").references(() => usuarios.id, { onDelete: "set null" }),
  texto: text("texto"),
  acao: comentarioAcaoEnum("acao").notNull(),
  criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
});

export const metas = pgTable(
  "metas",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    empresaId: uuid("empresa_id")
      .notNull()
      .references(() => empresas.id, { onDelete: "cascade" }),
    competencia: date("competencia", { mode: "string" }).notNull(),
    indicador: metaIndicadorEnum("indicador").notNull(),
    alvo: integer("alvo").notNull(),
  },
  (t) => [unique("metas_empresa_competencia_indicador_uq").on(t.empresaId, t.competencia, t.indicador)]
);

/** Comentário livre da Bia no relatório mensal. */
export const relatorios = pgTable(
  "relatorios",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    empresaId: uuid("empresa_id")
      .notNull()
      .references(() => empresas.id, { onDelete: "cascade" }),
    competencia: date("competencia", { mode: "string" }).notNull(),
    comentario: text("comentario"),
    atualizadoEm: timestamp("atualizado_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique("relatorios_empresa_competencia_uq").on(t.empresaId, t.competencia)]
);

// ───────────── Fase 4: pedidos, arquivos e linha do tempo ─────────────

export const pedidoTipoEnum = pgEnum("pedido_tipo", ["arte", "duvida", "outro"]);
export const pedidoStatusEnum = pgEnum("pedido_status", ["aberto", "respondido", "em_andamento", "concluido"]);
export const arquivoCategoriaEnum = pgEnum("arquivo_categoria", ["logo", "manual", "fonte", "arte_final", "contrato", "outro"]);

/** Compromisso da Ace: responder em até 24h (o prazo é calculado a partir de `criadoEm`). */
export const pedidos = pgTable("pedidos", {
  id: uuid("id").primaryKey().defaultRandom(),
  empresaId: uuid("empresa_id")
    .notNull()
    .references(() => empresas.id, { onDelete: "cascade" }),
  usuarioId: uuid("usuario_id").references(() => usuarios.id, { onDelete: "set null" }),
  tipo: pedidoTipoEnum("tipo").notNull().default("outro"),
  titulo: text("titulo").notNull(),
  descricao: text("descricao"),
  status: pedidoStatusEnum("status").notNull().default("aberto"),
  resposta: text("resposta"),
  criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
  respondidoEm: timestamp("respondido_em", { withTimezone: true }),
  concluidoEm: timestamp("concluido_em", { withTimezone: true }),
});

export const arquivos = pgTable("arquivos", {
  id: uuid("id").primaryKey().defaultRandom(),
  empresaId: uuid("empresa_id")
    .notNull()
    .references(() => empresas.id, { onDelete: "cascade" }),
  categoria: arquivoCategoriaEnum("categoria").notNull().default("outro"),
  nome: text("nome").notNull(),
  url: text("url").notNull(),
  criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
});

/** Entregas manuais da Ace ("atualizamos seu Google Meu Negócio", "entregamos 500 panfletos"). */
export const entregas = pgTable("entregas", {
  id: uuid("id").primaryKey().defaultRandom(),
  empresaId: uuid("empresa_id")
    .notNull()
    .references(() => empresas.id, { onDelete: "cascade" }),
  data: date("data", { mode: "string" }).notNull(),
  tipo: text("tipo"),
  titulo: text("titulo").notNull(),
  descricao: text("descricao"),
  link: text("link"),
  criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
});

// ───────────── Fase 5: área aberta (leads) ─────────────

export const leadOrigemEnum = pgEnum("lead_origem", ["cadastro", "raio_x", "kit_google"]);
export const leadStatusEnum = pgEnum("lead_status", ["novo", "contatado", "virou_cliente"]);

export const leads = pgTable("leads", {
  id: uuid("id").primaryKey().defaultRandom(),
  usuarioId: uuid("usuario_id")
    .notNull()
    .unique()
    .references(() => usuarios.id, { onDelete: "cascade" }),
  origem: leadOrigemEnum("origem").notNull().default("cadastro"),
  status: leadStatusEnum("status").notNull().default("novo"),
  empresaId: uuid("empresa_id").references(() => empresas.id, { onDelete: "set null" }),
  observacao: text("observacao"),
  /** LGPD: quando e qual versão do texto de privacidade foi aceita */
  consentimentoEm: timestamp("consentimento_em", { withTimezone: true }).notNull().defaultNow(),
  consentimentoVersao: text("consentimento_versao").notNull(),
  criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
  contatadoEm: timestamp("contatado_em", { withTimezone: true }),
});

export const raioX = pgTable("raio_x", {
  id: uuid("id").primaryKey().defaultRandom(),
  usuarioId: uuid("usuario_id")
    .notNull()
    .references(() => usuarios.id, { onDelete: "cascade" }),
  nomeNegocio: text("nome_negocio").notNull(),
  segmento: text("segmento"),
  instagram: text("instagram"),
  googleUrl: text("google_url"),
  whatsapp: text("whatsapp"),
  respostas: jsonb("respostas").$type<Record<string, boolean>>().notNull(),
  /** nota x10 (7,5 => 75) */
  notaX10: integer("nota_x10").notNull(),
  prioridades: jsonb("prioridades").$type<string[]>().notNull(),
  versaoRegras: text("versao_regras").notNull(),
  criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
});

export const kitsGoogle = pgTable("kits_google", {
  id: uuid("id").primaryKey().defaultRandom(),
  usuarioId: uuid("usuario_id")
    .notNull()
    .references(() => usuarios.id, { onDelete: "cascade" }),
  nomeNegocio: text("nome_negocio").notNull(),
  googleUrl: text("google_url").notNull(),
  criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
});

/** Limite de uso das ações públicas. `chave` guarda só um hash (nunca IP ou e-mail em claro). */
export const limitesUso = pgTable("limites_uso", {
  id: uuid("id").primaryKey().defaultRandom(),
  chave: text("chave").notNull(),
  criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
});

export type Lead = typeof leads.$inferSelect;
export type RaioX = typeof raioX.$inferSelect;
export type KitGoogle = typeof kitsGoogle.$inferSelect;
export type Pedido = typeof pedidos.$inferSelect;
export type Arquivo = typeof arquivos.$inferSelect;
export type Entrega = typeof entregas.$inferSelect;
export type ArquivoCategoria = (typeof arquivoCategoriaEnum.enumValues)[number];
export type PostComentario = typeof postComentarios.$inferSelect;
export type Meta = typeof metas.$inferSelect;
export type MetaIndicador = (typeof metaIndicadorEnum.enumValues)[number];
export type IndicadoresMes = typeof indicadoresMes.$inferSelect;

export type Usuario = typeof usuarios.$inferSelect;
export type Empresa = typeof empresas.$inferSelect;
export type Plano = typeof planos.$inferSelect;
export type PlanoItem = typeof planoItens.$inferSelect;
export type Assinatura = typeof assinaturas.$inferSelect;
export type AssinaturaExtra = typeof assinaturaExtras.$inferSelect;
export type Fatura = typeof faturas.$inferSelect;
export type Papel = (typeof papelEnum.enumValues)[number];
export type PlanoItemTipo = (typeof planoItemTipoEnum.enumValues)[number];

// ───────────── Fase 6: conexão com a API da Meta (Instagram) ─────────────

export const conexaoMetaStatusEnum = pgEnum("conexao_meta_status", ["ativa", "erro", "desconectada"]);

/** Uma conexão de Instagram por empresa. O token fica CRIPTOGRAFADO (AES-256-GCM, chave META_TOKEN_KEY); nunca sai do servidor. */
export const conexoesMeta = pgTable("conexoes_meta", {
  id: uuid("id").primaryKey().defaultRandom(),
  empresaId: uuid("empresa_id")
    .notNull()
    .unique()
    .references(() => empresas.id, { onDelete: "cascade" }),
  igUserId: text("ig_user_id").notNull(),
  igUsername: text("ig_username"),
  tokenCifrado: text("token_cifrado").notNull(),
  status: conexaoMetaStatusEnum("status").notNull().default("ativa"),
  ultimoErro: text("ultimo_erro"),
  ultimaSincronizacao: timestamp("ultima_sincronizacao", { withTimezone: true }),
  criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
});

export type ConexaoMeta = typeof conexoesMeta.$inferSelect;

// ───────────── Blog do site (conteúdo público da Ace) ─────────────

export const artigoStatusEnum = pgEnum("artigo_status", ["rascunho", "publicado"]);

/** Artigos do blog em /blog. O corpo é Markdown, escrito no painel admin. */
export const artigos = pgTable("artigos", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  titulo: text("titulo").notNull(),
  resumo: text("resumo"),
  conteudo: text("conteudo").notNull().default(""),
  capaUrl: text("capa_url"),
  status: artigoStatusEnum("status").notNull().default("rascunho"),
  publicadoEm: timestamp("publicado_em", { withTimezone: true }),
  criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
  atualizadoEm: timestamp("atualizado_em", { withTimezone: true }).notNull().defaultNow(),
});

export type Artigo = typeof artigos.$inferSelect;

// ───────────── Comunidade de membros (qualquer usuário logado) ─────────────

export const tempoMercadoEnum = pgEnum("tempo_mercado", ["menos_1", "1_3", "3_5", "5_10", "mais_10"]);
export const faixaFaturamentoEnum = pgEnum("faixa_faturamento", [
  "ate_10k",
  "10_30k",
  "30_100k",
  "100_300k",
  "mais_300k",
  "prefiro_nao",
]);
export const topicoTipoEnum = pgEnum("topico_tipo", ["enquete", "relato"]);
export const topicoStatusEnum = pgEnum("topico_status", ["pendente", "publicado", "recusado", "arquivado"]);
export const votoPosicaoEnum = pgEnum("voto_posicao", ["concordo", "discordo", "neutro"]);
export const comentarioStatusEnum = pgEnum("comunidade_comentario_status", ["publicado", "oculto"]);

/** Perfil público do membro. As tags servem para filtrar resultados; nunca aparecem ligadas a um voto individual. */
export const perfisMembro = pgTable("perfis_membro", {
  usuarioId: uuid("usuario_id")
    .primaryKey()
    .references(() => usuarios.id, { onDelete: "cascade" }),
  apelido: text("apelido").notNull(),
  nomeNegocio: text("nome_negocio"),
  ramo: text("ramo").notNull(),
  tempoMercado: tempoMercadoEnum("tempo_mercado").notNull(),
  faturamento: faixaFaturamentoEnum("faturamento").notNull(),
  canais: text("canais").array().notNull().default([]),
  uf: text("uf"),
  /** LGPD: quando aceitou o uso das tags em resultados agregados */
  consentiuEm: timestamp("consentiu_em", { withTimezone: true }).notNull(),
  atualizadoEm: timestamp("atualizado_em", { withTimezone: true }).notNull().defaultNow(),
});

export const comunidadeTopicos = pgTable(
  "comunidade_topicos",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    autorId: uuid("autor_id").references(() => usuarios.id, { onDelete: "set null" }),
    tipo: topicoTipoEnum("tipo").notNull(),
    titulo: text("titulo").notNull(),
    texto: text("texto"),
    ramo: text("ramo"),
    status: topicoStatusEnum("status").notNull().default("pendente"),
    motivoRecusa: text("motivo_recusa"),
    moderadoPor: uuid("moderado_por").references(() => usuarios.id, { onDelete: "set null" }),
    criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
    publicadoEm: timestamp("publicado_em", { withTimezone: true }),
  },
  (t) => [index("comunidade_topicos_status_idx").on(t.status, t.publicadoEm)]
);

export const comunidadeOpcoes = pgTable("comunidade_opcoes", {
  id: uuid("id").primaryKey().defaultRandom(),
  topicoId: uuid("topico_id")
    .notNull()
    .references(() => comunidadeTopicos.id, { onDelete: "cascade" }),
  texto: text("texto").notNull(),
  ordem: integer("ordem").notNull(),
});

/** Um voto por pessoa por tópico (pode trocar). Enquete usa `opcaoId`; relato usa `posicao`. */
export const comunidadeVotos = pgTable(
  "comunidade_votos",
  {
    topicoId: uuid("topico_id")
      .notNull()
      .references(() => comunidadeTopicos.id, { onDelete: "cascade" }),
    usuarioId: uuid("usuario_id")
      .notNull()
      .references(() => usuarios.id, { onDelete: "cascade" }),
    opcaoId: uuid("opcao_id").references(() => comunidadeOpcoes.id, { onDelete: "cascade" }),
    posicao: votoPosicaoEnum("posicao"),
    criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.topicoId, t.usuarioId] })]
);

export const comunidadeComentarios = pgTable(
  "comunidade_comentarios",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    topicoId: uuid("topico_id")
      .notNull()
      .references(() => comunidadeTopicos.id, { onDelete: "cascade" }),
    autorId: uuid("autor_id").references(() => usuarios.id, { onDelete: "set null" }),
    texto: text("texto").notNull(),
    status: comentarioStatusEnum("status").notNull().default("publicado"),
    criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("comunidade_comentarios_topico_idx").on(t.topicoId, t.criadoEm)]
);

export type PerfilMembro = typeof perfisMembro.$inferSelect;
export type ComunidadeTopico = typeof comunidadeTopicos.$inferSelect;
export type ComunidadeOpcao = typeof comunidadeOpcoes.$inferSelect;
export type ComunidadeComentario = typeof comunidadeComentarios.$inferSelect;
export type TempoMercado = (typeof tempoMercadoEnum.enumValues)[number];
export type FaixaFaturamento = (typeof faixaFaturamentoEnum.enumValues)[number];
export type VotoPosicao = (typeof votoPosicaoEnum.enumValues)[number];

// ───────────── Ferramentas por nível de acesso ─────────────

/**
 * Nível de acesso (calculado a partir do papel e da assinatura, não substitui o `papel`):
 * membro = qualquer pessoa logada; assinante = membro com assinatura de plataforma ativa;
 * cliente = papel "cliente" (empresa atendida pela agência). Admin acessa tudo.
 */
export const nivelAcessoEnum = pgEnum("nivel_acesso", ["membro", "assinante", "cliente"]);

/** Quem acessa cada ferramenta. O catálogo (nome, link, padrão) fica em src/lib/ferramentas.ts; sem linha aqui, vale o padrão de lá. */
export const ferramentasAcesso = pgTable("ferramentas_acesso", {
  chave: text("chave").primaryKey(),
  niveis: nivelAcessoEnum("niveis").array().notNull().default([]),
  ativa: boolean("ativa").notNull().default(true),
  atualizadoEm: timestamp("atualizado_em", { withTimezone: true }).notNull().defaultNow(),
});

/** Assinatura paga da plataforma por um membro (diferente da assinatura de agência da empresa). Por ora o admin ativa à mão. */
export const assinaturasMembro = pgTable(
  "assinaturas_membro",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    usuarioId: uuid("usuario_id")
      .notNull()
      .references(() => usuarios.id, { onDelete: "cascade" }),
    status: assinaturaStatusEnum("status").notNull().default("ativa"),
    inicio: date("inicio", { mode: "string" }).notNull(),
    /** null = sem data para acabar */
    fim: date("fim", { mode: "string" }),
    valorCentavos: integer("valor_centavos"),
    observacao: text("observacao"),
    // Preparado para cobrança automática numa fase futura.
    provedor: text("provedor"),
    provedorId: text("provedor_id"),
    criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("assinaturas_membro_usuario_idx").on(t.usuarioId)]
);

export type NivelAcesso = (typeof nivelAcessoEnum.enumValues)[number];
export type FerramentaAcesso = typeof ferramentasAcesso.$inferSelect;
export type AssinaturaMembro = typeof assinaturasMembro.$inferSelect;

// ───────────── Ferramenta: Insights (a própria pessoa registra os posts) ─────────────

export const redeSocialEnum = pgEnum("rede_social", [
  "instagram",
  "tiktok",
  "facebook",
  "youtube",
  "linkedin",
  "threads",
  "pinterest",
  "x",
]);

/** Uma conta de rede social que a pessoa acompanha. */
export const insightsPerfis = pgTable(
  "insights_perfis",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    usuarioId: uuid("usuario_id")
      .notNull()
      .references(() => usuarios.id, { onDelete: "cascade" }),
    rede: redeSocialEnum("rede").notNull(),
    arroba: text("arroba").notNull(),
    criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("insights_perfis_usuario_idx").on(t.usuarioId)]
);

/** Um post e seus números. Um registro por post; editar atualiza. `publicadoEm` guarda data e hora (análise de dia/horário). */
export const insightsPosts = pgTable(
  "insights_posts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    perfilId: uuid("perfil_id")
      .notNull()
      .references(() => insightsPerfis.id, { onDelete: "cascade" }),
    usuarioId: uuid("usuario_id")
      .notNull()
      .references(() => usuarios.id, { onDelete: "cascade" }),
    publicadoEm: timestamp("publicado_em", { withTimezone: true }).notNull(),
    formato: postTipoEnum("formato").notNull().default("feed"),
    tema: text("tema"),
    link: text("link"),
    alcance: integer("alcance").notNull().default(0),
    visualizacoes: integer("visualizacoes").notNull().default(0),
    curtidas: integer("curtidas").notNull().default(0),
    comentarios: integer("comentarios").notNull().default(0),
    salvamentos: integer("salvamentos").notNull().default(0),
    compartilhamentos: integer("compartilhamentos").notNull().default(0),
    seguidoresGanhos: integer("seguidores_ganhos").notNull().default(0),
    criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
    atualizadoEm: timestamp("atualizado_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("insights_posts_usuario_idx").on(t.usuarioId, t.publicadoEm), index("insights_posts_perfil_idx").on(t.perfilId, t.publicadoEm)]
);

/** Nº de seguidores numa data (um por perfil por dia), para a curva de crescimento. */
export const insightsSeguidores = pgTable(
  "insights_seguidores",
  {
    perfilId: uuid("perfil_id")
      .notNull()
      .references(() => insightsPerfis.id, { onDelete: "cascade" }),
    data: date("data", { mode: "string" }).notNull(),
    seguidores: integer("seguidores").notNull(),
  },
  (t) => [primaryKey({ columns: [t.perfilId, t.data] })]
);

export type RedeSocial = (typeof redeSocialEnum.enumValues)[number];
export type InsightsPerfil = typeof insightsPerfis.$inferSelect;
export type InsightsPost = typeof insightsPosts.$inferSelect;
export type InsightsSeguidor = typeof insightsSeguidores.$inferSelect;
