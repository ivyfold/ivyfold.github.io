import { englishApps, englishFrames } from "./copy.js";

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
    name: "LoadNote",
    summary: "重量と回数を残す筋トレノート",
    overviewDescription: "いつもの種目はテンプレートで呼び出し、過去の記録はカレンダーで振り返れます。",
    entranceIcon: "loadnote-display-icon.webp",
    displayBackground: "loadnote-exhibit-stage.webp",
    phone: "loadnote-home.jpg",
    frames: [
      { image: "loadnote-log.jpg", title: "今日の記録", caption: "今日のセットを一覧で確認", description: "記録したセットの重量と回数を、種目ごとに確認できます。" },
      { image: "loadnote-exercise.jpg", title: "種目を選ぶ", caption: "トレーニング種目を探す", description: "記録したいトレーニング種目を一覧から選べます。" },
      { image: "loadnote-templates.jpg", title: "テンプレート", caption: "いつものメニューを呼び出す", description: "よく使う種目の組み合わせを保存し、記録するときに呼び出せます。" },
      { image: "loadnote-calendar.jpg", title: "カレンダー", caption: "鍛えた日を振り返る", description: "記録した日をカレンダーで選んで、その日のトレーニングを振り返れます。" },
      { image: "loadnote-history.jpg", title: "過去のトレーニング", caption: "記録したセットを見返す", description: "過去のトレーニングを開いて、種目ごとの重量と回数を確認できます。" },
    ],
  },
  {
    id: "studyseed",
    name: "書斎のたね",
    entranceIcon: "studyseed-icon.png",
    frames: [],
  },
];

export const exhibitCount = gallery.length;

export function galleryFor(language, profiles) {
  return gallery.map((room) => {
    const profile = profiles[room.id];
    const english = language === "en";
    const { previewStatus } = profile;
    return {
      ...room,
      previewStatus,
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
      frames: english ? room.frames.map((frame) => ({ ...frame, ...englishFrames[frame.image] })) : room.frames,
    };
  });
}
