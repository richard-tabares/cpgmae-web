CREATE OR REPLACE FUNCTION sync_norm_comment_search()
RETURNS trigger AS $$
DECLARE
  v_norm_slug text;
BEGIN
  IF TG_OP = 'DELETE' THEN
    DELETE FROM search_documents
    WHERE content_type = 'norm_comment' AND content_id = OLD.id;
    RETURN OLD;
  END IF;

  IF NEW.deleted_at IS NOT NULL
    OR NEW.comment_type <> 'comentario'
    OR NEW.status <> 'aprobado' THEN
    DELETE FROM search_documents
    WHERE content_type = 'norm_comment' AND content_id = NEW.id;
    RETURN NEW;
  END IF;

  SELECT slug INTO v_norm_slug
  FROM norms
  WHERE id = NEW.norm_id AND deleted_at IS NULL;

  IF v_norm_slug IS NULL THEN
    DELETE FROM search_documents
    WHERE content_type = 'norm_comment' AND content_id = NEW.id;
    RETURN NEW;
  END IF;

  INSERT INTO search_documents (
    content_type, content_id, title, summary, body_text, url, section_code, published_at, category
  ) VALUES (
    'norm_comment',
    NEW.id,
    coalesce(NEW.title, 'Comentario normativo'),
    left(NEW.body, 300),
    NEW.body,
    '/normatividad/' || v_norm_slug || '#comentario-' || NEW.id,
    'normatividad',
    NEW.created_at,
    'normatividad'
  )
  ON CONFLICT (content_type, content_id) DO UPDATE SET
    title = EXCLUDED.title,
    summary = EXCLUDED.summary,
    body_text = EXCLUDED.body_text,
    url = EXCLUDED.url,
    section_code = EXCLUDED.section_code,
    published_at = EXCLUDED.published_at,
    category = EXCLUDED.category,
    updated_at = now();

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint
CREATE OR REPLACE FUNCTION resync_norm_comments_url()
RETURNS trigger AS $$
BEGIN
  IF NEW.deleted_at IS NOT NULL THEN
    DELETE FROM search_documents
    WHERE content_type = 'norm_comment'
      AND content_id IN (SELECT id FROM norm_comments WHERE norm_id = NEW.id);
    RETURN NEW;
  END IF;

  UPDATE norm_comments SET updated_at = now() WHERE norm_id = NEW.id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
