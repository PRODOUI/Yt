import { allCompetitions, matchFeed, standings } from "@/lib/sports";
import { localDay } from "@/lib/types";
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const p = new URL(req.url).searchParams;
  const kind = p.get("kind");
  const headers = {
    "Cache-Control": "public, s-maxage=300, stale-while-revalidate=120",
  };
  if (kind === "competitions")
    return Response.json(
      { competitions: await allCompetitions() },
      { headers },
    );
  if (kind === "standings") {
    const table = await standings(p.get("league") || "botola");
    return Response.json({ table }, { headers });
  }
  const date = p.get("date") || localDay();
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !Number.isFinite(Date.parse(date)) ||
    new Date(date).toISOString().slice(0, 10) !== date
  )
    return Response.json({ error: "تاريخ غير صالح" }, { status: 400 });
  return Response.json(await matchFeed(date, p.get("league") || undefined), {
    headers,
  });
}
