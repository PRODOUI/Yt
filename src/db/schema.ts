import {
  pgTable,
  uuid,
  text,
  timestamp,
  integer,
  boolean,
  primaryKey,
  index,
  pgEnum,
} from "drizzle-orm/pg-core";

// Athar keeps its editorial workspace separate from the existing sports archive.
export const storyPosts = pgTable(
  "athar_stories",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => users.id),
    title: text("title").notNull(),
    description: text("description").notNull(),
    era: text("era").notNull(),
    topic: text("topic").notNull(),
    reference: text("reference").notNull(),
    rights: text("rights").notNull(),
    sourceType: text("source_type").notNull(),
    sourceUrl: text("source_url"),
    mediaKey: text("media_key"),
    mediaStore: text("media_store"),
    mimeType: text("mime_type"),
    status: text("status").default("pending").notNull(),
    note: text("note"),
    reviewedBy: uuid("reviewed_by").references(() => users.id),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    index("athar_review_idx").on(t.status, t.createdAt),
    index("athar_owner_idx").on(t.ownerId),
  ],
).enableRLS();
export const storyActions = pgTable(
  "athar_actions",
  {
    actor: text("actor").notNull(),
    story: text("story").notNull(),
    liked: boolean("liked").notNull().default(false),
    saved: boolean("saved").notNull().default(false),
  },
  (t) => [
    primaryKey({ columns: [t.actor, t.story] }),
    index("athar_action_story_idx").on(t.story),
  ],
).enableRLS();
export const storyComments = pgTable(
  "athar_comments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    story: text("story").notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [index("athar_comment_idx").on(t.story, t.createdAt)],
).enableRLS();
export const channelFollows = pgTable(
  "athar_follows",
  {
    actor: text("actor").notNull(),
    channel: text("channel").notNull(),
  },
  (t) => [primaryKey({ columns: [t.actor, t.channel] })],
).enableRLS();

export const roleEnum = pgEnum("koora_role", ["member", "admin"]);
export const statusEnum = pgEnum("koora_review_status", [
  "pending",
  "approved",
  "rejected",
]);
export const users = pgTable("koora_users", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: roleEnum("role").default("member").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
}).enableRLS();
// Only the owner can redeem an intent; redemption and the pending post are one transaction.
export const uploadIntents = pgTable(
  "athar_upload_intents",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    library: text("library").notNull(),
    bucketName: text("bucket_name").notNull(),
    objectKey: text("object_key").notNull().unique(),
    mimeType: text("mime_type").notNull(),
    bytes: integer("bytes").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (t) => [index("athar_upload_expiry_idx").on(t.expiresAt)],
).enableRLS();

export const sessions = pgTable(
  "koora_sessions",
  {
    hash: text("hash").primaryKey(),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (t) => [index("koora_session_user_idx").on(t.userId)],
).enableRLS();
export const highlights = pgTable(
  "koora_highlights",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    ownerId: uuid("owner_id")
      .references(() => users.id)
      .notNull(),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    competitionId: text("competition_id").notNull(),
    competitionName: text("competition_name").notNull(),
    region: text("region").notNull(),
    sourceType: text("source_type").notNull(),
    sourceUrl: text("source_url"),
    mediaKey: text("media_key"),
    mediaStore: text("media_store"),
    mimeType: text("mime_type"),
    rightsAccepted: boolean("rights_accepted").notNull(),
    rightsEvidence: text("rights_evidence").notNull(),
    status: statusEnum("status").notNull().default("pending"),
    reviewNote: text("review_note"),
    reviewedBy: uuid("reviewed_by").references(() => users.id),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    index("koora_public_idx").on(t.status, t.createdAt),
    index("koora_owner_idx").on(t.ownerId),
  ],
).enableRLS();
export const bookmarks = pgTable(
  "koora_bookmarks",
  {
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    highlightId: text("highlight_id").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.highlightId] })],
).enableRLS();
export const limits = pgTable("koora_rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull().default(1),
  until: timestamp("until", { withTimezone: true }).notNull(),
}).enableRLS();
export const rightsReports = pgTable("koora_rights_reports", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: text("email").notNull(),
  reference: text("reference").notNull(),
  message: text("message").notNull(),
  resolved: boolean("resolved").default(false).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
}).enableRLS();
