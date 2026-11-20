CREATE TYPE "public"."comentario_acao" AS ENUM('aprovou', 'pediu_ajuste', 'comentou');--> statement-breakpoint
CREATE TYPE "public"."meta_indicador" AS ENUM('seguidores', 'avaliacoes_google', 'cliques_whatsapp', 'agendamentos', 'alcance');--> statement-breakpoint
CREATE TABLE "metas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"empresa_id" uuid NOT NULL,
	"competencia" date NOT NULL,
	"indicador" "meta_indicador" NOT NULL,
	"alvo" integer NOT NULL,
	CONSTRAINT "metas_empresa_competencia_indicador_uq" UNIQUE("empresa_id","competencia","indicador")
);
--> statement-breakpoint
CREATE TABLE "post_comentarios" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"post_id" uuid NOT NULL,
	"usuario_id" uuid,
	"texto" text,
	"acao" "comentario_acao" NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "relatorios" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"empresa_id" uuid NOT NULL,
	"competencia" date NOT NULL,
	"comentario" text,
	"atualizado_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "relatorios_empresa_competencia_uq" UNIQUE("empresa_id","competencia")
);
--> statement-breakpoint
ALTER TABLE "metas" ADD CONSTRAINT "metas_empresa_id_empresas_id_fk" FOREIGN KEY ("empresa_id") REFERENCES "public"."empresas"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "post_comentarios" ADD CONSTRAINT "post_comentarios_post_id_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "post_comentarios" ADD CONSTRAINT "post_comentarios_usuario_id_usuarios_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuarios"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "relatorios" ADD CONSTRAINT "relatorios_empresa_id_empresas_id_fk" FOREIGN KEY ("empresa_id") REFERENCES "public"."empresas"("id") ON DELETE cascade ON UPDATE no action;