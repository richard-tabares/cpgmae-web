CREATE TABLE "email_deliveries" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"dedupe_key" text NOT NULL,
	"recipient" text NOT NULL,
	"template" text NOT NULL,
	"subject" text NOT NULL,
	"status" text NOT NULL,
	"provider_id" text,
	"error" text,
	"attempts" integer DEFAULT 0 NOT NULL,
	"sent_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "email_deliveries_dedupe_key_unique" UNIQUE("dedupe_key"),
	CONSTRAINT "email_deliveries_status_allowed" CHECK ("email_deliveries"."status" in ('queued', 'sent', 'failed', 'logged'))
);
--> statement-breakpoint
ALTER TABLE "documents" ADD COLUMN "accessibility_checked" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "documents" ADD COLUMN "accessibility_notes" text;--> statement-breakpoint
ALTER TABLE "media" ADD COLUMN "visibility" text DEFAULT 'private' NOT NULL;--> statement-breakpoint
ALTER TABLE "norm_comments" ADD COLUMN "parent_id" uuid;--> statement-breakpoint
ALTER TABLE "norm_comments" ADD COLUMN "status" text DEFAULT 'pendiente' NOT NULL;--> statement-breakpoint
ALTER TABLE "norm_comments" ADD COLUMN "moderated_by" uuid;--> statement-breakpoint
ALTER TABLE "norm_comments" ADD COLUMN "moderated_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "pqrsd_attachments" ADD COLUMN "visibility" text DEFAULT 'public' NOT NULL;--> statement-breakpoint
ALTER TABLE "pqrsd_messages" ADD COLUMN "visibility" text DEFAULT 'public' NOT NULL;--> statement-breakpoint
ALTER TABLE "pqrsd_requests" ADD COLUMN "extended_due_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "pqrsd_requests" ADD COLUMN "extension_reason" text;--> statement-breakpoint
ALTER TABLE "pqrsd_requests" ADD COLUMN "extension_count" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "must_change_password" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "is_active" boolean DEFAULT true NOT NULL;--> statement-breakpoint
CREATE INDEX "email_deliveries_status_idx" ON "email_deliveries" USING btree ("status");--> statement-breakpoint
CREATE INDEX "email_deliveries_template_idx" ON "email_deliveries" USING btree ("template");--> statement-breakpoint
CREATE INDEX "email_deliveries_created_at_idx" ON "email_deliveries" USING btree ("created_at");--> statement-breakpoint
ALTER TABLE "norm_comments" ADD CONSTRAINT "norm_comments_parent_id_norm_comments_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."norm_comments"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "norm_comments" ADD CONSTRAINT "norm_comments_moderated_by_users_id_fk" FOREIGN KEY ("moderated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "media_visibility_idx" ON "media" USING btree ("visibility");--> statement-breakpoint
CREATE INDEX "norm_comments_parent_status_idx" ON "norm_comments" USING btree ("parent_id","status");--> statement-breakpoint
CREATE INDEX "norm_comments_status_idx" ON "norm_comments" USING btree ("status");--> statement-breakpoint
CREATE INDEX "users_is_active_idx" ON "users" USING btree ("is_active");--> statement-breakpoint
ALTER TABLE "media" ADD CONSTRAINT "media_visibility_allowed" CHECK ("media"."visibility" in ('public', 'private'));--> statement-breakpoint
ALTER TABLE "norm_comments" ADD CONSTRAINT "norm_comments_status_allowed" CHECK ("norm_comments"."status" in ('pendiente', 'aprobado', 'rechazado'));--> statement-breakpoint
ALTER TABLE "norm_comments" ADD CONSTRAINT "norm_comments_comment_parent" CHECK ("norm_comments"."comment_type" <> 'comentario' or "norm_comments"."parent_id" is not null) NOT VALID;--> statement-breakpoint
ALTER TABLE "pqrsd_attachments" ADD CONSTRAINT "pqrsd_attachments_visibility_allowed" CHECK ("pqrsd_attachments"."visibility" in ('public', 'internal'));--> statement-breakpoint
ALTER TABLE "pqrsd_messages" ADD CONSTRAINT "pqrsd_messages_visibility_allowed" CHECK ("pqrsd_messages"."visibility" in ('public', 'internal'));--> statement-breakpoint
ALTER TABLE "pqrsd_requests" ADD CONSTRAINT "pqrsd_requests_extension_count" CHECK ("pqrsd_requests"."extension_count" between 0 and 1);--> statement-breakpoint
CREATE TRIGGER email_deliveries_set_updated_at BEFORE UPDATE ON "email_deliveries" FOR EACH ROW EXECUTE FUNCTION set_updated_at();--> statement-breakpoint
CREATE OR REPLACE FUNCTION sync_search_documents()
RETURNS trigger AS $$
DECLARE
  v_type text;
  v_row jsonb;
  v_url text;
  v_title text;
  v_summary text;
  v_body text;
  v_section text;
  v_published timestamptz;
  v_category text;
  v_tags text[];
