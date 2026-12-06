"use client";
import { attachVideo } from "@/lib/upload-client";
import { useState, useEffect, type FormEvent } from "react";
import Link from "next/link";
import {
  UserRound,
  ArrowLeft,
  ShieldCheck,
  Check,
  CheckCircle2,
  Upload,
  Link2,
  Video,
  BookOpen,
  Play,
  Plus,
  LogOut,
  Trash2,
  MessageCircle,
  Send,
  Copy,
  ExternalLink,
  ScrollText,
  MapPin,
  Clock3,
  Eye,
  EyeOff,
  FileVideo,
  Flag,
  LockKeyhole,
  Headphones,
  Globe2,
} from "lucide-react";
import {
  AtharModal,
  Avatar,
  AtharBrand,
  AtharEmpty,
  Spinner,
  Emblem,
} from "./ui";
import { api, jsonRequest, errorText } from "../ui";
import {
  topics,
  eras,
  clock,
  type Story,
  type Submission,
  type CommentItem,
} from "@/lib/athar/catalog";
import { type Account, youtubeId } from "@/lib/types";
export function Auth({
  close,
  success,
  reason,
}: {
  close: () => void;
  success: (u: Account) => void;
  reason: string;
}) {
  const [mode, setMode] = useState("login"),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [show, setShow] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const d = Object.fromEntries(new FormData(e.currentTarget));
    try {
      const r = await api<{ user: Account }>(
        "/api/auth",
        jsonRequest("POST", { ...d, action: mode }),
      );
      success(r.user);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <AtharModal
      title={mode === "login" ? "مرحباً بك في أثر" : "ابدأ رحلتك مع أثر"}
      eyebrow="مساحة الرواة"
      close={close}
    >
      <div className="ath-auth-intro">
        <span>
          <Emblem size={31} />
        </span>
        <p>
          {reason === "comments"
            ? "سجّل دخولك لتشارك رأيك في هذه الحكاية."
            : reason === "upload"
              ? "سجّل دخولك وشارك حكايتك مع محبّي التاريخ."
              : "احفظ حكاياتك وتابع رواة التاريخ من حساب واحد."}
        </p>
      </div>
      <div className="ath-segment">
        <button
          className={mode === "login" ? "active" : ""}
          onClick={() => {
            setMode("login");
            setError("");
          }}
        >
          تسجيل الدخول
        </button>
        <button
          className={mode === "register" ? "active" : ""}
          onClick={() => {
            setMode("register");
            setError("");
          }}
        >
          حساب جديد
        </button>
      </div>
      <form className="ath-form" onSubmit={submit} key={mode}>
        {mode === "register" && (
          <label>
            اسم الراوي
            <input
              name="name"
              autoComplete="nickname"
              minLength={2}
              maxLength={60}
              required
              placeholder="الاسم الذي سيظهر في مشاركاتك"
            />
          </label>
        )}
        <label>
          البريد الإلكتروني
          <input
            type="email"
            name="email"
            dir="ltr"
            autoComplete="email"
            required
            maxLength={254}
            placeholder="name@example.com"
          />
        </label>
        <label>
          كلمة المرور
          <span className="ath-password">
            <input
              type={show ? "text" : "password"}
              name="password"
              dir="ltr"
              autoComplete={
                mode === "register" ? "new-password" : "current-password"
              }
              minLength={mode === "register" ? 10 : 1}
              maxLength={128}
              required
              placeholder="••••••••••"
            />
            <button
              type="button"
              aria-label={show ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
              onClick={() => setShow(!show)}
            >
              {show ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </span>
          {mode === "register" && (
            <small>استعمل كلمة مرور من 10 أحرف على الأقل.</small>
          )}
        </label>
        {error && (
          <div className="ath-error" role="alert">
            {error}
          </div>
        )}
        <button className="ath-gold ath-full" disabled={busy}>
          {busy ? (
            <Spinner />
          ) : mode === "login" ? (
            "تسجيل الدخول"
          ) : (
            "إنشاء حساب"
          )}
          <ArrowLeft size={15} />
        </button>
      </form>
      <small className="ath-privacy-hint">
        <LockKeyhole size={12} />
        حسابك الحالي في كورة+ يعمل هنا أيضاً.
      </small>
    </AtharModal>
  );
}
export function Publish({
  close,
  toAccount,
}: {
  close: () => void;
  toAccount: () => void;
}) {
  const [mode, setMode] = useState("file"),
    [file, setFile] = useState<File | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [uploadStage, setUploadStage] = useState(""),
    [done, setDone] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    if (mode === "file" && (!file || file.size > 24 * 1024 * 1024)) {
      setError("اختر ملف MP4 أو WebM لا يتجاوز 24 ميغابايت.");
      return;
    }
    const d = new FormData(e.currentTarget);
    d.set("mode", mode);
    d.delete("file");
    setUploadStage("");
    setBusy(true);
    try {
      if (file && mode === "file")
        await attachVideo(d, file, "athar", setUploadStage);
      await api("/api/athar/stories", { method: "POST", body: d });
      setDone(true);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <AtharModal title="انشر حكاية" eyebrow="استوديو أثر" close={close}>
      {done ? (
        <div className="ath-success">
          <CheckCircle2 size={42} />
          <h3>حكايتك وصلت إلى التحرير</h3>
          <p>سيراجع الفريق مرجع الحكاية وحقوق الفيديو. لن تُنشر قبل الموافقة.</p>
          <button className="ath-gold" onClick={toAccount}>
            متابعة مشاركاتي <ArrowLeft size={15} />
          </button>
        </div>
      ) : (
        <>
          <p className="ath-help">
            وراء كل أثر حكاية. شارك فيديو قصيراً موثّقاً من صنعك أو من مصدر يسمح
            بالتضمين.
          </p>
          <div className="ath-segment">
            <button
              className={mode === "file" ? "active" : ""}
              onClick={() => setMode("file")}
            >
              <Upload size={14} />
              رفع فيديو
            </button>
            <button
              className={mode === "link" ? "active" : ""}
              onClick={() => setMode("link")}
            >
              <Link2 size={14} />
              رابط رسمي
            </button>
          </div>
          <form className="ath-form" onSubmit={submit}>
            {mode === "file" ? (
              <label className="ath-drop">
                <FileVideo size={25} />
                <b>{file ? file.name : "اختر مشاهد الحكاية"}</b>
                <small>MP4 أو WebM · حتى 24 ميغابايت</small>
                <input
                  type="file"
                  accept="video/mp4,video/webm"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  aria-label="ملف الحكاية"
                />
              </label>
            ) : (
              <label>
                رابط الناشر على YouTube
                <input
                  name="url"
                  dir="ltr"
                  type="url"
                  required
                  placeholder="https://www.youtube.com/watch?v=…"
                />
              </label>
            )}
            <label>
              عنوان الحكاية
              <input
                name="title"
                required
                minLength={5}
                maxLength={120}
                placeholder="عنوان يوقظ الفضول…"
              />
            </label>
            <div className="ath-form-row">
              <label>
                الحقبة
                <select name="era">
                  {Object.entries(eras).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                التصنيف
                <select name="topic">
                  {Object.entries(topics).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label>
              نبذة عن الحكاية
              <textarea
                name="description"
                minLength={12}
                maxLength={1500}
                required
                rows={2}
                placeholder="قدّم الحكاية في جملة أو جملتين…"
              />
            </label>
            <label>
              رابط المرجع التاريخي
              <input
                name="reference"
                type="url"
                dir="ltr"
                required
                placeholder="https://…"
              />
            </label>
            <label>
              حقوق النشر
              <input
                name="rights"
                required
                minLength={10}
                maxLength={1400}
                placeholder="اذكر صاحب المحتوى وأساس الإذن بالنشر"
              />
            </label>
            <label className="ath-check">
              <input name="consent" type="checkbox" value="true" required />
              <span>
                أملك الحقوق اللازمة لعرض الفيديو، وأوافق على مراجعته قبل النشر.
              </span>
            </label>
            {error && (
              <div className="ath-error" role="alert">
                {error}
              </div>
            )}
            <button className="ath-gold ath-full" disabled={busy}>
              {busy ? <Spinner /> : <Upload size={15} />}
              {busy ? uploadStage || "إرسال المشاركة…" : "إرسال للمراجعة"}
            </button>
          </form>
        </>
      )}
    </AtharModal>
  );
}
export function CommentBox({
  story,
  user,
  close,
  login,
  update,
}: {
  story: Story;
  user: Account | null;
  close: () => void;
  login: () => void;
  update: () => void;
}) {
  const [items, setItems] = useState<CommentItem[]>([]),
    [busy, setBusy] = useState(true),
    [sending, setSending] = useState(false),
    [error, setError] = useState(""),
    [text, setText] = useState("");
  useEffect(() => {
    let ok = true;
    api<{ comments: CommentItem[] }>(
      `/api/athar/community?comments=${encodeURIComponent(story.id)}`,
    )
      .then((d) => {
        if (ok) setItems(d.comments);
      })
      .catch((e) => {
        if (ok) setError(errorText(e));
      })
      .finally(() => {
        if (ok) setBusy(false);
      });
    return () => {
      ok = false;
    };
  }, [story.id]);
  async function send(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSending(true);
    try {
      const d = await api<{ comment: CommentItem }>(
        "/api/athar/community",
        jsonRequest("POST", { action: "comment", id: story.id, text }),
      );
      setItems((v) => [d.comment, ...v]);
      setText("");
      update();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setSending(false);
    }
  }
  async function remove(id: string) {
    setError("");
    try {
      await api(
        "/api/athar/community",
        jsonRequest("POST", { action: "delete-comment", id }),
      );
      setItems((v) => v.filter((c) => c.id !== id));
      update();
    } catch (e) {
      setError(errorText(e));
    }
  }
  return (
    <AtharModal title="نقاش الحكاية" eyebrow={story.shortTitle} close={close}>
      {busy ? (
        <div className="ath-wait">
          <Spinner />
        </div>
      ) : items.length ? (
        <div className="ath-comments">
          {items.map((c) => (
            <article key={c.id}>
              <Avatar channel="member" name={c.name} size={31} />
              <div>
                <b>{c.name}</b>
                <small>
                  {new Intl.DateTimeFormat("ar-MA", {
                    day: "numeric",
                    month: "short",
                  }).format(new Date(c.createdAt))}
                </small>
                <p>{c.body}</p>
              </div>
              {c.mine && (
                <button
                  className="ath-comment-delete"
                  aria-label="حذف التعليق"
                  onClick={() => remove(c.id)}
                >
                  <Trash2 size={13} />
                </button>
              )}
            </article>
          ))}
        </div>
      ) : (
        <div className="ath-no-comments">
          <MessageCircle size={33} />
          <h3>لك الكلمة الأولى</h3>
          <p>ما الذي أثار فضولك في هذه الحكاية؟</p>
        </div>
      )}
      {user ? (
        <form className="ath-form" onSubmit={send}>
          <label>
            تعليقك
            <textarea
              rows={2}
              value={text}
              onChange={(e) => setText(e.target.value)}
              minLength={2}
              maxLength={600}
              required
              placeholder="شارك فكرة أو سؤالاً عن الحكاية…"
            />
          </label>
          <button
            className="ath-gold"
            disabled={sending || text.trim().length < 2}
          >
            {sending ? <Spinner /> : <Send size={14} />}نشر التعليق
          </button>
        </form>
      ) : (
        <button className="ath-gold ath-full" onClick={login}>
          <UserRound size={15} />
          سجّل الدخول للمشاركة
        </button>
      )}
      {error && (
        <p className="ath-error" role="alert">
          {error}
        </p>
      )}
    </AtharModal>
  );
}
export function Share({ story, close }: { story: Story; close: () => void }) {
  const [copied, setCopied] = useState(false),
    [failed, setFailed] = useState(false);
  const url =
    typeof window !== "undefined"
      ? `${window.location.origin}/?v=${encodeURIComponent(story.id)}`
      : "";
  return (
    <AtharModal
      title="شارك هذه الحكاية"
      eyebrow="أرسل أثراً جميلاً"
      close={close}
    >
      <div className="ath-share-title">
        <Avatar channel={story.channel} name={story.author} />
        <div>
          <b>{story.shortTitle}</b>
          <small>{story.author}</small>
        </div>
      </div>
      <p className="ath-help">رابط مباشر يفتح الفيديو نفسه لمن تشاركه معه.</p>
      <input
        className="ath-url"
        aria-label="رابط الحكاية"
        dir="ltr"
        readOnly
        value={url}
        onFocus={(e) => e.target.select()}
      />
      <div className="ath-inline">
        <button
          className="ath-gold"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(url);
              setCopied(true);
            } catch {
              setFailed(true);
            }
          }}
        >
          {copied ? <Check size={14} /> : <Copy size={14} />}{" "}
          {copied ? "تم نسخ الرابط" : "نسخ الرابط"}
        </button>
        <a
          className="ath-outline"
          target="_blank"
          rel="noopener noreferrer"
          href={`https://wa.me/?text=${encodeURIComponent(story.title + "\n" + url)}`}
        >
          واتساب <ExternalLink size={13} />
        </a>
      </div>
      {failed && (
        <p className="ath-help">حدّد الرابط أعلاه وانسخه من المتصفح.</p>
      )}
    </AtharModal>
  );
}
export function Info({ story, close }: { story: Story; close: () => void }) {
  return (
    <AtharModal title="وراء الحكاية" eyebrow="المرجع والسياق" close={close}>
      <div className="ath-info-heading">
        <BookOpen size={25} />
        <h3>{story.title}</h3>
      </div>
      <div className="ath-fact-tags">
        <span>
          <MapPin size={12} />
          {story.location}
        </span>
        {story.period && (
          <span>
            <Clock3 size={12} />
            {story.period}
          </span>
        )}
      </div>
      <p className="ath-help">{story.description}</p>
      {story.chapters.length > 0 && (
        <ol className="ath-transcript">
          {story.chapters.map((c, i) => (
            <li key={i}>
              <b dir="ltr">
                {clock((i * story.duration) / story.chapters.length)}
              </b>
              <p>{c}</p>
            </li>
          ))}
        </ol>
      )}
      <a
        className="ath-ref-link"
        href={story.reference}
        target="_blank"
        rel="noopener noreferrer"
      >
        <ScrollText size={17} />
        <span>
          <small>المرجع التاريخي</small>
          {story.referenceName}
        </span>
        <ExternalLink size={14} />
      </a>
      <div className="ath-note">
        <ShieldCheck size={16} />
        <span>
          {story.original
            ? "إنتاج تحريري أصلي من أثر. المشاهد إعادة تصوّر فنية مولّدة، وليست صوراً أرشيفية. الموسيقى المحيطية أصلية."
            : "مشاركة مجتمعية خضعت لمراجعة المصدر والترخيص. الحقوق محفوظة لصاحب المحتوى."}
        </span>
      </div>
    </AtharModal>
  );
}
export function Profile({
  user,
  close,
  publish,
  logout,
  changed,
}: {
  user: Account;
  close: () => void;
  publish: () => void;
  logout: () => void;
  changed: () => void;
}) {
  const [tab, setTab] = useState("mine"),
    [data, setData] = useState<Submission[]>([]),
    [busy, setBusy] = useState(true),
    [rev, setRev] = useState(0),
    [open, setOpen] = useState(""),
    [note, setNote] = useState(""),
    [verified, setVerified] = useState(false),
    [error, setError] = useState(""),
    [sending, setSending] = useState(false);
  useEffect(() => {
    let ok = true;
    api<{ items: Submission[] }>(`/api/athar/stories?scope=${tab}`)
      .then((v) => {
        if (ok) setData(v.items);
      })
      .catch((e) => {
        if (ok) setError(errorText(e));
      })
      .finally(() => {
        if (ok) setBusy(false);
      });
    return () => {
      ok = false;
    };
  }, [tab, rev]);
  async function decision(id: string, action: string) {
    setSending(true);
    setError("");
    try {
      await api(
        "/api/athar/stories",
        jsonRequest("PATCH", { id, action, note, verified }),
      );
      setOpen("");
      setRev((v) => v + 1);
      changed();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setSending(false);
    }
  }
  return (
    <AtharModal title="مساحتي على أثر" eyebrow="حساب الراوي" close={close} wide>
      <div className="ath-profile-head">
        <Avatar channel="member" name={user.name} size={47} />
        <div>
          <h3>{user.name}</h3>
          <span dir="ltr">{user.email}</span>
        </div>
        <button className="ath-outline" onClick={logout}>
          <LogOut size={13} />
          خروج
        </button>
      </div>
      <div className="ath-segment">
        <button
          className={tab === "mine" ? "active" : ""}
          onClick={() => {
            if (tab !== "mine") {
              setBusy(true);
              setTab("mine");
              setOpen("");
            }
          }}
        >
          حكاياتي
        </button>
        {user.role === "admin" && (
          <button
            className={tab === "review" ? "active" : ""}
            onClick={() => {
              if (tab !== "review") {
                setBusy(true);
                setTab("review");
                setOpen("");
              }
            }}
          >
            <ShieldCheck size={14} />
            مراجعة الإدارة
          </button>
        )}
      </div>
      {error && <p className="ath-error">{error}</p>}
      {busy ? (
        <Spinner />
      ) : !data.length ? (
        <AtharEmpty
          title={
            tab === "mine"
              ? "أول حكاية تبدأ من هنا"
              : "لا توجد مشاركات للمراجعة"
          }
          text={
            tab === "mine"
              ? "ارفع فيديو تاريخياً أو شارك رابطاً مرخصاً، وسنراجعه قبل النشر."
              : "تظهر طلبات الرواة الجديدة هنا بعد الإرسال."
          }
        />
      ) : (
        <div className="ath-submissions">
          {data.map((s) => (
            <article key={s.id}>
              <div>
                <span className={`ath-status ${s.status}`}>
                  {s.status === "pending"
                    ? "قيد المراجعة"
                    : s.status === "approved"
                      ? "منشورة"
                      : "مرفوضة"}
                </span>
                <b>{s.title}</b>
                <small>
                  {s.owner} · {eras[s.era]}
                </small>
              </div>
              <button
                className="ath-outline"
                onClick={() => {
                  setOpen(s.id === open ? "" : s.id);
                  setNote("");
                  setVerified(false);
                }}
              >
                {" "}
                {s.id === open ? "إغلاق" : "معاينة"} <Play size={11} />
              </button>
              {open === s.id && (
                <section className="ath-review-preview">
                  {s.sourceType === "file" ? (
                    <video controls playsInline src={s.sourceUrl} />
                  ) : (
                    <iframe
                      title={s.title}
                      allowFullScreen
                      referrerPolicy="strict-origin-when-cross-origin"
                      src={`https://www.youtube-nocookie.com/embed/${youtubeId(s.sourceUrl)}`}
                    />
                  )}
                  <p>{s.description}</p>
                  <a
                    href={s.reference}
                    className="ath-text-gold"
                    target="_blank"
                    rel="noreferrer"
                  >
                    المرجع التاريخي <ExternalLink size={12} />
                  </a>
                  <p>
                    <b>بيان الحقوق:</b> {s.rights}
                  </p>
                  {s.note && <p>ملاحظة المراجعة: {s.note}</p>}
                  {tab === "review" && s.status !== "rejected" && (
                    <div className="ath-form">
                      <label className="ath-check">
                        <input
                          type="checkbox"
                          checked={verified}
                          onChange={(e) => setVerified(e.target.checked)}
                        />
                        <span>
                          تحققت من المعلومات وحقوق الفيديو وإذن التضمين.
                        </span>
                      </label>
                      <label>
                        ملاحظة القرار
                        <input
                          value={note}
                          onChange={(e) => setNote(e.target.value)}
                          maxLength={1000}
                          placeholder="اذكر السبب في حالة الرفض"
                        />
                      </label>
                      <div className="ath-inline">
                        {s.status === "pending" && (
                          <button
                            className="ath-gold"
                            onClick={() => decision(s.id, "approve")}
                            disabled={sending || !verified}
                          >
                            موافقة ونشر
                          </button>
                        )}
                        <button
                          className="ath-danger"
                          onClick={() => decision(s.id, "reject")}
                          disabled={sending || note.trim().length < 5}
                        >
                          {s.status === "approved" ? "سحب النشر" : "رفض"}
                        </button>
                      </div>
                    </div>
                  )}
                </section>
              )}
            </article>
          ))}
        </div>
      )}
      {tab === "mine" && (
        <button className="ath-gold ath-full" onClick={publish}>
          <Plus size={15} />
          انشر حكاية جديدة
        </button>
      )}
    </AtharModal>
  );
}
export function About({
  close,
  privacy = false,
}: {
  close: () => void;
  privacy?: boolean;
}) {
  return (
    <AtharModal
      title={privacy ? "خصوصيتك على أثر" : "لكل زمن.. أثر"}
      eyebrow="عن المنصة"
      close={close}
    >
      <div className="ath-about-logo">
        <AtharBrand />
      </div>
      {privacy ? (
        <div className="ath-prose">
          <h3>بياناتك ومكتبتك</h3>
          <p>
            يُستخدم ملف ارتباط ضروري لحفظ إعجابات الزائر ومتابعاته ومحفوظاته في
            هذا المتصفح. عند تسجيل الدخول تُدمج في حسابك، ولا نبني ملفات إعلانية.
          </p>
          <p>
            تبقى كلمات المرور مجزّأة، والجلسات في ملفات ارتباط لا يقرؤها
            JavaScript. لا نعرض بريدك للعامة. يظهر اسمك عند نشر تعليق أو حكاية
            معتمدة.
          </p>
          <p>
            لا تصل الملفات المرفوعة إلى الزوار قبل الموافقة. يُحمّل مشغل YouTube
            الخارجي للمقاطع المضمّنة فقط عند طلب المشاهدة.
          </p>
        </div>
      ) : (
        <div className="ath-prose">
          <h3>التاريخ، حكاية وراء حكاية.</h3>
          <p>
            أثر مساحة عربية للفيديوهات التاريخية القصيرة. من حضارات العالم
            القديم إلى مدن المغرب، نروي قصة صغيرة ونترك لك طريقاً واضحاً إلى
            مرجعها.
          </p>
          <p>
            مقاطعنا الأصلية قصص مصوّرة بمشاهد توضيحية متحركة وصوت محيطي. راجع «عن
            الحكاية ومصادرها» لقراءة النص والمرجع.
          </p>
          <p>
            للرواة: ارفع عملاً تملك حق نشره أو رابطاً رسمياً مسموحاً بتضمينه. تخضع
            كل حكاية لمراجعة تحريرية وحقوقية.
          </p>
          <Link href="/koora" className="ath-outline">
            <Globe2 size={14} />
            زيارة أرشيف كورة+
          </Link>
        </div>
      )}
    </AtharModal>
  );
}
