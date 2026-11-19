CREATE TYPE "public"."assinatura_status" AS ENUM('ativa', 'teste', 'pausada', 'encerrada');--> statement-breakpoint
CREATE TYPE "public"."empresa_status" AS ENUM('ativa', 'pausada', 'encerrada');--> statement-breakpoint
CREATE TYPE "public"."fatura_status" AS ENUM('pendente', 'paga', 'cancelada');--> statement-breakpoint
CREATE TYPE "public"."papel" AS ENUM('admin', 'cliente', 'lead');--> statement-breakpoint
CREATE TYPE "public"."plano_item_tipo" AS ENUM('post_feed', 'story', 'reels', 'video_curto', 'peca_extra', 'trafego_pago', 'relatorio', 'reuniao', 'site', 'identidade_visual', 'impressos', 'google_meu_negocio', 'whatsapp_business');--> statement-breakpoint
CREATE TABLE "assinatura_extras" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"assinatura_id" uuid NOT NULL,
	"tipo" "plano_item_tipo" NOT NULL,
	"quantidade" integer DEFAULT 1 NOT NULL,
	"valor_centavos" integer DEFAULT 0 NOT NULL,
	"descricao" text
);
--> statement-breakpoint
CREATE TABLE "assinaturas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"empresa_id" uuid NOT NULL,
	"plano_id" uuid,
	"valor_acordado_centavos" integer NOT NULL,
	"inicio" date NOT NULL,
	"fim" date,
	"dia_vencimento" integer DEFAULT 10 NOT NULL,
	"status" "assinatura_status" DEFAULT 'ativa' NOT NULL,
	"condicao_especial" text,
	"contrato_url" text,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "contas" (
	"usuario_id" uuid NOT NULL,
	"tipo" text NOT NULL,
	"provedor" text NOT NULL,
	"provedor_conta_id" text NOT NULL,
	"refresh_token" text,
	"access_token" text,
	"expires_at" integer,
	"token_type" text,
	"scope" text,
	"id_token" text,
	"session_state" text,
	CONSTRAINT "contas_provedor_provedor_conta_id_pk" PRIMARY KEY("provedor","provedor_conta_id")
);
--> statement-breakpoint
CREATE TABLE "empresa_usuarios" (
	"empresa_id" uuid NOT NULL,
	"usuario_id" uuid NOT NULL,
	CONSTRAINT "empresa_usuarios_empresa_id_usuario_id_pk" PRIMARY KEY("empresa_id","usuario_id")
);
--> statement-breakpoint
CREATE TABLE "empresas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nome" text NOT NULL,
	"segmento" text,
	"instagram" text,
	"google_url" text,
	"whatsapp" text,
	"logo_url" text,
	"status" "empresa_status" DEFAULT 'ativa' NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "faturas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"assinatura_id" uuid NOT NULL,
	"competencia" date NOT NULL,
	"descricao" text NOT NULL,
	"valor_centavos" integer NOT NULL,
	"vencimento" date NOT NULL,
	"status" "fatura_status" DEFAULT 'pendente' NOT NULL,
	"pago_em" timestamp with time zone,
	"pix_copia_cola" text,
	"comprovante_url" text,
	"provedor" text,
	"provedor_id" text,
	"payload_webhook" jsonb,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "faturas_assinatura_competencia_uq" UNIQUE("assinatura_id","competencia")
);
--> statement-breakpoint
CREATE TABLE "plano_itens" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"plano_id" uuid NOT NULL,
	"tipo" "plano_item_tipo" NOT NULL,
	"quantidade_mes" integer,
	"descricao" text
);
--> statement-breakpoint
CREATE TABLE "planos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nome" text NOT NULL,
	"preco_mensal_centavos" integer NOT NULL,
	"descricao" text,
	"ordem" integer DEFAULT 0 NOT NULL,
	"ativo" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sessoes" (
	"token" text PRIMARY KEY NOT NULL,
	"usuario_id" uuid NOT NULL,
	"expira_em" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tokens_verificacao" (
	"identificador" text NOT NULL,
	"token" text NOT NULL,
	"expira_em" timestamp with time zone NOT NULL,
	CONSTRAINT "tokens_verificacao_identificador_token_pk" PRIMARY KEY("identificador","token")
);
--> statement-breakpoint
CREATE TABLE "usuarios" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nome" text,
	"email" text NOT NULL,
	"email_verificado_em" timestamp with time zone,
	"imagem" text,
	"telefone" text,
	"papel" "papel" DEFAULT 'cliente' NOT NULL,
	"convidado_em" timestamp with time zone,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "usuarios_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "assinatura_extras" ADD CONSTRAINT "assinatura_extras_assinatura_id_assinaturas_id_fk" FOREIGN KEY ("assinatura_id") REFERENCES "public"."assinaturas"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assinaturas" ADD CONSTRAINT "assinaturas_empresa_id_empresas_id_fk" FOREIGN KEY ("empresa_id") REFERENCES "public"."empresas"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assinaturas" ADD CONSTRAINT "assinaturas_plano_id_planos_id_fk" FOREIGN KEY ("plano_id") REFERENCES "public"."planos"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contas" ADD CONSTRAINT "contas_usuario_id_usuarios_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuarios"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "empresa_usuarios" ADD CONSTRAINT "empresa_usuarios_empresa_id_empresas_id_fk" FOREIGN KEY ("empresa_id") REFERENCES "public"."empresas"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "empresa_usuarios" ADD CONSTRAINT "empresa_usuarios_usuario_id_usuarios_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuarios"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "faturas" ADD CONSTRAINT "faturas_assinatura_id_assinaturas_id_fk" FOREIGN KEY ("assinatura_id") REFERENCES "public"."assinaturas"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "plano_itens" ADD CONSTRAINT "plano_itens_plano_id_planos_id_fk" FOREIGN KEY ("plano_id") REFERENCES "public"."planos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessoes" ADD CONSTRAINT "sessoes_usuario_id_usuarios_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuarios"("id") ON DELETE cascade ON UPDATE no action;