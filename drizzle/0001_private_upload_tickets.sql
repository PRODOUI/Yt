CREATE TABLE "athar_upload_intents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" uuid NOT NULL,
	"library" text NOT NULL,
	"bucket_name" text NOT NULL,
	"object_key" text NOT NULL,
	"mime_type" text NOT NULL,
	"bytes" integer NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	CONSTRAINT "athar_upload_intents_object_key_unique" UNIQUE("object_key")
);
--> statement-breakpoint
ALTER TABLE "athar_upload_intents" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "athar_upload_intents" ADD CONSTRAINT "athar_upload_intents_owner_id_koora_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."koora_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "athar_upload_expiry_idx" ON "athar_upload_intents" USING btree ("expires_at");