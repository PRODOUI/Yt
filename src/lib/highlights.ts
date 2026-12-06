import "server-only";
import { db, databaseConfigured } from "@/db";
import { highlights } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { editorial } from "./catalog";
import type { Highlight, Region } from "./types";
export function present(
  row: typeof highlights.$inferSelect,
  privateFields = false,
): Highlight {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    competitionId: row.competitionId,
    league: row.competitionName,
    region: row.region as Region,
    image:
      row.region === "morocco"
        ? "/images/derby.webp"
        : row.region === "europe"
          ? "/images/paris.webp"
          : "/images/atlas-hero.webp",
    date: row.createdAt.toISOString(),
    sourceUrl:
      row.sourceType === "file" ? `/api/media/${row.id}` : row.sourceUrl || "",
    provider:
      row.sourceType === "file"
        ? "مجتمع كورة+"
        : row.sourceType === "youtube"
          ? "YouTube"
          : new URL(row.sourceUrl!).hostname.replace(/^www\./, ""),
    type: row.sourceType as Highlight["type"],
    ...(privateFields
      ? {
          status: row.status,
          note: row.reviewNote || "",
          rights: row.rightsEvidence,
        }
      : {}),
  };
}
export async function published() {
  if (!databaseConfigured) return editorial;
  const rows = await db
    .select()
    .from(highlights)
    .where(eq(highlights.status, "approved"))
    .orderBy(desc(highlights.createdAt));
  return [...rows.map((r) => present(r)), ...editorial];
}
