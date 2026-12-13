const screens = [
  {
    file: "01-hurdle",
    ja: {
      title: "たまごのトス",
      caption: "たまごを跳ね上げてハードルを越える",
      description: "アクセルを踏みながらブレーキを軽く押し、たまごを上へ。落ちてくるたまごを荷台で受け止めます。",
    },
    en: {
      title: "Egg toss",
      caption: "Toss the egg over a hurdle",
      description: "Hold the gas and tap the brake to send the egg up. Get the cart underneath it before it lands.",
    },
  },
  {
    file: "02-gap",
    ja: {
      title: "谷越え",
      caption: "助走をつけて谷を飛び越える",
      description: "坂の手前で速度をつけ、空中ではペダルで車体の傾きを調整して着地します。",
    },
    en: {
      title: "Jump the gap",
      caption: "Build speed before the jump",
      description: "Gather speed on the approach, then use the pedals to level the cart in midair for landing.",
    },
  },
  {
    file: "03-gravity",
    ja: {
      title: "低重力のコース",
      caption: "宙に浮いたたまごを受け止める",
      description: "たまごがゆっくり落ちてくるコースでは、着地点を見ながらカートを進めます。",
    },
    en: {
      title: "Low gravity",
      caption: "Catch the egg as it floats down",
      description: "Watch where the egg is falling and drive your cart underneath it on a low-gravity track.",
    },
  },
  {
    file: "04-garage",
    ja: {
      title: "ガレージ",
      caption: "好きなカートで配達へ",
      description: "ガレージで15台のカートを見比べ、気に入った車体で配達に出かけられます。",
    },
    en: {
      title: "Garage",
      caption: "Choose your delivery cart",
      description: "See 15 carts in the garage and pick the one you want to take out on your next delivery.",
    },
  },
  {
    file: "05-daily",
    ja: {
      title: "今日の配達",
      caption: "毎日違うコースに挑む",
      description: "通常の60コースに加えて、日替わりのコースでたまごを届けられます。",
    },
    en: {
      title: "Daily delivery",
      caption: "Try a different route each day",
      description: "Take on a changing daily route alongside the 60 regular tracks.",
    },
  },
];

export function yolkabooFrames(language) {
  return screens.map(({ file, ...copy }) => ({
    image: `yolkaboo-${language}-${file}.webp`,
    ...copy[language],
  }));
}
