import { eq } from "drizzle-orm";
import { db } from "@/db";
import { bookmarks } from "@/db/schema";
import { currentUser } from "@/lib/security";
import { allCompetitions, matchFeed } from "@/lib/sports";
import { published } from "@/lib/highlights";
import { localDay, type View } from "@/lib/types";
import KooraSite from "./koora-site";
export type Query = Record<string, string | string[] | undefined>;
export default async function SiteEntry({
  view,
  query = {},
}: {
  view: View;
  query?: Query;
}) {
  const day = localDay(),
    league = typeof query.league === "string" ? query.league : "",
    watch = typeof query.watch === "string" ? query.watch : "";
  const [items, user, leagues, feed] = await Promise.all([
    published(),
    currentUser(),
    allCompetitions(),
    view === "home" || view === "matches"
      ? matchFeed(day, view === "matches" && league ? league : undefined)
      : Promise.resolve({
          matches: [],
          provider: "ESPN",
          date: day,
          updatedAt: new Date().toISOString(),
          unavailable: false,
        }),
  ]);
  const saved = user
    ? await db
        .select({ id: bookmarks.highlightId })
        .from(bookmarks)
        .where(eq(bookmarks.userId, user.id))
    : [];
  return (
    <KooraSite
      key={`${view}:${league}:${watch}`}
      view={view}
      initialItems={items}
      initialUser={user}
      initialSaved={saved.map((s) => s.id)}
      leagues={leagues}
      initialFeed={feed}
      initialLeague={league}
      watchId={watch}
      today={new Date().toISOString()}
    />
  );
}
