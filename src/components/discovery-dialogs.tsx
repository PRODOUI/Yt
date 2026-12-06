"use client";
import Image from "next/image";
import { useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  CalendarDays,
  Check,
  Copy,
  ExternalLink,
  Play,
  Search,
  ShieldCheck,
  Trophy,
  ArrowLeft,
  Video,
  Link2,
  Clock3,
} from "lucide-react";
import {
  type Highlight,
  type Competition,
  arabicDate,
  youtubeId,
} from "@/lib/types";
import { Modal, Empty, Crest } from "./ui";
export function VideoDialog({
  h,
  close,
  save,
  saved,
}: {
  h: Highlight;
  close: () => void;
  save: (h: Highlight) => void;
  saved: boolean;
}) {
  const [copied, setCopied] = useState(false),
    [copyError, setCopyError] = useState(false),
    [mediaError, setMediaError] = useState(false);
  const id = youtubeId(h.sourceUrl);
  const shareUrl = () =>
    `${window.location.origin}/highlights?watch=${encodeURIComponent(h.id)}`;
  return (
    <Modal
      title={
        h.status === "pending" ? "معاينة الملخص قبل النشر" : "مشاهدة الملخص"
      }
      close={close}
      wide
      kind="player-modal"
    >
      {h.type === "youtube" && id ? (
        <div className="video-frame">
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
            allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            title={h.title}
          />
        </div>
      ) : h.type === "file" ? (
        <div className="video-frame">
          <video
            controls
            autoPlay
            playsInline
            src={h.sourceUrl}
            poster={h.image}
            onError={() => setMediaError(true)}
          />
          {mediaError && (
            <p className="media-error">تعذّر تشغيل الفيديو في هذا المتصفح.</p>
          )}
        </div>
      ) : (
        <div className="source-preview">
          <Image unoptimized width={960} height={540} src={h.image} alt="" />
          <div>
            <span className="source-provider">
              <ShieldCheck size={17} />
              المصدر الرسمي · {h.provider}
            </span>
            <a
              className="watch-cta"
              href={h.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Play fill="currentColor" size={16} />
              شاهد لدى الناشر <ExternalLink size={14} />
            </a>
            <small>يفتح الملخص في موقع صاحب الحقوق</small>
          </div>
        </div>
      )}
      <div className="modal-body video-info">
        <span className="eyebrow">
          <Trophy size={14} />
          {h.league}
        </span>
        <h2>{h.title}</h2>
        <div className="video-date">
          <CalendarDays size={14} />
          {arabicDate(h.date)}
          {h.score && <b dir="ltr">{h.score}</b>}
        </div>
        <p>{h.description || "ملخص شاركه أحد أعضاء مجتمع كورة+."}</p>
        <div className="video-tools">
          {(!h.status || h.status === "approved") && (
            <>
              <button className="outline-action" onClick={() => save(h)}>
                <Bookmark size={15} fill={saved ? "currentColor" : "none"} />
                {saved ? "محفوظ" : "حفظ الملخص"}
              </button>
              <button
                className="outline-action"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(shareUrl());
                    setCopied(true);
                  } catch {
                    setCopyError(true);
                  }
                }}
              >
                {copied ? <Check size={15} /> : <Copy size={15} />}{" "}
                {copied ? "تم نسخ الرابط" : "نسخ الرابط"}
              </button>
            </>
          )}
          {h.type !== "file" && (
            <a
              className="source-link"
              href={h.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              المصدر الرسمي <ExternalLink size={14} />
            </a>
          )}
        </div>
        {copyError && (
          <input
            className="copy-input"
            aria-label="رابط المشاركة"
            readOnly
            value={shareUrl()}
            onFocus={(e) => e.target.select()}
          />
        )}
        <div className="rights-notice">
          <ShieldCheck size={16} />
          {h.type === "youtube"
            ? "يُعرض الفيديو عبر مشغّل الناشر. إذا لم يتوفر في منطقتك، تحقّق من المصدر الرسمي."
            : h.type === "file"
              ? "محتوى مجتمعي. تبقى حقوق الفيديو لصاحب الترخيص."
              : "نحترم حقوق البث. هذا الملخص متاح للمشاهدة عبر موقع الناشر فقط."}
        </div>
      </div>
    </Modal>
  );
}
export function SearchDialog({
  items,
  leagues,
  close,
  watch,
  select,
}: {
  items: Highlight[];
  leagues: Competition[];
  close: () => void;
  watch: (h: Highlight) => void;
  select: (c: Competition) => void;
}) {
  const [q, setQ] = useState("");
  const s = q.trim().toLowerCase(),
    hs = items
      .filter((h) =>
        `${h.title} ${h.league} ${h.teams || ""} ${h.description}`
          .toLowerCase()
          .includes(s),
      )
      .slice(0, 6),
    cs = leagues
      .filter((c) => `${c.name} ${c.country}`.toLowerCase().includes(s))
      .slice(0, 6);
  return (
    <Modal title="البحث في كورة+" close={close} wide>
      <div className="modal-body">
        <label className="search-field large-search">
          <Search size={20} />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="ابحث عن ملخص، فريق أو بطولة…"
          />
        </label>
        {hs.length > 0 && (
          <>
            <h3 className="search-heading">
              {s ? "الملخصات المطابقة" : "ملخصات مقترحة"}
            </h3>
            <div className="search-results">
              {hs.map((h) => (
                <button key={h.id} onClick={() => watch(h)}>
                  <Image
                    unoptimized
                    width={960}
                    height={540}
                    src={h.image}
                    alt=""
                  />
                  <span>
                    <strong>{h.title}</strong>
                    <small>{h.league}</small>
                  </span>
                  <Play size={15} />
                </button>
              ))}
            </div>
          </>
        )}
        {cs.length > 0 && (
          <>
            <h3 className="search-heading">البطولات</h3>
            <div className="suggested-leagues">
              {cs.map((c) => (
                <button onClick={() => select(c)} key={c.id}>
                  {c.flag} {c.name}
                </button>
              ))}
            </div>
          </>
        )}
        {!hs.length && !cs.length && (
          <Empty title="لم نعثر على نتائج">
            جرّب اسم فريق آخر أو كلمة بحث أقصر.
          </Empty>
        )}
      </div>
    </Modal>
  );
}
export function CompetitionDialog({
  c,
  items,
  close,
  watch,
}: {
  c: Competition;
  items: Highlight[];
  close: () => void;
  watch: (h: Highlight) => void;
}) {
  const list = items.filter((h) => h.competitionId === c.id);
  return (
    <Modal title="بطاقة البطولة" close={close}>
      <div className="modal-body">
        <div className="comp-details-head">
          <span className="competition-logo">
            {c.logo ? <Crest src={c.logo} name={c.name} size={44} /> : c.flag}
          </span>
          <div>
            <span className="eyebrow">{c.country}</span>
            <h3>{c.name}</h3>
          </div>
        </div>
        <div className="inline-actions comp-actions">
          <Link className="primary" href={`/matches?league=${c.id}`}>
            <CalendarDays size={16} />
            مباريات البطولة
          </Link>
          <Link className="outline-action" href={`/highlights?league=${c.id}`}>
            <Video size={16} />
            كل الملخصات
          </Link>
        </div>
        <h3 className="search-heading">ملخصات البطولة</h3>
        {list.length ? (
          <div className="search-results">
            {list.slice(0, 4).map((h) => (
              <button key={h.id} onClick={() => watch(h)}>
                <Image
                  unoptimized
                  width={960}
                  height={540}
                  src={h.image}
                  alt=""
                />
                <span>
                  <strong>{h.title}</strong>
                  <small>{arabicDate(h.date)}</small>
                </span>
                <Play size={15} />
              </button>
            ))}
          </div>
        ) : (
          <Empty title="لا توجد ملخصات منشورة بعد">
            تظهر هنا ملخصات هذه البطولة بعد مراجعتها واعتمادها.
          </Empty>
        )}
      </div>
    </Modal>
  );
}