BEGIN
  v_type := CASE TG_TABLE_NAME
    WHEN 'pages' THEN 'page'
    WHEN 'news' THEN 'news'
    WHEN 'documents' THEN 'document'
    WHEN 'events' THEN 'event'
    WHEN 'norms' THEN 'norm'
    WHEN 'contracts' THEN 'contract'
    WHEN 'projects' THEN 'project'
    WHEN 'plans' THEN 'plan'
    WHEN 'reports' THEN 'report'
    WHEN 'datasets' THEN 'dataset'
    WHEN 'faqs' THEN 'faq'
  END;

  IF v_type IS NULL THEN
    IF TG_OP = 'DELETE' THEN
      RETURN OLD;
    END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'DELETE' THEN
    DELETE FROM search_documents WHERE content_type = v_type AND content_id = OLD.id;
    RETURN OLD;
  END IF;

  v_row := to_jsonb(NEW);

  IF (v_row->>'deleted_at') IS NOT NULL THEN
    DELETE FROM search_documents WHERE content_type = v_type AND content_id = NEW.id;
    RETURN NEW;
  END IF;

  v_url := CASE TG_TABLE_NAME
    WHEN 'pages' THEN '/' || coalesce(v_row->>'section', 'pagina') || '/' || (v_row->>'slug')
    WHEN 'news' THEN '/noticias/' || (v_row->>'slug')
    WHEN 'documents' THEN '/documentos/' || (v_row->>'slug')
    WHEN 'events' THEN '/eventos/' || (v_row->>'slug')
    WHEN 'norms' THEN '/normatividad/' || (v_row->>'slug')
    WHEN 'contracts' THEN '/contratacion/' || (v_row->>'slug')
    WHEN 'projects' THEN '/planes-y-proyectos/proyectos/' || (v_row->>'slug')
    WHEN 'plans' THEN '/planes-y-proyectos/planes/' || (v_row->>'slug')
    WHEN 'reports' THEN '/planes-y-proyectos/informes/' || (v_row->>'slug')
    WHEN 'datasets' THEN '/datos-abiertos/' || (v_row->>'slug')
    WHEN 'faqs' THEN '/preguntas-frecuentes#' || NEW.id::text
  END;

  v_title := coalesce(
    v_row->>'title',
    v_row->>'name',
    v_row->>'epigraph',
    v_row->>'object',
    v_row->>'question',
    ''
  );
  v_summary := left(
    coalesce(v_row->>'excerpt', v_row->>'summary', v_row->>'description', v_row->>'object', v_row->>'period', ''),
    300
  );
  v_body := coalesce(
    v_row->>'body_text',
    v_row->>'description_text',
    v_row->>'answer_text',
    v_row->>'description',
    v_row->>'summary',
    v_row->>'object',
    v_row->>'name',
    ''
  );
  v_section := CASE TG_TABLE_NAME
    WHEN 'pages' THEN v_row->>'section'
    WHEN 'news' THEN 'noticias'
    WHEN 'documents' THEN NULL
    WHEN 'events' THEN 'atencion'
    WHEN 'faqs' THEN 'atencion'
    WHEN 'norms' THEN 'normatividad'
    WHEN 'contracts' THEN 'contratacion'
    WHEN 'projects' THEN 'planeacion'
    WHEN 'plans' THEN 'planeacion'
    WHEN 'reports' THEN 'planeacion'
    WHEN 'datasets' THEN 'datos-abiertos'
    ELSE NULL
  END;
  v_published := CASE
    WHEN nullif(v_row->>'published_at', '') IS NOT NULL
      THEN (v_row->>'published_at')::timestamptz
    WHEN nullif(v_row->>'publication_date', '') IS NOT NULL
      THEN (v_row->>'publication_date')::date::timestamptz
    ELSE NULL
  END;
  v_category := coalesce(
    v_row->>'document_type',
    v_row->>'type',
    v_row->>'contract_type',
    v_row->>'category',
    v_row->>'status'
  );
  v_tags := NULL;

  IF TG_TABLE_NAME = 'news' THEN
    SELECT c.name INTO v_category
    FROM news_category_links l
    INNER JOIN news_categories c ON c.id = l.category_id
    WHERE l.news_id = NEW.id AND c.deleted_at IS NULL
    ORDER BY l.position, c.name
    LIMIT 1;

    SELECT array_agg(t.name ORDER BY t.name) INTO v_tags
    FROM news_tag_links l
    INNER JOIN news_tags t ON t.id = l.tag_id
    WHERE l.news_id = NEW.id AND t.deleted_at IS NULL;
  END IF;

  INSERT INTO search_documents (
    content_type, content_id, title, summary, body_text, url, section_code, published_at, category, tags
  ) VALUES (
    v_type, NEW.id, v_title, v_summary, v_body, v_url, v_section, v_published, v_category, v_tags
  )
  ON CONFLICT (content_type, content_id) DO UPDATE SET
    title = EXCLUDED.title,
    summary = EXCLUDED.summary,
    body_text = EXCLUDED.body_text,
    url = EXCLUDED.url,
    section_code = EXCLUDED.section_code,
    published_at = EXCLUDED.published_at,
    category = EXCLUDED.category,
    tags = EXCLUDED.tags,
    updated_at = now();

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint
CREATE TRIGGER plans_sync_search AFTER INSERT OR UPDATE OR DELETE ON "plans" FOR EACH ROW EXECUTE FUNCTION sync_search_documents();--> statement-breakpoint
CREATE TRIGGER reports_sync_search AFTER INSERT OR UPDATE OR DELETE ON "reports" FOR EACH ROW EXECUTE FUNCTION sync_search_documents();--> statement-breakpoint
CREATE OR REPLACE FUNCTION resync_news_search()
RETURNS trigger AS $$
DECLARE
  v_news_id uuid;
