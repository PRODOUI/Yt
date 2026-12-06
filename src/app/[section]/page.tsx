import { notFound } from "next/navigation";
import type { Metadata } from "next";
import SiteEntry, { type Query } from "@/components/site-entry";
export const dynamic = "force-dynamic";
type Props = {
  params: Promise<{ section: string }>;
  searchParams: Promise<Query>;
};
const titles: Record<string, string> = {
  matches: "المباريات والنتائج",
  highlights: "مكتبة الملخصات",
  competitions: "دليل البطولات",
};
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: titles[(await params).section] || "الصفحة غير موجودة" };
}
export default async function Section({ params, searchParams }: Props) {
  const { section } = await params;
  if (
    section !== "matches" &&
    section !== "highlights" &&
    section !== "competitions"
  )
    notFound();
  return <SiteEntry view={section} query={await searchParams} />;
}
