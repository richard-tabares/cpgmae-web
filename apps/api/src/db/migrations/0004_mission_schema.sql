CREATE TABLE "budget_items" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"budget_id" uuid NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"category" text NOT NULL,
	"assigned_amount" numeric(18, 2) DEFAULT '0' NOT NULL,
	"executed_amount" numeric(18, 2) DEFAULT '0' NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "budget_items_category_allowed" CHECK ("budget_items"."category" in ('ingreso', 'gasto'))
);
--> statement-breakpoint
CREATE TABLE "budgets" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"year" integer NOT NULL,
	"approved_total" numeric(18, 2),
	"executed_total" numeric(18, 2),
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "budgets_year_range" CHECK ("budgets"."year" between 1900 and 2100)
);
--> statement-breakpoint
CREATE TABLE "contract_documents" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"contract_id" uuid NOT NULL,
	"media_id" uuid NOT NULL,
	"document_type" text,
	"title" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "contracts" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"contract_type" text NOT NULL,
	"number" text NOT NULL,
	"object" text NOT NULL,
	"contractor" text NOT NULL,
	"contractor_document" text,
	"value" numeric(18, 2) NOT NULL,
	"modality" text,
	"start_date" date,
	"end_date" date,
	"status" text NOT NULL,
	"secop_url" text,
	"slug" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "contracts_type_allowed" CHECK ("contracts"."contract_type" in ('contrato', 'convenio')),
	CONSTRAINT "contracts_value_not_negative" CHECK ("contracts"."value" >= 0),
	CONSTRAINT "contracts_status_allowed" CHECK ("contracts"."status" in ('celebrado', 'en_ejecucion', 'terminado', 'liquidado', 'otro'))
);
--> statement-breakpoint
CREATE TABLE "dataset_resources" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"dataset_id" uuid NOT NULL,
	"name" text NOT NULL,
	"format" text NOT NULL,
	"media_id" uuid,
	"url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "dataset_resources_has_source" CHECK ("dataset_resources"."media_id" is not null or "dataset_resources"."url" is not null)
);
--> statement-breakpoint
CREATE TABLE "datasets" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"description" text,
	"formats" text[] DEFAULT '{}'::text[] NOT NULL,
	"license" text NOT NULL,
	"datos_gov_url" text,
	"publication_date" date,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "norm_comments" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"norm_id" uuid,
	"comment_type" text NOT NULL,
	"title" text,
	"author_name" text,
	"author_email" text,
	"body" text NOT NULL,
	"comment_period_start" date,
	"comment_period_end" date,
	"media_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "norm_comments_type_allowed" CHECK ("norm_comments"."comment_type" in ('proyecto_normativo', 'comentario'))
);
--> statement-breakpoint
CREATE TABLE "norms" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"type" text NOT NULL,
	"number" text NOT NULL,
	"year" integer NOT NULL,
	"issuing_entity" text NOT NULL,
	"epigraph" text NOT NULL,
	"summary" text,
	"validity_status" text DEFAULT 'vigente' NOT NULL,
	"publication_date" date NOT NULL,
	"official_url" text,
	"media_id" uuid,
	"slug" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "norms_year_range" CHECK ("norms"."year" between 1900 and 2100),
	CONSTRAINT "norms_validity_status_allowed" CHECK ("norms"."validity_status" in ('vigente', 'derogada', 'modificada', 'compilada'))
);
--> statement-breakpoint
CREATE TABLE "plans" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"type" text NOT NULL,
	"name" text NOT NULL,
	"period" text NOT NULL,
	"validity_start" date,
	"validity_end" date,
	"media_id" uuid,
	"slug" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "plans_type_allowed" CHECK ("plans"."type" in ('plan_accion', 'plan_desarrollo', 'plan_anticorrupcion', 'otro'))
);
--> statement-breakpoint
CREATE TABLE "projects" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"description_html" text,
	"description_text" text,
	"status" text NOT NULL,
	"start_date" date,
	"end_date" date,
	"budget" numeric(18, 2),
	"media_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "reports" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"type" text NOT NULL,
	"title" text NOT NULL,
	"period" text,
	"publication_date" date NOT NULL,
	"media_id" uuid,
	"slug" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "reports_type_allowed" CHECK ("reports"."type" in ('informe_gestion', 'rendicion_cuentas', 'informe_anual', 'otro'))
);
--> statement-breakpoint
CREATE TABLE "transparency_items" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"section_id" uuid NOT NULL,
	"content_type" text NOT NULL,
	"content_id" uuid NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "transparency_sections" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"position" integer NOT NULL,
	"is_mandatory" boolean DEFAULT true NOT NULL,
	"legal_basis" text,
	"not_applicable" boolean DEFAULT false NOT NULL,
	"justification" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "transparency_sections_position_range" CHECK ("transparency_sections"."position" between 1 and 10),
	CONSTRAINT "transparency_sections_not_applicable_justification" CHECK ("transparency_sections"."not_applicable" = false or "transparency_sections"."justification" is not null)
);
--> statement-breakpoint
ALTER TABLE "budget_items" ADD CONSTRAINT "budget_items_budget_id_budgets_id_fk" FOREIGN KEY ("budget_id") REFERENCES "public"."budgets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contract_documents" ADD CONSTRAINT "contract_documents_contract_id_contracts_id_fk" FOREIGN KEY ("contract_id") REFERENCES "public"."contracts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contract_documents" ADD CONSTRAINT "contract_documents_media_id_media_id_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dataset_resources" ADD CONSTRAINT "dataset_resources_dataset_id_datasets_id_fk" FOREIGN KEY ("dataset_id") REFERENCES "public"."datasets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dataset_resources" ADD CONSTRAINT "dataset_resources_media_id_media_id_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "norm_comments" ADD CONSTRAINT "norm_comments_norm_id_norms_id_fk" FOREIGN KEY ("norm_id") REFERENCES "public"."norms"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "norm_comments" ADD CONSTRAINT "norm_comments_media_id_media_id_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "norms" ADD CONSTRAINT "norms_media_id_media_id_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "plans" ADD CONSTRAINT "plans_media_id_media_id_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_media_id_media_id_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reports" ADD CONSTRAINT "reports_media_id_media_id_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transparency_items" ADD CONSTRAINT "transparency_items_section_id_transparency_sections_id_fk" FOREIGN KEY ("section_id") REFERENCES "public"."transparency_sections"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "budget_items_budget_code_idx" ON "budget_items" USING btree ("budget_id","code") WHERE "budget_items"."deleted_at" is null;--> statement-breakpoint
CREATE INDEX "budget_items_budget_id_idx" ON "budget_items" USING btree ("budget_id");--> statement-breakpoint
CREATE UNIQUE INDEX "budgets_year_idx" ON "budgets" USING btree ("year") WHERE "budgets"."deleted_at" is null;--> statement-breakpoint
CREATE INDEX "contract_documents_contract_id_idx" ON "contract_documents" USING btree ("contract_id");--> statement-breakpoint
CREATE UNIQUE INDEX "contracts_number_idx" ON "contracts" USING btree ("number") WHERE "contracts"."deleted_at" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "contracts_slug_idx" ON "contracts" USING btree ("slug") WHERE "contracts"."deleted_at" is null;--> statement-breakpoint
CREATE INDEX "contracts_status_idx" ON "contracts" USING btree ("status");--> statement-breakpoint
CREATE INDEX "dataset_resources_dataset_id_idx" ON "dataset_resources" USING btree ("dataset_id");--> statement-breakpoint
CREATE UNIQUE INDEX "datasets_slug_idx" ON "datasets" USING btree ("slug") WHERE "datasets"."deleted_at" is null;--> statement-breakpoint
CREATE INDEX "datasets_publication_date_idx" ON "datasets" USING btree ("publication_date");--> statement-breakpoint
CREATE INDEX "norm_comments_norm_created_at_idx" ON "norm_comments" USING btree ("norm_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "norms_slug_idx" ON "norms" USING btree ("slug") WHERE "norms"."deleted_at" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "norms_type_number_year_idx" ON "norms" USING btree ("type","number","year");--> statement-breakpoint
CREATE INDEX "norms_publication_date_idx" ON "norms" USING btree ("publication_date");--> statement-breakpoint
CREATE UNIQUE INDEX "plans_slug_idx" ON "plans" USING btree ("slug") WHERE "plans"."deleted_at" is null;--> statement-breakpoint
CREATE INDEX "plans_period_idx" ON "plans" USING btree ("period");--> statement-breakpoint
CREATE UNIQUE INDEX "projects_slug_idx" ON "projects" USING btree ("slug") WHERE "projects"."deleted_at" is null;--> statement-breakpoint
CREATE INDEX "projects_status_idx" ON "projects" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "reports_slug_idx" ON "reports" USING btree ("slug") WHERE "reports"."deleted_at" is null;--> statement-breakpoint
CREATE INDEX "reports_publication_date_idx" ON "reports" USING btree ("publication_date");--> statement-breakpoint
CREATE UNIQUE INDEX "transparency_items_section_content_idx" ON "transparency_items" USING btree ("section_id","content_type","content_id");--> statement-breakpoint
CREATE INDEX "transparency_items_content_idx" ON "transparency_items" USING btree ("content_type","content_id");--> statement-breakpoint
CREATE INDEX "transparency_items_section_id_idx" ON "transparency_items" USING btree ("section_id");--> statement-breakpoint
CREATE UNIQUE INDEX "transparency_sections_code_idx" ON "transparency_sections" USING btree ("code");--> statement-breakpoint
CREATE UNIQUE INDEX "transparency_sections_position_idx" ON "transparency_sections" USING btree ("position");--> statement-breakpoint
CREATE TRIGGER norms_set_updated_at BEFORE UPDATE ON "norms" FOR EACH ROW EXECUTE FUNCTION set_updated_at();
--> statement-breakpoint
CREATE TRIGGER norm_comments_set_updated_at BEFORE UPDATE ON "norm_comments" FOR EACH ROW EXECUTE FUNCTION set_updated_at();
--> statement-breakpoint
CREATE TRIGGER contracts_set_updated_at BEFORE UPDATE ON "contracts" FOR EACH ROW EXECUTE FUNCTION set_updated_at();
--> statement-breakpoint
CREATE TRIGGER contract_documents_set_updated_at BEFORE UPDATE ON "contract_documents" FOR EACH ROW EXECUTE FUNCTION set_updated_at();
--> statement-breakpoint
CREATE TRIGGER projects_set_updated_at BEFORE UPDATE ON "projects" FOR EACH ROW EXECUTE FUNCTION set_updated_at();
--> statement-breakpoint
CREATE TRIGGER plans_set_updated_at BEFORE UPDATE ON "plans" FOR EACH ROW EXECUTE FUNCTION set_updated_at();
--> statement-breakpoint
CREATE TRIGGER reports_set_updated_at BEFORE UPDATE ON "reports" FOR EACH ROW EXECUTE FUNCTION set_updated_at();
--> statement-breakpoint
CREATE TRIGGER budgets_set_updated_at BEFORE UPDATE ON "budgets" FOR EACH ROW EXECUTE FUNCTION set_updated_at();
--> statement-breakpoint
CREATE TRIGGER budget_items_set_updated_at BEFORE UPDATE ON "budget_items" FOR EACH ROW EXECUTE FUNCTION set_updated_at();
--> statement-breakpoint
CREATE TRIGGER transparency_sections_set_updated_at BEFORE UPDATE ON "transparency_sections" FOR EACH ROW EXECUTE FUNCTION set_updated_at();
--> statement-breakpoint
CREATE TRIGGER transparency_items_set_updated_at BEFORE UPDATE ON "transparency_items" FOR EACH ROW EXECUTE FUNCTION set_updated_at();
--> statement-breakpoint
CREATE TRIGGER datasets_set_updated_at BEFORE UPDATE ON "datasets" FOR EACH ROW EXECUTE FUNCTION set_updated_at();
--> statement-breakpoint
CREATE TRIGGER dataset_resources_set_updated_at BEFORE UPDATE ON "dataset_resources" FOR EACH ROW EXECUTE FUNCTION set_updated_at();
