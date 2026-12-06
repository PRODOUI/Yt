import { highlights } from "@/db/schema";
import {
  ApiError,
  boundedBody,
  failure,
  requireUser,
  sameOrigin,
  throttle,
} from "@/lib/security";
import { allCompetitions } from "@/lib/sports";
import { published } from "@/lib/highlights";
import { removeVideo, storeVideo } from "@/lib/storage";
import {
  commitMedia,
  verifyUpload,
  formByteLimit,
  type StoredVideo,
} from "@/lib/direct-uploads";
import { youtubeId } from "@/lib/types";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    return Response.json({ highlights: await published() });
  } catch (e) {
    return failure(e);
  }
}
const officialHosts = [
  "fifa.com",
  "plus.fifa.com",
  "uefa.com",
  "cafonline.com",
  "laliga.com",
  "premierleague.com",
  "fcbarcelona.com",
  "realmadrid.com",
  "arsenal.com",
  "liverpoolfc.com",
  "psg.fr",
  "frmf.ma",
  "arryadia.snrt.ma",
  "snrtnews.com",
  "beinsports.com",
  "chelseafc.com",
  "mancity.com",
  "bundesliga.com",
  "ligue1.com",
  "legaseriea.it",
];
export async function POST(req: Request) {
  let media: StoredVideo | null = null;
  try {
    sameOrigin(req);
    const u = await requireUser();
    await throttle(req, "submit", 8, 60, u.id);
    const contentType = req.headers.get("content-type") || "";
    if (!contentType.startsWith("multipart/form-data;"))
      throw new ApiError(415, "صيغة النموذج غير صالحة.");
    const bytes = await boundedBody(req, formByteLimit());
    let data: FormData;
    try {
      data = await new Response(bytes, {
        headers: { "Content-Type": contentType },
      }).formData();
    } catch {
      throw new ApiError(400, "تعذّرت قراءة بيانات الرفع.");
    }
    const value = (k: string) => String(data.get(k) || "").trim();
    const title = value("title"),
      description = value("description"),
      rights = value("rightsEvidence"),
      c = (await allCompetitions()).find(
        (c) => c.id === value("competitionId"),
      );
    if (
      title.length < 5 ||
      title.length > 150 ||
      description.length > 1500 ||
      !c
    )
      throw new ApiError(400, "تحقق من عنوان الملخص والبطولة.");
    if (
      value("rightsAccepted") !== "true" ||
      rights.length < 12 ||
      rights.length > 2000
    )
      throw new ApiError(400, "اشرح مصدر الترخيص وأكّد حقك في مشاركة الفيديو.");
    let sourceType = "link",
      sourceUrl: string | null = null;
    if (value("mode") === "file") {
      const f = data.get("file");
      if (!(f instanceof File))
        throw new ApiError(400, "اختر ملف الفيديو أولاً.");
      media = await storeVideo(f);
      sourceType = "file";
    } else if (value("mode") === "direct") {
      media = await verifyUpload(value("ticket"), u.id, "koora");
      sourceType = "file";
    } else {
      sourceUrl = value("url");
      let url: URL;
      try {
        url = new URL(sourceUrl);
      } catch {
        throw new ApiError(400, "أدخل رابطاً رسمياً صالحاً.");
      }
      if (
        sourceUrl.length > 2000 ||
        url.protocol !== "https:" ||
        url.username ||
        url.password ||
        url.port
      )
        throw new ApiError(400, "يجب استخدام رابط HTTPS رسمي.");
      const id = youtubeId(sourceUrl);
      if (id) {
        sourceType = "youtube";
        sourceUrl = `https://www.youtube.com/watch?v=${id}`;
      } else if (
        !officialHosts.some(
          (h) => url.hostname === h || url.hostname.endsWith("." + h),
        )
      )
        throw new ApiError(
          400,
          "استخدم رابط YouTube للناشر الرسمي أو موقعاً رسمياً للنادي أو الاتحاد.",
        );
    }
    const [r] = await commitMedia(media, u.id, "koora", (tx) =>
      tx
        .insert(highlights)
        .values({
          ownerId: u.id,
          title,
          description,
          competitionId: c.id,
          competitionName: c.name,
          region: c.region,
          sourceType,
          sourceUrl,
          rightsAccepted: true,
          rightsEvidence: rights,
          status: "pending",
          mediaKey: media?.key,
          mediaStore: media?.store,
          mimeType: media?.mime,
        })
        .returning({ id: highlights.id, status: highlights.status }),
    );
    return Response.json(r, { status: 201 });
  } catch (e) {
    if (media && !media.intentId)
      await removeVideo(media.key, media.store).catch(() => {});
    return failure(e);
  }
}
