"use client";
import {
  useState,
  useEffect,
  useCallback,
  useRef,
  type FormEvent,
} from "react";
import {
  Search,
  Upload,
  Plus,
  UserRound,
  ChevronDown,
  Compass,
  LayoutGrid,
  UsersRound,
  Bookmark,
  Landmark,
  Castle,
  Hourglass,
  ChevronLeft,
  Menu,
  X,
  Check,
  Sparkles,
  ArrowUpLeft,
  ChevronUp,
  History,
  SlidersHorizontal,
  Play,
  AudioLines,
  PanelsTopLeft,
  ChevronsUpDown,
  Info,
  ArrowLeft,
  Feather,
  LibraryBig,
  Radio,
  Layers3,
  CheckCircle2,
  Shuffle,
} from "lucide-react";
import {
  type Story,
  type Personal,
  type Totals,
  type Era,
  eras,
  topics,
  channels,
  cleanSearch,
  emptyPersonal,
} from "@/lib/athar/catalog";
import type { Account } from "@/lib/types";
import { AtharBrand, Avatar, Verified, Photo, AtharEmpty } from "./ui";
import { api, jsonRequest, errorText } from "../ui";
import StoryPlayer from "./player";
import { Recommend, StoryGrid, type CollectionMode } from "./discover";
import {
  Auth,
  Publish,
  CommentBox,
  Share,
  Info as StoryInfo,
  Profile,
  About,
} from "./dialogs";
type Dialog =
  | "none"
  | "auth"
  | "upload"
  | "profile"
  | "comments"
  | "share"
  | "source"
  | "about"
  | "privacy";
