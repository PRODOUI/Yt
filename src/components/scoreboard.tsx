"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarDays,
  ChartNoAxesColumnIncreasing,
  ChevronDown,
  Clock3,
  MapPin,
  ExternalLink,
  Play,
  Trophy,
  RefreshCw,
  Radio,
} from "lucide-react";
import { archiveMatches, historicTables } from "@/lib/catalog";
import type { Competition, Match, Standings } from "@/lib/types";
import { arabicDate, timeOf, localDay } from "@/lib/types";
import type { MatchFeed } from "@/lib/sports";
import { Crest, Modal, Busy, Empty, api, errorText } from "./ui";
export function Status({ match }: { match: Match }) {
  return (
    <span className={`match-status ${match.status}`}>
      <i />
      {match.status === "finished"
        ? "انتهت"
        : match.status === "scheduled"
          ? timeOf(match.date)
          : match.status === "postponed"
            ? "مؤجلة"
            : `مباشر ${match.minute || ""}`}
    </span>
  );
}
export function MatchCard({
  match: m,
  onClick,
}: {
  match: Match;
  onClick: () => void;
}) {
  return (
    <button
      className={`mini-match ${m.status === "live" ? "playing" : ""}`}
      onClick={onClick}
    >
      <span className="mini-match-head">
        <span className="mini-league">{m.league}</span>
        <Status match={m} />
      </span>
      {[m.home, m.away].map((t, i) => (
        <span className="team-line" key={i}>
          <Crest src={t.logo} name={t.name} size={21} />
          <span className="team-name">{t.name}</span>
          <b>{(i ? m.awayScore : m.homeScore) ?? "–"}</b>
        </span>
      ))}
    </button>
  );
}
export function MatchStrip({
  feed,
  onMatch,
}: {
  feed: MatchFeed;
  onMatch: (m: Match) => void;
}) {
  const live = feed.matches.length > 0;
  const list = live ? feed.matches : archiveMatches;
  return (
    <section className="score-section" aria-label="مركز المباريات">
      <div className="section-line score-heading">
        <div className="section-name">
          <span className="title-bar" />
          <h2>مركز المباريات</h2>
          <span className="section-caption">
            <span className="tiny-dot" />
            {live ? "مباريات اليوم" : "من أرشيف المباريات"}
          </span>
        </div>
        <Link className="text-link" href="/matches">
          كل المباريات <ArrowLeft size={15} />
        </Link>
      </div>
      <div className="score-strip">
        {list.slice(0, 5).map((m) => (
          <MatchCard key={m.id} match={m} onClick={() => onMatch(m)} />
        ))}
      </div>
    </section>
  );
}
function Table({ table, full = false }: { table: Standings; full?: boolean }) {
  return (
    <table className={`standings-table ${full ? "full-table" : ""}`}>
      <thead>
        <tr>
          <th>#</th>
          <th>الفريق</th>
          <th>لعب</th>
          {full && <th>الفارق</th>}
          <th>نقاط</th>
        </tr>
      </thead>
      <tbody>
        {table.rows.slice(0, full ? 100 : 5).map((r, i) => (
          <tr key={r.team} className={i === 0 ? "leader" : ""}>
            <td className="rank">{i + 1}</td>
            <td>
              <span className="rank-team">
                <Crest src={r.logo} name={r.team} size={22} />
                <span>{r.team}</span>
              </span>
            </td>
            <td>{r.played}</td>
            {full && (
              <td dir="ltr">
                {r.diff > 0 ? "+" : ""}
                {r.diff}
              </td>
            )}
            <td className="points">{r.points}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
export function LeagueTable() {
  const [league, setLeague] = useState("botola"),
    [table, setTable] = useState<Standings | null>(historicTables.botola),
    [busy, setBusy] = useState(false),
    [open, setOpen] = useState(false);
  useEffect(() => {
    let active = true;
    api<{ table: Standings | null }>(
      `/api/sports?kind=standings&league=${league}`,
    )
      .then((d) => {
        if (active) setTable(d.table);
      })
      .catch(() => {
        if (active)
          setTable(league === "botola" ? historicTables.botola : null);
      })
      .finally(() => {
        if (active) setBusy(false);
      });
    return () => {
      active = false;
    };
  }, [league]);
  return (
    <>
      <aside className="ranking-panel">
        <div className="ranking-heading">
          <ChartNoAxesColumnIncreasing size={21} />
          <h2>جدول الترتيب</h2>
          <span className="season-mark" dir="ltr">
            {table?.season || "—"}
          </span>
        </div>
        <div className="league-select">
          <Crest
            src={`/crests/league-${league}.png`}
            name="شعار البطولة"
            size={24}
          />
          <select
            value={league}
            aria-label="اختر بطولة الترتيب"
            onChange={(e) => {
              setBusy(true);
              setLeague(e.target.value);
            }}
          >
            <option value="botola">البطولة الاحترافية</option>
            <option value="laliga">الدوري الإسباني</option>
            <option value="premier">الدوري الإنجليزي</option>
          </select>
          <ChevronDown size={14} />
        </div>
        <div className="ranking-body">
          {busy ? (
            <Busy />
          ) : table ? (
            <Table table={table} />
          ) : (
            <p className="muted">الترتيب غير متاح حالياً.</p>
          )}
        </div>
        <button
          className="table-all"
          disabled={!table || busy}
          onClick={() => setOpen(true)}
        >
          الترتيب الكامل <ArrowLeft size={14} />
        </button>
      </aside>
      <button
        className="mobile-rank-open"
        onClick={() => setOpen(true)}
        disabled={!table}
      >
        <ChartNoAxesColumnIncreasing size={17} />
        <strong>جدول ترتيب البطولة</strong>
        <span dir="ltr">{table?.season}</span>
        <ArrowLeft size={14} />
      </button>
      {open && table && (
        <Modal title={`ترتيب ${table.league}`} close={() => setOpen(false)}>
          <div className="modal-body">
            <div className="table-context">
              <Trophy size={17} />
              <select
                aria-label="بطولة جدول الترتيب الكامل"
                value={league}
                onChange={(e) => {
                  setBusy(true);
                  setLeague(e.target.value);
                }}
              >
                <option value="botola">البطولة الاحترافية</option>
                <option value="laliga">الدوري الإسباني</option>
                <option value="premier">الدوري الإنجليزي</option>
              </select>{" "}
              <b dir="ltr">{table.season}</b>
            </div>
            {busy ? <Busy /> : <Table table={table} full />}
            <a
              className="source-link"
              href={table.source}
              target="_blank"
              rel="noopener noreferrer"
            >
              مصدر الترتيب <ExternalLink size={13} />
            </a>
          </div>
        </Modal>
      )}
    </>
  );
}
export function MatchDetails({
  match: m,
  close,
  watch,
}: {
  match: Match;
  close: () => void;
  watch: (id: string) => void;
}) {
  return (
    <Modal title="بطاقة المباراة" close={close}>
      <div className="modal-body match-details">
        <div className="eyebrow">
          <Trophy size={15} />
          {m.league}
        </div>
        <div className="match-result">
          <div>
            <Crest src={m.home.logo} name={m.home.name} size={60} />
            <h3>{m.home.name}</h3>
          </div>
          <div className="result-number">
            <strong dir="ltr">
              {m.homeScore ?? "–"} : {m.awayScore ?? "–"}
            </strong>
            <Status match={m} />
          </div>
          <div>
            <Crest src={m.away.logo} name={m.away.name} size={60} />
            <h3>{m.away.name}</h3>
          </div>
        </div>
        <div className="detail-facts">
          <span>
            <CalendarDays size={16} />
            {arabicDate(m.date)}
          </span>
          <span>
            <Clock3 size={16} />
            <b dir="ltr">{timeOf(m.date)}</b> بتوقيت المغرب
          </span>
          {m.venue && (
            <span>
              <MapPin size={16} />
              {m.venue}
            </span>
          )}
        </div>
        {m.highlightId ? (
          <button
            className="primary full"
            onClick={() => watch(m.highlightId!)}
          >
            <Play size={16} />
            شاهد ملخص المباراة
          </button>
        ) : m.url ? (
          <a
            className="outline-action full"
            href={m.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            تفاصيل المباراة على {m.source}
            <ExternalLink size={14} />
          </a>
        ) : null}
        <p className="footnote">مصدر بيانات المباراة: {m.source}</p>
      </div>
    </Modal>
  );
}
export function MatchesPage({
  initial,
  leagues,
  initialLeague,
  onMatch,
}: {
  initial: MatchFeed;
  leagues: Competition[];
  initialLeague: string;
  onMatch: (m: Match) => void;
}) {
  const [date, setDate] = useState(initial.date),
    [league, setLeague] = useState(initialLeague),
    [feed, setFeed] = useState(initial),
    [archive, setArchive] = useState(false),
    [resolvedKey, setResolvedKey] = useState(
      `${initial.date}:${initialLeague}:0`,
    ),
    [error, setError] = useState(""),
    [refresh, setRefresh] = useState(0);
  const queryKey = `${date}:${league}:${refresh}`;
  const busy = !archive && queryKey !== resolvedKey;
  useEffect(() => {
    if (archive || queryKey === resolvedKey) return;
    let active = true;
    api<MatchFeed>(
      `/api/sports?date=${date}${league ? `&league=${encodeURIComponent(league)}` : ""}`,
    )
      .then((d) => {
        if (active) {
          setFeed(d);
          setError("");
        }
      })
      .catch((e) => {
        if (active) setError(errorText(e));
      })
      .finally(() => {
        if (active) setResolvedKey(queryKey);
      });
    return () => {
      active = false;
    };
  }, [date, league, archive, queryKey, resolvedKey]);
  const list = (archive ? archiveMatches : feed.matches).filter(
    (m) => !league || m.leagueId === league,
  );
  const groups = [...new Set(list.map((m) => m.league))];
  return (
    <section className="inner-page">
      <div className="page-eyebrow">
        <Radio size={15} />
        مركز المباريات
      </div>
      <h1>المباريات والنتائج</h1>
      <p className="page-intro">
        مواعيد المواجهات ونتائج المباريات، بتوقيت الدار البيضاء.
      </p>
      <div className="fixture-controls">
        <div className="tabs">
          {[-1, 0, 1].map((offset, i) => {
            const day = localDay(
              new Date(
                Date.parse(initial.date + "T12:00:00Z") + offset * 86400000,
              ),
            );
            return (
              <button
                key={offset}
                className={!archive && day === date ? "active" : ""}
                onClick={() => {
                  setArchive(false);
                  setDate(day);
                }}
              >
                {["أمس", "اليوم", "غداً"][i]}
              </button>
            );
          })}
          <button
            className={archive ? "active" : ""}
            onClick={() => setArchive(true)}
          >
            الأرشيف
          </button>
        </div>
        <input
          type="date"
          aria-label="تاريخ المباريات"
          value={date}
          onChange={(e) => {
            if (e.target.value) {
              setDate(e.target.value);
              setArchive(false);
            }
          }}
        />
        <select
          aria-label="تصفية حسب البطولة"
          value={league}
          onChange={(e) => setLeague(e.target.value)}
        >
          <option value="">جميع البطولات</option>
          {leagues.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <button
          className="icon-button"
          aria-label="تحديث النتائج"
          onClick={() => setRefresh((x) => x + 1)}
        >
          <RefreshCw size={17} />
        </button>
      </div>
      <div className="feed-note">
        <span className="tiny-dot" />
        {archive
          ? "نتائج مختارة من أرشيف المباريات"
          : `${arabicDate(date + "T12:00:00Z")} · بيانات ${feed.provider}`}
      </div>
      {busy && !archive ? (
        <div className="loading-panel">
          <Busy />
        </div>
      ) : error && !archive ? (
        <div className="form-error">{error}</div>
      ) : !list.length ? (
        <Empty
          title={
            feed.unavailable && !archive
              ? "التغطية غير متاحة لهذه البطولة أو لهذا اليوم"
              : "لا توجد مباريات في هذا التاريخ"
          }
        >
          اختر تاريخاً آخر أو تصفّح النتائج الأرشيفية الموثّقة.
        </Empty>
      ) : (
        groups.map((g) => (
          <div className="match-group" key={g}>
            <h2>
              <Trophy size={17} />
              {g}
            </h2>
            {list
              .filter((m) => m.league === g)
              .map((m) => (
                <button
                  key={m.id}
                  className="fixture-row"
                  onClick={() => onMatch(m)}
                >
                  <span className="fixture-date">
                    {archive ? arabicDate(m.date) : timeOf(m.date)}
                  </span>
                  <span className="fixture-team home-team">
                    <Crest src={m.home.logo} name={m.home.name} size={29} />
                    {m.home.name}
                  </span>
                  <b className="fixture-score" dir="ltr">
                    {m.homeScore ?? "–"} : {m.awayScore ?? "–"}
                  </b>
                  <span className="fixture-team">
                    <Crest src={m.away.logo} name={m.away.name} size={29} />
                    {m.away.name}
                  </span>
                  <Status match={m} />
                </button>
              ))}
          </div>
        ))
      )}
      <p className="footnote">
        التحديث دوري، وقد تتأخر النتائج حسب تغطية المزوّد. لا تُعرض النتائج
        الأرشيفية باعتبارها مباريات مباشرة.
      </p>
    </section>
  );
}
