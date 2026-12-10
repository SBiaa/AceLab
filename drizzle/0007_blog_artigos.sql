CREATE TYPE "public"."artigo_status" AS ENUM('rascunho', 'publicado');--> statement-breakpoint
CREATE TABLE "artigos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"titulo" text NOT NULL,
	"resumo" text,
	"conteudo" text DEFAULT '' NOT NULL,
	"capa_url" text,
	"status" "artigo_status" DEFAULT 'rascunho' NOT NULL,
	"publicado_em" timestamp with time zone,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	"atualizado_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "artigos_slug_unique" UNIQUE("slug")
);
