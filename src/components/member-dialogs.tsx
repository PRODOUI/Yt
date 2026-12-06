"use client";
import { attachVideo } from "@/lib/upload-client";
import Image from "next/image";
import { useState, useEffect, type FormEvent } from "react";
import {
  UserRound,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowLeft,
  Upload,
  Link2,
  ShieldCheck,
  Check,
  CheckCircle2,
  Film,
  Bookmark,
  LogOut,
  Plus,
  Play,
  FileVideo,
  MessageSquareWarning,
  ClipboardCheck,
} from "lucide-react";
import type { Account, Competition, Highlight } from "@/lib/types";
import { arabicDate } from "@/lib/types";
import { Modal, Busy, Empty, api, jsonRequest, errorText } from "./ui";
export function AuthDialog({
  close,
  success,
  intent,
}: {
  close: () => void;
  success: (u: Account) => void;
  intent: string;
}) {
  const [mode, setMode] = useState<"login" | "register">("login"),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [show, setShow] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    setError("");
    setBusy(true);
    try {
      const r = await api<{ user: Account }>(
        "/api/auth",
        jsonRequest("POST", {
          action: mode,
          name: d.get("name"),
          email: d.get("email"),
          password: d.get("password"),
        }),
      );
      success(r.user);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal title="حساب كورة+" close={close}>
      <div className="modal-body">
        <div className="form-intro">
          <span className="intro-symbol">
            <UserRound size={24} />
          </span>
          <h3>
            {mode === "login"
              ? "أهلاً بعودتك إلى الملعب"
              : "انضم إلى مجتمع كورة+"}
          </h3>
          <p>
            {intent === "upload"
              ? "سجّل الدخول لإرسال ملخصك إلى فريق المراجعة."
              : intent === "save"
                ? "سجّل الدخول لحفظ هذا الملخص في مكتبتك."
                : "حساب واحد لمشاهدة ملخصاتك المفضلة ومشاركة شغفك."}
          </p>
        </div>
        <div className="form-switch">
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
        <form className="stacked-form" key={mode} onSubmit={submit}>
          {mode === "register" && (
            <label>
              الاسم المعروض
              <div className="input-icon">
                <UserRound size={16} />
                <input
                  name="name"
                  autoComplete="nickname"
                  minLength={2}
                  maxLength={60}
                  required
                  placeholder="اسمك في مجتمع كورة+"
                />
              </div>
            </label>
          )}
          <label>
            البريد الإلكتروني
            <div className="input-icon">
              <Mail size={16} />
              <input
                type="email"
                name="email"
                autoComplete="email"
                dir="ltr"
                required
                maxLength={254}
                placeholder="name@example.com"
              />
            </div>
          </label>
          <label>
            كلمة المرور
            <div className="input-icon">
              <LockKeyhole size={16} />
              <input
                type={show ? "text" : "password"}
                name="password"
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
                minLength={mode === "register" ? 10 : 1}
                maxLength={128}
                dir="ltr"
                required
                placeholder="••••••••••"
              />
              <button
                type="button"
                className="plain-icon"
                onClick={() => setShow(!show)}
                aria-label={show ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
              >
                {show ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {mode === "register" && (
              <small>10 أحرف على الأقل، ويفضّل استخدام عبارة مرور طويلة.</small>
            )}
          </label>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <button className="primary full" disabled={busy}>
            {busy ? (
              <Busy small />
            ) : mode === "login" ? (
              "تسجيل الدخول"
            ) : (
              "إنشاء حساب"
            )}
            <ArrowLeft size={16} />
          </button>
        </form>
        <p className="privacy-note">
          <ShieldCheck size={14} />
          جلسة آمنة · لا نشارك بريدك على المنصة
        </p>
      </div>
    </Modal>
  );
}
export function UploadDialog({
  leagues,
  close,
  account,
}: {
  leagues: Competition[];
  close: () => void;
  account: () => void;
}) {
  const [mode, setMode] = useState<"link" | "file">("link"),
    [file, setFile] = useState<File | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [uploadStage, setUploadStage] = useState(""),
    [done, setDone] = useState(false),
    [drag, setDrag] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const d = new FormData(e.currentTarget);
    if (mode === "file" && (!file || file.size > 24 * 1024 * 1024)) {
      setError("اختر فيديو لا يتجاوز 24 ميغابايت.");
      return;
    }
    d.set("mode", mode);
    d.delete("file");
    setUploadStage("");
    setBusy(true);
    try {
      if (file && mode === "file")
        await attachVideo(d, file, "koora", setUploadStage);
      await api("/api/highlights", { method: "POST", body: d });
      setDone(true);
    } catch (er) {
      setError(errorText(er));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal title="إضافة ملخص" close={close}>
      {done ? (
        <div className="success-panel">
          <span className="success-icon">
            <CheckCircle2 size={37} />
          </span>
          <h3>وصل ملخصك إلى فريق المراجعة</h3>
          <p>
            لم يُنشر الفيديو بعد. ستجد حالة المراجعة وقرار الإدارة في مساحة
            حسابك.
          </p>
          <button className="primary" onClick={account}>
            متابعة مشاركاتي <ArrowLeft size={15} />
          </button>
        </div>
      ) : (
        <div className="modal-body">
          <p className="intro-copy">
            شارك لحظات المباراة من مصدر رسمي أو ارفع فيديو تملك ترخيص نشره.
          </p>
          <div className="form-switch">
            <button
              onClick={() => setMode("link")}
              className={mode === "link" ? "active" : ""}
            >
              <Link2 size={15} />
              رابط رسمي
            </button>
            <button
              onClick={() => setMode("file")}
              className={mode === "file" ? "active" : ""}
            >
              <Upload size={15} />
              رفع فيديو
            </button>
          </div>
          <form className="stacked-form" onSubmit={submit}>
            <label>
              عنوان الملخص
              <input
                name="title"
                required
                minLength={5}
                maxLength={150}
                placeholder="مثال: أبرز لحظات ديربي الدار البيضاء"
              />
            </label>
            <label>
              البطولة
              <select name="competitionId" defaultValue="botola">
                {leagues.map((c) => (
                  <option value={c.id} key={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            {mode === "link" ? (
              <label>
                رابط الفيديو الرسمي
                <input
                  type="url"
                  name="url"
                  dir="ltr"
                  required
                  maxLength={2000}
                  placeholder="https://www.youtube.com/watch?v=…"
                />
                <small>
                  رابط قناة الناشر على YouTube أو موقع النادي أو الاتحاد الرسمي.
                </small>
              </label>
            ) : (
              <label
                className={`file-drop ${drag ? "dragging" : ""}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDrag(true);
                }}
                onDragLeave={() => setDrag(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDrag(false);
                  setFile(e.dataTransfer.files[0] || null);
                }}
              >
                <FileVideo size={27} />
                <strong>
                  {file ? file.name : "اختر فيديو أو اسحبه إلى هنا"}
                </strong>
                <small>MP4 أو WebM · حتى 24 ميغابايت</small>
                <input
                  type="file"
                  aria-label="اختيار ملف الفيديو"
                  accept="video/mp4,video/webm"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                />
              </label>
            )}
            <label>
              وصف مختصر <em>اختياري</em>
              <textarea
                name="description"
                rows={2}
                maxLength={1500}
                placeholder="ما أبرز ما حدث في المباراة؟"
              />
            </label>
            <label>
              مصدر الفيديو وإثبات الحق في النشر
              <textarea
                name="rightsEvidence"
                required
                minLength={12}
                maxLength={2000}
                rows={2}
                placeholder="اذكر صاحب الحقوق ورابط المصدر أو تفاصيل الترخيص…"
              />
            </label>
            <label className="check-label">
              <input
                type="checkbox"
                name="rightsAccepted"
                value="true"
                required
              />
              <span>
                أؤكد أنني أملك حقوق النشر، أو أن الرابط رسمي ومسموح بمشاركته.
                أوافق على مراجعة المحتوى قبل نشره.
              </span>
            </label>
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <button className="primary full" disabled={busy}>
              {busy ? (
                <>
                  <Busy small />
                  {uploadStage || "جارٍ إرسال الملخص…"}
                </>
              ) : (
                <>
                  <Upload size={16} />
                  إرسال للمراجعة
                </>
              )}
            </button>
          </form>
        </div>
      )}
    </Modal>
  );
}
type Report = { id: string; email: string; reference: string; message: string };
function Moderation({
  preview,
  changed,
}: {
  preview: (h: Highlight) => void;
  changed: () => void;
}) {
  const [items, setItems] = useState<Highlight[]>([]),
    [reports, setReports] = useState<Report[]>([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [tab, setTab] = useState("pending"),
    [review, setReview] = useState(""),
    [note, setNote] = useState(""),
    [checked, setChecked] = useState(false),
    [working, setWorking] = useState(false);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let active = true;
    api<{ items: Highlight[]; reports: Report[] }>("/api/moderation")
      .then((data) => {
        if (active) {
          setError("");
          setItems(data.items);
          setReports(data.reports);
        }
      })
      .catch((e) => {
        if (active) setError(errorText(e));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [revision]);
  async function decide(id: string, action: string) {
    setWorking(true);
    setError("");
    try {
      await api(
        "/api/moderation",
        jsonRequest("PATCH", { id, action, note, confirmed: checked }),
      );
      setReview("");
      setLoading(true);
      setRevision((value) => value + 1);
      changed();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setWorking(false);
    }
  }
  return (
    <div className="moderation">
      <div className="tabs">
        <button
          className={tab === "pending" ? "active" : ""}
          onClick={() => setTab("pending")}
        >
          بانتظار المراجعة
        </button>
        <button
          className={tab === "approved" ? "active" : ""}
          onClick={() => setTab("approved")}
        >
          المنشورة
        </button>
        <button
          className={tab === "reports" ? "active" : ""}
          onClick={() => setTab("reports")}
        >
          البلاغات
        </button>
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {loading ? (
        <Busy />
      ) : tab === "reports" ? (
        reports.length ? (
          reports.map((r) => (
            <div className="review-box" key={r.id}>
              <b>{r.reference}</b>
              <p>{r.message}</p>
              <small dir="ltr">{r.email}</small>
              <button
                className="outline-action"
                disabled={working}
                onClick={() => decide(r.id, "resolve")}
              >
                <Check size={14} />
                إغلاق البلاغ بعد المعالجة
              </button>
            </div>
          ))
        ) : (
          <Empty title="لا توجد بلاغات مفتوحة" />
        )
      ) : items.filter((h) => h.status === tab).length ? (
        items
          .filter((h) => h.status === tab)
          .map((h) => (
            <div className="review-box" key={h.id}>
              <strong>{h.title}</strong>
              <small>
                {h.league} · {h.ownerName}
              </small>
              <p>
                <b>بيان الحقوق:</b> {h.rights}
              </p>
              <div className="inline-actions">
                <button className="outline-action" onClick={() => preview(h)}>
                  <Play size={14} />
                  معاينة المحتوى
                </button>
                <button
                  className="primary"
                  onClick={() => {
                    setReview(review === h.id ? "" : h.id);
                    setNote("");
                    setChecked(false);
                  }}
                >
                  <ClipboardCheck size={15} />
                  اتخاذ قرار
                </button>
              </div>
              {review === h.id && (
                <div className="stacked-form review-decision">
                  <label className="check-label">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => setChecked(e.target.checked)}
                    />
                    <span>
                      راجعت الفيديو وتحققت من المصدر والترخيص وإذن التضمين.
                    </span>
                  </label>
                  <label>
                    ملاحظة المراجعة
                    <textarea
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      rows={2}
                      placeholder="سبب الرفض أو إلغاء النشر (مطلوب للرفض)"
                      maxLength={1000}
                    />
                  </label>
                  <div className="inline-actions">
                    {tab === "pending" && (
                      <button
                        className="primary"
                        disabled={working || !checked}
                        onClick={() => decide(h.id, "approve")}
                      >
                        الموافقة والنشر
                      </button>
                    )}
                    <button
                      className="danger-button"
                      disabled={working || note.trim().length < 5}
                      onClick={() => decide(h.id, "reject")}
                    >
                      {tab === "approved" ? "إلغاء النشر" : "رفض الملخص"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))
      ) : (
        <Empty
          title={
            tab === "pending"
              ? "تمت مراجعة جميع المشاركات"
              : "لا توجد ملخصات مجتمعية منشورة"
          }
        />
      )}
    </div>
  );
}
export function AccountDialog({
  user,
  items,
  saved,
  close,
  watch,
  upload,
  logout,
  changed,
  initialTab = "mine",
}: {
  user: Account;
  items: Highlight[];
  saved: string[];
  close: () => void;
  watch: (h: Highlight) => void;
  upload: () => void;
  logout: () => void;
  changed: () => void;
  initialTab?: string;
}) {
  const [tab, setTab] = useState(initialTab),
    [mine, setMine] = useState<Highlight[]>([]),
    [busy, setBusy] = useState(true),
    [error, setError] = useState("");
  useEffect(() => {
    api<{ submissions: Highlight[] }>("/api/account")
      .then((d) => setMine(d.submissions))
      .catch((e) => setError(errorText(e)))
      .finally(() => setBusy(false));
  }, []);
  const list =
    tab === "mine" ? mine : items.filter((h) => saved.includes(h.id));
  return (
    <Modal title="مساحة الحساب" close={close} wide>
      <div className="modal-body">
        <div className="profile-head">
          <span className="profile-avatar">{user.name.slice(0, 1)}</span>
          <div>
            <h3>{user.name}</h3>
            <small dir="ltr">{user.email}</small>
          </div>
          <button className="subtle-button" onClick={logout}>
            <LogOut size={15} />
            خروج
          </button>
        </div>
        <div className="account-tabs">
          <button
            className={tab === "mine" ? "active" : ""}
            onClick={() => setTab("mine")}
          >
            <Film size={15} />
            مشاركاتي
          </button>
          <button
            className={tab === "saved" ? "active" : ""}
            onClick={() => setTab("saved")}
          >
            <Bookmark size={15} />
            المحفوظات ({saved.length})
          </button>
          {user.role === "admin" && (
            <button
              className={tab === "admin" ? "active" : ""}
              onClick={() => setTab("admin")}
            >
              <ShieldCheck size={15} />
              الإدارة
            </button>
          )}
        </div>
        {error && <p className="form-error">{error}</p>}
        {tab === "admin" && user.role === "admin" ? (
          <Moderation preview={watch} changed={changed} />
        ) : busy ? (
          <Busy />
        ) : list.length ? (
          <div className="member-list">
            {list.map((h) => (
              <div className="member-item" key={h.id}>
                <button className="member-mini" onClick={() => watch(h)}>
                  <Image
                    unoptimized
                    width={200}
                    height={112}
                    src={h.image}
                    alt=""
                  />
                  <Play size={16} />
                </button>
                <div>
                  <button onClick={() => watch(h)} className="list-title">
                    {h.title}
                  </button>
                  <small>
                    {h.league} · {arabicDate(h.date)}
                  </small>
                  {h.status && (
                    <span className={`review-status ${h.status}`}>
                      {h.status === "pending"
                        ? "قيد المراجعة"
                        : h.status === "approved"
                          ? "منشور"
                          : "مرفوض"}
                    </span>
                  )}
                  {h.note && (
                    <p className="review-note">ملاحظة الإدارة: {h.note}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <Empty
            title={
              tab === "mine"
                ? "ملعبك ينتظر أول مشاركة"
                : "لا توجد ملخصات محفوظة"
            }
          >
            {tab === "mine"
              ? "أرسل رابطاً رسمياً أو ارفع فيديو مرخّصاً، وسيراجعه فريقنا قبل نشره."
              : "اضغط على علامة الحفظ بجانب أي ملخص للعودة إليه هنا."}
          </Empty>
        )}
        {tab === "mine" && (
          <button className="primary full" onClick={upload}>
            <Plus size={16} />
            إضافة ملخص جديد
          </button>
        )}
      </div>
    </Modal>
  );
}
export function RightsDialog({
  close,
  privacy = false,
}: {
  close: () => void;
  privacy?: boolean;
}) {
  const [form, setForm] = useState(false),
    [done, setDone] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const d = Object.fromEntries(new FormData(e.currentTarget));
      const r = await api<{ id: string }>(
        "/api/rights",
        jsonRequest("POST", d),
      );
      setDone(r.id.slice(0, 8));
    } catch (er) {
      setError(errorText(er));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      title={privacy ? "سياسة الخصوصية" : "حقوق المحتوى والنشر"}
      close={close}
    >
      <div className="modal-body legal-copy">
        <span className="intro-symbol">
          <ShieldCheck size={25} />
        </span>
        {privacy ? (
          <>
            <h3>بياناتك داخل كورة+</h3>
            <p>
              نحتفظ باسمك وبريدك الإلكتروني وتجزئة آمنة لكلمة المرور لتشغيل
              حسابك. لا يظهر بريدك للعامة.
            </p>
            <h4>الجلسات والمحفوظات</h4>
            <p>
              نستخدم ملف تعريف ارتباط ضرورياً لتسجيل الدخول، ونربط محفوظاتك
              ومساهماتك بحسابك. يؤدي تسجيل الخروج إلى إبطال الجلسة.
            </p>
            <h4>الخدمات الخارجية</h4>
            <p>
              عند فتح مشغّل YouTube أو موقع الناشر، قد يعالج المزوّد عنوان الشبكة
              وبيانات التشغيل وفق سياسته. لا يُحمّل المشغّل قبل فتح الملخص.
            </p>
            <h4>الملفات المرفوعة</h4>
            <p>
              تبقى الملفات قيد المراجعة في تخزين خاص، ولا تتاح للعامة إلا بعد
              الموافقة. يمكن للإدارة إلغاء النشر عند ورود بلاغ موثّق.
            </p>
          </>
        ) : (
          <>
            <h3>الكرة للجميع، والحقوق لأصحابها.</h3>
            <p>
              نعرض ملخصات من القنوات الرسمية عبر المشغلات التي يتيحها أصحاب
              الحقوق، أو نوجّهك إلى موقع الناشر. لا نقوم بتنزيل البث التلفزيوني
              أو تجاوز قيود المشاهدة الجغرافية.
            </p>
            <p>
              تخضع جميع مشاركات المستخدمين لمراجعة المصدر والترخيص قبل النشر.
              الصور التحريرية التوضيحية مولّدة خصيصاً للمنصة، وشعارات الأندية
              للتعريف بالفرق فقط.
            </p>
            {done ? (
              <div className="notice success">
                <CheckCircle2 size={18} />
                تم استلام بلاغك. رقم المتابعة: <b dir="ltr">{done}</b>
              </div>
            ) : !form ? (
              <button
                className="outline-action full"
                onClick={() => setForm(true)}
              >
                <MessageSquareWarning size={16} />
                الإبلاغ عن مخالفة حقوق
              </button>
            ) : (
              <form className="stacked-form" onSubmit={send}>
                <h4>تقديم بلاغ إلى الإدارة</h4>
                <label>
                  بريد التواصل
                  <input type="email" dir="ltr" required name="email" />
                </label>
                <label>
                  عنوان الملخص أو رابطه
                  <input
                    name="reference"
                    minLength={3}
                    maxLength={2000}
                    required
                  />
                </label>
                <label>
                  تفاصيل الحقوق والبلاغ
                  <textarea
                    name="message"
                    rows={3}
                    minLength={15}
                    maxLength={3000}
                    required
                  />
                </label>
                {error && <p className="form-error">{error}</p>}
                <button className="primary" disabled={busy}>
                  {busy ? <Busy small /> : "إرسال البلاغ"}
                </button>
              </form>
            )}
          </>
        )}
      </div>
    </Modal>
  );
}
