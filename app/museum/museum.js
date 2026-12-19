import { englishApps, englishFrames } from "./copy.js";
import { yolkabooFrames } from "../yolkaboo-screens.js";

const assetRoot = "/assets/museum/";
export const asset = (name) => assetRoot + name;

export function guideLinks(room, copy) {
  if (room.previewStatus) return [];
  return [
    { kind: "support", href: room.supportPath, label: copy.supportLink },
    { kind: "privacy", href: room.privacyPath, label: copy.privacyLink },
    { kind: "terms", href: room.termsPath, label: copy.termsLink },
  ].filter(({ href }) => href);
}

export function appOverview(room) {
  return { kind: "app", room, title: room.name, image: room.phone, description: room.overviewDescription };
}

const gallery = [
  {
    id: "leafia",
    hall: "hall-leafia.webp",
    name: "Leafia",
    summary: "観葉植物のお世話を記録",
    overviewDescription: "水やりの予定や、日々の成長をひとつに。",
    store: "https://apps.apple.com/jp/app/id6780912421",
    phone: "leafia-plants.jpg",
    frames: [
      { image: "leafia-care.jpg", title: "今日のお世話", caption: "必要なお世話がわかる", description: "水やりや肥料が必要な植物を確認し、お世話をその場で記録できます。" },
      { image: "leafia-statistics.jpg", title: "お世話の統計", caption: "お世話の達成度を見る", description: "水やりの回数や達成状況から、植物との暮らしを振り返れます。" },
      { image: "leafia-detail.jpg", title: "植物の詳細", caption: "植物ごとの予定を確認", description: "植物ごとに、お世話の予定や記録を確認できます。" },
      { image: "leafia-calendar.jpg", title: "お世話カレンダー", caption: "お世話の日を見渡す", description: "日付をたどりながら、お世話の予定と記録を確認できます。" },
      { image: "leafia-records.jpg", title: "お世話の記録", caption: "お世話の回数を見返す", description: "水やりや植え替えなど、これまでのお世話を見返せます。" },
    ],
  },
  {
    id: "widgetgame",
    hall: "hall-widgetplay.webp",
    name: "WidgetGame",
    summary: "ホーム画面で遊べるミニゲーム",
    overviewDescription: "ナンプレやリバーシ、2048を、ちょっとした空き時間に。",
    phone: "widgetgame-library.jpg",
    frames: [
      { image: "widgetgame-library.jpg", title: "ゲーム一覧", caption: "気分でゲームを選ぶ", description: "気分に合うミニゲームを一覧から選べます。" },
      { image: "widgetgame-merge.jpg", title: "Merge 2048", caption: "数字を重ねて大きく", description: "同じ数字のタイルを重ねて、より大きな数字を作るパズルです。" },
      { image: "widgetgame-sudoku.jpg", title: "ナンプレ", caption: "ホーム画面でナンプレ", description: "ホーム画面に数字のパズルを置いて遊べます。" },
      { image: "widgetgame-reversi.jpg", title: "リバーシ", caption: "石を返して対戦", description: "ホーム画面のウィジェットで、石を返す対戦を楽しめます。" },
      { image: "widgetgame-minesweeper.jpg", title: "マインスイーパー", caption: "数字を頼りにマスを開く", description: "数字のヒントを手がかりに、安全なマスを開いていきます。" },
    ],
  },
  {
    id: "loadnote",
    hall: "hall-loadnote.webp",
    name: "LoadNote",
    summary: "重量と回数を残す筋トレノート",
    overviewDescription: "過去のトレーニングを今日の記録にコピーしたり、カレンダーで種目ごとの変化を振り返ったりできます。",
    entranceIcon: "loadnote-display-icon.webp",
    displayBackground: "loadnote-notebook-background.webp",
    phone: "loadnote-ja-01-log.webp",
    frames: [
      { image: "loadnote-ja-01-log.webp", title: "トレーニング記録", caption: "セットごとに重量と回数を記録", description: "種目を選び、重量と回数を入力してセットを追加。その日の記録を種目ごとに確認できます。" },
      { image: "loadnote-ja-02-calendar.webp", title: "カレンダー", caption: "鍛えた日を振り返る", description: "カレンダーで日付を選ぶと、その日の種目やセットを確認できます。" },
      { image: "loadnote-ja-03-progress.webp", title: "種目別の推移", caption: "最大重量の変化を確認", description: "カレンダーの「種目別」で種目と期間を選び、記録の変化をグラフで振り返れます。" },
      { image: "loadnote-ja-04-notes.webp", title: "トレーニングメモ", caption: "その日の気づきを残す", description: "フォームの気づきや次の目標を、その日のトレーニングにメモできます。" },
      { image: "loadnote-ja-05-picker.webp", title: "種目の選択", caption: "名前や部位から種目を探す", description: "種目名で検索したり、胸や背中など鍛えたい部位で絞り込んだりして、記録する種目を選べます。" },
    ],
  },
  {
    id: "studyseed",
    hall: "hall-studyseed.webp",
    name: "書斎のたね",
    entranceIcon: "studyseed-icon.png",
    frames: [],
  },
  {
    id: "yolkaboo",
    hall: "hall-yolkaboo.webp",
    name: "Yolkaboo",
    summary: "たまごを運ぶ横スクロールレース",
    displayTagline: "たまごを運ぶレース",
    overviewDescription: "アクセルとブレーキでたまごを跳ね上げ、荷台で受け止めながら6エリア・60コースを走ります。",
    entranceIcon: "yolkaboo-display-icon.webp",
    frames: yolkabooFrames("ja"),
  },
];

export function galleryFor(language, profiles) {
  return gallery.map((room) => {
    const profile = profiles[room.id];
    const english = language === "en";
    const { previewStatus, status } = profile;
    const frames = room.id === "yolkaboo" ? yolkabooFrames(language)
      : english ? room.frames.map((frame) => ({ ...frame, ...englishFrames[frame.image] })) : room.frames;
    const phone = room.phone && room.phone !== room.frames[0]?.image ? room.phone : frames[0]?.image;
    return {
      ...room,
      entranceIcon: room.entranceIcon ?? room.id + "-icon.png",
      phone,
      previewStatus,
      status,
      name: profile.name,
      slug: profile.slug,
      detailsPath: "/" + language + "/apps/" + profile.slug,
      store: profile.store,
      supportPath: profile.supportPath,
      privacyPath: profile.privacyPath,
      termsPath: profile.termsPath,
      summary: previewStatus ?? (english ? englishApps[room.id].summary : room.summary),
      overviewDescription: previewStatus ?? (english ? englishApps[room.id].overviewDescription : room.overviewDescription),
      displayTagline: previewStatus ?? (english ? englishApps[room.id].displayTagline : room.displayTagline ?? room.summary),
      frames,
    };
  });
}
