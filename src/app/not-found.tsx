import Link from "next/link";
import { AtharBrand } from "@/components/athar/ui";
import "./athar.css";
export default function NotFound() {
  return (
    <main
      className="ath-app"
      style={{
        minHeight: "100svh",
        display: "grid",
        placeItems: "center",
        padding: 25,
        textAlign: "center",
      }}
    >
      <div>
        <AtharBrand />
        <p
          style={{ color: "#b69e77", marginTop: 20, letterSpacing: 5 }}
          dir="ltr"
        >
          404
        </p>
        <h1 style={{ fontSize: 28, fontWeight: 650 }}>حكاية خارج الخريطة</h1>
        <p className="ath-help" style={{ margin: "9px 0 19px" }}>
          هذه الصفحة غير موجودة. تابع رحلتك من مكتبة أثر.
        </p>
        <Link href="/" className="ath-gold">
          العودة إلى الحكايات
        </Link>
      </div>
    </main>
  );
}
