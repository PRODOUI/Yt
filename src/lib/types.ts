export type Region = "morocco" | "europe" | "international";
export type Competition = {
  id: string;
  name: string;
  country: string;
  region: Region;
  flag: string;
  logo?: string;
  apiId?: number;
  espn?: string;
};
export type Team = { name: string; logo: string };
export type Match = {
  id: string;
  home: Team;
  away: Team;
  homeScore: number | null;
  awayScore: number | null;
  league: string;
  leagueId: string;
  date: string;
  status: "live" | "finished" | "scheduled" | "postponed";
  minute?: string;
  venue?: string;
  source: string;
  url?: string;
  highlightId?: string;
};
export type Highlight = {
  id: string;
  title: string;
  description: string;
  competitionId: string;
  league: string;
  region: Region;
  image: string;
  date: string;
  sourceUrl: string;
  provider: string;
  type: "youtube" | "link" | "file";
  duration?: string;
  score?: string;
  teams?: string;
  shortTitle?: string;
  note?: string;
  status?: "pending" | "approved" | "rejected";
  rights?: string;
  ownerName?: string;
};
export type Account = {
  id: string;
  name: string;
  email: string;
  role: "member" | "admin";
};
export type Standing = {
  team: string;
  logo?: string;
  played: number;
  points: number;
  diff: number;
};
export type Standings = {
  league: string;
  season: string;
  rows: Standing[];
  source: string;
};
export type View = "home" | "highlights" | "matches" | "competitions";
export const regionNames: Record<Region, string> = {
  morocco: "البطولات المغربية",
  europe: "البطولات الأوروبية",
  international: "البطولات الدولية",
};
export function arabicDate(value: string, long = false) {
  return new Intl.DateTimeFormat("ar-MA-u-nu-latn", {
    timeZone: "Africa/Casablanca",
    ...(long ? { weekday: "long" as const } : {}),
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(value));
}
export function localDay(d = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Casablanca",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}
export function timeOf(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Casablanca",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}
export function youtubeId(raw: string): string | null {
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:") return null;
    const host = u.hostname.toLowerCase().replace(/^www\./, "");
    const id =
      host === "youtu.be"
        ? u.pathname.slice(1)
        : ["youtube.com", "m.youtube.com", "youtube-nocookie.com"].includes(
              host,
            )
          ? u.pathname === "/watch"
            ? u.searchParams.get("v")
            : u.pathname.match(/^\/(?:embed|shorts)\/([^/]+)$/)?.[1]
          : null;
    return id && /^[\w-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}
