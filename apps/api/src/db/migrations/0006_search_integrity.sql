CREATE TABLE "search_documents" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"content_type" text NOT NULL,
	"content_id" uuid NOT NULL,
	"title" text NOT NULL,
	"summary" text,
	"body_text" text NOT NULL,
	"url" text NOT NULL,
	"section_code" text,
	"published_at" timestamp with time zone,
	"category" text,
	"tags" text[],
	"search_vector" "tsvector" GENERATED ALWAYS AS (to_tsvector('spanish', coalesce(title, '') || ' ' || coalesce(summary, '') || ' ' || coalesce(body_text, ''))) STORED,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "url_registry" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"url" text NOT NULL,
	"content_type" text NOT NULL,
	"content_id" uuid,
	"kind" text DEFAULT 'content' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "url_registry_kind_allowed" CHECK ("url_registry"."kind" in ('content', 'redirect'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX "search_documents_content_idx" ON "search_documents" USING btree ("content_type","content_id");--> statement-breakpoint
CREATE INDEX "search_documents_type_idx" ON "search_documents" USING btree ("content_type");--> statement-breakpoint
CREATE INDEX "search_documents_section_idx" ON "search_documents" USING btree ("section_code");--> statement-breakpoint
CREATE INDEX "search_documents_published_at_idx" ON "search_documents" USING btree ("published_at");--> statement-breakpoint
CREATE INDEX "search_documents_category_idx" ON "search_documents" USING btree ("category");--> statement-breakpoint
CREATE UNIQUE INDEX "url_registry_url_idx" ON "url_registry" USING btree ("url");--> statement-breakpoint
CREATE INDEX "url_registry_content_idx" ON "url_registry" USING btree ("content_type","content_id");--> statement-breakpoint
CREATE INDEX "url_registry_kind_idx" ON "url_registry" USING btree ("kind");--> statement-breakpoint
CREATE EXTENSION IF NOT EXISTS pg_trgm;
--> statement-breakpoint
CREATE EXTENSION IF NOT EXISTS unaccent;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION immutable_unaccent(text)
RETURNS text AS $$
  SELECT public.unaccent('public.unaccent'::regdictionary, $1)
$$ LANGUAGE sql IMMUTABLE PARALLEL SAFE;
--> statement-breakpoint
CREATE INDEX "search_documents_search_vector_idx" ON "search_documents" USING gin ("search_vector");
--> statement-breakpoint
CREATE INDEX "search_documents_title_trgm_idx" ON "search_documents" USING gin (immutable_unaccent(lower("title")) gin_trgm_ops);
--> statement-breakpoint
CREATE INDEX "search_documents_body_trgm_idx" ON "search_documents" USING gin (immutable_unaccent(lower("body_text")) gin_trgm_ops);
--> statement-breakpoint
CREATE TRIGGER search_documents_set_updated_at BEFORE UPDATE ON "search_documents" FOR EACH ROW EXECUTE FUNCTION set_updated_at();
--> statement-breakpoint
CREATE TRIGGER url_registry_set_updated_at BEFORE UPDATE ON "url_registry" FOR EACH ROW EXECUTE FUNCTION set_updated_at();
--> statement-breakpoint
CREATE OR REPLACE FUNCTION register_content_url()
RETURNS trigger AS $$
DECLARE
  v_type text;
  v_url text;
  v_row jsonb := to_jsonb(NEW);
BEGIN
  v_type := CASE TG_TABLE_NAME
    WHEN 'pages' THEN 'page'
    WHEN 'news' THEN 'news'
    WHEN 'documents' THEN 'document'
    WHEN 'galleries' THEN 'gallery'
    WHEN 'events' THEN 'event'
    WHEN 'norms' THEN 'norm'
    WHEN 'contracts' THEN 'contract'
    WHEN 'projects' THEN 'project'
    WHEN 'plans' THEN 'plan'
    WHEN 'reports' THEN 'report'
    WHEN 'datasets' THEN 'dataset'
  END;

  IF v_type IS NULL THEN
    RETURN NEW;
  END IF;

  v_url := CASE TG_TABLE_NAME
    WHEN 'pages' THEN '/' || coalesce(v_row->>'section', 'pagina') || '/' || (v_row->>'slug')
    WHEN 'news' THEN '/noticias/' || (v_row->>'slug')
    WHEN 'documents' THEN '/documentos/' || (v_row->>'slug')
    WHEN 'galleries' THEN '/galeria/' || (v_row->>'slug')
    WHEN 'events' THEN '/eventos/' || (v_row->>'slug')
    WHEN 'norms' THEN '/normatividad/' || (v_row->>'slug')
    WHEN 'contracts' THEN '/contratacion/' || (v_row->>'slug')
    WHEN 'projects' THEN '/planes-y-proyectos/proyectos/' || (v_row->>'slug')
    WHEN 'plans' THEN '/planes-y-proyectos/planes/' || (v_row->>'slug')
    WHEN 'reports' THEN '/planes-y-proyectos/informes/' || (v_row->>'slug')
    WHEN 'datasets' THEN '/datos-abiertos/' || (v_row->>'slug')
  END;

  UPDATE url_registry
     SET url = v_url, content_type = v_type, updated_at = now()
   WHERE content_type = v_type AND content_id = NEW.id;

  IF NOT FOUND THEN
    INSERT INTO url_registry (url, content_type, content_id, kind)
    VALUES (v_url, v_type, NEW.id, 'content');
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION register_redirect_url()
RETURNS trigger AS $$
BEGIN
  UPDATE url_registry
     SET url = NEW.from_path, content_type = 'redirect', updated_at = now()
   WHERE content_type = 'redirect' AND content_id = NEW.id;

  IF NOT FOUND THEN
    INSERT INTO url_registry (url, content_type, content_id, kind)
    VALUES (NEW.from_path, 'redirect', NEW.id, 'redirect');
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE TRIGGER pages_register_url AFTER INSERT OR UPDATE ON "pages" FOR EACH ROW EXECUTE FUNCTION register_content_url();
--> statement-breakpoint
CREATE TRIGGER news_register_url AFTER INSERT OR UPDATE ON "news" FOR EACH ROW EXECUTE FUNCTION register_content_url();
--> statement-breakpoint
CREATE TRIGGER documents_register_url AFTER INSERT OR UPDATE ON "documents" FOR EACH ROW EXECUTE FUNCTION register_content_url();
--> statement-breakpoint
CREATE TRIGGER galleries_register_url AFTER INSERT OR UPDATE ON "galleries" FOR EACH ROW EXECUTE FUNCTION register_content_url();
--> statement-breakpoint
CREATE TRIGGER events_register_url AFTER INSERT OR UPDATE ON "events" FOR EACH ROW EXECUTE FUNCTION register_content_url();
--> statement-breakpoint
CREATE TRIGGER norms_register_url AFTER INSERT OR UPDATE ON "norms" FOR EACH ROW EXECUTE FUNCTION register_content_url();
--> statement-breakpoint
CREATE TRIGGER contracts_register_url AFTER INSERT OR UPDATE ON "contracts" FOR EACH ROW EXECUTE FUNCTION register_content_url();
--> statement-breakpoint
CREATE TRIGGER projects_register_url AFTER INSERT OR UPDATE ON "projects" FOR EACH ROW EXECUTE FUNCTION register_content_url();
--> statement-breakpoint
CREATE TRIGGER plans_register_url AFTER INSERT OR UPDATE ON "plans" FOR EACH ROW EXECUTE FUNCTION register_content_url();
--> statement-breakpoint
CREATE TRIGGER reports_register_url AFTER INSERT OR UPDATE ON "reports" FOR EACH ROW EXECUTE FUNCTION register_content_url();
--> statement-breakpoint
CREATE TRIGGER datasets_register_url AFTER INSERT OR UPDATE ON "datasets" FOR EACH ROW EXECUTE FUNCTION register_content_url();
--> statement-breakpoint
CREATE TRIGGER redirects_register_url AFTER INSERT OR UPDATE ON "redirects" FOR EACH ROW EXECUTE FUNCTION register_redirect_url();
--> statement-breakpoint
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
BEGIN
  v_type := CASE TG_TABLE_NAME
    WHEN 'pages' THEN 'page'
    WHEN 'news' THEN 'news'
    WHEN 'documents' THEN 'document'
    WHEN 'events' THEN 'event'
    WHEN 'norms' THEN 'norm'
    WHEN 'contracts' THEN 'contract'
    WHEN 'projects' THEN 'project'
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
    coalesce(v_row->>'excerpt', v_row->>'summary', v_row->>'description', v_row->>'object', ''),
    300
  );
  v_body := coalesce(
    v_row->>'body_text',
    v_row->>'description_text',
    v_row->>'answer_text',
    v_row->>'description',
    v_row->>'summary',
    v_row->>'object',
    ''
  );
  v_section := coalesce(v_row->>'section_code', v_row->>'section');
  v_published := nullif(v_row->>'published_at', '')::timestamptz;
  v_category := coalesce(
    v_row->>'document_type',
    v_row->>'type',
    v_row->>'contract_type',
    v_row->>'category'
  );

  INSERT INTO search_documents (
    content_type, content_id, title, summary, body_text, url, section_code, published_at, category, tags
  ) VALUES (
    v_type, NEW.id, v_title, v_summary, v_body, v_url, v_section, v_published, v_category, NULL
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
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE TRIGGER pages_sync_search AFTER INSERT OR UPDATE OR DELETE ON "pages" FOR EACH ROW EXECUTE FUNCTION sync_search_documents();
--> statement-breakpoint
CREATE TRIGGER news_sync_search AFTER INSERT OR UPDATE OR DELETE ON "news" FOR EACH ROW EXECUTE FUNCTION sync_search_documents();
--> statement-breakpoint
CREATE TRIGGER documents_sync_search AFTER INSERT OR UPDATE OR DELETE ON "documents" FOR EACH ROW EXECUTE FUNCTION sync_search_documents();
--> statement-breakpoint
CREATE TRIGGER events_sync_search AFTER INSERT OR UPDATE OR DELETE ON "events" FOR EACH ROW EXECUTE FUNCTION sync_search_documents();
--> statement-breakpoint
CREATE TRIGGER norms_sync_search AFTER INSERT OR UPDATE OR DELETE ON "norms" FOR EACH ROW EXECUTE FUNCTION sync_search_documents();
--> statement-breakpoint
CREATE TRIGGER contracts_sync_search AFTER INSERT OR UPDATE OR DELETE ON "contracts" FOR EACH ROW EXECUTE FUNCTION sync_search_documents();
--> statement-breakpoint
CREATE TRIGGER projects_sync_search AFTER INSERT OR UPDATE OR DELETE ON "projects" FOR EACH ROW EXECUTE FUNCTION sync_search_documents();
--> statement-breakpoint
CREATE TRIGGER datasets_sync_search AFTER INSERT OR UPDATE OR DELETE ON "datasets" FOR EACH ROW EXECUTE FUNCTION sync_search_documents();
--> statement-breakpoint
CREATE TRIGGER faqs_sync_search AFTER INSERT OR UPDATE OR DELETE ON "faqs" FOR EACH ROW EXECUTE FUNCTION sync_search_documents();
