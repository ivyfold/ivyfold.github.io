import loadNotePrivacy from "./loadnote-privacy.json";
import loadNoteTerms from "./loadnote-terms.json";
import type { AppProfile, Language, LegalDocument } from "./site-data";

// Keep the app's seven sections intact and add web links for the services it describes.
function privacyWithLinks(language: Language): LegalDocument {
  const policy = loadNotePrivacy[language];
  const ja = language === "ja";
  return {
    ...policy,
    sections: [
      ...policy.sections,
      {
        title: ja ? "各社のプライバシーポリシー" : "Privacy policies of the services we use",
        body: ja
          ? "連携サーバーはCloudflare上で稼働し、購入手続きとiCloudはAppleが提供します。Claudeに共有した記録はAnthropicが処理します。利用するサービス、地域、アカウントの種類に応じて、各社の案内や所属組織との契約をご確認ください。"
          : "Cloudflare hosts the connection server. Apple handles purchases and iCloud. Anthropic processes records you share with Claude. Check the policies for the services you use, your region and your account type, including any agreement your organization has with the provider.",
        links: [
          { label: "Anthropic (Claude)", href: "https://www.anthropic.com/legal/privacy" },
          {
            label: ja ? "Anthropicの消費者健康データに関する補足（米国の対象地域）" : "Anthropic Consumer Health Data Privacy Policy (applicable US states)",
            href: "https://www.anthropic.com/legal/consumer-health-data-privacy-policy",
          },
          { label: "Cloudflare", href: "https://www.cloudflare.com/privacypolicy/" },
          { label: "Apple", href: ja ? "https://www.apple.com/legal/privacy/jp/" : "https://www.apple.com/legal/privacy/en-ww/" },
          { label: "Google", href: "https://policies.google.com/privacy" },
          { label: "OpenAI (ChatGPT)", href: "https://openai.com/policies/privacy-policy/" },
          { label: "Meta", href: "https://www.facebook.com/privacy/policy/" },
        ],
      },
    ],
  };
}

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
  platform: { ja: "iPhone", en: "iPhone" },
  icon: "/assets/museum/loadnote-display-icon.webp",
  accent: "loadnote",
  appStoreUrl: "https://apps.apple.com/app/id6841178468",
  privacy: { ja: privacyWithLinks("ja"), en: privacyWithLinks("en") },
  terms: loadNoteTerms,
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
      ja: "記録は無料。広告は買い切りで非表示にできます。",
      en: "Log workouts for free. A one-time purchase removes ads.",
    },
    {
      ja: "Claude連携にはLoadNote 1.1.0以降、月額のLoadNote Plus、コネクターが使えるClaudeアカウントが必要です。Claude連携はAnthropicの対応地域でのみ利用できます。承認した場合のみ、同期済みの完了セットや種目をClaudeで振り返れます。日ごとのメモは共有しません。",
      en: "To review workouts in Claude, you need LoadNote 1.1.0 or later, a monthly LoadNote Plus subscription and a Claude account with connector access. The connection is available only in regions supported by Anthropic. With your approval, Claude can read synced exercises and completed sets. Daily notes stay private.",
    },
  ],
  faq: [
    {
      question: { ja: "無料で使えますか？", en: "Can I use LoadNote for free?" },
      answer: {
        ja: "筋トレの記録と振り返りは無料で、アカウント登録も不要です。広告非表示は買い切りです。月額のLoadNote Plusには広告非表示とClaude連携が含まれます。価格と提供状況は「設定 → プランと購入」で確認できます。",
        en: "Logging and reviewing workouts is free and requires no account. You can remove ads with a one-time purchase. Monthly LoadNote Plus includes ad removal and access to the Claude connection. Check Settings → Plans & Purchases for pricing and availability.",
      },
    },
    {
      question: { ja: "購入した特典が反映されないときは？", en: "What if my purchases are missing?" },
      answer: {
        ja: "購入時と同じApple Accountで「設定 → プランと購入 → 購入を復元」を選びます。Plusは「利用中」、買い切りの広告非表示は「購入済み」と表示されます。AI連携の同期が一時停止していた場合は、Plusの復元後に「設定 → AI連携」で接続を確認します。記録に変更がなければ、最終同期の日時は変わりません。",
        en: "Use the Apple Account you used to buy the item. In LoadNote, go to Settings → Plans & Purchases → Restore Purchases. Look for an active Plus subscription or a purchased one-time Remove Ads option. If sync was paused, check Settings → AI Connections after restoring Plus. The last sync time can stay the same when your records haven’t changed.",
      },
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
      question: { ja: "PlusやClaude連携が表示されないのはなぜですか？", en: "Why can’t I see Plus or connect to Claude?" },
      answer: {
        ja: "LoadNote 1.0.0と1.0.1では、Plusの新規登録とAIの新規連携はできません。1.1.0以降で「設定 → プランと購入」を開いて提供状況を確認してください。新規連携はClaudeのみです。有効なLoadNote Plusと、コネクターが使えるClaudeアカウントが必要です。Claude連携はAnthropicの対応地域でのみ利用できます。広告非表示の買い切りには連携は含まれません。",
        en: "You can’t start a Plus subscription or add a new AI connection in LoadNote 1.0.0 or 1.0.1. In 1.1.0 or later, open Settings → Plans & Purchases to check availability. Claude is the only service you can add. You need an active LoadNote Plus subscription and a Claude account with connector access. The connection is available only in regions supported by Anthropic. The one-time Remove Ads purchase does not include this feature.",
      },
    },
    {
      question: { ja: "Claudeと連携するには？", en: "How do I connect to Claude?" },
      answer: {
        ja: "LoadNoteで「設定 → AI連携 → 連携先を追加 → Claude」を開きます。「Claudeのコネクター設定を開く」から自分のClaudeアカウントでLoadNoteを選び、「接続」を押します。表示されたコードを10分以内にLoadNoteの「連携コード」に入力し、共有内容を確認して「この連携を許可」を押します。コードの画面に戻り、Claudeに戻るボタンで完了します。コードはチャットに送らないでください。",
        en: "In LoadNote, go to Settings → AI Connections → Add a Connection → Claude. Tap Open Claude Connector Settings, select LoadNote in your own Claude account and choose Connect. Within 10 minutes, enter the code in LoadNote, review the data to be shared and tap Allow This Connection. Return to the code page and use the button to go back to Claude. Keep the code out of chats.",
      },
    },
    {
      question: { ja: "Claudeの一覧にLoadNoteがないときは？", en: "What if LoadNote isn’t listed in Claude?" },
      answer: {
        ja: "LoadNoteのClaude連携画面で「一覧にLoadNoteがない場合」を開き、「コネクターURLをコピー」を押します。ブラウザ版Claudeの「プラグイン → 追加 → カスタムコネクタを追加」でURLを入力して「続ける」を押し、名前をLoadNoteに変更します。OAuthと「Claude の OAuth クライアント（CIMD）」を選び、「追加」を押します。クライアントID、シークレット、追加ヘッダーは不要です。カスタムコネクターの利用可否はアカウントや組織の設定によって異なります。",
        en: "In LoadNote’s Claude setup screen, expand If LoadNote isn’t listed and tap Copy Connector URL. In Claude on the web, choose Plugins → Add → Add custom connector, paste the URL and choose Continue. Change the name to LoadNote. Use OAuth with Claude’s OAuth client (CIMD, also called “Use Claude’s published identity”). Leave client credentials and extra headers blank and choose Add. Your account or organization settings may limit custom connectors.",
      },
    },
    {
      question: { ja: "Claudeから見える記録は？", en: "What can Claude read?" },
      answer: {
        ja: "Plusに登録しただけでは共有されません。連携を許可すると、Claudeは同期済みの種目名、部位、完了セットの日時、重量、単位、回数を読み取れます。日ごとのメモや未完了セットは共有せず、Claudeから記録を編集することもできません。最新の記録が見えない場合は、セットを完了にして「設定 → AI連携 → Claude → 今すぐ同期」をお試しください。",
        en: "Subscribing to Plus alone shares nothing. Once you approve the connection, Claude can read synced exercise names, muscle groups, and the dates, times, weights, units and reps of completed sets. It cannot read daily notes or unfinished sets, or edit your workouts. If recent sets are missing, mark them complete and try Settings → AI Connections → Claude → Sync Now.",
      },
    },
    {
      question: { ja: "Claudeへの共有を停止するには？", en: "How do I stop sharing with Claude?" },
      answer: {
        ja: "「設定 → AI連携 → Claude → 連携を解除」を選びます。サーバーが解除を受け付けると、Claudeからの閲覧が停止します。iPhoneの記録、iCloudバックアップ、過去の会話は残ります。Plusの自動更新を止める場合は別途「設定 → プランと購入 → サブスクリプションを管理」を開いてください。",
        en: "Choose Settings → AI Connections → Claude → Disconnect. Access stops when the server receives your request. Your iPhone records, iCloud backups and existing conversations remain. To turn off Plus renewal, go to Settings → Plans & Purchases → Manage Subscription separately.",
      },
    },
    {
      question: { ja: "ChatGPTやMeta Museとの連携は？", en: "Can I connect to ChatGPT or Meta Muse?" },
      answer: {
        ja: "ChatGPTとMeta Museの新規連携は準備中です。既存の連携は「設定 → AI連携」で管理できます。アプリの更新に伴う再設定は不要です。解除すると新規連携の提供開始まで接続し直せません。",
        en: "New connections to ChatGPT and Meta Muse are unavailable. Manage existing connections in Settings → AI Connections. Updating LoadNote does not require you to reconnect. If you disconnect either service, you won’t be able to reconnect it until new connections become available.",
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
        ja: "以前のiPhoneの連携を解除する前に、新しいiPhoneで同じサービスを追加できることを確認してください。以前のiPhoneを使える場合は、LoadNoteの「設定 → AI連携」で各サービスを開き、1つずつ「連携を解除」を選びます。すべての解除が完了したら、新しいiPhoneで同じApple Accountを使い、「設定 → プランと購入 → 購入を復元」から有効なLoadNote Plusを復元します。「設定 → AI連携」で使いたいサービスをそれぞれ新たに設定してください。",
        en: "Check that you can add the same service on the new iPhone before disconnecting it. If you still have your previous iPhone, open Settings → AI Connections in LoadNote. Open each service and tap Disconnect. Once all disconnections are complete, use the same Apple Account on your new iPhone and choose Settings → Plans & Purchases → Restore Purchases to restore your active LoadNote Plus subscription. Set up each service again in Settings → AI Connections.",
      },
    },
    {
      question: { ja: "以前のiPhoneを使えない場合もAI連携を解除できますか？", en: "Can I disconnect AI services if I no longer have my previous iPhone?" },
      answer: {
        ja: "対応するバージョンでは、新しいiPhoneで「設定 → AI連携 → 以前のiPhoneの連携を解除」を選び、購入時と同じApple Accountで有効なLoadNote Plusを復元します。確認画面で「すべて解除」を選ぶと、以前のiPhoneのAI連携がすべて解除され、連携サーバーの共有メモが削除されます。以前のiPhoneに記録は残りますが、履歴や未反映の変更はこの操作では移りません。新しいiPhoneでは、新規連携を受け付けているサービスのみ追加できます。",
        en: "In supported versions of LoadNote, open Settings → AI Connections → Disconnect Previous iPhone on your new iPhone. Restore your active LoadNote Plus subscription with the Apple Account you used to purchase it. Tap Disconnect All to confirm. This disconnects all AI services linked to your previous iPhone and deletes shared notes from the connection server. Your records stay on the previous iPhone. This step does not transfer your workout history or pending edits. On the new iPhone, you can add only services that currently accept new connections.",
      },
    },
    {
      question: { ja: "「以前のiPhoneの連携を解除」が表示されないときは？", en: "Why don’t I see Disconnect Previous iPhone?" },
      answer: {
        ja: "この項目は対応版で、有効なLoadNote Plusを確認でき、新しいiPhoneでまだAI連携を完了していない場合に表示されます。購入が反映されていない場合は「設定 → プランと購入 → 購入を復元」をお試しください。解決しない場合は下記の窓口にご相談ください。パスワードや認証コード、トレーニングの内容は送らないでください。",
        en: "This option appears in supported versions when LoadNote can verify an active Plus subscription and you haven’t connected any AI services on the new iPhone yet. If your purchase is missing, try Settings → Plans & Purchases → Restore Purchases. If you still need help, contact support below. Keep your password, sign-in codes, and workout details private.",
      },
    },
    {
      question: { ja: "セキュリティの問題を報告するには？", en: "How do I report a security issue?" },
      answer: {
        ja: "このページの問い合わせ先に、件名「LoadNote Security」で、問題が起きた画面やサービス、発生日時、再現手順をお知らせください。パスワード、連携コード、トークン、実際の記録やメモ、個人情報は送らないでください。",
        en: "Email the support address on this page with the subject “LoadNote Security”. Include the affected screen or service, when you noticed the issue, and steps to reproduce it. Leave out passwords, connection codes, tokens, workout records, notes and personal information.",
      },
    },
  ],
};
