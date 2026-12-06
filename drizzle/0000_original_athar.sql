CREATE TYPE "public"."koora_role" AS ENUM('member', 'admin');--> statement-breakpoint
CREATE TYPE "public"."koora_review_status" AS ENUM('pending', 'approved', 'rejected');--> statement-breakpoint
CREATE TABLE "koora_bookmarks" (
	"user_id" uuid NOT NULL,
	"highlight_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "koora_bookmarks_user_id_highlight_id_pk" PRIMARY KEY("user_id","highlight_id")
);
--> statement-breakpoint
ALTER TABLE "koora_bookmarks" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "athar_follows" (
	"actor" text NOT NULL,
	"channel" text NOT NULL,
	CONSTRAINT "athar_follows_actor_channel_pk" PRIMARY KEY("actor","channel")
);
--> statement-breakpoint
ALTER TABLE "athar_follows" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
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
--> statement-breakpoint
ALTER TABLE "koora_highlights" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "koora_rate_limits" (
	"key" text PRIMARY KEY NOT NULL,
	"count" integer DEFAULT 1 NOT NULL,
	"until" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "koora_rate_limits" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "koora_rights_reports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"reference" text NOT NULL,
	"message" text NOT NULL,
	"resolved" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "koora_rights_reports" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "koora_sessions" (
	"hash" text PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "koora_sessions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "athar_actions" (
	"actor" text NOT NULL,
	"story" text NOT NULL,
	"liked" boolean DEFAULT false NOT NULL,
	"saved" boolean DEFAULT false NOT NULL,
	CONSTRAINT "athar_actions_actor_story_pk" PRIMARY KEY("actor","story")
);
--> statement-breakpoint
ALTER TABLE "athar_actions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "athar_comments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"story" text NOT NULL,
	"user_id" uuid NOT NULL,
	"body" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "athar_comments" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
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
--> statement-breakpoint
ALTER TABLE "athar_stories" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "koora_users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"password_hash" text NOT NULL,
	"role" "koora_role" DEFAULT 'member' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "koora_users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "koora_users" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "koora_bookmarks" ADD CONSTRAINT "koora_bookmarks_user_id_koora_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."koora_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "koora_highlights" ADD CONSTRAINT "koora_highlights_owner_id_koora_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."koora_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "koora_highlights" ADD CONSTRAINT "koora_highlights_reviewed_by_koora_users_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."koora_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "koora_sessions" ADD CONSTRAINT "koora_sessions_user_id_koora_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."koora_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "athar_comments" ADD CONSTRAINT "athar_comments_user_id_koora_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."koora_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "athar_stories" ADD CONSTRAINT "athar_stories_owner_id_koora_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."koora_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "athar_stories" ADD CONSTRAINT "athar_stories_reviewed_by_koora_users_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."koora_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "koora_public_idx" ON "koora_highlights" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "koora_owner_idx" ON "koora_highlights" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "koora_session_user_idx" ON "koora_sessions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "athar_action_story_idx" ON "athar_actions" USING btree ("story");--> statement-breakpoint
CREATE INDEX "athar_comment_idx" ON "athar_comments" USING btree ("story","created_at");--> statement-breakpoint
CREATE INDEX "athar_review_idx" ON "athar_stories" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "athar_owner_idx" ON "athar_stories" USING btree ("owner_id");