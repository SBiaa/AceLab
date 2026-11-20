CREATE TYPE "public"."conexao_meta_status" AS ENUM('ativa', 'erro', 'desconectada');--> statement-breakpoint
CREATE TYPE "public"."metrica_fonte" AS ENUM('manual', 'meta');--> statement-breakpoint
CREATE TABLE "conexoes_meta" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"empresa_id" uuid NOT NULL,
	"ig_user_id" text NOT NULL,
	"ig_username" text,
	"token_cifrado" text NOT NULL,
	"status" "conexao_meta_status" DEFAULT 'ativa' NOT NULL,
	"ultimo_erro" text,
	"ultima_sincronizacao" timestamp with time zone,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "conexoes_meta_empresa_id_unique" UNIQUE("empresa_id")
);
--> statement-breakpoint
ALTER TABLE "post_metricas" ADD COLUMN "fonte" "metrica_fonte" DEFAULT 'manual' NOT NULL;--> statement-breakpoint
ALTER TABLE "posts" ADD COLUMN "meta_media_id" text;--> statement-breakpoint
ALTER TABLE "conexoes_meta" ADD CONSTRAINT "conexoes_meta_empresa_id_empresas_id_fk" FOREIGN KEY ("empresa_id") REFERENCES "public"."empresas"("id") ON DELETE cascade ON UPDATE no action;