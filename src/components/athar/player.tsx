"use client";
import {
  useState,
  useRef,
  useEffect,
  useCallback,
  type CSSProperties,
} from "react";
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  Heart,
  MessageCircle,
  Bookmark,
  Share2,
  Plus,
  Check,
  ChevronUp,
  ChevronDown,
  MapPin,
  Sparkles,
  BookOpen,
  RotateCcw,
  ChevronsUpDown,
  LoaderCircle,
  Captions,
  ExternalLink,
} from "lucide-react";
import { type Story, clock } from "@/lib/athar/catalog";
import { youtubeId } from "@/lib/types";
import { Avatar, Verified } from "./ui";
type Props = {
  story: Story;
  index: number;
  count: number;
  liked: boolean;
  saved: boolean;
  following: boolean;
  likes: number;
  comments: number;
  autoplay: boolean;
  muted: boolean;
  onMute: () => void;
  startPlaying: boolean;
  blocked: boolean;
  action: (a: "like" | "save" | "follow") => void;
  open: (d: "comments" | "share" | "source") => void;
  move: (d: number) => void;
  tag: (v: string) => void;
};
export default function StoryPlayer({
  story: s,
  index,
  count,
  liked,
  saved,
  following,
  likes,
  comments,
  autoplay,
  muted,
  onMute,
  startPlaying,
  blocked,
  action,
  open,
  move,
  tag,
}: Props) {
  const vid = useRef<HTMLVideoElement>(null),
    frame = useRef<HTMLDivElement>(null),
    touch = useRef<{ x: number; y: number } | null>(null),
    lastNav = useRef(0);
  const [playing, setPlaying] = useState(false),
    [hasPlayed, setHasPlayed] = useState(false),
    [time, setTime] = useState(0),
    [length, setLength] = useState(s.duration),
    [error, setError] = useState(""),
    [full, setFull] = useState(false),
    [fallbackFull, setFallbackFull] = useState(false),
    [waiting, setWaiting] = useState(false),
    [captions, setCaptions] = useState(true),
    [embed, setEmbed] = useState(false);
  const ended = length > 0 && time >= length - 0.15;
  const toggle = useCallback(() => {
    if (s.type === "youtube") {
      setEmbed((v) => !v);
      return;
    }
    const v = vid.current;
    if (!v || blocked) return;
    if (v.paused) {
      if (v.ended) v.currentTime = 0;
      v.play().catch(() => setError("تعذّر التشغيل. جرّب مرة أخرى."));
    } else v.pause();
  }, [s.type, blocked]);
  useEffect(() => {
    if (blocked) {
      vid.current?.pause();
    }
  }, [blocked]);
  useEffect(() => {
    const v = vid.current;
    if (startPlaying && v) {
      v.play().catch(() => {});
    }
    const handle = () => {
      if (document.hidden) v?.pause();
    };
    document.addEventListener("visibilitychange", handle);
    return () => {
      document.removeEventListener("visibilitychange", handle);
    };
  }, [startPlaying]);
  useEffect(() => {
    const f = () => setFull(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", f);
    return () => document.removeEventListener("fullscreenchange", f);
  }, []);
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (
        blocked ||
        (e.target instanceof Element &&
          e.target.closest(
            "input,textarea,select,[contenteditable=true],dialog",
          ))
      )
        return;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        if (Date.now() - lastNav.current > 350) {
          lastNav.current = Date.now();
          move(e.key === "ArrowDown" ? 1 : -1);
        }
      } else if (
        e.code === "Space" &&
        !(e.target instanceof Element && e.target.closest("button,a"))
      ) {
        e.preventDefault();
        toggle();
      } else if (e.key.toLowerCase() === "m") onMute();
      else if (e.key === "Escape") setFallbackFull(false);
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [move, blocked, toggle, onMute]);
  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const f = (e: WheelEvent) => {
      if (blocked || Math.abs(e.deltaY) < 35 || e.ctrlKey) return;
      e.preventDefault();
      if (Date.now() - lastNav.current < 700) return;
      lastNav.current = Date.now();
      move(e.deltaY > 0 ? 1 : -1);
    };
    el.addEventListener("wheel", f, { passive: false });
    return () => el.removeEventListener("wheel", f);
  }, [move, blocked]);
  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (frame.current?.requestFullscreen)
        await frame.current.requestFullscreen();
      else setFallbackFull((v) => !v);
    } catch {
      setFallbackFull((v) => !v);
    }
  }
  const chapter = s.chapters.length
    ? Math.min(
        s.chapters.length - 1,
        Math.floor((time / (length || 1)) * s.chapters.length),
      )
    : 0;
  const activeText = hasPlayed && playing && captions && s.chapters.length > 0;
  return (
    <div className="ath-player-section">
      <div className="ath-stage">
        <div
          ref={frame}
          className={`ath-cinema ${fallbackFull ? "ath-fallback-full" : ""} ${playing ? "is-playing" : ""}`}
          onTouchStart={(e) => {
            if (
              !(e.target as Element).closest("input,button:not(.ath-video-hit)")
            )
              touch.current = {
                x: e.touches[0].clientX,
                y: e.touches[0].clientY,
              };
          }}
          onTouchEnd={(e) => {
            const start = touch.current;
            touch.current = null;
            if (!start) return;
            const dy = e.changedTouches[0].clientY - start.y,
              dx = e.changedTouches[0].clientX - start.x;
            if (Math.abs(dy) > 55 && Math.abs(dx) < Math.abs(dy) * 0.7)
              move(dy < 0 ? 1 : -1);
          }}
        >
          {s.type === "film" ? (
            <video
              className="ath-film"
              ref={vid}
              src={s.video}
              poster={s.poster}
              playsInline
              preload="metadata"
              muted={muted}
              onLoadedMetadata={(e) => {
                if (Number.isFinite(e.currentTarget.duration))
                  setLength(e.currentTarget.duration);
              }}
              onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
              onPlay={() => {
                setPlaying(true);
                setHasPlayed(true);
                setError("");
              }}
              onPlaying={() => setWaiting(false)}
              onWaiting={() => setWaiting(true)}
              onPause={() => {
                setPlaying(false);
                setWaiting(false);
              }}
              onEnded={() => {
                setPlaying(false);
                if (autoplay && count > 1 && !blocked) move(1);
              }}
              onError={() => {
                setError(
                  "الفيديو غير متاح الآن. أعد المحاولة أو انتقل للحكاية التالية.",
                );
                setWaiting(false);
              }}
            >
              {s.original && (
                <track
                  kind="captions"
                  src={`/history/captions/${s.id}.vtt`}
                  srcLang="ar"
                  label="العربية"
                />
              )}
            </video>
          ) : (
            <div
              className="ath-youtube-poster"
              style={{ backgroundImage: `url(${s.poster})` }}
            />
          )}
          {embed && s.type === "youtube" && !blocked ? (
            <div className="ath-embed">
              <iframe
                title={s.title}
                allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
                src={`https://www.youtube-nocookie.com/embed/${youtubeId(s.video)}?autoplay=1&rel=0`}
              />
              <a href={s.video} target="_blank" rel="noreferrer">
                المشاهدة عند الناشر <ExternalLink size={12} />
              </a>
            </div>
          ) : (
            <>
              <div className="ath-film-shade" />
              <button
                className="ath-video-hit"
                aria-label={playing ? "إيقاف الحكاية مؤقتاً" : "تشغيل الحكاية"}
                onClick={toggle}
              />
              <div className="ath-player-top">
                <span className="ath-pick">
                  <Sparkles size={12} />
                  {s.original ? "من اختيار أثر" : "من مجتمع أثر"}
                </span>
                <div>
                  <button
                    className="ath-glass-icon"
                    title={muted ? "تشغيل الصوت" : "كتم الصوت"}
                    aria-label={muted ? "تشغيل الصوت" : "كتم الصوت"}
                    onClick={onMute}
                  >
                    {muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
                  </button>
                  <button
                    className="ath-glass-icon"
                    aria-label="ملء الشاشة"
                    onClick={fullscreen}
                  >
                    {full || fallbackFull ? (
                      <Minimize size={16} />
                    ) : (
                      <Maximize size={16} />
                    )}
                  </button>
                </div>
              </div>
              {!playing && !error && (
                <button
                  className="ath-big-play"
                  aria-label={ended ? "إعادة تشغيل الحكاية" : "ابدأ المشاهدة"}
                  onClick={toggle}
                >
                  {ended ? (
                    <RotateCcw size={23} />
                  ) : (
                    <Play size={24} fill="currentColor" />
                  )}
                </button>
              )}
              {waiting && playing && (
                <span className="ath-buffer">
                  <LoaderCircle size={25} className="ath-spin" />
                </span>
              )}
              <div className="ath-story-overlay">
                <div className="ath-author">
                  <Avatar channel={s.channel} size={34} name={s.author} />
                  <b>{s.author}</b>
                  {s.original && <Verified />}
                  <button
                    className={following ? "ath-follow on" : "ath-follow"}
                    onClick={() => action("follow")}
                  >
                    {following ? <Check size={11} /> : <Plus size={12} />}{" "}
                    {following ? "تتابعه" : "متابعة"}
                  </button>
                </div>
                <div className="ath-story-location">
                  <span />
                  {s.location}
                </div>
                {activeText ? (
                  <div className="ath-chapter" key={chapter}>
                    <small>
                      الفصل {String(chapter + 1).padStart(2, "0")} <i />{" "}
                      {s.shortTitle}
                    </small>
                    <p>{s.chapters[chapter]}</p>
                  </div>
                ) : (
                  <>
                    <h2>
                      {s.id === "mask" ? (
                        <>
                          توت عنخ آمون:
                          <br />
                          أسرار القناع الذهبي
                        </>
                      ) : (
                        s.title
                      )}
                    </h2>
                    <p className="ath-description">{s.description}</p>
                  </>
                )}
                <div className="ath-story-tags">
                  {s.tags.slice(0, 3).map((t) => (
                    <button key={t} onClick={() => tag(t)}>
                      <span>#</span> {t.replaceAll("_", " ")}
                    </button>
                  ))}
                </div>
              </div>
              {error && (
                <div className="ath-play-error">
                  <p>{error}</p>
                  <button
                    onClick={() => {
                      vid.current?.load();
                      setError("");
                      toggle();
                    }}
                  >
                    إعادة المحاولة
                  </button>
                </div>
              )}
              {s.type === "film" && (
                <div className="ath-controls" dir="ltr">
                  <button
                    onClick={toggle}
                    aria-label={playing ? "إيقاف مؤقت" : "تشغيل الفيديو"}
                  >
                    {playing ? (
                      <Pause size={15} fill="currentColor" />
                    ) : (
                      <Play size={15} fill="currentColor" />
                    )}
                  </button>
                  <span className="ath-timer">
                    {clock(time)} <i>/</i> {clock(length)}
                  </span>
                  <input
                    aria-label="تقدم الفيديو"
                    type="range"
                    min={0}
                    max={length || 1}
                    step={0.1}
                    value={Math.min(time, length || 1)}
                    style={
                      {
                        "--progress": `${length ? (time / length) * 100 : 0}%`,
                      } as CSSProperties
                    }
                    onChange={(e) => {
                      if (vid.current) {
                        vid.current.currentTime = Number(e.target.value);
                        setTime(Number(e.target.value));
                      }
                    }}
                  />
                  {s.chapters.length > 0 && (
                    <button
                      className={captions ? "ath-captions-active" : ""}
                      aria-label="النص المصاحب"
                      aria-pressed={captions}
                      title="عرض النص التاريخي"
                      onClick={() => setCaptions(!captions)}
                    >
                      <Captions size={19} />
                    </button>
                  )}
                </div>
              )}
            </>
          )}
        </div>
        <div className="ath-social-rail">
          <div className="ath-social-actions">
            <button
              className={liked ? "is-liked" : ""}
              aria-label={liked ? "إلغاء الإعجاب" : "إعجاب بالحكاية"}
              aria-pressed={liked}
              onClick={() => action("like")}
            >
              <span>
                <Heart size={22} fill={liked ? "currentColor" : "none"} />
              </span>
              <small>{likes || "إعجاب"}</small>
            </button>
            <button aria-label="التعليقات" onClick={() => open("comments")}>
              <span>
                <MessageCircle size={21} />
              </span>
              <small>{comments || "تعليق"}</small>
            </button>
            <button
              className={saved ? "is-saved" : ""}
              aria-label={saved ? "إزالة من المحفوظات" : "حفظ الحكاية"}
              aria-pressed={saved}
              onClick={() => action("save")}
            >
              <span>
                <Bookmark size={21} fill={saved ? "currentColor" : "none"} />
              </span>
              <small>{saved ? "محفوظ" : "حفظ"}</small>
            </button>
            <button aria-label="مشاركة الحكاية" onClick={() => open("share")}>
              <span>
                <Share2 size={20} />
              </span>
              <small>مشاركة</small>
            </button>
          </div>
          <div className="ath-step-buttons">
            <button
              aria-label="الحكاية السابقة"
              onClick={() => move(-1)}
              disabled={count < 2}
            >
              <ChevronUp size={20} />
            </button>
            <button
              aria-label="الحكاية التالية"
              onClick={() => move(1)}
              disabled={count < 2}
            >
              <ChevronDown size={20} />
            </button>
          </div>
        </div>
      </div>
      <div className="ath-player-foot">
        <span>
          <i />
          حكاية{" "}
          <b dir="ltr">
            {String(index + 1).padStart(2, "0")} <em>/</em>{" "}
            {String(count).padStart(2, "0")}
          </b>
        </span>
        <span className="ath-swipe-hint">
          <ChevronsUpDown size={11} />
          <span>اسحب للتنقّل</span>
        </span>
        <button onClick={() => open("source")}>
          <BookOpen size={13} />
          عن الحكاية ومصادرها
        </button>
      </div>
    </div>
  );
}
