CREATE TABLE "news_images" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"news_id" uuid NOT NULL,
	"media_id" uuid NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "news_images_position_non_negative" CHECK ("news_images"."position" >= 0)
);
--> statement-breakpoint
ALTER TABLE "news_images" ADD CONSTRAINT "news_images_news_id_news_id_fk" FOREIGN KEY ("news_id") REFERENCES "public"."news"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "news_images" ADD CONSTRAINT "news_images_media_id_media_id_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "news_images_news_media_idx" ON "news_images" USING btree ("news_id","media_id");--> statement-breakpoint
CREATE INDEX "news_images_news_position_idx" ON "news_images" USING btree ("news_id","position");--> statement-breakpoint
CREATE TRIGGER news_images_set_updated_at BEFORE UPDATE ON "news_images" FOR EACH ROW EXECUTE FUNCTION set_updated_at();
