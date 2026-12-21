ALTER TABLE "plans" ADD COLUMN "year" integer;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "year" integer;--> statement-breakpoint
ALTER TABLE "reports" ADD COLUMN "year" integer;--> statement-breakpoint
UPDATE "plans"
SET "year" = COALESCE(
  CASE
    WHEN substring("period" from '[0-9]{4}') BETWEEN '1900' AND '2100'
    THEN substring("period" from '[0-9]{4}')::integer
  END,
  CASE
    WHEN extract(year from "validity_start") BETWEEN 1900 AND 2100
    THEN extract(year from "validity_start")::integer
  END,
  CASE
    WHEN extract(year from "validity_end") BETWEEN 1900 AND 2100
    THEN extract(year from "validity_end")::integer
  END,
  extract(year from "created_at")::integer
);--> statement-breakpoint
UPDATE "projects"
SET "year" = COALESCE(
  CASE
    WHEN extract(year from "start_date") BETWEEN 1900 AND 2100
    THEN extract(year from "start_date")::integer
  END,
  CASE
    WHEN extract(year from "end_date") BETWEEN 1900 AND 2100
    THEN extract(year from "end_date")::integer
  END,
  extract(year from "created_at")::integer
);--> statement-breakpoint
UPDATE "reports"
SET "year" = COALESCE(
  CASE
    WHEN substring("period" from '[0-9]{4}') BETWEEN '1900' AND '2100'
    THEN substring("period" from '[0-9]{4}')::integer
  END,
  CASE
    WHEN extract(year from "publication_date") BETWEEN 1900 AND 2100
    THEN extract(year from "publication_date")::integer
  END,
  extract(year from "created_at")::integer
);--> statement-breakpoint
ALTER TABLE "plans" ALTER COLUMN "year" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "projects" ALTER COLUMN "year" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "reports" ALTER COLUMN "year" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "plans" ADD CONSTRAINT "plans_year_range" CHECK ("plans"."year" between 1900 and 2100);--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_year_range" CHECK ("projects"."year" between 1900 and 2100);--> statement-breakpoint
ALTER TABLE "reports" ADD CONSTRAINT "reports_year_range" CHECK ("reports"."year" between 1900 and 2100);--> statement-breakpoint
CREATE INDEX "plans_year_idx" ON "plans" USING btree ("year");--> statement-breakpoint
CREATE INDEX "projects_year_idx" ON "projects" USING btree ("year");--> statement-breakpoint
CREATE INDEX "reports_year_idx" ON "reports" USING btree ("year");
