import { asset } from "../museum/museum.js";

// Detail URLs also work as static entry points. The hash keeps the active view
// shareable while reusing the same WebGL canvas and phone in the room.
export function roomPath(lang, slug, view) {
  if (!view) return "/" + lang + "/#exhibition-" + slug;
  return "/" + lang + "/apps/" + slug + "/" + (view === "overview" ? "" : "#" + view);
}

export function readRoomLocation(rooms, { pathname, hash }) {
  const match = pathname.match(/\/apps\/([^/]+)\/?$/);
  const slug = match ? match[1] : hash.replace(/^#exhibition-/, "");
  const selected = rooms.findIndex(room => room.slug === slug);
  if (selected < 0 || !match) return { selected: Math.max(0, selected), view: null };
  const section = hash.slice(1);
  const view = !rooms[selected].previewStatus && ["features","screens"].includes(section)
    ? section : "overview";
  return { selected, view };
}

// Reuse captions from the exhibit. Match to the localized product screens by
// filename, since their ordering and the number of frames can differ.
const plantFiles = {
  "leafia-care.jpg":"today-care.jpg",
  "leafia-statistics.jpg":"statistics.jpg",
  "leafia-detail.jpg":"detail.jpg",
  "leafia-calendar.jpg":"calendar.jpg",
  "leafia-records.jpg":"records.jpg",
};

export function detailScreens(room, product, lang) {
  if (!product) return [];
  const localized = file => product.screenshots.find(shot => shot.src.endsWith("/" + file));
  const screens = room.frames.map(frame => {
    const shot = localized(plantFiles[frame.image] ?? frame.image);
    return { ...frame, src:shot?.src ?? asset(frame.image), alt:shot?.alt ?? frame.title };
  });
  const library = room.slug === "leafia" && localized("plants.jpg");
  if (library) screens.push({...library, caption: library.alt, description: room.overviewDescription});
  const widget = room.slug === "widgetplay" && localized("widget-guide.jpg");
  if (widget) screens.push({...widget, caption:widget.alt, description: lang === "ja"
    ? "ホーム画面へのゲームの追加方法を、アプリ内のガイドで確認できます。"
    : "Follow the in-app guide to add a game to your Home Screen."});
  return screens;
}
