CREATE TYPE "public"."lead_origem" AS ENUM('cadastro', 'raio_x', 'kit_google');--> statement-breakpoint
CREATE TYPE "public"."lead_status" AS ENUM('novo', 'contatado', 'virou_cliente');--> statement-breakpoint
CREATE TABLE "kits_google" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"usuario_id" uuid NOT NULL,
	"nome_negocio" text NOT NULL,
	"google_url" text NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "leads" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"usuario_id" uuid NOT NULL,
	"origem" "lead_origem" DEFAULT 'cadastro' NOT NULL,
	"status" "lead_status" DEFAULT 'novo' NOT NULL,
	"empresa_id" uuid,
	"observacao" text,
	"consentimento_em" timestamp with time zone DEFAULT now() NOT NULL,
	"consentimento_versao" text NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	"contatado_em" timestamp with time zone,
	CONSTRAINT "leads_usuario_id_unique" UNIQUE("usuario_id")
);
--> statement-breakpoint
CREATE TABLE "limites_uso" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"chave" text NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "raio_x" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"usuario_id" uuid NOT NULL,
	"nome_negocio" text NOT NULL,
	"segmento" text,
	"instagram" text,
	"google_url" text,
	"whatsapp" text,
	"respostas" jsonb NOT NULL,
	"nota_x10" integer NOT NULL,
	"prioridades" jsonb NOT NULL,
	"versao_regras" text NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "kits_google" ADD CONSTRAINT "kits_google_usuario_id_usuarios_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuarios"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "leads" ADD CONSTRAINT "leads_usuario_id_usuarios_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuarios"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "leads" ADD CONSTRAINT "leads_empresa_id_empresas_id_fk" FOREIGN KEY ("empresa_id") REFERENCES "public"."empresas"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "raio_x" ADD CONSTRAINT "raio_x_usuario_id_usuarios_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuarios"("id") ON DELETE cascade ON UPDATE no action;