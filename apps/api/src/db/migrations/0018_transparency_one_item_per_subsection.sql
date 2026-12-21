DELETE FROM "transparency_items";--> statement-breakpoint
DROP INDEX "transparency_items_subsection_content_idx";--> statement-breakpoint
CREATE UNIQUE INDEX "transparency_items_subsection_unique_idx" ON "transparency_items" USING btree ("subsection_id");
