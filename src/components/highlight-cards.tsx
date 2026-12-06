"use client";
import { useState } from "react";
import {
  Play,
  Star,
  Trophy,
  Bookmark,
  Clock3,
  ArrowLeft,
  Search,
  SlidersHorizontal,
  MonitorPlay,
  Compass,
  Plus,
  Film,
} from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { editorial } from "@/lib/catalog";
import {
  arabicDate,
  regionNames,
  type Highlight,
  type Region,
  type Competition,
} from "@/lib/types";
import { Empty, Crest } from "./ui";
export function Feature({
  watch,
  save,
  saved,
}: {
  watch: (h: Highlight) => void;
  save: (h: Highlight) => void;
  saved: string[];
}) {
  const [slide, setSlide] = useState(0);
  const choices = [editorial[4], editorial[0], editorial[2]],
    h = choices[slide];
  return (
    <article className={`feature feature-${slide}`}>
      <Image
        unoptimized
        width={1800}
        height={720}
        loading="eager"
        className="feature-image"
        src={h.image}
        alt={
          slide === 0 ? "صورة تحريرية لفرحة المنتخب المغربي في الملعب" : h.title
        }
        fetchPriority="high"
      />
      <div className="feature-shade" />
      <div className="feature-content">
        <div className="feature-badges">
          <span className="feature-badge">
            <Star size={12} fill="currentColor" />
            اختيار المحرر
          </span>
          <span className="feature-edition">من ذاكرة الملاعب</span>
        </div>
        <div className="feature-text">
          <div className="feature-eyebrow">
            <Trophy size={15} />
            {h.league}
            <i />
            {slide === 0
              ? "ربع النهائي"
              : slide === 1
                ? "الكلاسيكو"
                : "النهائي"}
          </div>
          <h1>
            {slide === 0 ? (
              <>
                <span className="hero-title-long">
                  أسود الأطلس يكتبون
                  <br />
                  التاريخ أمام البرتغال
                </span>
                <span className="hero-title-short">
                  أسود الأطلس
                  <br />
                  يكتبون التاريخ
                </span>
              </>
            ) : (
              h.shortTitle
            )}
          </h1>
          <p>
            {slide === 0
              ? "لحظات خالدة من ليلة مغربية استثنائية في المونديال."
              : h.teams}
          </p>
          <div className="feature-actions">
            <button className="watch-cta" onClick={() => watch(h)}>
              <Play fill="currentColor" size={15} />
              شاهد الملخص
            </button>
            <button
              className={`hero-save ${saved.includes(h.id) ? "is-saved" : ""}`}
              onClick={() => save(h)}
              aria-label={
                saved.includes(h.id) ? "إزالة من المحفوظات" : "حفظ الملخص"
              }
            >
              <Bookmark
                size={17}
                fill={saved.includes(h.id) ? "currentColor" : "none"}
              />
            </button>
          </div>
        </div>
      </div>
      <div className="hero-dots" aria-label="مختارات المحرر">
        {choices.map((x, i) => (
          <button
            key={x.id}
            aria-label={`عرض ${x.title}`}
            aria-pressed={i === slide}
            className={i === slide ? "active" : ""}
            onClick={() => setSlide(i)}
          />
        ))}
      </div>
    </article>
  );
}
export function HighlightCard({
  h,
  watch,
  save,
  isSaved,
}: {
  h: Highlight;
  watch: (h: Highlight) => void;
  save: (h: Highlight) => void;
  isSaved: boolean;
}) {
  return (
    <article className="highlight-card">
      <button
        className="thumbnail"
        onClick={() => watch(h)}
        aria-label={`مشاهدة: ${h.title}`}
      >
        <Image
          unoptimized
          src={h.image}
          width={960}
          height={640}
          alt={h.teams || h.title}
          loading="lazy"
        />
        <span className="thumb-shade" />
        <span className={`league-tag tag-${h.competitionId}`}>
          <i />
          {h.league}
        </span>
        <span className="thumb-play">
          <Play size={15} fill="currentColor" />
        </span>
        <span className="thumb-score" dir="ltr">
          {h.duration || h.score || <Film size={13} />}
        </span>
      </button>
      <div className="card-copy">
        <button className="card-title" onClick={() => watch(h)}>
          {h.title}
        </button>
        <div className="card-meta">
          <span>
            <Clock3 size={12} />
            {arabicDate(h.date)}
          </span>
          <button
            className={`small-save ${isSaved ? "is-saved" : ""}`}
            onClick={() => save(h)}
            aria-label={isSaved ? "إزالة من المحفوظات" : "حفظ الملخص"}
          >
            <Bookmark size={15} fill={isSaved ? "currentColor" : "none"} />
          </button>
        </div>
      </div>
    </article>
  );
}
export function RegionTabs({
  value,
  set,
}: {
  value: string;
  set: (s: string) => void;
}) {
  return (
    <div className="tabs region-tabs" aria-label="تصفية البطولات">
      {[
        ["all", "الكل"],
        ["morocco", "مغربية"],
        ["europe", "أوروبية"],
        ["international", "دولية"],
      ].map(([id, t]) => (
        <button
          key={id}
          className={value === id ? "active" : ""}
          aria-pressed={value === id}
          onClick={() => set(id)}
        >
          {t}
        </button>
      ))}
    </div>
  );
}
export function HighlightSection({
  items,
  leagues,
  all = false,
  initialLeague = "",
  watch,
  save,
  saved,
}: {
  items: Highlight[];
  leagues: Competition[];
  all?: boolean;
  initialLeague?: string;
  watch: (h: Highlight) => void;
  save: (h: Highlight) => void;
  saved: string[];
}) {
  const [filter, setFilter] = useState("all"),
    [q, setQ] = useState(""),
    [league, setLeague] = useState(initialLeague);
  const filtered = items.filter(
    (h) =>
      (filter === "all" || h.region === filter) &&
      (!league || h.competitionId === league) &&
      `${h.title} ${h.league} ${h.teams || ""} ${h.description}`.includes(
        q.trim(),
      ),
  );
  return (
    <section
      className={all ? "inner-page library-page" : "highlights-section"}
      id="highlights"
    >
      {all && (
        <>
          <div className="page-eyebrow">
            <MonitorPlay size={16} />
            مكتبة الفيديو
          </div>
          <h1>جميع الملخصات</h1>
          <p className="page-intro">
            أهداف، ديربيات وليالٍ تاريخية. كل ما فاتك من الملعب.
          </p>
          <div className="library-search">
            <label className="search-field">
              <Search size={18} />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="ابحث باسم الفريق أو الملخص…"
              />
            </label>
            <div className="select-wrap">
              <SlidersHorizontal size={16} />
              <select
                aria-label="البطولة"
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
            </div>
          </div>
        </>
      )}
      <div className="section-line highlights-heading">
        <div className="section-name">
          <span className="title-bar" />
          <h2>{all ? "مكتبة الملخصات" : "أحدث الملخصات"}</h2>
        </div>
        <RegionTabs value={filter} set={setFilter} />
        {all ? (
          <span className="result-count">{filtered.length} ملخصات</span>
        ) : (
          <Link className="text-link" href="/highlights">
            عرض الكل <ArrowLeft size={15} />
          </Link>
        )}
      </div>
      {filtered.length ? (
        <div className="highlights-grid">
          {filtered.slice(0, all ? undefined : 4).map((h) => (
            <HighlightCard
              key={h.id}
              h={h}
              watch={watch}
              save={save}
              isSaved={saved.includes(h.id)}
            />
          ))}
        </div>
      ) : (
        <Empty title="لا توجد ملخصات مطابقة">
          جرّب بطولة أخرى أو شارك أول ملخص لهذه البطولة.
        </Empty>
      )}
    </section>
  );
}
export function CompetitionsPage({
  leagues,
  select,
}: {
  leagues: Competition[];
  select: (c: Competition) => void;
}) {
  const [filter, setFilter] = useState("all"),
    [q, setQ] = useState("");
  const list = leagues.filter(
    (c) =>
      (filter === "all" || c.region === filter) &&
      `${c.name} ${c.country}`.toLowerCase().includes(q.trim().toLowerCase()),
  );
  return (
    <section className="inner-page">
      <div className="page-eyebrow">
        <Compass size={16} />
        دليل كورة+
      </div>
      <h1>دليل البطولات</h1>
      <p className="page-intro">
        من البطولة المغربية إلى أكبر المنافسات العالمية، اختر المسابقة التي
        تتابعها.
      </p>
      <div className="competition-toolbar">
        <RegionTabs value={filter} set={setFilter} />
        <label className="search-field">
          <Search size={17} />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="ابحث عن بطولة أو بلد…"
          />
        </label>
      </div>
      {(["morocco", "europe", "international"] as Region[]).map((r) => {
        const cs = list.filter((c) => c.region === r);
        return cs.length ? (
          <div key={r} className="competition-group">
            <div className="section-name">
              <span className="title-bar" />
              <h2>{regionNames[r]}</h2>
              <span className="count-bubble">{cs.length}</span>
            </div>
            <div className="competitions-grid">
              {cs.map((c) => (
                <button
                  key={c.id}
                  className="competition-card"
                  onClick={() => select(c)}
                >
                  <span className="competition-logo">
                    {c.logo ? (
                      <Crest src={c.logo} name={c.name} size={36} />
                    ) : (
                      <span>{c.flag}</span>
                    )}
                  </span>
                  <span>
                    <strong>{c.name}</strong>
                    <small>{c.country}</small>
                  </span>
                  <ArrowLeft size={15} />
                </button>
              ))}
            </div>
          </div>
        ) : null;
      })}
      {!list.length && (
        <Empty title="لا توجد بطولة مطابقة">
          جرّب البحث باسم البلد أو تغيير التصنيف.
        </Empty>
      )}
    </section>
  );
}
export function CommunityBanner({ upload }: { upload: () => void }) {
  return (
    <section className="community-banner">
      <div className="community-symbol">
        <Film size={26} />
      </div>
      <div>
        <span className="eyebrow">مجتمع كورة+</span>
        <h2>شارك شغفك. أضف ملخصك.</h2>
        <p>ساهم بملخصاتك المرخّصة، وكن جزءاً من مجتمع الكرة المغربية.</p>
      </div>
      <button className="outline-action" onClick={upload}>
        <Plus size={17} />
        أضف ملخصاً
      </button>
    </section>
  );
}
