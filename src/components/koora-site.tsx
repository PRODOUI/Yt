"use client";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  Plus,
  UserRound,
  ChevronDown,
  Radio,
  CalendarDays,
  Menu,
  X,
  ArrowLeft,
  Trophy,
  MapPin,
  Globe2,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";
import type { Account, Competition, Highlight, Match, View } from "@/lib/types";
import { arabicDate, localDay } from "@/lib/types";
import type { MatchFeed } from "@/lib/sports";
import { Brand, api, jsonRequest, errorText } from "./ui";
import {
  MatchStrip,
  LeagueTable,
  MatchDetails,
  MatchesPage,
} from "./scoreboard";
import {
  Feature,
  HighlightSection,
  CompetitionsPage,
  CommunityBanner,
} from "./highlight-cards";
import {
  AuthDialog,
  UploadDialog,
  AccountDialog,
  RightsDialog,
} from "./member-dialogs";
import {
  VideoDialog,
  SearchDialog,
  CompetitionDialog,
} from "./discovery-dialogs";
type Popup =
  | "none"
  | "auth"
  | "account"
  | "upload"
  | "search"
  | "video"
  | "match"
  | "competition"
  | "rights"
  | "privacy";
export type SiteProps = {
  view: View;
  initialItems: Highlight[];
  initialUser: Account | null;
  initialSaved: string[];
  leagues: Competition[];
  initialFeed: MatchFeed;
  initialLeague: string;
  watchId: string;
  today: string;
};
export default function KooraSite({
  view,
  initialItems,
  initialUser,
  initialSaved,
  leagues,
  initialFeed,
  initialLeague,
  watchId,
  today,
}: SiteProps) {
  const router = useRouter();
  const [items, setItems] = useState(initialItems),
    [user, setUser] = useState(initialUser),
    [saved, setSaved] = useState(initialSaved),
    [feed, setFeed] = useState(initialFeed);
  const initialVideo = initialItems.find((h) => h.id === watchId) || null;
  const [popup, setPopup] = useState<Popup>(initialVideo ? "video" : "none"),
    [video, setVideo] = useState<Highlight | null>(initialVideo),
    [match, setMatch] = useState<Match | null>(null),
    [competition, setCompetition] = useState<Competition | null>(null),
    [menu, setMenu] = useState(false),
    [leagueMenu, setLeagueMenu] = useState(false),
    [intent, setIntent] = useState("none"),
    [pendingSave, setPendingSave] = useState<Highlight | null>(null),
    [returnTo, setReturnTo] = useState<Popup>("none"),
    [accountTab, setAccountTab] = useState("mine"),
    [toast, setToast] = useState("");
  const menuRef = useRef<HTMLDivElement>(null),
    saveLock = useRef(false);
  const close = () => setPopup("none");
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 3500);
    return () => clearTimeout(t);
  }, [toast]);
  useEffect(() => {
    const fn = (e: KeyboardEvent) => {
      if (
        e.key === "/" &&
        popup === "none" &&
        !(e.target instanceof HTMLInputElement) &&
        !(e.target instanceof HTMLTextAreaElement)
      ) {
        e.preventDefault();
        setPopup("search");
      }
      if (e.key === "Escape") {
        setLeagueMenu(false);
        setMenu(false);
      }
    };
    const click = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node))
        setLeagueMenu(false);
    };
    window.addEventListener("keydown", fn);
    document.addEventListener("mousedown", click);
    return () => {
      window.removeEventListener("keydown", fn);
      document.removeEventListener("mousedown", click);
    };
  }, [popup]);
  useEffect(() => {
    if (view !== "home") return;
    const t = setInterval(() => {
      api<MatchFeed>(`/api/sports?date=${localDay()}`)
        .then((d) => {
          if (!d.unavailable) setFeed(d);
        })
        .catch(() => {});
    }, 300000);
    return () => clearInterval(t);
  }, [view]);
  function watch(h: Highlight) {
    setVideo(h);
    setReturnTo(popup === "account" ? "account" : "none");
    setPopup("video");
  }
  function showMatch(m: Match) {
    setMatch(m);
    setPopup("match");
  }
  function select(c: Competition) {
    setCompetition(c);
    setLeagueMenu(false);
    setMenu(false);
    setPopup("competition");
  }
  function upload() {
    setMenu(false);
    setIntent("upload");
    setPopup(user ? "upload" : "auth");
  }
  function account() {
    setIntent("none");
    setAccountTab("mine");
    setPopup(user ? "account" : "auth");
  }
  async function save(h: Highlight) {
    if (saveLock.current) return;
    if (!user) {
      setPendingSave(h);
      setIntent("save");
      setPopup("auth");
      return;
    }
    saveLock.current = true;
    try {
      const yes = !saved.includes(h.id);
      await api("/api/account", jsonRequest("POST", { id: h.id, saved: yes }));
      setSaved((s) =>
        yes ? [...new Set([...s, h.id])] : s.filter((x) => x !== h.id),
      );
      setToast(yes ? "أُضيف الملخص إلى محفوظاتك" : "أُزيل الملخص من المحفوظات");
    } catch (e) {
      setToast(errorText(e));
    } finally {
      saveLock.current = false;
    }
  }
  async function authSuccess(u: Account) {
    setUser(u);
    router.refresh();
    setPopup(intent === "upload" ? "upload" : "none");
    try {
      const d = await api<{ saved: string[] }>("/api/account");
      setSaved(d.saved);
      if (intent === "save" && pendingSave) {
        await api(
          "/api/account",
          jsonRequest("POST", { id: pendingSave.id, saved: true }),
        );
        setSaved([...new Set([...d.saved, pendingSave.id])]);
        setPendingSave(null);
        setToast("تم تسجيل الدخول وحفظ الملخص");
      } else setToast(`مرحباً ${u.name}`);
    } catch (e) {
      setToast(errorText(e));
    }
  }
  async function logout() {
    try {
      await api("/api/auth", jsonRequest("POST", { action: "logout" }));
      setUser(null);
      router.refresh();
      setSaved([]);
      close();
      setToast("تم تسجيل الخروج");
    } catch (e) {
      setToast(errorText(e));
    }
  }
  async function refreshItems() {
    try {
      const d = await api<{ highlights: Highlight[] }>("/api/highlights");
      setItems(d.highlights);
    } catch (e) {
      setToast(errorText(e));
    }
  }
  const news = items.find((h) => h.id === "atlas-history");
  return (
    <>
      <a className="skip-link" href="#main-content">
        انتقل إلى المحتوى
      </a>
      <div className="news-bar">
        <div className="container news-inner">
          <span className="news-label">
            <Radio size={15} />
            شريط الأخبار
          </span>
          <span className="news-divider" />
          <button className="ticker-story" onClick={() => news && watch(news)}>
            من ذاكرة المونديال: أسود الأطلس يصنعون التاريخ أمام البرتغال
          </button>
          <span className="top-date">
            <CalendarDays size={13} />
            {arabicDate(today, true)}
          </span>
        </div>
      </div>
      <header className="main-header">
        <div className="container header-inner">
          <button
            className="mobile-toggle icon-button"
            aria-label="فتح قائمة التنقل"
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X size={23} /> : <Menu size={23} />}
          </button>
          <Link
            href="/koora"
            className="brand-link"
            aria-label="كورة بلس - الرئيسية"
          >
            <Brand />
          </Link>
          <nav className="desktop-nav" aria-label="التنقل الرئيسي">
            {(
              [
                ["home", "الرئيسية", "/koora"],
                ["highlights", "الملخصات", "/highlights"],
                ["matches", "المباريات", "/matches"],
              ] as const
            ).map(([id, label, url]) => (
              <Link
                href={url}
                key={id}
                className={view === id ? "nav-item active" : "nav-item"}
                aria-current={view === id ? "page" : undefined}
              >
                {label}
              </Link>
            ))}
            <div className="nav-dropdown" ref={menuRef}>
              <button
                className={`nav-item ${view === "competitions" ? "active" : ""}`}
                aria-expanded={leagueMenu}
                onClick={() => setLeagueMenu(!leagueMenu)}
              >
                البطولات <ChevronDown size={12} />
              </button>
              {leagueMenu && (
                <div className="league-popover">
                  <strong>استكشف البطولات</strong>
                  {[
                    "botola",
                    "throne",
                    "champions",
                    "laliga",
                    "premier",
                    "afcon",
                  ].map((id) => {
                    const c = leagues.find((c) => c.id === id);
                    return c ? (
                      <button key={id} onClick={() => select(c)}>
                        <span>{c.flag}</span>
                        {c.name}
                      </button>
                    ) : null;
                  })}
                  <Link href="/competitions">
                    جميع البطولات <ArrowLeft size={14} />
                  </Link>
                </div>
              )}
            </div>
          </nav>
          <div className="header-actions">
            <button
              className="search-trigger"
              aria-label="بحث"
              onClick={() => setPopup("search")}
            >
              <Search size={20} />
            </button>
            <i className="action-separator" />
            <button className="upload-trigger" onClick={upload}>
              <Plus size={16} />
              <span>أضف ملخصاً</span>
            </button>
            <button className="login-trigger" onClick={account}>
              <UserRound size={16} />
              <span>{user ? user.name : "تسجيل الدخول"}</span>
            </button>
          </div>
        </div>
        {menu && (
          <nav className="mobile-nav">
            <Link href="/koora">الرئيسية</Link>
            <Link href="/highlights">الملخصات</Link>
            <Link href="/matches">المباريات</Link>
            <Link href="/competitions">جميع البطولات</Link>
            <button onClick={upload}>
              <Plus size={15} />
              إضافة ملخص
            </button>
          </nav>
        )}
      </header>
      <main id="main-content" className="container main-content">
        {view === "home" ? (
          <>
            <MatchStrip feed={feed} onMatch={showMatch} />
            <div className="feature-grid">
              <Feature watch={watch} save={save} saved={saved} />
              <LeagueTable />
            </div>
            <HighlightSection
              items={items}
              leagues={leagues}
              watch={watch}
              save={save}
              saved={saved}
            />
            <CommunityBanner upload={upload} />
          </>
        ) : view === "highlights" ? (
          <>
            <HighlightSection
              items={items}
              leagues={leagues}
              watch={watch}
              save={save}
              saved={saved}
              all
              initialLeague={initialLeague}
            />
            <CommunityBanner upload={upload} />
          </>
        ) : view === "matches" ? (
          <MatchesPage
            initial={feed}
            leagues={leagues}
            initialLeague={initialLeague}
            onMatch={showMatch}
          />
        ) : (
          <CompetitionsPage leagues={leagues} select={select} />
        )}
      </main>
      <footer className="site-footer">
        <div className="container footer-inner">
          <div className="footer-brand">
            <Link href="/koora" aria-label="KOORA+ الرئيسية">
              <Brand />
            </Link>
            <span>من قلب الملعب.</span>
          </div>
          <div className="footer-links">
            <Link href="/competitions">دليل البطولات</Link>
            <button onClick={() => setPopup("rights")}>حقوق المحتوى</button>
            <button onClick={() => setPopup("privacy")}>الخصوصية</button>
          </div>
          <span className="copyright">
            © {new Date(today).getUTCFullYear()} KOORA+
          </span>
        </div>
      </footer>
      {popup === "auth" && (
        <AuthDialog close={close} success={authSuccess} intent={intent} />
      )}{" "}
      {popup === "upload" && user && (
        <UploadDialog
          leagues={leagues}
          close={close}
          account={() => {
            setAccountTab("mine");
            setPopup("account");
          }}
        />
      )}
      {popup === "account" && user && (
        <AccountDialog
          user={user}
          items={items}
          saved={saved}
          close={close}
          watch={(h) => {
            if (user.role === "admin") setAccountTab("admin");
            watch(h);
          }}
          upload={upload}
          logout={logout}
          changed={refreshItems}
          initialTab={accountTab}
        />
      )}{" "}
      {popup === "video" && video && (
        <VideoDialog
          h={video}
          close={() => setPopup(returnTo)}
          save={save}
          saved={saved.includes(video.id)}
        />
      )}{" "}
      {popup === "search" && (
        <SearchDialog
          items={items}
          leagues={leagues}
          close={close}
          watch={watch}
          select={select}
        />
      )}{" "}
      {popup === "match" && match && (
        <MatchDetails
          match={match}
          close={close}
          watch={(id) => {
            const h = items.find((h) => h.id === id);
            if (h) watch(h);
          }}
        />
      )}{" "}
      {popup === "competition" && competition && (
        <CompetitionDialog
          c={competition}
          items={items}
          close={close}
          watch={watch}
        />
      )}{" "}
      {(popup === "rights" || popup === "privacy") && (
        <RightsDialog close={close} privacy={popup === "privacy"} />
      )}{" "}
      {toast && (
        <div className="toast" role="status">
          <CheckCircle2 size={17} />
          {toast}
        </div>
      )}
    </>
  );
}