export type AtharProps = {
  catalogOnly: boolean;
  initial: Story[];
  account: Account | null;
  reader: Personal;
  stats: Totals;
  initialVideo: string;
};
const nav = [
  { id: "feed", text: "لك", icon: Compass },
  { id: "explore", text: "استكشف", icon: LayoutGrid },
  { id: "following", text: "متابعاتي", icon: UsersRound },
  { id: "saved", text: "المحفوظات", icon: Bookmark },
] as const;
const eraIcons = { ancient: Landmark, medieval: Castle, modern: Hourglass };
const headings: Record<CollectionMode, [string, string]> = {
  feed: ["حكايات لك", "نافذتك إلى الماضي، حكاية قصيرة في كل مرة."],
  explore: ["استكشف الحكايات", "رحلات وشخصيات وحضارات، اكتشف ما يثير فضولك."],
  following: [
    "حكايات من تتابعهم",
    "مساحة تجمع جديد الرواة الذين اخترت متابعتهم.",
  ],
  saved: ["المحفوظات", "حكايات تستحق العودة إليها في وقت آخر."],
  era: ["عبر العصور", "حكايات مختارة من هذه الحقبة التاريخية."],
  channel: ["حكايات الراوي", "تصفّح الحكايات المنشورة لهذا الراوي."],
  egypt: [
    "أسرار مصر القديمة",
    "مجموعة أثر: من ضفاف النيل إلى أسرار وادي الملوك.",
  ],
};
export default function AtharApp({
  initial,
  account,
  reader,
  stats,
  initialVideo,
  catalogOnly,
}: AtharProps) {
  const [stories, setStories] = useState(initial),
    [user, setUser] = useState(account),
    [p, setPersonal] = useState(reader),
    [counts, setCounts] = useState(stats);
  const [view, setView] = useState<CollectionMode>("feed"),
    [active, setActive] = useState(initialVideo || initial[0].id),
    [playlist, setPlaylist] = useState(initial.map((s) => s.id)),
    [start, setStart] = useState(false),
    [autoplay, setAuto] = useState(true),
    [muted, setMuted] = useState(true),
    [dialog, setDialog] = useState<Dialog>("none"),
    [intent, setIntent] = useState<Dialog>("profile"),
    [mobileMenu, setMobileMenu] = useState(false),
    [q, setQ] = useState(""),
    [topic, setTopic] = useState("all"),
    [era, setEra] = useState<Era>("ancient"),
    [channel, setChannel] = useState("archive"),
    [toast, setToast] = useState("");
  const searchRef = useRef<HTMLInputElement>(null),
    lock = useRef(false),
    navGate = useRef(0),
    story = stories.find((s) => s.id === active) || stories[0];
  const playIds = playlist.filter((id) => stories.some((s) => s.id === id)),
    idx = Math.max(0, playIds.indexOf(story.id));
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 3200);
    return () => clearTimeout(t);
  }, [toast]);
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (dialog === "none") searchRef.current?.focus();
      }
      if (e.key === "Escape") setMobileMenu(false);
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [dialog]);
  const close = () => setDialog("none");
  const select = useCallback((id: string, list?: Story[], play = true) => {
    setActive(id);
    setStart(play);
    if (list) setPlaylist(list.map((s) => s.id));
    setView("feed");
    setDialog("none");
    setMobileMenu(false);
    window.history.replaceState(null, "", `/?v=${encodeURIComponent(id)}`);
  }, []);
  const move = useCallback(
    (n: number) => {
      const now = Date.now();
      if (now - navGate.current < 450) return;
      navGate.current = now;
      const ids = playlist.length ? playlist : stories.map((s) => s.id);
      const i = ids.indexOf(active);
      select(ids[(i + n + ids.length) % ids.length]);
    },
    [active, playlist, select, stories],
  );
  const toggleMute = useCallback(() => setMuted((v) => !v), []);
  function navigate(v: CollectionMode) {
    setView(v);
    setQ("");
    setTopic("all");
    setMobileMenu(false);
    setDialog("none");
    if (v === "feed") setPlaylist(stories.map((s) => s.id));
    window.history.replaceState(
      null,
      "",
      v === "feed" ? `/?v=${encodeURIComponent(active)}` : "/",
    );
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  function search(value: string) {
    setQ(value);
    setView("explore");
    setTopic("all");
    setMobileMenu(false);
  }
  function fromTag(tag: string) {
    search(tag.replaceAll("_", " "));
  }
  function selectEra(key: Era) {
    setEra(key);
    navigate("era");
  }
  function selectChannel(id: string) {
    setChannel(id);
    navigate("channel");
  }
  const catalogMessage =
    "هذه النسخة للمشاهدة فقط. الحسابات والمشاركة متاحة بعد ربط قاعدة البيانات.";
  function open(d: Dialog) {
    if (catalogOnly && ["auth", "profile", "upload", "comments"].includes(d)) {
      setToast(catalogMessage);
      return;
    }
    setMobileMenu(false);
    if ((d === "upload" || d === "profile") && !user) {
      setIntent(d);
      setDialog("auth");
    } else setDialog(d);
  }
  async function refresh() {
    try {
      const [d, c] = await Promise.all([
        api<{ stories: Story[] }>("/api/athar/stories"),
        api<{ personal: Personal; totals: Totals }>("/api/athar/community"),
      ]);
      setStories(d.stories);
      setPersonal(c.personal);
      setCounts(c.totals);
    } catch (e) {
      setToast(errorText(e));
    }
  }
  async function react(action: "like" | "save" | "follow", id?: string) {
    if (catalogOnly) {
      setToast(catalogMessage);
      return;
    }
    if (lock.current) return;
    lock.current = true;
    const target = id || (action === "follow" ? story.channel : story.id);
    const value = !(
      action === "like" ? p.liked : action === "save" ? p.saved : p.following
    ).includes(target);
    try {
      const d = await api<{ personal: Personal; totals: Totals }>(
        "/api/athar/community",
        jsonRequest("POST", { action, id: target, value }),
      );
      setPersonal(d.personal);
      setCounts(d.totals);
      if (action === "save")
        setToast(
          value ? "أُضيفت الحكاية إلى محفوظاتك" : "أُزيلت الحكاية من المحفوظات",
        );
      if (action === "follow")
        setToast(value ? "أصبحت تتابع هذا الراوي" : "أُلغيت المتابعة");
    } catch (e) {
      setToast(errorText(e));
    } finally {
      lock.current = false;
    }
  }
  async function loggedIn(u: Account) {
    setUser(u);
    setDialog(intent);
    try {
      const d = await api<{ personal: Personal; totals: Totals }>(
        "/api/athar/community",
        jsonRequest("POST", { action: "merge" }),
      );
      setPersonal(d.personal);
      setCounts(d.totals);
    } catch (e) {
      setToast(errorText(e));
    }
  }
  async function logout() {
    try {
      await api("/api/auth", jsonRequest("POST", { action: "logout" }));
      setUser(null);
      setPersonal(emptyPersonal);
      close();
      await refresh();
      setToast("تم تسجيل الخروج");
    } catch (e) {
      setToast(errorText(e));
    }
  }
  const filtered = stories.filter(
    (s) =>
      (view !== "saved" || p.saved.includes(s.id)) &&
      (view !== "following" || p.following.includes(s.channel)) &&
      (view !== "era" || s.era === era) &&
      (view !== "channel" || s.channel === channel) &&
      (view !== "egypt" || ["mask", "pyramids", "rosetta"].includes(s.id)) &&
      (topic === "all" || s.topic === topic) &&
      (!q ||
        cleanSearch(
          [
            s.title,
            s.shortTitle,
            s.description,
            s.location,
            s.author,
            eras[s.era],
            topics[s.topic],
            ...s.tags.map((v) => v.replaceAll("_", " ")),
          ].join(" "),
        ).includes(cleanSearch(q))),
  );
  const heading =
    view === "era"
      ? eras[era]
      : view === "channel"
        ? stories.find((s) => s.channel === channel)?.author || "حكايات الراوي"
        : q
          ? "نتائج البحث"
          : headings[view][0];
  const mainNav = (
    <>
      <div className="ath-side-section">
        <span className="ath-side-label">مساحتك</span>
        <nav className="ath-side-nav" aria-label="القائمة الرئيسية">
          {nav.map((n) => (
            <button
              key={n.id}
              className={view === n.id ? "selected" : ""}
              onClick={() => navigate(n.id)}
              aria-current={view === n.id ? "page" : undefined}
            >
              <n.icon size={19} />
              {n.text}
              {n.id === "feed" && (
                <span className="ath-live-mark">
                  <i />
                  <i />
                  <i />
                </span>
              )}
              {n.id === "saved" && p.saved.length > 0 && (
                <small>{p.saved.length}</small>
              )}
            </button>
          ))}
        </nav>
      </div>
      <div className="ath-side-section ath-era-section">
        <span className="ath-side-label">عبر العصور</span>
        <div className="ath-era-nav">
          {(Object.keys(eras) as Era[]).map((k) => {
            const Icon = eraIcons[k];
            return (
              <button
                key={k}
                className={view === "era" && era === k ? "active" : ""}
                onClick={() => selectEra(k)}
              >
                <Icon size={17} />
                {eras[k]}
              </button>
            );
          })}
        </div>
      </div>
      <div className="ath-side-section ath-channel-section">
        <span className="ath-side-label">
          رواة الحكايات
          <Feather size={12} />
        </span>
        <div className="ath-channels">
          {channels.map((c) => (
            <div key={c.id}>
              <button
                className="ath-channel-name"
                onClick={() => selectChannel(c.id)}
              >
                <Avatar channel={c.id} size={31} />
                <span>{c.name}</span>
              </button>
              <button
                className={`ath-mini-follow ${p.following.includes(c.id) ? "active" : ""}`}
                aria-label={`${p.following.includes(c.id) ? "إلغاء متابعة" : "متابعة"} ${c.name}`}
                onClick={() => react("follow", c.id)}
              >
                {p.following.includes(c.id) ? (
                  <Check size={12} />
                ) : (
                  <Plus size={13} />
                )}
              </button>
            </div>
          ))}
        </div>
      </div>
    </>
  );
  return (
    <div className="ath-app">
      <a className="ath-skip" href="#ath-content">
        إلى محتوى الحكايات
      </a>
      <header className="ath-header">
        <div className="ath-header-inner">
          <div className="ath-header-brand">
            <button
              onClick={() => navigate("feed")}
              aria-label="أثر — الرئيسية"
            >
              <AtharBrand />
            </button>
            <span className="ath-logo-divider" />
            <span className="ath-brand-slogan">حكايات عبر الزمن</span>
          </div>
          <button
            className="ath-mobile-toggle ath-icon"
            aria-label="قائمة التنقل"
            aria-expanded={mobileMenu}
            onClick={() => setMobileMenu((v) => !v)}
          >
            {mobileMenu ? <X size={20} /> : <Menu size={20} />}
          </button>
          <form
            className="ath-search"
            role="search"
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              search(q);
              searchRef.current?.blur();
            }}
          >
            <Search size={17} />
            <input
              ref={searchRef}
              aria-label="البحث في الحكايات"
              value={q}
              onChange={(e) => search(e.target.value)}
              placeholder="ابحث عن حكاية، حضارة، أو شخصية…"
            />
            {q ? (
              <button
                type="button"
                aria-label="مسح البحث"
                onClick={() => setQ("")}
              >
                <X size={14} />
              </button>
            ) : (
              <kbd dir="ltr">⌘ K</kbd>
            )}
          </form>
          <div className="ath-top-actions">
            <button
              className="ath-gold ath-upload"
              aria-label="انشر حكاية"
              onClick={() => open("upload")}
            >
              <Plus size={17} />
              <span>انشر حكاية</span>
            </button>
            <span className="ath-head-divider" />
            <button
              className="ath-login"
              aria-label={user ? `حساب ${user.name}` : "تسجيل الدخول"}
              onClick={() => open("profile")}
            >
              <span className="ath-user-dot">
                {user ? user.name.charAt(0) : <UserRound size={16} />}
              </span>
              <span>{user ? user.name : "تسجيل الدخول"}</span>
              <ChevronDown size={12} />
            </button>
          </div>
        </div>
      </header>
      <div className="ath-shell">
        <aside className={`ath-sidebar ${mobileMenu ? "mobile-open" : ""}`}>
          {mainNav}
          <div className="ath-sidebar-foot">
            <div>
              <button onClick={() => open("about")}>عن أثر</button>
              <i />
              <button onClick={() => open("privacy")}>الخصوصية</button>
            </div>
            <small dir="ltr">
              © ATHAR <span>·</span> 2026
            </small>
          </div>
        </aside>
        {mobileMenu && (
          <button
            className="ath-mobile-scrim"
            aria-label="إغلاق قائمة الهاتف"
            onClick={() => setMobileMenu(false)}
          />
        )}
        <main className="ath-main" id="ath-content">
          <div className="ath-page-heading">
            <div>
              <div className="ath-overline">
                <span />{" "}
                {view === "feed"
                  ? "رحلتك عبر الزمن"
                  : view === "egypt"
                    ? "مجموعات أثر"
                    : "من مكتبة أثر"}
              </div>
              <h1>{heading}</h1>
              <p>{q ? `الحكايات المطابقة لـ «${q}»` : headings[view][1]}</p>
            </div>
            {view === "feed" ? (
              <button
                className="ath-auto-control"
                role="switch"
                title="انتقل للحكاية التالية تلقائياً عند نهاية المقطع"
                aria-checked={autoplay}
                onClick={() => setAuto(!autoplay)}
              >
                <span className={`ath-switch ${autoplay ? "on" : ""}`}>
                  <i />
                </span>
                تشغيل تلقائي
              </button>
            ) : (
              <button
                className="ath-outline ath-back-feed"
                onClick={() => navigate("feed")}
              >
                العودة للمشاهدة <ArrowLeft size={13} />
              </button>
            )}
          </div>
          {view === "feed" ? (
            <div className="ath-workspace">
              <StoryPlayer
                key={story.id}
                story={story}
                index={idx}
                count={playIds.length}
                liked={p.liked.includes(story.id)}
                saved={p.saved.includes(story.id)}
                following={p.following.includes(story.channel)}
                likes={counts[story.id]?.likes || 0}
                comments={counts[story.id]?.comments || 0}
                autoplay={autoplay}
                muted={muted}
                onMute={toggleMute}
                startPlaying={start}
                blocked={dialog !== "none" || mobileMenu}
                action={react}
                open={open}
                move={move}
                tag={fromTag}
              />
              <Recommend
                stories={stories}
                current={story}
                select={(id) => select(id, stories)}
                explore={() => navigate("explore")}
                collection={() => navigate("egypt")}
              />
            </div>
          ) : (
            <StoryGrid
              list={filtered}
              filter={topic}
              onFilter={setTopic}
              select={(id) => select(id, filtered)}
              reset={() => navigate("explore")}
              mode={view}
            />
          )}
        </main>
      </div>
      <nav className="ath-mobile-bottom" aria-label="التنقل على الهاتف">
        {nav.map((n) => (
          <button
            className={view === n.id ? "on" : ""}
            key={n.id}
            onClick={() => navigate(n.id)}
          >
            <n.icon size={18} />
            <span>{n.text}</span>
          </button>
        ))}
      </nav>
      {dialog === "auth" && (
        <Auth close={close} success={loggedIn} reason={intent} />
      )}{" "}
      {dialog === "upload" && user && (
        <Publish close={close} toAccount={() => setDialog("profile")} />
      )}{" "}
      {dialog === "profile" && user && (
        <Profile
          user={user}
          close={close}
          logout={logout}
          publish={() => open("upload")}
          changed={refresh}
        />
      )}{" "}
      {dialog === "comments" && (
        <CommentBox
          story={story}
          close={close}
          user={user}
          login={() => {
            setIntent("comments");
            setDialog("auth");
          }}
          update={refresh}
        />
      )}{" "}
      {dialog === "share" && <Share story={story} close={close} />}{" "}
      {dialog === "source" && <StoryInfo story={story} close={close} />}{" "}
      {(dialog === "about" || dialog === "privacy") && (
        <About privacy={dialog === "privacy"} close={close} />
      )}{" "}
      {toast && (
        <div className="ath-toast" role="status">
          <CheckCircle2 size={16} />
          {toast}
        </div>
      )}
    </div>
  );
}
