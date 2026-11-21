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
    WHEN 'budgets' THEN 'budget'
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
    WHEN 'budgets' THEN '/presupuesto/' || (v_row->>'year')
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
$$ LANGUAGE plpgsql;--> statement-breakpoint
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
    WHEN 'budgets' THEN 'budget'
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
    WHEN 'budgets' THEN '/presupuesto/' || (v_row->>'year')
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
    coalesce(v_row->>'excerpt', v_row->>'summary', v_row->>'description', v_row->>'object', v_row->>'period', v_row->>'notes', ''),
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
    v_row->>'notes',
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
    WHEN 'budgets' THEN 'planeacion'
    WHEN 'datasets' THEN 'datos-abiertos'
    ELSE NULL
  END;
  v_published := CASE
    WHEN nullif(v_row->>'published_at', '') IS NOT NULL
      THEN (v_row->>'published_at')::timestamptz
    WHEN nullif(v_row->>'publication_date', '') IS NOT NULL
      THEN (v_row->>'publication_date')::date::timestamptz
    WHEN TG_TABLE_NAME = 'budgets'
      THEN make_date((v_row->>'year')::integer, 1, 1)::timestamptz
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

  IF TG_TABLE_NAME = 'budgets' THEN
    v_title := 'Presupuesto ' || (v_row->>'year');
    v_category := 'presupuesto';
  END IF;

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
CREATE TRIGGER budgets_register_url AFTER INSERT OR UPDATE ON "budgets" FOR EACH ROW EXECUTE FUNCTION register_content_url();--> statement-breakpoint
CREATE TRIGGER budgets_sync_search AFTER INSERT OR UPDATE OR DELETE ON "budgets" FOR EACH ROW EXECUTE FUNCTION sync_search_documents();--> statement-breakpoint
UPDATE budgets SET updated_at = now();
--> statement-breakpoint
UPDATE plans SET updated_at = now();--> statement-breakpoint
UPDATE reports SET updated_at = now();--> statement-breakpoint
UPDATE projects SET updated_at = now();--> statement-breakpoint
UPDATE datasets SET updated_at = now();
