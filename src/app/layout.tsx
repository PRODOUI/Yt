import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
export const metadata: Metadata = {
  title: { default: "أثَر | حكايات عبر الزمن", template: "%s" },
  description:
    "فيديوهات تاريخية قصيرة تنقلك بين الحضارات. شاهد الحكايات، اكتشف مصادرها وتابع رواتك المفضلين.",
  icons: { icon: "/athar.svg" },
  openGraph: {
    title: "أثَر — حكايات عبر الزمن",
    description: "اكتشف أسرار الماضي في حكايات تاريخية قصيرة.",
    locale: "ar_MA",
    type: "website",
  },
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#111213",
};
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <head>
        <link
          rel="preload"
          href="/fonts/alexandria.ttf"
          as="font"
          type="font/ttf"
          crossOrigin="anonymous"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
