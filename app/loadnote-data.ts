import loadNotePrivacy from "./loadnote-privacy.json";
import loadNoteTerms from "./loadnote-terms.json";
import type { AppProfile } from "./site-data";

export const loadNote: AppProfile = {
  slug: "loadnote",
  name: "LoadNote",
  eyebrow: { ja: "WORKOUT LOG", en: "WORKOUT LOG" },
  tagline: {
    ja: "毎日の筋トレを、手早く記録。",
    en: "A simple log for everyday strength training.",
  },
  summary: {
    ja: "LoadNoteは、筋トレの重量・回数をセットごとに記録するiPhoneアプリです。よく使うメニューはテンプレートとして呼び出せて、過去のトレーニングはカレンダーから振り返れます。",
    en: "LoadNote is an iPhone app for recording the weight and reps of each strength-training set. Reuse workout templates for your usual routines and revisit past sessions from the calendar.",
  },
  platform: { ja: "iPhone・開発中", en: "iPhone · In development" },
  icon: "/assets/museum/loadnote-display-icon.webp",
  accent: "loadnote",
  appStoreUrl: null,
  privacy: loadNotePrivacy,
  terms: loadNoteTerms,
  status: { ja: "開発中・公開時期未定", en: "In development · Release date to be announced" },
  screenshotNotice: {
    ja: "開発中の画面です。掲載しているトレーニングはサンプルです。仕様は変更になる場合があります。",
    en: "Screens from a development build with sample workouts. Features and appearance may change.",
  },
  screenshots: [
    { src: "/assets/museum/loadnote-home.jpg", alt: { ja: "種目を選んで筋トレを記録する画面", en: "The workout screen for choosing an exercise and logging a session" } },
    { src: "/assets/museum/loadnote-log.jpg", alt: { ja: "今日の種目とセットを確認する筋トレ記録画面", en: "Today's workout log with exercises and sets" } },
    { src: "/assets/museum/loadnote-calendar.jpg", alt: { ja: "トレーニングした日がわかるカレンダー", en: "The workout calendar with training days marked" } },
    { src: "/assets/museum/loadnote-templates.jpg", alt: { ja: "よく使うトレーニングメニューのテンプレート", en: "Templates for recurring workout routines" } },
    { src: "/assets/museum/loadnote-history.jpg", alt: { ja: "過去のトレーニングのセットを振り返る画面", en: "A previous training session with its recorded sets" } },
  ],
  features: [
    {
      mark: "01",
      title: { ja: "重量と回数を、セットごとに", en: "Log the weight and reps of each set" },
      body: { ja: "種目を選び、重量と回数をセットごとに記録。今日の種目とセットをひと目で確認できます。", en: "Choose an exercise and record the weight and reps for each set. See today's exercises and sets together as you train." },
    },
    {
      mark: "02",
      title: { ja: "カレンダーで振り返る", en: "Review sessions in the calendar" },
      body: { ja: "トレーニングを記録した日がカレンダーに表示されます。日付を選ぶと、その日の種目やセットを確認できます。", en: "See which days you trained at a glance. Select a date to review its exercises and sets." },
    },
    {
      mark: "03",
      title: { ja: "いつものメニューを呼び出す", en: "Reuse your usual workout routine" },
      body: { ja: "よく使う種目やセットの組み合わせをテンプレートに保存して、次のトレーニングでも使えます。", en: "Save your usual combination of exercises and sets as a template and load it for your next workout." },
    },
  ],
  facts: [
    { ja: "iPhone向け・iOS 17以降", en: "For iPhone · iOS 17 or later" },
    { ja: "種目ごとにセット・重量・回数を記録", en: "Track sets, weight and reps for each exercise" },
    { ja: "カレンダーでトレーニング履歴を表示", en: "Review your workout history in the calendar" },
    { ja: "トレーニングテンプレート", en: "Reusable workout templates" },
  ],
  faq: [
    {
      question: { ja: "今すぐダウンロードできますか？", en: "Can I download LoadNote now?" },
      answer: { ja: "現在開発中です。App Storeでの公開時期は未定です。", en: "LoadNote is in development. An App Store release date has not been announced." },
    },
    {
      question: { ja: "種目を追加できますか？", en: "Can I add my own exercises?" },
      answer: { ja: "設定の「トレーニングメニュー」から、自分で名前を付けた種目を追加できます。", en: "Yes. You can add an exercise with your own name from the exercise list in Settings." },
    },
    {
      question: { ja: "過去の記録を修正できますか？", en: "Can I edit a past workout?" },
      answer: { ja: "カレンダーで日付を選び、「詳細・編集」から、記録したセットの重量や回数を修正できます。", en: "Yes. Select the date in the calendar and open the workout details to edit a recorded set's weight or reps." },
    },
  ],
};
