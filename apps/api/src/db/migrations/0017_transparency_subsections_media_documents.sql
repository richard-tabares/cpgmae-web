DELETE FROM "transparency_items";--> statement-breakpoint
CREATE TABLE "transparency_subsections" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"section_id" uuid NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"position" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "transparency_subsections_position_non_negative" CHECK ("transparency_subsections"."position" >= 0)
);
--> statement-breakpoint
ALTER TABLE "transparency_items" DROP CONSTRAINT "transparency_items_section_id_transparency_sections_id_fk";--> statement-breakpoint
DROP INDEX "transparency_items_section_content_idx";--> statement-breakpoint
DROP INDEX "transparency_items_section_id_idx";--> statement-breakpoint
ALTER TABLE "transparency_items" DROP COLUMN "section_id";--> statement-breakpoint
ALTER TABLE "transparency_items" ALTER COLUMN "content_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "transparency_items" ADD COLUMN "subsection_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "transparency_items" ADD COLUMN "link_title" text;--> statement-breakpoint
ALTER TABLE "transparency_items" ADD COLUMN "link_url" text;--> statement-breakpoint
ALTER TABLE "transparency_items" ADD COLUMN "link_summary" text;--> statement-breakpoint
DELETE FROM "search_documents" WHERE "content_type" = 'document';--> statement-breakpoint
DROP TABLE "document_versions";--> statement-breakpoint
DROP TABLE "documents";--> statement-breakpoint
DELETE FROM "permissions" WHERE "key" IN ('documents:read', 'documents:write');--> statement-breakpoint
ALTER TABLE "media" ADD COLUMN "title" text;--> statement-breakpoint
ALTER TABLE "media" ADD COLUMN "description" text;--> statement-breakpoint
ALTER TABLE "media" ADD COLUMN "document_type" text;--> statement-breakpoint
ALTER TABLE "media" ADD COLUMN "publication_date" date;--> statement-breakpoint
ALTER TABLE "media" ADD COLUMN "source" text;--> statement-breakpoint
ALTER TABLE "media" ADD COLUMN "author" text;--> statement-breakpoint
ALTER TABLE "media" ADD COLUMN "accessibility_checked" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "media" ADD COLUMN "accessibility_notes" text;--> statement-breakpoint
ALTER TABLE "transparency_subsections" ADD CONSTRAINT "transparency_subsections_section_id_transparency_sections_id_fk" FOREIGN KEY ("section_id") REFERENCES "public"."transparency_sections"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transparency_items" ADD CONSTRAINT "transparency_items_subsection_id_transparency_subsections_id_fk" FOREIGN KEY ("subsection_id") REFERENCES "public"."transparency_subsections"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "transparency_subsections_section_id_idx" ON "transparency_subsections" USING btree ("section_id");--> statement-breakpoint
CREATE INDEX "transparency_subsections_section_position_idx" ON "transparency_subsections" USING btree ("section_id","position");--> statement-breakpoint
CREATE INDEX "transparency_items_subsection_id_idx" ON "transparency_items" USING btree ("subsection_id");--> statement-breakpoint
CREATE UNIQUE INDEX "transparency_items_subsection_content_idx" ON "transparency_items" USING btree ("subsection_id","content_type","content_id");--> statement-breakpoint
ALTER TABLE "transparency_items" ADD CONSTRAINT "transparency_items_link_or_content" CHECK (("transparency_items"."content_type" = 'link' and "transparency_items"."link_title" is not null and "transparency_items"."link_url" is not null and "transparency_items"."content_id" is null) or ("transparency_items"."content_type" <> 'link' and "transparency_items"."content_id" is not null));--> statement-breakpoint
CREATE INDEX "media_document_type_idx" ON "media" USING btree ("document_type");--> statement-breakpoint
CREATE INDEX "media_publication_date_idx" ON "media" USING btree ("publication_date");--> statement-breakpoint
CREATE TRIGGER transparency_subsections_set_updated_at BEFORE UPDATE ON "transparency_subsections" FOR EACH ROW EXECUTE FUNCTION set_updated_at();

--> statement-breakpoint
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

  IF v_id IS NULL THEN
    IF TG_OP = 'DELETE' THEN
      RETURN OLD;
    END IF;
    RETURN NEW;
  END IF;

  SELECT ts.code INTO v_section
  FROM transparency_items ti
  INNER JOIN transparency_subsections tsub ON tsub.id = ti.subsection_id
  INNER JOIN transparency_sections ts ON ts.id = tsub.section_id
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
$$ LANGUAGE plpgsql;
