CREATE TYPE "public"."campanha_status" AS ENUM('planejada', 'ativa', 'pausada', 'encerrada');--> statement-breakpoint
CREATE TYPE "public"."plataforma" AS ENUM('instagram', 'facebook', 'tiktok', 'google');--> statement-breakpoint
CREATE TYPE "public"."post_status" AS ENUM('rascunho', 'aguardando_aprovacao', 'ajuste_pedido', 'aprovado', 'agendado', 'publicado');--> statement-breakpoint
CREATE TYPE "public"."post_tipo" AS ENUM('feed', 'carrossel', 'reels', 'story', 'video');--> statement-breakpoint
CREATE TABLE "campanha_metricas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"campanha_id" uuid NOT NULL,
	"coletado_em" timestamp with time zone DEFAULT now() NOT NULL,
	"investido_centavos" integer DEFAULT 0 NOT NULL,
	"alcance" integer DEFAULT 0 NOT NULL,
	"cliques" integer DEFAULT 0 NOT NULL,
	"conversas_whatsapp" integer DEFAULT 0 NOT NULL,
	"leads" integer DEFAULT 0 NOT NULL,
	"custo_por_resultado_centavos" integer
);
--> statement-breakpoint
CREATE TABLE "campanhas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"empresa_id" uuid NOT NULL,
	"nome" text NOT NULL,
	"objetivo" text,
	"plataforma" "plataforma" DEFAULT 'instagram' NOT NULL,
	"inicio" date,
	"fim" date,
	"verba_centavos" integer,
	"status" "campanha_status" DEFAULT 'ativa' NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "indicadores_mes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"empresa_id" uuid NOT NULL,
	"competencia" date NOT NULL,
	"seguidores" integer,
	"avaliacoes_google" integer,
	"nota_google_x10" integer,
	"cliques_whatsapp" integer,
	"agendamentos" integer,
	"observacao" text,
	"atualizado_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "indicadores_empresa_competencia_uq" UNIQUE("empresa_id","competencia")
);
--> statement-breakpoint
CREATE TABLE "post_metricas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"post_id" uuid NOT NULL,
	"coletado_em" timestamp with time zone DEFAULT now() NOT NULL,
	"alcance" integer DEFAULT 0 NOT NULL,
	"visualizacoes" integer DEFAULT 0 NOT NULL,
	"curtidas" integer DEFAULT 0 NOT NULL,
	"comentarios" integer DEFAULT 0 NOT NULL,
	"salvamentos" integer DEFAULT 0 NOT NULL,
	"compartilhamentos" integer DEFAULT 0 NOT NULL,
	"visitas_perfil" integer DEFAULT 0 NOT NULL,
	"cliques_link" integer DEFAULT 0 NOT NULL,
	"seguidores_ganhos" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "posts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"empresa_id" uuid NOT NULL,
	"campanha_id" uuid,
	"tipo" "post_tipo" DEFAULT 'feed' NOT NULL,
	"plataforma" "plataforma" DEFAULT 'instagram' NOT NULL,
	"titulo" text,
	"legenda" text,
	"midia_url" text,
	"print_url" text,
	"data_prevista" date,
	"data_publicada" date,
	"link" text,
	"status" "post_status" DEFAULT 'rascunho' NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "campanha_metricas" ADD CONSTRAINT "campanha_metricas_campanha_id_campanhas_id_fk" FOREIGN KEY ("campanha_id") REFERENCES "public"."campanhas"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "campanhas" ADD CONSTRAINT "campanhas_empresa_id_empresas_id_fk" FOREIGN KEY ("empresa_id") REFERENCES "public"."empresas"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "indicadores_mes" ADD CONSTRAINT "indicadores_mes_empresa_id_empresas_id_fk" FOREIGN KEY ("empresa_id") REFERENCES "public"."empresas"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "post_metricas" ADD CONSTRAINT "post_metricas_post_id_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "posts" ADD CONSTRAINT "posts_empresa_id_empresas_id_fk" FOREIGN KEY ("empresa_id") REFERENCES "public"."empresas"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "posts" ADD CONSTRAINT "posts_campanha_id_campanhas_id_fk" FOREIGN KEY ("campanha_id") REFERENCES "public"."campanhas"("id") ON DELETE set null ON UPDATE no action;