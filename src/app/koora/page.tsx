import type { Metadata } from "next";
import SiteEntry, { type Query } from "@/components/site-entry";
export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "KOORA+ | من قلب الملعب",
  description: "الأرشيف الرياضي: النتائج والبطولات والملخصات الرسمية.",
};
export default async function KooraArchive({
  searchParams,
}: {
  searchParams: Promise<Query>;
}) {
  return <SiteEntry view="home" query={await searchParams} />;
}
