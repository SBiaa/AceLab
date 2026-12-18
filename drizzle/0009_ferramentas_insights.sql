CREATE TYPE "public"."nivel_acesso" AS ENUM('membro', 'assinante', 'cliente');--> statement-breakpoint
CREATE TYPE "public"."rede_social" AS ENUM('instagram', 'tiktok', 'facebook', 'youtube', 'linkedin', 'threads', 'pinterest', 'x');--> statement-breakpoint
CREATE TABLE "assinaturas_membro" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"usuario_id" uuid NOT NULL,
	"status" "assinatura_status" DEFAULT 'ativa' NOT NULL,
	"inicio" date NOT NULL,
	"fim" date,
	"valor_centavos" integer,
	"observacao" text,
	"provedor" text,
	"provedor_id" text,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ferramentas_acesso" (
	"chave" text PRIMARY KEY NOT NULL,
	"niveis" "nivel_acesso"[] DEFAULT '{}' NOT NULL,
	"ativa" boolean DEFAULT true NOT NULL,
	"atualizado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "insights_perfis" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"usuario_id" uuid NOT NULL,
	"rede" "rede_social" NOT NULL,
	"arroba" text NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "insights_posts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"perfil_id" uuid NOT NULL,
	"usuario_id" uuid NOT NULL,
	"publicado_em" timestamp with time zone NOT NULL,
	"formato" "post_tipo" DEFAULT 'feed' NOT NULL,
	"tema" text,
	"link" text,
	"alcance" integer DEFAULT 0 NOT NULL,
	"visualizacoes" integer DEFAULT 0 NOT NULL,
	"curtidas" integer DEFAULT 0 NOT NULL,
	"comentarios" integer DEFAULT 0 NOT NULL,
	"salvamentos" integer DEFAULT 0 NOT NULL,
	"compartilhamentos" integer DEFAULT 0 NOT NULL,
	"seguidores_ganhos" integer DEFAULT 0 NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	"atualizado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "insights_seguidores" (
	"perfil_id" uuid NOT NULL,
	"data" date NOT NULL,
	"seguidores" integer NOT NULL,
	CONSTRAINT "insights_seguidores_perfil_id_data_pk" PRIMARY KEY("perfil_id","data")
);
--> statement-breakpoint
ALTER TABLE "assinaturas_membro" ADD CONSTRAINT "assinaturas_membro_usuario_id_usuarios_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuarios"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "insights_perfis" ADD CONSTRAINT "insights_perfis_usuario_id_usuarios_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuarios"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "insights_posts" ADD CONSTRAINT "insights_posts_perfil_id_insights_perfis_id_fk" FOREIGN KEY ("perfil_id") REFERENCES "public"."insights_perfis"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "insights_posts" ADD CONSTRAINT "insights_posts_usuario_id_usuarios_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuarios"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "insights_seguidores" ADD CONSTRAINT "insights_seguidores_perfil_id_insights_perfis_id_fk" FOREIGN KEY ("perfil_id") REFERENCES "public"."insights_perfis"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "assinaturas_membro_usuario_idx" ON "assinaturas_membro" USING btree ("usuario_id");--> statement-breakpoint
CREATE INDEX "insights_perfis_usuario_idx" ON "insights_perfis" USING btree ("usuario_id");--> statement-breakpoint
CREATE INDEX "insights_posts_usuario_idx" ON "insights_posts" USING btree ("usuario_id","publicado_em");--> statement-breakpoint
CREATE INDEX "insights_posts_perfil_idx" ON "insights_posts" USING btree ("perfil_id","publicado_em");