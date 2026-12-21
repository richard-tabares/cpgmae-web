CREATE TABLE "directory_entries" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"dependency" text NOT NULL,
	"name" text NOT NULL,
	"address" text,
	"phone" text NOT NULL,
	"email" text NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "directory_entries_position_non_negative" CHECK ("directory_entries"."position" >= 0)
);
--> statement-breakpoint
CREATE INDEX "directory_entries_position_idx" ON "directory_entries" USING btree ("position");
--> statement-breakpoint
CREATE INDEX "directory_entries_deleted_position_idx" ON "directory_entries" USING btree ("deleted_at","position");
--> statement-breakpoint
CREATE INDEX "directory_entries_dependency_idx" ON "directory_entries" USING btree ("dependency");
--> statement-breakpoint
CREATE TRIGGER directory_entries_set_updated_at BEFORE UPDATE ON "directory_entries" FOR EACH ROW EXECUTE FUNCTION set_updated_at();
--> statement-breakpoint
INSERT INTO "menu_items" ("id", "menu_id", "parent_id", "label", "link_type", "url", "target", "position", "visible")
SELECT
	'01900000-0000-7000-8000-00000000013c',
	'01900000-0000-7000-8000-000000000064',
	'01900000-0000-7000-8000-00000000012c',
	'Directorio institucional',
	'internal',
	'/institucional/directorio',
	'_self',
	6,
	true
WHERE EXISTS (SELECT 1 FROM "menus" WHERE "id" = '01900000-0000-7000-8000-000000000064')
ON CONFLICT ("id") DO NOTHING;
