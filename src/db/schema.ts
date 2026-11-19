import {
  date,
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

export type Usuario = typeof usuarios.$inferSelect;
export type Empresa = typeof empresas.$inferSelect;
export type Plano = typeof planos.$inferSelect;
export type PlanoItem = typeof planoItens.$inferSelect;
export type Assinatura = typeof assinaturas.$inferSelect;
export type AssinaturaExtra = typeof assinaturaExtras.$inferSelect;
export type Fatura = typeof faturas.$inferSelect;
export type Papel = (typeof papelEnum.enumValues)[number];
export type PlanoItemTipo = (typeof planoItemTipoEnum.enumValues)[number];
