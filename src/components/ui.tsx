"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import { X, SearchX, Shield, LoaderCircle } from "lucide-react";
export function Brand() {
  return (
    <span className="wordmark" dir="ltr" aria-label="KOORA Plus">
      KOORA<span>+</span>
    </span>
  );
}
export function Crest({
  src,
  name,
  size = 22,
}: {
  src?: string;
  name: string;
  size?: number;
}) {
  const [failedSource, setFailedSource] = useState<string>();
  return src && src !== failedSource ? (
    <Image
      unoptimized
      className="crest"
      src={src}
      alt=""
      title={name}
      width={size}
      height={size}
      onError={() => setFailedSource(src)}
      style={{ width: size, height: size }}
    />
  ) : (
    <Shield className="fallback-crest" size={size} aria-label={name} />
  );
}
export function Modal({
  title,
  children,
  close,
  wide = false,
  kind = "",
}: {
  title: string;
  children: ReactNode;
  close: () => void;
  wide?: boolean;
  kind?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    d?.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
      d?.close();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={`modal ${wide ? "modal-wide" : ""} ${kind}`}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          const r = e.currentTarget.getBoundingClientRect();
          if (
            e.clientX < r.left ||
            e.clientX > r.right ||
            e.clientY < r.top ||
            e.clientY > r.bottom
          )
            close();
        }
      }}
    >
      <div className="modal-head">
        <h2>{title}</h2>
        <button className="icon-button" aria-label="إغلاق" onClick={close}>
          <X size={20} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function Empty({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <div className="empty-icon">
        <SearchX size={27} />
      </div>
      <h3>{title}</h3>
      {children && <p>{children}</p>}
    </div>
  );
}
export function Busy({ small = false }: { small?: boolean }) {
  return (
    <span className="loading" role="status">
      <LoaderCircle size={small ? 16 : 23} className="spin" />
      {!small && "جارٍ التحميل…"}
    </span>
  );
}
export async function api<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const res = await fetch(path, {
    ...options,
    credentials: "same-origin",
    cache: "no-store",
  });
  let data;
  try {
    data = await res.json();
  } catch {
    throw new Error(
      res.status === 413
        ? "حجم الملف يتجاوز حد الاستضافة."
        : "تعذّر الاتصال بالخادم.",
    );
  }
  if (!res.ok) throw new Error(data.error || "تعذّر إتمام الطلب.");
  return data;
}
export const jsonRequest = (method: string, data: unknown): RequestInit => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(data),
});
export const errorText = (e: unknown) =>
  e instanceof Error ? e.message : "حدث خطأ. أعد المحاولة.";
