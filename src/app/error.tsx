"use client";
import { useEffect } from "react";
export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Application unavailable", error.digest || "request failed");
  }, [error]);
  return (
    <main
      dir="rtl"
      style={{
        minHeight: "100svh",
        display: "grid",
        placeItems: "center",
        background: "#111213",
        color: "#ede9df",
        textAlign: "center",
        padding: 24,
        fontFamily: "Alexandria, sans-serif",
      }}
    >
      <section>
        <span style={{ color: "#d7b577" }}>أثَر</span>
        <h1 style={{ fontSize: 25, margin: "14px 0 7px" }}>
          تعذّر تحميل الصفحة الآن
        </h1>
        <p style={{ color: "#aaa99e", fontSize: 13 }}>
          تحقّق من الاتصال، ثم أعد المحاولة بعد قليل.
        </p>
        <button
          onClick={reset}
          style={{
            background: "#ddbd85",
            color: "#29251c",
            borderRadius: 6,
            padding: "8px 18px",
            marginTop: 20,
          }}
        >
          إعادة المحاولة
        </button>
      </section>
    </main>
  );
}
