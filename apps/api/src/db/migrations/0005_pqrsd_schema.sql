CREATE TABLE "pqrsd_attachments" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"request_id" uuid NOT NULL,
	"message_id" uuid,
	"media_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pqrsd_messages" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"request_id" uuid NOT NULL,
	"direction" text NOT NULL,
	"author_user_id" uuid,
	"author_name" text,
	"body" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "pqrsd_messages_direction_allowed" CHECK ("pqrsd_messages"."direction" in ('inbound', 'outbound'))
);
--> statement-breakpoint
CREATE TABLE "pqrsd_reports" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"period" text NOT NULL,
	"generated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"totals" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pqrsd_requests" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"radicado" text NOT NULL,
	"consult_code" text NOT NULL,
	"type" text NOT NULL,
	"is_anonymous" boolean DEFAULT false NOT NULL,
	"requester_name" text,
	"requester_document_type" text,
	"requester_document_number" text,
	"requester_email" text,
	"requester_phone" text,
	"requester_address" text,
	"response_channel" text,
	"subject" text NOT NULL,
	"body" text NOT NULL,
	"status" text DEFAULT 'radicada' NOT NULL,
	"received_at" timestamp with time zone DEFAULT now() NOT NULL,
	"due_at" timestamp with time zone NOT NULL,
	"responded_at" timestamp with time zone,
	"closed_at" timestamp with time zone,
	"assigned_to" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "pqrsd_requests_type_allowed" CHECK ("pqrsd_requests"."type" in ('peticion', 'queja', 'reclamo', 'solicitud_informacion', 'denuncia', 'sugerencia')),
	CONSTRAINT "pqrsd_requests_status_allowed" CHECK ("pqrsd_requests"."status" in ('radicada', 'asignada', 'en_tramite', 'respondida', 'cerrada', 'vencida')),
	CONSTRAINT "pqrsd_requests_closed_at" CHECK ("pqrsd_requests"."status" <> 'cerrada' or "pqrsd_requests"."closed_at" is not null)
);
--> statement-breakpoint
CREATE TABLE "pqrsd_sequences" (
	"year" integer PRIMARY KEY NOT NULL,
	"last_value" bigint DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pqrsd_assignments" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"request_id" uuid NOT NULL,
	"assigned_to" uuid NOT NULL,
	"assigned_by" uuid,
	"assigned_at" timestamp with time zone DEFAULT now() NOT NULL,
	"due_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pqrsd_status_history" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"request_id" uuid NOT NULL,
	"from_status" text,
	"to_status" text NOT NULL,
	"changed_by" uuid,
	"reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "pqrsd_attachments" ADD CONSTRAINT "pqrsd_attachments_request_id_pqrsd_requests_id_fk" FOREIGN KEY ("request_id") REFERENCES "public"."pqrsd_requests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pqrsd_attachments" ADD CONSTRAINT "pqrsd_attachments_message_id_pqrsd_messages_id_fk" FOREIGN KEY ("message_id") REFERENCES "public"."pqrsd_messages"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pqrsd_attachments" ADD CONSTRAINT "pqrsd_attachments_media_id_media_id_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pqrsd_messages" ADD CONSTRAINT "pqrsd_messages_request_id_pqrsd_requests_id_fk" FOREIGN KEY ("request_id") REFERENCES "public"."pqrsd_requests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pqrsd_messages" ADD CONSTRAINT "pqrsd_messages_author_user_id_users_id_fk" FOREIGN KEY ("author_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pqrsd_requests" ADD CONSTRAINT "pqrsd_requests_assigned_to_users_id_fk" FOREIGN KEY ("assigned_to") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pqrsd_assignments" ADD CONSTRAINT "pqrsd_assignments_request_id_pqrsd_requests_id_fk" FOREIGN KEY ("request_id") REFERENCES "public"."pqrsd_requests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pqrsd_assignments" ADD CONSTRAINT "pqrsd_assignments_assigned_to_users_id_fk" FOREIGN KEY ("assigned_to") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pqrsd_assignments" ADD CONSTRAINT "pqrsd_assignments_assigned_by_users_id_fk" FOREIGN KEY ("assigned_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pqrsd_status_history" ADD CONSTRAINT "pqrsd_status_history_request_id_pqrsd_requests_id_fk" FOREIGN KEY ("request_id") REFERENCES "public"."pqrsd_requests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pqrsd_status_history" ADD CONSTRAINT "pqrsd_status_history_changed_by_users_id_fk" FOREIGN KEY ("changed_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "pqrsd_attachments_request_id_idx" ON "pqrsd_attachments" USING btree ("request_id");--> statement-breakpoint
CREATE INDEX "pqrsd_attachments_message_id_idx" ON "pqrsd_attachments" USING btree ("message_id");--> statement-breakpoint
CREATE INDEX "pqrsd_messages_request_created_at_idx" ON "pqrsd_messages" USING btree ("request_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "pqrsd_reports_period_idx" ON "pqrsd_reports" USING btree ("period");--> statement-breakpoint
CREATE UNIQUE INDEX "pqrsd_requests_radicado_idx" ON "pqrsd_requests" USING btree ("radicado");--> statement-breakpoint
CREATE UNIQUE INDEX "pqrsd_requests_consult_code_idx" ON "pqrsd_requests" USING btree ("consult_code");--> statement-breakpoint
CREATE INDEX "pqrsd_requests_status_due_at_idx" ON "pqrsd_requests" USING btree ("status","due_at");--> statement-breakpoint
CREATE INDEX "pqrsd_requests_assigned_to_idx" ON "pqrsd_requests" USING btree ("assigned_to");--> statement-breakpoint
CREATE INDEX "pqrsd_requests_received_at_idx" ON "pqrsd_requests" USING btree ("received_at");--> statement-breakpoint
CREATE INDEX "pqrsd_assignments_request_id_idx" ON "pqrsd_assignments" USING btree ("request_id");--> statement-breakpoint
CREATE INDEX "pqrsd_assignments_assigned_to_idx" ON "pqrsd_assignments" USING btree ("assigned_to");--> statement-breakpoint
CREATE INDEX "pqrsd_status_history_request_created_at_idx" ON "pqrsd_status_history" USING btree ("request_id","created_at");--> statement-breakpoint
CREATE TRIGGER pqrsd_requests_set_updated_at BEFORE UPDATE ON "pqrsd_requests" FOR EACH ROW EXECUTE FUNCTION set_updated_at();
--> statement-breakpoint
CREATE TRIGGER pqrsd_messages_set_updated_at BEFORE UPDATE ON "pqrsd_messages" FOR EACH ROW EXECUTE FUNCTION set_updated_at();
--> statement-breakpoint
CREATE TRIGGER pqrsd_attachments_set_updated_at BEFORE UPDATE ON "pqrsd_attachments" FOR EACH ROW EXECUTE FUNCTION set_updated_at();
--> statement-breakpoint
CREATE TRIGGER pqrsd_status_history_set_updated_at BEFORE UPDATE ON "pqrsd_status_history" FOR EACH ROW EXECUTE FUNCTION set_updated_at();
--> statement-breakpoint
CREATE TRIGGER pqrsd_assignments_set_updated_at BEFORE UPDATE ON "pqrsd_assignments" FOR EACH ROW EXECUTE FUNCTION set_updated_at();
--> statement-breakpoint
CREATE TRIGGER pqrsd_reports_set_updated_at BEFORE UPDATE ON "pqrsd_reports" FOR EACH ROW EXECUTE FUNCTION set_updated_at();
--> statement-breakpoint
CREATE TRIGGER pqrsd_sequences_set_updated_at BEFORE UPDATE ON "pqrsd_sequences" FOR EACH ROW EXECUTE FUNCTION set_updated_at();
