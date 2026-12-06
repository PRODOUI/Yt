"use client";
import {
  ArrowUpLeft,
  ArrowLeft,
  Clock3,
  Layers3,
  Compass,
  Play,
  ChevronLeft,
  BookOpen,
  History,
  Mountain,
  Landmark,
  Route,
  UserRound,
  Grid2X2,
  Sparkles,
} from "lucide-react";
import {
  type Story,
  clock,
  topics,
  eras,
  cleanSearch,
  type Topic,
} from "@/lib/athar/catalog";
import { Photo, AtharEmpty } from "./ui";
export function Recommend({
  stories,
  current,
  select,
  explore,
  collection,
}: {
  stories: Story[];
  current: Story;
  select: (id: string) => void;
  explore: () => void;
  collection: () => void;
}) {
  const selected = stories
    .filter((s) => s.id !== current.id)
    .sort((a, b) => {
      const ids = [
        "rome",
        "andalus",
        "voyage",
        "petra",
        "mask",
        "pyramids",
        "fez",
        "rosetta",
      ];
      return ids.indexOf(a.id) - ids.indexOf(b.id);
    })
    .slice(0, 4);
  return (
    <aside className="ath-recommend">
      <section className="ath-next-panel">
        <div className="ath-panel-title">
          <div>
            <span className="ath-section-rule" />
            <h2>حكايات مقترحة</h2>
          </div>
          <span className="ath-mini-en">UP NEXT</span>
        </div>
        <div className="ath-rec-list">
          {selected.map((s) => (
            <button key={s.id} className="ath-rec" onClick={() => select(s.id)}>
              <span className="ath-rec-image">
                <Photo src={s.poster} alt={s.location} />
                <span dir="ltr">
                  {s.duration ? clock(s.duration) : <Play size={9} />}
                </span>
              </span>
              <span className="ath-rec-copy">
                <small className={`ath-topic topic-${s.topic}`}>
                  {s.location}
                </small>
                <strong>{s.shortTitle}</strong>
                <em>
                  <Play size={9} />
                  {s.author}
                </em>
              </span>
            </button>
          ))}
        </div>
        <button className="ath-see-all" onClick={explore}>
          استكشف كل الحكايات <ArrowLeft size={14} />
        </button>
      </section>
      <button className="ath-collection" onClick={collection}>
        <Photo src="/history/pyramids.webp" alt="أهرامات الجيزة" />
        <span className="ath-collection-shade" />
        <span className="ath-series-label">
          <Layers3 size={13} />
          مجموعة مختارة
        </span>
        <span className="ath-collection-copy">
          <small>من مكتبة أثر</small>
          <strong>أسرار مصر القديمة</strong>
          <span>ثلاث حكايات، وحضارة لا تُنسى</span>
        </span>
        <span className="ath-collection-arrow">
          <ArrowUpLeft size={19} />
        </span>
      </button>
      <div className="ath-curated">
        <span className="ath-tiny-star">✦</span>صُنعت لشغوفين بالتاريخ، مثلك.
      </div>
    </aside>
  );
}
export type CollectionMode =
  "feed" | "explore" | "following" | "saved" | "era" | "channel" | "egypt";
export function StoryGrid({
  list,
  filter,
  onFilter,
  select,
  reset,
  mode,
}: {
  list: Story[];
  filter: string;
  onFilter: (s: string) => void;
  select: (id: string) => void;
  reset: () => void;
  mode: CollectionMode;
}) {
  const cats = [
    ["all", "الكل", Grid2X2],
    ["civilizations", "حضارات", Landmark],
    ["figures", "شخصيات", UserRound],
    ["mysteries", "أسرار وآثار", Mountain],
    ["journeys", "رحلات", Route],
  ] as const;
  return (
    <>
      <div className="ath-topic-chips">
        {cats.map(([id, label, Icon]) => (
          <button
            className={id === filter ? "selected" : ""}
            key={id}
            onClick={() => onFilter(id)}
            aria-pressed={id === filter}
          >
            <Icon size={14} />
            {label}
          </button>
        ))}
        <small>{list.length} حكايات</small>
      </div>
      {list.length ? (
        <div className="ath-gallery">
          {list.map((s, i) => (
            <button
              className="ath-story-card"
              key={s.id}
              onClick={() => select(s.id)}
            >
              <div className="ath-story-card-img">
                <Photo src={s.poster} alt={s.location} eager={i < 3} />
                <span className="ath-card-category">{topics[s.topic]}</span>
                <span className="ath-card-time" dir="ltr">
                  <Play size={10} fill="currentColor" />
                  {s.duration ? clock(s.duration) : "فيديو"}
                </span>
                <span className="ath-gallery-play">
                  <Play size={21} fill="currentColor" />
                </span>
              </div>
              <div className="ath-story-card-info">
                <small>
                  {s.location} <i /> {eras[s.era]}
                </small>
                <h3>{s.title}</h3>
                <span>
                  {s.author}
                  <ArrowUpLeft size={14} />
                </span>
              </div>
            </button>
          ))}
        </div>
      ) : (
        <AtharEmpty
          title={
            mode === "saved"
              ? "مكتبتك تنتظر أول حكاية"
              : mode === "following"
                ? "ابدأ بمتابعة راوٍ تحبه"
                : "لا توجد حكايات مطابقة"
          }
          text={
            mode === "saved"
              ? "اضغط على علامة الحفظ بجانب أي فيديو لتعود إليه هنا."
              : mode === "following"
                ? "تابع أرشيف أثر أو أحد الرواة، وستجد حكاياتهم في هذه المساحة."
                : "جرّب اسم حضارة أو شخصية أخرى، أو تصفّح كل الحكايات."
          }
        >
          <button className="ath-gold" onClick={reset}>
            <Compass size={15} />
            اكتشف الحكايات
          </button>
        </AtharEmpty>
      )}
    </>
  );
}
