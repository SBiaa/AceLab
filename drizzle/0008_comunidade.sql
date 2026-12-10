CREATE TYPE "public"."comunidade_comentario_status" AS ENUM('publicado', 'oculto');--> statement-breakpoint
CREATE TYPE "public"."faixa_faturamento" AS ENUM('ate_10k', '10_30k', '30_100k', '100_300k', 'mais_300k', 'prefiro_nao');--> statement-breakpoint
CREATE TYPE "public"."tempo_mercado" AS ENUM('menos_1', '1_3', '3_5', '5_10', 'mais_10');--> statement-breakpoint
CREATE TYPE "public"."topico_status" AS ENUM('pendente', 'publicado', 'recusado', 'arquivado');--> statement-breakpoint
CREATE TYPE "public"."topico_tipo" AS ENUM('enquete', 'relato');--> statement-breakpoint
CREATE TYPE "public"."voto_posicao" AS ENUM('concordo', 'discordo', 'neutro');--> statement-breakpoint
CREATE TABLE "comunidade_comentarios" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"topico_id" uuid NOT NULL,
	"autor_id" uuid,
	"texto" text NOT NULL,
	"status" "comunidade_comentario_status" DEFAULT 'publicado' NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "comunidade_opcoes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"topico_id" uuid NOT NULL,
	"texto" text NOT NULL,
	"ordem" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "comunidade_topicos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"autor_id" uuid,
	"tipo" "topico_tipo" NOT NULL,
	"titulo" text NOT NULL,
	"texto" text,
	"ramo" text,
	"status" "topico_status" DEFAULT 'pendente' NOT NULL,
	"motivo_recusa" text,
	"moderado_por" uuid,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	"publicado_em" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "comunidade_votos" (
	"topico_id" uuid NOT NULL,
	"usuario_id" uuid NOT NULL,
	"opcao_id" uuid,
	"posicao" "voto_posicao",
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "comunidade_votos_topico_id_usuario_id_pk" PRIMARY KEY("topico_id","usuario_id")
);
--> statement-breakpoint
CREATE TABLE "perfis_membro" (
	"usuario_id" uuid PRIMARY KEY NOT NULL,
	"apelido" text NOT NULL,
	"nome_negocio" text,
	"ramo" text NOT NULL,
	"tempo_mercado" "tempo_mercado" NOT NULL,
	"faturamento" "faixa_faturamento" NOT NULL,
	"canais" text[] DEFAULT '{}' NOT NULL,
	"uf" text,
	"consentiu_em" timestamp with time zone NOT NULL,
	"atualizado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "comunidade_comentarios" ADD CONSTRAINT "comunidade_comentarios_topico_id_comunidade_topicos_id_fk" FOREIGN KEY ("topico_id") REFERENCES "public"."comunidade_topicos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comunidade_comentarios" ADD CONSTRAINT "comunidade_comentarios_autor_id_usuarios_id_fk" FOREIGN KEY ("autor_id") REFERENCES "public"."usuarios"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comunidade_opcoes" ADD CONSTRAINT "comunidade_opcoes_topico_id_comunidade_topicos_id_fk" FOREIGN KEY ("topico_id") REFERENCES "public"."comunidade_topicos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comunidade_topicos" ADD CONSTRAINT "comunidade_topicos_autor_id_usuarios_id_fk" FOREIGN KEY ("autor_id") REFERENCES "public"."usuarios"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comunidade_topicos" ADD CONSTRAINT "comunidade_topicos_moderado_por_usuarios_id_fk" FOREIGN KEY ("moderado_por") REFERENCES "public"."usuarios"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comunidade_votos" ADD CONSTRAINT "comunidade_votos_topico_id_comunidade_topicos_id_fk" FOREIGN KEY ("topico_id") REFERENCES "public"."comunidade_topicos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comunidade_votos" ADD CONSTRAINT "comunidade_votos_usuario_id_usuarios_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuarios"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comunidade_votos" ADD CONSTRAINT "comunidade_votos_opcao_id_comunidade_opcoes_id_fk" FOREIGN KEY ("opcao_id") REFERENCES "public"."comunidade_opcoes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "perfis_membro" ADD CONSTRAINT "perfis_membro_usuario_id_usuarios_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuarios"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "comunidade_comentarios_topico_idx" ON "comunidade_comentarios" USING btree ("topico_id","criado_em");--> statement-breakpoint
CREATE INDEX "comunidade_topicos_status_idx" ON "comunidade_topicos" USING btree ("status","publicado_em");