export const eras = {
  ancient: "العصور القديمة",
  medieval: "العصور الوسطى",
  modern: "العصر الحديث",
} as const;
export const topics = {
  civilizations: "حضارات",
  figures: "شخصيات",
  mysteries: "أسرار وآثار",
  journeys: "رحلات",
} as const;
export type Era = keyof typeof eras;
export type Topic = keyof typeof topics;
export type Story = {
  id: string;
  title: string;
  shortTitle: string;
  description: string;
  era: Era;
  topic: Topic;
  location: string;
  period: string;
  channel: string;
  author: string;
  poster: string;
  video: string;
  type: "film" | "youtube";
  duration: number;
  tags: string[];
  chapters: string[];
  reference: string;
  referenceName: string;
  original: boolean;
};
export type Personal = {
  liked: string[];
  saved: string[];
  following: string[];
};
export type Totals = Record<string, { likes: number; comments: number }>;
export type CommentItem = {
  id: string;
  name: string;
  body: string;
  createdAt: string;
  mine: boolean;
};
export type Submission = {
  id: string;
  title: string;
  description: string;
  era: Era;
  topic: Topic;
  reference: string;
  sourceType: string;
  sourceUrl: string;
  status: string;
  note: string;
  rights: string;
  owner: string;
  createdAt: string;
};
export const channels = [
  {
    id: "archive",
    name: "أرشيف أثر",
    about: "أسرار وآثار",
    image: "/history/glyphs.webp",
  },
  {
    id: "traveler",
    name: "رحّالة",
    about: "مدن وأسفار",
    image: "/history/voyage.webp",
  },
  {
    id: "chronicles",
    name: "دفاتر الزمن",
    about: "حضارات وشعوب",
    image: "/history/rome.webp",
  },
];
type Editorial = Omit<
  Story,
  "poster" | "video" | "type" | "original" | "author"
