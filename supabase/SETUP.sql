-- ATHAR: for a NEW Supabase project. Run in SQL Editor as the database owner.
-- Generated from drizzle/*.sql. Transactional, versioned and repeatable.
-- Does not create an admin, public storage policies, or database passwords.
-- Existing unversioned installations: follow the upgrade instructions.
BEGIN;
SELECT pg_advisory_xact_lock(hashtext('athar:install'));
SET LOCAL search_path TO public;
CREATE SCHEMA IF NOT EXISTS drizzle;
CREATE TABLE IF NOT EXISTS drizzle.__drizzle_migrations (id serial PRIMARY KEY, hash text NOT NULL, created_at bigint);
DO $athar_migration_0$
BEGIN
  IF EXISTS (SELECT 1 FROM drizzle.__drizzle_migrations WHERE created_at=1796581963064 AND hash <> '9609f7a62438c5a9547193c8977b05bbdd596ed2cdb54dd21cccb3180564424f') THEN RAISE EXCEPTION 'Migration fingerprint mismatch; aborting without changes.'; END IF;
  IF NOT EXISTS (SELECT 1 FROM drizzle.__drizzle_migrations WHERE hash='9609f7a62438c5a9547193c8977b05bbdd596ed2cdb54dd21cccb3180564424f' AND created_at=1796581963064) THEN
    IF to_regclass('public.koora_users') IS NOT NULL THEN RAISE EXCEPTION 'Existing Athar database: use the existing-installation upgrade in DEPLOY-VERCEL.md. Nothing was changed.'; END IF;
    CREATE TYPE "public"."koora_role" AS ENUM('member', 'admin');

CREATE TYPE "public"."koora_review_status" AS ENUM('pending', 'approved', 'rejected');

CREATE TABLE "koora_bookmarks" (
	"user_id" uuid NOT NULL,
	"highlight_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "koora_bookmarks_user_id_highlight_id_pk" PRIMARY KEY("user_id","highlight_id")
);


ALTER TABLE "koora_bookmarks" ENABLE ROW LEVEL SECURITY;

CREATE TABLE "athar_follows" (
	"actor" text NOT NULL,
	"channel" text NOT NULL,
	CONSTRAINT "athar_follows_actor_channel_pk" PRIMARY KEY("actor","channel")
);


ALTER TABLE "athar_follows" ENABLE ROW LEVEL SECURITY;

CREATE TABLE "koora_highlights" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" uuid NOT NULL,
	"title" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"competition_id" text NOT NULL,
	"competition_name" text NOT NULL,
	"region" text NOT NULL,
	"source_type" text NOT NULL,
	"source_url" text,
	"media_key" text,
	"media_store" text,
	"mime_type" text,
	"rights_accepted" boolean NOT NULL,
	"rights_evidence" text NOT NULL,
	"status" "koora_review_status" DEFAULT 'pending' NOT NULL,
	"review_note" text,
	"reviewed_by" uuid,
	"reviewed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE "koora_highlights" ENABLE ROW LEVEL SECURITY;

CREATE TABLE "koora_rate_limits" (
	"key" text PRIMARY KEY NOT NULL,
	"count" integer DEFAULT 1 NOT NULL,
	"until" timestamp with time zone NOT NULL
);


ALTER TABLE "koora_rate_limits" ENABLE ROW LEVEL SECURITY;

CREATE TABLE "koora_rights_reports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"reference" text NOT NULL,
	"message" text NOT NULL,
	"resolved" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE "koora_rights_reports" ENABLE ROW LEVEL SECURITY;

CREATE TABLE "koora_sessions" (
	"hash" text PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);


ALTER TABLE "koora_sessions" ENABLE ROW LEVEL SECURITY;

CREATE TABLE "athar_actions" (
	"actor" text NOT NULL,
	"story" text NOT NULL,
	"liked" boolean DEFAULT false NOT NULL,
	"saved" boolean DEFAULT false NOT NULL,
	CONSTRAINT "athar_actions_actor_story_pk" PRIMARY KEY("actor","story")
);


ALTER TABLE "athar_actions" ENABLE ROW LEVEL SECURITY;

CREATE TABLE "athar_comments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"story" text NOT NULL,
	"user_id" uuid NOT NULL,
	"body" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE "athar_comments" ENABLE ROW LEVEL SECURITY;

CREATE TABLE "athar_stories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" uuid NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"era" text NOT NULL,
	"topic" text NOT NULL,
	"reference" text NOT NULL,
	"rights" text NOT NULL,
	"source_type" text NOT NULL,
	"source_url" text,
	"media_key" text,
	"media_store" text,
	"mime_type" text,
	"status" text DEFAULT 'pending' NOT NULL,
	"note" text,
	"reviewed_by" uuid,
	"reviewed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE "athar_stories" ENABLE ROW LEVEL SECURITY;

CREATE TABLE "koora_users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"password_hash" text NOT NULL,
	"role" "koora_role" DEFAULT 'member' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "koora_users_email_unique" UNIQUE("email")
);


ALTER TABLE "koora_users" ENABLE ROW LEVEL SECURITY;

ALTER TABLE "koora_bookmarks" ADD CONSTRAINT "koora_bookmarks_user_id_koora_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."koora_users"("id") ON DELETE cascade ON UPDATE no action;

ALTER TABLE "koora_highlights" ADD CONSTRAINT "koora_highlights_owner_id_koora_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."koora_users"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "koora_highlights" ADD CONSTRAINT "koora_highlights_reviewed_by_koora_users_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."koora_users"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "koora_sessions" ADD CONSTRAINT "koora_sessions_user_id_koora_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."koora_users"("id") ON DELETE cascade ON UPDATE no action;

ALTER TABLE "athar_comments" ADD CONSTRAINT "athar_comments_user_id_koora_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."koora_users"("id") ON DELETE cascade ON UPDATE no action;

ALTER TABLE "athar_stories" ADD CONSTRAINT "athar_stories_owner_id_koora_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."koora_users"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "athar_stories" ADD CONSTRAINT "athar_stories_reviewed_by_koora_users_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."koora_users"("id") ON DELETE no action ON UPDATE no action;

CREATE INDEX "koora_public_idx" ON "koora_highlights" USING btree ("status","created_at");

CREATE INDEX "koora_owner_idx" ON "koora_highlights" USING btree ("owner_id");

CREATE INDEX "koora_session_user_idx" ON "koora_sessions" USING btree ("user_id");

CREATE INDEX "athar_action_story_idx" ON "athar_actions" USING btree ("story");

CREATE INDEX "athar_comment_idx" ON "athar_comments" USING btree ("story","created_at");

CREATE INDEX "athar_review_idx" ON "athar_stories" USING btree ("status","created_at");

CREATE INDEX "athar_owner_idx" ON "athar_stories" USING btree ("owner_id");
    INSERT INTO drizzle.__drizzle_migrations(hash,created_at) VALUES ('9609f7a62438c5a9547193c8977b05bbdd596ed2cdb54dd21cccb3180564424f',1796581963064);
  END IF;
END
$athar_migration_0$;

DO $athar_migration_1$
BEGIN
  IF EXISTS (SELECT 1 FROM drizzle.__drizzle_migrations WHERE created_at=1796582187992 AND hash <> 'ca6380fa6ebd2969dfb42cc01188dba8bc72a8fcb1c8845c1ce94796ba93112d') THEN RAISE EXCEPTION 'Migration fingerprint mismatch; aborting without changes.'; END IF;
  IF NOT EXISTS (SELECT 1 FROM drizzle.__drizzle_migrations WHERE hash='ca6380fa6ebd2969dfb42cc01188dba8bc72a8fcb1c8845c1ce94796ba93112d' AND created_at=1796582187992) THEN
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


ALTER TABLE "athar_upload_intents" ENABLE ROW LEVEL SECURITY;

ALTER TABLE "athar_upload_intents" ADD CONSTRAINT "athar_upload_intents_owner_id_koora_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."koora_users"("id") ON DELETE cascade ON UPDATE no action;

CREATE INDEX "athar_upload_expiry_idx" ON "athar_upload_intents" USING btree ("expires_at");
    INSERT INTO drizzle.__drizzle_migrations(hash,created_at) VALUES ('ca6380fa6ebd2969dfb42cc01188dba8bc72a8fcb1c8845c1ce94796ba93112d',1796582187992);
  END IF;
END
$athar_migration_1$;
COMMIT;