BEGIN
  IF TG_OP = 'DELETE' THEN
    v_news_id := OLD.news_id;
  ELSE
    v_news_id := NEW.news_id;
  END IF;

  UPDATE news SET updated_at = now() WHERE id = v_news_id;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint
CREATE TRIGGER news_category_links_sync_search AFTER INSERT OR UPDATE OR DELETE ON "news_category_links" FOR EACH ROW EXECUTE FUNCTION resync_news_search();--> statement-breakpoint
CREATE TRIGGER news_tag_links_sync_search AFTER INSERT OR UPDATE OR DELETE ON "news_tag_links" FOR EACH ROW EXECUTE FUNCTION resync_news_search();--> statement-breakpoint
CREATE OR REPLACE FUNCTION sync_transparency_section()
RETURNS trigger AS $$
DECLARE
  v_type text;
  v_id uuid;
  v_section text;
BEGIN
  IF TG_OP = 'DELETE' THEN
    v_type := OLD.content_type;
    v_id := OLD.content_id;
  ELSE
    v_type := NEW.content_type;
    v_id := NEW.content_id;
  END IF;

  SELECT ts.code INTO v_section
  FROM transparency_items ti
  INNER JOIN transparency_sections ts ON ts.id = ti.section_id
  WHERE ti.content_type = v_type AND ti.content_id = v_id
  ORDER BY ti.position, ti.created_at
  LIMIT 1;

  UPDATE search_documents
  SET section_code = v_section, updated_at = now()
  WHERE content_type = v_type AND content_id = v_id;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint
CREATE TRIGGER transparency_items_sync_search AFTER INSERT OR UPDATE OR DELETE ON "transparency_items" FOR EACH ROW EXECUTE FUNCTION sync_transparency_section();
--> statement-breakpoint
UPDATE news SET updated_at = now();--> statement-breakpoint
UPDATE documents SET updated_at = now();--> statement-breakpoint
UPDATE norms SET updated_at = now();--> statement-breakpoint
UPDATE plans SET updated_at = now();--> statement-breakpoint
UPDATE reports SET updated_at = now();
