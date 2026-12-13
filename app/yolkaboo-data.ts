import type { AppProfile } from "./site-data";
import { yolkabooFrames } from "./yolkaboo-screens";

const japaneseFrames = yolkabooFrames("ja");
const englishFrames = yolkabooFrames("en");

export const yolkaboo: AppProfile = {
  slug: "yolkaboo",
  name: "Yolkaboo",
  eyebrow: { ja: "たまご運送GP", en: "EGG DELIVERY RACING" },
  tagline: {
    ja: "たまごを跳ね上げて、無事に届けよう。",
    en: "Toss the egg and catch it before it cracks.",
  },
  summary: {
    ja: "Yolkaboo たまご運送GPは、たまごを載せたカートで走る横スクロールレースです。アクセルとブレーキでたまごを跳ね上げ、荷台で受け止めながら、6つのエリア・60コースを走ります。",
    en: "Yolkaboo is a side-scrolling race with one bouncy passenger. Use the gas and brake to toss the egg and catch it in your cart across 60 tracks in six regions.",
  },
  platform: { ja: "iPhone・公開準備中", en: "iPhone · Coming soon" },
  status: { ja: "App Store公開準備中", en: "Coming soon to the App Store" },
  icon: "/assets/museum/yolkaboo-display-icon.webp",
  accent: "yolkaboo",
  appStoreUrl: null,
  documentLinks: {
    support: { ja: "/yolkaboo/support.html?lang=ja", en: "/yolkaboo/support.html?lang=en" },
    privacy: { ja: "/yolkaboo/privacy.html?lang=ja", en: "/yolkaboo/privacy.html?lang=en" },
  },
  featureHeading: { ja: "走って、跳ねて、受け止める。", en: "Drive, toss, and catch." },
  screenshots: japaneseFrames.map((frame, index) => ({
    src: "/assets/museum/" + frame.image,
    srcEn: "/assets/museum/" + englishFrames[index].image,
    alt: { ja: frame.caption, en: englishFrames[index].caption },
  })),
  features: [
    {
      mark: "01",
      title: { ja: "アクセルとブレーキでたまごを操る", en: "Two pedals, one bouncy egg" },
      body: { ja: "タイミングよくブレーキを押してたまごをトスし、落ちてくる場所へカートを進めます。", en: "Tap the brake at the right moment to toss the egg, then get the cart under it before it lands." },
    },
    {
      mark: "02",
      title: { ja: "6エリア・60コースを走る", en: "Race 60 tracks across six regions" },
      body: { ja: "港町やお菓子の空など、それぞれ違う仕掛けのあるコースで、スタンプを集めてゴールを目指します。", en: "Collect stamps and reach the finish on tracks with different obstacles, from Soda Bay to Candy Skies." },
    },
    {
      mark: "03",
      title: { ja: "自己ベストと日替わり配達に挑む", en: "Race your best run or try the Daily delivery" },
      body: { ja: "自己ベストを再現したゴーストと走ったり、日替わりのコースに挑んだりできます。", en: "Chase a ghost of your best run or tackle a different route each day." },
    },
  ],
  facts: [
    { ja: "iPhone向け・iOS 17以降", en: "For iPhone · iOS 17 or later" },
    { ja: "6エリア・60コース", en: "60 tracks across six regions" },
    { ja: "15台のカートと3つの走行タイプ", en: "15 carts and three handling setups" },
  ],
  faq: [
    {
      question: { ja: "たまごはどうやって跳ね上げますか？", en: "How do I toss the egg?" },
      answer: { ja: "アクセルを押したままブレーキを軽く押すと、たまごが跳ね上がります。荷台を落下地点へ進めて受け止めてください。", en: "Hold the gas and tap the brake to toss the egg. Drive the cart underneath it to catch it." },
    },
    {
      question: { ja: "運転の練習はできますか？", en: "Can I practice driving first?" },
      answer: { ja: "運転レッスンで基本の操作を練習できます。レッスンではライフを消費しません。", en: "Practice the controls in the driving lesson. The lesson does not use Energy." },
    },
  ],
};