> & { art?: string };
function story(s: Editorial): Story {
  return {
    ...s,
    poster: `/history/${s.art || s.id}.webp`,
    video: `/history/films/${s.id}.mp4`,
    type: "film",
    original: true,
    author: channels.find((c) => c.id === s.channel)!.name,
  };
}
export const originals: Story[] = [
  story({
    id: "mask",
    title: "توت عنخ آمون: أسرار القناع الذهبي",
    shortTitle: "أسرار القناع الذهبي",
    description:
      "خلف هذا الوجه الذهبي، حكاية ملكٍ شاب ظلّت أسراره مدفونة لأكثر من ثلاثة آلاف عام.",
    era: "ancient",
    topic: "mysteries",
    location: "مصر القديمة",
    period: "الأسرة الثامنة عشرة",
    channel: "archive",
    duration: 36,
    tags: ["مصر_القديمة", "توت_عنخ_آمون", "أسرار_التاريخ"],
    chapters: [
      "حَكَم توت عنخ آمون مصر وهو صغير، لكن أشهر صورة له لم تظهر للعالم إلا بعد أكثر من ثلاثة آلاف سنة.",
      "في نونبر 1922، عثر فريق تنقيب ضمّ عمّالاً مصريين بقيادة هوارد كارتر على مدخل مقبرته في وادي الملوك.",
      "خلف المدخل أربع حجرات تضم آلاف القطع، من العربات والأثاث إلى الحلي والأواني.",
      "داخل التوابيت المتداخلة، غطّى قناع من الذهب وجه الملك. لم يكن زينةً فحسب، بل جزءاً من طقوس رحلته إلى العالم الآخر.",
    ],
    reference:
      "https://www.metmuseum.org/met-publications/tutankhamuns-tomb-the-thrill-of-discovery",
    referenceName: "متحف المتروبوليتان للفنون",
  }),
  story({
    id: "rome",
    title: "الكولوسيوم: ما تخفيه ساحة روما",
    shortTitle: "ماذا يخفي الكولوسيوم تحت ساحته؟",
    description:
      "تحت الأقواس التي نعرفها، كان هناك عالم كامل لا يراه جمهور المدرّج.",
    era: "ancient",
    topic: "civilizations",
    location: "روما القديمة",
    period: "القرن الأول الميلادي",
    channel: "chronicles",
    duration: 27,
    tags: ["روما", "الكولوسيوم", "حضارات"],
    chapters: [
      "في عام 80 للميلاد، افتتح الإمبراطور تيتوس المدرّج الفلافي الذي نعرفه اليوم باسم الكولوسيوم.",
      "كانت المقاعد تحيط بساحة بيضوية. أما خلف المشهد فامتدت ممرات وأقبية لخدمة العروض.",
      "تغيّر دور المدرّج عبر القرون. وما زالت حجارته تروي كيف كان أهل روما يجتمعون في قلب مدينتهم.",
    ],
    reference: "https://colosseo.it/en/area/the-colosseum/",
    referenceName: "الحديقة الأثرية للكولوسيوم",
  }),
  story({
    id: "andalus",
    title: "الحمراء.. قصر تكتب جدرانه الشعر",
    shortTitle: "الحمراء.. حكاية قصر لا يشيخ",
    description:
      "بين أفنية غرناطة، تلتقي المياه والخطوط والنقوش لتروي حكاية بني نصر.",
    era: "medieval",
    topic: "civilizations",
    location: "الأندلس",
    period: "القرنان 13 و14 م",
    channel: "chronicles",
    duration: 30,
    tags: ["الأندلس", "قصر_الحمراء", "غرناطة"],
    chapters: [
      "على تل يطل على غرناطة، شُيّدت قصور الحمراء التي اقترنت بدولة بني نصر في الأندلس.",
      "لا تزيّن الجدران زخارف هندسية فقط؛ ففيها كتابات وقصائد تجمع بين العمارة والأدب.",
      "ومن أفنية الماء إلى حدائق جنّة العريف، بقي هذا المكان شاهداً حياً على فن العمارة الأندلسية.",
    ],
    reference: "https://whc.unesco.org/en/list/314/",
    referenceName: "مركز التراث العالمي — اليونسكو",
  }),
  story({
    id: "voyage",
    title: "ابن بطوطة: من طنجة إلى أطراف العالم",
    shortTitle: "ابن بطوطة.. الرحلة التي غيّرت كل شيء",
    description:
      "خرج شاب من طنجة قاصداً الحج، فامتدّت رحلته عبر قارات وثقافات لم يكن يتخيّلها.",
    era: "medieval",
    topic: "figures",
    location: "المغرب والعالم",
    period: "1325 م",
    channel: "traveler",
    duration: 36,
    tags: ["ابن_بطوطة", "المغرب", "رحلات"],
    chapters: [
      "في سنة 1325، غادر ابن بطوطة طنجة وهو في الحادية والعشرين من عمره، قاصداً مكة.",
      "لم ينته الطريق بانتهاء الحج. تابع رحلاته وعبر شمال إفريقيا والمشرق ووصل إلى الهند.",
      "وعلى مدى نحو ثلاثة عقود، تعرّف إلى مدن وشعوب وعادات مختلفة، وسجّل ما أثار دهشته.",
      "بعد رجوعه إلى المغرب أملى أخباره على ابن جزي، فوُلد الكتاب الذي نعرفه اليوم باسم «الرحلة».",
    ],
    reference: "https://www.britannica.com/summary/Ibn-Battuta",
    referenceName: "الموسوعة البريطانية",
  }),
  story({
    id: "petra",
    title: "البتراء: مدينة خرجت من قلب الصخر",
    shortTitle: "البتراء.. المدينة الوردية المنحوتة",
    description:
      "كيف ازدهرت مدينة وسط الصحراء؟ الجواب ليس في واجهاتها وحدها، بل في الماء.",
    era: "ancient",
    topic: "mysteries",
    location: "بلاد الأنباط",
    period: "العصر النبطي",
    channel: "traveler",
    duration: 27,
    tags: ["البتراء", "الأنباط", "أسرار_المدن"],
    chapters: [
      "يأخذك ممر السيق الضيق إلى البتراء، مدينة الأنباط التي نُحت جزء منها في الحجر الرملي الوردي.",
      "كانت البتراء محطة للتجارة. لكن بناء مدينة في هذه البيئة الجافة احتاج إلى أكثر من القوافل.",
      "جمع الأنباط مياه الأمطار في خزانات وربطوها بقنوات وسدود. تلك الهندسة الخفيّة كانت أحد أسرار المدينة.",
    ],
    reference: "https://whc.unesco.org/en/list/326/",
    referenceName: "مركز التراث العالمي — اليونسكو",
  }),
  story({
    id: "pyramids",
    title: "الجيزة.. حين صار الحجر ذاكرة",
    shortTitle: "ثلاثة أهرام وسؤال العمر الطويل",
    description:
      "من بعيد تبدو الأهرام ثلاث قمم صامتة. ومن قريب تظهر مدينة كاملة من المعابد والمقابر.",
    era: "ancient",
    topic: "civilizations",
    location: "مصر القديمة",
    period: "الدولة القديمة",
    channel: "archive",
    duration: 30,
    tags: ["الأهرامات", "مصر_القديمة", "الجيزة"],
    chapters: [
      "على هضبة الجيزة ترتفع أهرام خوفو وخفرع ومنقرع، من أشهر آثار الدولة القديمة في مصر.",
      "لم يقف كل هرم وحيداً. فقد ارتبط بمعابد وطرق ومقابر كوّنت معاً مجمعاً جنائزياً واسعاً.",
      "لا تزال هذه المنشآت تحفظ شهادة استثنائية على تنظيم العمل والهندسة ومعتقدات المصريين القدماء.",
    ],
    reference: "https://whc.unesco.org/en/list/86/",
    referenceName: "مركز التراث العالمي — اليونسكو",
  }),
  story({
    id: "fez",
    title: "فاس: ألف عام بين الأزقة",
    shortTitle: "فاس.. مدينة تقرأ تاريخها مشياً",
    description: "أزقّة صغيرة تختصر عصوراً من العلم والصناعة والحياة المغربية.",
    era: "medieval",
    topic: "journeys",
    location: "المغرب",
    period: "العصر المريني",
    channel: "traveler",
    duration: 30,
    tags: ["فاس", "المغرب", "مدن_تاريخية"],
    chapters: [
      "نشأت فاس على ضفتي وادي فاس، وكبرت حول أحياء عاشت فيها جماعات من الأندلس والقيروان.",
      "بلغت المدينة أوجاً مهماً في القرنين الثالث عشر والرابع عشر، حين جعلها المرينيون عاصمة لهم.",
      "تنبض المدينة العتيقة اليوم بحرفها وأسواقها ومدارسها. هنا لا يسكن التاريخ المتحف وحده.",
    ],
    reference: "https://whc.unesco.org/en/list/170/",
    referenceName: "مركز التراث العالمي — اليونسكو",
  }),
  story({
    id: "rosetta",
    art: "glyphs",
    title: "حجر رشيد: حين نطقت الرموز",
    shortTitle: "الحجر الذي أعاد للماضي صوته",
    description: "نص واحد بثلاث كتابات غيّر الطريقة التي نقرأ بها مصر القديمة.",
    era: "modern",
    topic: "mysteries",
    location: "مصر",
    period: "1822 م",
    channel: "archive",
    duration: 27,
    tags: ["حجر_رشيد", "الهيروغليفية", "اكتشافات"],
    chapters: [
      "عُثر على حجر رشيد عام 1799. على سطحه مرسوم قديم كُتب بالهيروغليفية والديموطيقية واليونانية.",
      "أتاحت معرفة اليونانية للباحثين مقارنة الكلمات والأسماء. كانت الفكرة بسيطة، أما فك الرموز فلم يكن سهلاً.",
      "في عام 1822 عرض شامبليون نتائج مفصلية لفهم الكتابة الهيروغليفية، ففُتح أمام العالم باب جديد إلى الماضي.",
    ],
    reference:
      "https://www.britishmuseum.org/blog/everything-you-ever-wanted-know-about-rosetta-stone",
    referenceName: "المتحف البريطاني",
  }),
];
export function clock(seconds: number) {
  const t = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  return `${Math.floor(t / 60)
    .toString()
    .padStart(2, "0")}:${(t % 60).toString().padStart(2, "0")}`;
}
export const emptyPersonal: Personal = { liked: [], saved: [], following: [] };
export function cleanSearch(s: string) {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .trim();
}
