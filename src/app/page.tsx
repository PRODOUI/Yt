import { databaseConfigured } from "@/db";
import AtharApp from "@/components/athar/app";
import { publicStories, actor, personal, totals } from "@/lib/athar/server";
import { currentUser } from "@/lib/security";
import "./athar.css";
export const dynamic = "force-dynamic";
export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ v?: string | string[] }>;
}) {
  const q = await searchParams;
  const [stories, user, reader, stats] = await Promise.all([
    publicStories(),
    currentUser(),
    actor().then(personal),
    totals(),
  ]);
  const id =
    typeof q.v === "string" && stories.some((s) => s.id === q.v)
      ? q.v
      : stories[0].id;
  return (
    <AtharApp
      initial={stories}
      account={user}
      reader={reader}
      stats={stats}
      catalogOnly={!databaseConfigured}
      initialVideo={id}
    />
  );
}
