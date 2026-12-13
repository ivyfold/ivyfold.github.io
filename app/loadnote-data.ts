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
    ja: "LoadNoteは、筋トレの重量と回数をセットごとに記録するiPhoneアプリです。過去のトレーニングを今日の記録にコピーしたり、カレンダーで種目ごとの変化を振り返ったりできます。",
    en: "LoadNote is an iPhone app for logging the weight and reps of each set. Copy a past workout to today or review your progress for each exercise in the calendar.",
  },
  platform: { ja: "iPhone・公開準備中", en: "iPhone · Release pending" },
  icon: "/assets/museum/loadnote-display-icon.webp",
  accent: "loadnote",
  appStoreUrl: null,
  privacy: loadNotePrivacy,
  terms: loadNoteTerms,
  status: { ja: "App Storeの公開審査に提出済み", en: "Submitted for App Store review" },
  screenshotNotice: {
    ja: "画面のトレーニング記録はサンプルです。",
    en: "Workout entries shown are examples.",
  },
  screenshots: [
    {
      src: "/assets/museum/loadnote-ja-01-log.webp",
      srcEn: "/assets/museum/loadnote-en-01-log.webp",
      alt: { ja: "ベンチプレスの重量と回数、セットごとの記録とメモ", en: "Bench press weights, reps, and a daily note in the workout log" },
    },
    {
      src: "/assets/museum/loadnote-ja-02-calendar.webp",
      srcEn: "/assets/museum/loadnote-en-02-calendar.webp",
      alt: { ja: "トレーニングした日と選んだ日の種目を表示するカレンダー", en: "Calendar showing workout days and exercises on the selected date" },
    },
    {
      src: "/assets/museum/loadnote-ja-03-progress.webp",
      srcEn: "/assets/museum/loadnote-en-03-progress.webp",
      alt: { ja: "ベンチプレスの最大重量の推移を示すグラフ", en: "Chart showing changes in the heaviest bench press set over time" },
    },
    {
      src: "/assets/museum/loadnote-ja-04-notes.webp",
      srcEn: "/assets/museum/loadnote-en-04-notes.webp",
      alt: { ja: "その日のトレーニング記録に残したメモ", en: "A note saved with the day's workout" },
    },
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
      title: { ja: "過去の記録を今日にコピー", en: "Copy a past workout to today" },
      body: { ja: "「記録」で過去のトレーニングを開き、完了したセットを今日の記録に追加できます。1種目だけでも、その日の全種目をまとめてでもコピーできます。", en: "Open a past workout in Log and copy completed sets to today's log. Choose one exercise or copy all exercises from that day." },
    },
  ],
  facts: [
    { ja: "iPhone向け・iOS 17以降", en: "For iPhone · iOS 17 or later" },
    { ja: "種目ごとにセット・重量・回数を記録", en: "Track sets, weight and reps for each exercise" },
    { ja: "カレンダーでトレーニング履歴を表示", en: "Review your workout history in the calendar" },
    { ja: "過去の完了セットを今日の記録にコピー", en: "Copy completed sets from a past workout to today" },
    {
      ja: "LoadNote Plusで対応するAIサービスに記録を共有できます。ChatGPT用のLoadNoteプラグインは一般公開の準備中です。すでに追加済みの方は引き続き利用できます。",
      en: "LoadNote Plus lets you share workouts with supported AI services. The LoadNote plugin for ChatGPT is not yet publicly listed. If you already added it, you can keep using it.",
    },
  ],
  faq: [
    {
      question: { ja: "今すぐダウンロードできますか？", en: "Can I download LoadNote now?" },
      answer: { ja: "App Storeの公開審査に提出済みです。配信開始までお待ちください。", en: "LoadNote has been submitted for App Store review. Downloads will be available once it is released." },
    },
    {
      question: { ja: "種目を追加できますか？", en: "Can I add my own exercises?" },
      answer: { ja: "「設定 → トレーニングメニュー」から、自分で名前を付けた種目を追加できます。", en: "Yes. Open Settings → Exercise Library to add and name your own exercise." },
    },
    {
      question: { ja: "過去の記録を修正できますか？", en: "Can I edit a past workout?" },
      answer: { ja: "カレンダーで日付を選び、「編集」をタップすると、記録したセットの重量や回数を修正できます。", en: "Yes. Select a date in Calendar and tap Edit to change the weight or reps of a saved set." },
    },
    {
      question: { ja: "ChatGPTにLoadNoteが見つからないのはなぜですか？", en: "Why can’t I find LoadNote in ChatGPT?" },
      answer: {
        ja: "ChatGPT用のLoadNoteプラグインは一般公開の準備中です。「設定 → プランと購入」でも提供状況を確認できます。LoadNote Plusに登録しても、プラグインが自動で追加されることはありません。一般公開までは、すでに追加済みのChatGPTアカウントでご利用ください。",
        en: "The LoadNote plugin for ChatGPT is not yet publicly listed. Check availability in Settings → Plans & Purchases. A LoadNote Plus subscription does not automatically add the plugin. Until the public release, use a ChatGPT account that already has the plugin.",
      },
    },
    {
      question: { ja: "追加済みのプラグインからChatGPTに直接接続するには？", en: "How do I connect directly through the LoadNote plugin I already added?" },
      answer: {
        ja: "有効なLoadNote Plusが必要です。iPhoneのLoadNoteで「設定 → AI連携 → 連携先を追加 → ChatGPT」を開きます。「ChatGPTのプラグイン一覧を開く」をタップし、自分のアカウントで追加済みのLoadNoteを選んで「接続」を押します。表示されたコードをLoadNoteの「連携コード」に入力し、「この連携を許可」をタップします。コードを表示した画面に戻り、「承認したのでChatGPTに戻る」を押します。直接接続ではOpenAIのSitesを経由しません。",
        en: "You need an active LoadNote Plus subscription. On your iPhone, open LoadNote and go to Settings → AI Connections → Add a Connection → ChatGPT. Tap Open the ChatGPT plugin directory. In your own account, select the LoadNote plugin you already added and choose Connect. Enter the code in the Connection Code field in LoadNote and tap Allow This Connection. Go back to the page that displayed the code and select the button to return to ChatGPT. This direct connection does not use OpenAI Sites.",
      },
    },
    {
      question: { ja: "すでにChatGPTと連携している場合、設定し直す必要はありますか？", en: "Do I need to reconnect if I already use LoadNote with ChatGPT?" },
      answer: {
        ja: "いいえ。従来のSites版を含め、現在の連携をそのまま使えます。アプリの更新だけで連携を解除する必要はありません。別の接続に切り替える場合だけ、切り替え先が利用できることを確認してから「設定 → AI連携 → ChatGPT」で連携を解除してください。",
        en: "No. You can keep your current connection, including one made through the earlier Sites version. Updating LoadNote does not require you to disconnect. If you want to switch connections, check that the new option is available before disconnecting in Settings → AI Connections → ChatGPT.",
      },
    },
    {
      question: { ja: "機種変更で記録や自作種目を引き継ぐには？", en: "How do I move my workouts and custom exercises to a new iPhone?" },
      answer: {
        ja: "以前のiPhoneのLoadNoteで「設定 → iCloudバックアップ → 今すぐバックアップ」を選び、保存の完了を確認します。新しいiPhoneで同じApple Accountを使ってiCloudにサインインし、「設定 → iCloudバックアップ → バックアップから復元」を選びます。完了したセットと自作種目が対象です。日ごとのメモと未完了のセットは含まれません。同じ記録に違いがある場合は新しいiPhoneの内容が残ります。",
        en: "On your previous iPhone, open LoadNote and choose Settings → iCloud Backup → Back Up Now. Wait for the backup to finish. On your new iPhone, sign in to iCloud with the same Apple Account, then choose Settings → iCloud Backup → Restore from Backup. The backup includes completed sets and custom exercises. It excludes daily notes and unfinished sets. If a record differs between devices, LoadNote keeps the version on your new iPhone.",
      },
    },
    {
      question: { ja: "機種変更の前にAI連携はどうすればいいですか？", en: "What should I do with my AI connections before switching iPhones?" },
      answer: {
        ja: "以前のiPhoneを使える場合は、LoadNoteの「設定 → AI連携」で各サービスを開き、1つずつ「連携を解除」を選びます。すべての解除が完了したら、新しいiPhoneで同じApple Accountを使い、「設定 → プランと購入 → 購入を復元」から有効なLoadNote Plusを復元します。「設定 → AI連携」で使いたいサービスをそれぞれ新たに設定してください。",
        en: "If you still have your previous iPhone, open Settings → AI Connections in LoadNote. Open each service and tap Disconnect. Once all disconnections are complete, use the same Apple Account on your new iPhone and choose Settings → Plans & Purchases → Restore Purchases to restore your active LoadNote Plus subscription. Set up each service again in Settings → AI Connections.",
      },
    },
    {
      question: { ja: "以前のiPhoneを使えない場合もAI連携を解除できますか？", en: "Can I disconnect AI services if I no longer have my previous iPhone?" },
      answer: {
        ja: "対応するバージョンでは、新しいiPhoneで「設定 → AI連携 → 以前のiPhoneの連携を解除」を選び、購入時と同じApple Accountで有効なLoadNote Plusを復元します。確認画面で「すべて解除」を選ぶと、以前のiPhoneのAI連携がすべて解除され、連携サーバーの共有メモが削除されます。以前のiPhoneに記録は残りますが、履歴や未反映の変更はこの操作では移りません。解除の完了後、サービスごとに新しいコードで連携してください。",
        en: "In supported versions of LoadNote, open Settings → AI Connections → Disconnect Previous iPhone on your new iPhone. Restore your active LoadNote Plus subscription with the Apple Account you used to purchase it. Tap Disconnect All to confirm. This disconnects all AI services linked to your previous iPhone and deletes shared notes from the connection server. Your records stay on the previous iPhone. This step does not transfer your workout history or pending edits. Once the process finishes, use a new code for each service you want to connect.",
      },
    },
    {
      question: { ja: "「以前のiPhoneの連携を解除」が表示されないときは？", en: "Why don’t I see Disconnect Previous iPhone?" },
      answer: {
        ja: "この項目は対応版で、有効なLoadNote Plusを確認でき、新しいiPhoneでまだAI連携を完了していない場合に表示されます。購入が反映されていない場合は「設定 → プランと購入 → 購入を復元」をお試しください。解決しない場合は下記の窓口にご相談ください。パスワードや認証コード、トレーニングの内容は送らないでください。",
        en: "This option appears in supported versions when LoadNote can verify an active Plus subscription and you haven’t connected any AI services on the new iPhone yet. If your purchase is missing, try Settings → Plans & Purchases → Restore Purchases. If you still need help, contact support below. Keep your password, sign-in codes, and workout details private.",
      },
    },
  ],
};
