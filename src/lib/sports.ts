import "server-only";
import { competitions, historicTables } from "./catalog";
import type { Competition, Match, Standings } from "./types";
import { localDay } from "./types";
import { teamArabic } from "./team-names";
const endpoint = "https://v3.football.api-sports.io";
async function getJSON<T>(
  url: string,
  ttl: number,
  headers: Record<string, string> = {},
): Promise<T> {
  const r = await fetch(url, {
    headers,
    next: { revalidate: ttl },
    signal: AbortSignal.timeout(6500),
  });
  if (!r.ok) throw new Error("Sports provider unavailable");
  return r.json();
}
async function apiSport<T>(path: string, ttl: number) {
  const key = process.env.API_FOOTBALL_KEY;
  if (!key) throw new Error("Provider not configured");
  const d = await getJSON<{ response: T; errors?: unknown }>(
    endpoint + path,
    ttl,
    { "x-apisports-key": key },
  );
  if (d.errors && Object.keys(d.errors).length)
    throw new Error("Unavailable on provider plan");
  return d.response;
}
const european = new Set([
  "England",
  "Spain",
  "France",
  "Germany",
  "Italy",
  "Portugal",
  "Netherlands",
  "Belgium",
  "Scotland",
  "Turkey",
  "Greece",
  "Switzerland",
  "Austria",
  "Denmark",
  "Sweden",
  "Norway",
  "Poland",
  "Croatia",
  "Serbia",
  "Czech-Republic",
  "Ukraine",
  "Romania",
  "Ireland",
  "Finland",
  "Wales",
  "Hungary",
  "Bulgaria",
  "Iceland",
  "Slovakia",
  "Slovenia",
  "Cyprus",
  "Luxembourg",
  "Russia",
]);
// Resolve domestic cup names against the provider's current catalogue instead of guessing IDs.
function knownCompetition(id: number, name: string, country: string) {
  const n = name.toLowerCase();
  const alias =
    country === "Morocco" &&
    ["cup", "coupe du trône", "throne cup", "coupe du trone"].includes(n)
      ? "throne"
      : country === "Tunisia" && n === "ligue 1"
        ? "tunisia"
        : undefined;
  return competitions.find((c) => (alias ? c.id === alias : c.apiId === id));
}
export async function allCompetitions(): Promise<Competition[]> {
  if (!process.env.API_FOOTBALL_KEY) return competitions;
  try {
    const rows = await apiSport<
      {
        league: { id: number; name: string; logo: string };
        country: { name: string; code: string | null };
      }[]
    >("/leagues", 86400);
    const result = competitions.map((c) => ({ ...c }));
    for (const r of rows) {
      const known = knownCompetition(
        r.league.id,
        r.league.name,
        r.country.name,
      );
      if (known) {
        const existing = result.find((c) => c.id === known.id)!;
        existing.apiId = r.league.id;
        continue;
      }
      result.push({
        id: `api-${r.league.id}`,
        name: r.league.name,
        country: r.country.name,
        region:
          r.country.name === "Morocco"
            ? "morocco"
            : european.has(r.country.name)
              ? "europe"
              : "international",
        flag: "🌍",
        apiId: r.league.id,
        logo: r.league.logo,
      });
    }
    return result;
  } catch {
    return competitions;
  }
}
type EspnTeam = {
  homeAway: string;
  score: string;
  team: {
    id: string;
    displayName: string;
    shortDisplayName: string;
    logo?: string;
  };
};
type EspnEvent = {
  id: string;
  date: string;
  status: { displayClock: string; type: { state: string; name: string } };
  competitions: { competitors: EspnTeam[]; venue?: { fullName?: string } }[];
};
type ApiFixture = {
  fixture: {
    id: number;
    date: string;
    status: { short: string; elapsed: number | null };
    venue: { name: string };
  };
  league: { id: number; name: string; country: string };
  teams: {
    home: { name: string; logo: string };
    away: { name: string; logo: string };
  };
  goals: { home: number | null; away: number | null };
};
export type MatchFeed = {
  matches: Match[];
  provider: string;
  date: string;
  updatedAt: string;
  unavailable: boolean;
};
export async function matchFeed(
  date: string,
  leagueId?: string,
): Promise<MatchFeed> {
  const base = {
    date,
    updatedAt: new Date().toISOString(),
    unavailable: false,
  };
  if (process.env.API_FOOTBALL_KEY) {
    try {
      const rows = await apiSport<ApiFixture[]>(
        `/fixtures?date=${date}&timezone=Africa%2FCasablanca`,
        600,
      );
      const all: Match[] = rows.map((r) => {
        const c = knownCompetition(
            r.league.id,
            r.league.name,
            r.league.country,
          ),
          s = r.fixture.status.short;
        return {
          id: `api-${r.fixture.id}`,
          date: r.fixture.date,
          leagueId: c?.id || `api-${r.league.id}`,
          league: c?.name || r.league.name,
          home: {
            name: teamArabic(r.teams.home.name),
            logo: r.teams.home.logo,
          },
          away: {
            name: teamArabic(r.teams.away.name),
            logo: r.teams.away.logo,
          },
          homeScore: r.goals.home,
          awayScore: r.goals.away,
          status: ["FT", "AET", "PEN"].includes(s)
            ? "finished"
            : ["1H", "HT", "2H", "ET", "BT", "P", "LIVE", "INT"].includes(s)
              ? "live"
              : ["PST", "CANC", "ABD", "SUSP"].includes(s)
                ? "postponed"
                : "scheduled",
          minute: r.fixture.status.elapsed
            ? `${r.fixture.status.elapsed}′`
            : undefined,
          venue: r.fixture.venue.name,
          source: "API-Football",
        };
      });
      return {
        ...base,
        matches: leagueId ? all.filter((m) => m.leagueId === leagueId) : all,
        provider: "API-Football",
      };
    } catch {
      /* Use the independent public scoreboard when the subscribed coverage is unavailable. */
    }
  }
  const requested = leagueId
    ? competitions.filter((c) => c.id === leagueId && c.espn)
    : [
        "premier",
        "laliga",
        "seriea",
        "bundesliga",
        "ligue1",
        "champions",
        "caf",
        "afcon",
      ].map((id) => competitions.find((c) => c.id === id)!);
  let success = 0;
  const groups = await Promise.all(
    requested.map(async (c) => {
      try {
        const data = await getJSON<{ events: EspnEvent[] }>(
          `https://site.api.espn.com/apis/site/v2/sports/soccer/${c.espn}/scoreboard?dates=${date.replaceAll("-", "")}`,
          300,
        );
        success++;
        return data.events
          .filter((e) => localDay(new Date(e.date)) === date)
          .flatMap((e): Match[] => {
            const match = e.competitions[0],
              h = match?.competitors.find((t) => t.homeAway === "home"),
              a = match?.competitors.find((t) => t.homeAway === "away");
            if (!h || !a) return [];
            const s = e.status.type;
            const t = (x: EspnTeam) => ({
              name: teamArabic(x.team.displayName, x.team.shortDisplayName),
              logo: x.team.logo || "",
            });
            return [
              {
                id: `espn-${e.id}`,
                date: e.date,
                home: t(h),
                away: t(a),
                homeScore: s.state === "pre" ? null : Number(h.score),
                awayScore: s.state === "pre" ? null : Number(a.score),
                status: /POSTPONED|CANCELED|SUSPENDED/.test(s.name)
                  ? "postponed"
                  : s.state === "in"
                    ? "live"
                    : s.state === "post"
                      ? "finished"
                      : "scheduled",
                minute: e.status.displayClock,
                leagueId: c.id,
                league: c.name,
                source: "ESPN",
                venue: match.venue?.fullName,
                url: `https://www.espn.com/soccer/match/_/gameId/${e.id}`,
              },
            ];
          });
      } catch {
        return [] as Match[];
      }
    }),
  );
  const list: Match[] = [];
  const length = Math.max(0, ...groups.map((x) => x.length));
  for (let i = 0; i < length; i++)
    for (const g of groups) if (g[i]) list.push(g[i]);
  return { ...base, matches: list, provider: "ESPN", unavailable: !success };
}
export async function standings(id: string): Promise<Standings | null> {
  const c = competitions.find((c) => c.id === id);
  if (!c) return null;
  if (process.env.API_FOOTBALL_KEY && c.apiId) {
    try {
      const d = new Date(),
        y = d.getUTCFullYear() - (d.getUTCMonth() < 7 ? 1 : 0);
      const data = await apiSport<
        {
          league: {
            season: number;
            standings: {
              team: { name: string; logo: string };
              points: number;
              goalsDiff: number;
              all: { played: number };
            }[][];
          };
        }[]
      >(`/standings?league=${c.apiId}&season=${y}`, 3600);
      const l = data[0]?.league;
      if (l?.standings[0]?.length)
        return {
          league: c.name,
          season: `${l.season}/${String(l.season + 1).slice(2)}`,
          source: "https://www.api-football.com/",
          rows: l.standings[0].map((r) => ({
            team: teamArabic(r.team.name),
            logo: r.team.logo,
            points: r.points,
            played: r.all.played,
            diff: r.goalsDiff,
          })),
        };
    } catch {}
  }
  if (id === "botola") return historicTables.botola;
  if (!c.espn) return null;
  try {
    type Entry = {
      team: { displayName: string; logos: { href: string }[] };
      stats: { name: string; value: number }[];
    };
    const data = await getJSON<{
      children: { standings: { entries: Entry[] } }[];
      seasons?: { displayName: string }[];
    }>(
      `https://site.api.espn.com/apis/v2/sports/soccer/${c.espn}/standings`,
      3600,
    );
    const rows = data.children[0].standings.entries.map((e) => {
      const stat = (n: string) => e.stats.find((s) => s.name === n)?.value || 0;
      return {
        team: teamArabic(e.team.displayName),
        logo: e.team.logos?.[0]?.href,
        played: stat("gamesPlayed"),
        points: stat("points"),
        diff: stat("pointDifferential"),
      };
    });
    return {
      league: c.name,
      season: "الموسم الجاري",
      source: `https://www.espn.com/soccer/standings/_/league/${c.espn}`,
      rows,
    };
  } catch {
    return null;
  }
}
