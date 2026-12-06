"use client";
import { useEffect, useRef, type ReactNode } from "react";
import Image from "next/image";
import {
  X,
  Hourglass,
  Compass,
  BookOpen,
  Check,
  LoaderCircle,
  SearchX,
} from "lucide-react";
export function Emblem({ size = 38 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className="ath-emblem"
    >
      <path
        d="M9 5h30l-2.4 4H11.4L9 5Zm2 37h26l2 3H9l2-3Z"
        fill="currentColor"
      />
      <path
        d="M14 11h20c-.8 8.5-6.5 10.2-10 13.5C20.5 21.2 14.8 19.5 14 11Z"
        stroke="currentColor"
        strokeWidth="2.6"
      />
      <path
        d="M15 39c0-6 4.2-10.6 9-14.5 4.8 3.9 9 8.5 9 14.5H15Z"
        stroke="currentColor"
        strokeWidth="2.6"
      />
      <path
        d="m16.6 13.6 14.8-.1c-1.8 3.2-4.3 5-7.4 7.4-3.1-2.2-5.9-4.5-7.4-7.3Zm.5 23.7 6.9-6.4 6.9 6.4H17.1Z"
        fill="currentColor"
      />
    </svg>
  );
}
export function AtharBrand() {
  return (
    <span className="ath-brand">
      <span className="ath-brand-mark">
        <Emblem size={39} />
      </span>
      <span className="ath-brand-type">
        <b>أثَر</b>
        <small>ATHAR</small>
      </span>
    </span>
  );
}
export function Verified() {
  return (
    <span className="ath-verified" title="قناة تحريرية من أثر">
      <Check size={9} strokeWidth={3.7} />
    </span>
  );
}
export function Avatar({
  channel,
  size = 34,
  name = "",
}: {
  channel: string;
  size?: number;
  name?: string;
}) {
  const icons: Record<string, ReactNode> = {
    archive: <Emblem size={Math.round(size * 0.66)} />,
    traveler: <Compass size={Math.round(size * 0.55)} />,
    chronicles: <BookOpen size={Math.round(size * 0.52)} />,
  };
  return (
    <span
      aria-hidden="true"
      className={`ath-avatar avatar-${icons[channel] ? channel : "member"}`}
      style={{ width: size, height: size }}
    >
      {icons[channel] || <b>{name.charAt(0) || "أ"}</b>}
    </span>
  );
}
export function Photo({
  src,
  alt = "",
  className = "",
  eager = false,
}: {
  src: string;
  alt?: string;
  className?: string;
  eager?: boolean;
}) {
  return (
    <Image
      className={className}
      unoptimized
      src={src}
      alt={alt}
      width={960}
      height={1100}
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : "auto"}
    />
  );
}
export function AtharModal({
  title,
  eyebrow,
  close,
  children,
  wide = false,
}: {
  title: string;
  eyebrow?: string;
  close: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current,
      prev = document.body.style.overflow;
    d?.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      d?.close();
      document.body.style.overflow = prev;
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={`ath-dialog ${wide ? "ath-dialog-wide" : ""}`}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          const b = e.currentTarget.getBoundingClientRect();
          if (
            e.clientX < b.left ||
            e.clientX > b.right ||
            e.clientY < b.top ||
            e.clientY > b.bottom
          )
            close();
        }
      }}
    >
      <div className="ath-dialog-heading">
        <div>
          {eyebrow && <small>{eyebrow}</small>}
          <h2>{title}</h2>
        </div>
        <button className="ath-icon" aria-label="إغلاق" onClick={close}>
          <X size={18} />
        </button>
      </div>
      <div className="ath-dialog-body">{children}</div>
    </dialog>
  );
}
export function Spinner() {
  return (
    <LoaderCircle size={17} className="ath-spin" aria-label="جارٍ التحميل" />
  );
}
export function AtharEmpty({
  title,
  text,
  children,
}: {
  title: string;
  text: string;
  children?: ReactNode;
}) {
  return (
    <div className="ath-empty">
      <div>
        <SearchX size={27} />
      </div>
      <h3>{title}</h3>
      <p>{text}</p>
      {children}
    </div>
  );
}
