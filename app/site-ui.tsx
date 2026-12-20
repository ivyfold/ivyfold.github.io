import Link from "next/link";
import { apps, siteConfig, type AppProfile, type Language, type LegalDocument } from "./site-data";
import SignalRoom from "./signal/SignalRoom";

const copy = {
  ja: {
    apps: "アプリ",
    support: "サポート",
    menu: "メニュー",
    nextTitle: "次のアプリも、ここに。",
    nextBody:
      "新しいアイデアを形にするたび、この場所に追加していきます。異なるアプリを、ひとつの丁寧な体験でつなぎます。",
    appOverview: "OVERVIEW",
    supportLink: "サポートを見る",
    privacy: "プライバシー",
    terms: "利用規約",
    supportEyebrow: "SUPPORT",
    supportTitle: "よくある質問とサポート",
    supportIntro:
      "まずは下の項目をご確認ください。サポートメールの公開後は、このページから直接お問い合わせいただけます。",
    supportIntroAvailable:
      "まずは下の項目をご確認ください。解決しない場合は、ページ下部のメールからお問い合わせいただけます。",
    contactUnavailable: "お問い合わせ窓口は現在準備中です。",
    contactTitle: "お問い合わせ",
    legalUpdated: "最終更新日：2026年7月29日",
    allApps: "すべてのアプリ",
  },
  en: {
    apps: "Apps",
    support: "Support",
    menu: "Menu",
    nextTitle: "The next app will live here, too.",
    nextBody:
      "As new ideas become real, they will join this collection—different products connected by one thoughtful experience.",
    appOverview: "OVERVIEW",
    supportLink: "View support",
    privacy: "Privacy",
    terms: "Terms",
    supportEyebrow: "SUPPORT",
    supportTitle: "Questions and support",
    supportIntro:
      "Start with the answers below. Once the public support email is ready, you will be able to contact us directly from this page.",
    supportIntroAvailable:
      "Start with the answers below. If you still need help, contact us using the email at the bottom of this page.",
    contactUnavailable: "The contact channel is currently being prepared.",
    contactTitle: "Contact",
    legalUpdated: "Last updated: July 29, 2026",
    allApps: "All apps",
  },
} as const;

function otherLanguage(language: Language): Language {
  return language === "ja" ? "en" : "ja";
}

function documentHref(app: AppProfile, language: Language, kind: "support" | "privacy" | "terms") {
  return app.documentLinks?.[kind]?.[language] ?? `/${language}/${kind}/${app.slug}`;
}

function screenshotSrc(shot: AppProfile["screenshots"][number], language: Language) {
  return language === "en" ? (shot.srcEn ?? shot.src) : shot.src;
}

function switchLanguagePath(language: Language, segments: string[] = []) {
  return `/${otherLanguage(language)}${segments.length ? `/${segments.join("/")}` : ""}`;
}

type BackdropVariant = "hero" | "product" | "quiet";

const backdropSources: Record<BackdropVariant, string> = {
  hero: "/assets/brand/hero-paper-light-v2.webp",
  product: "/assets/brand/product-paper-light-v2.webp",
  quiet: "/assets/brand/quiet-paper-light-v2.webp",
};

export function DecorativeBackdrop({
  variant,
  priority = false,
}: {
  variant: BackdropVariant;
  priority?: boolean;
}) {
  return (
    <div className={`decorative-backdrop backdrop-${variant}`} aria-hidden="true">
      <img
        src={backdropSources[variant]}
        alt=""
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        decoding="async"
      />
    </div>
  );
}

export function SiteHeader({
  language,
  segments = [],
}: {
  language: Language;
  segments?: string[];
}) {
  const t = copy[language];

  return (
    <header className="site-header">
      <Link className="brand" href={`/${language}`} aria-label={`${siteConfig.siteName} home`}>
        <span className="brand-mark" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </span>
        <span>{siteConfig.siteName}</span>
      </Link>
      <nav className="main-nav" aria-label={t.menu}>
        <Link href={`/${language}#exhibition`}>{t.apps}</Link>
      </nav>
      <Link
        className="language-switch"
        href={switchLanguagePath(language, segments)}
        hrefLang={otherLanguage(language)}
        aria-label={language === "ja" ? "Switch to English" : "日本語に切り替え"}
      >
        {language === "ja" ? "EN" : "JA"}
      </Link>
    </header>
  );
}

export function SiteFooter({ language }: { language: Language }) {
  const t = copy[language];
  return (
    <footer className="site-footer" id="support">
      <div className="footer-lead">
        <div className="brand footer-brand">
          <span className="brand-mark" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </span>
          <span>{siteConfig.siteName}</span>
        </div>
        <p>
          {language === "ja"
            ? "暮らしと遊びに、小さな心地よさを。"
            : "Small moments of ease, for life and play."}
        </p>
      </div>
      <div className="footer-links">
        {(Object.values(apps) as AppProfile[]).map((app) => (
          <div key={app.slug}>
            <strong>{app.name}</strong>
            <Link href={`/${language}/apps/${app.slug}`}>{t.apps}</Link>
            <Link href={documentHref(app, language, "support")}>{t.support}</Link>
            {(app.privacy || app.documentLinks?.privacy) && <Link href={documentHref(app, language, "privacy")}>{t.privacy}</Link>}
            {(app.terms || app.documentLinks?.terms) && <Link href={documentHref(app, language, "terms")}>{t.terms}</Link>}
          </div>
        ))}
      </div>
      <div className="footer-bottom">
        <span>© 2026 {siteConfig.siteName}</span>
        <span>Designed with care in Japan.</span>
      </div>
    </footer>
  );
}

function museumProfile(app: AppProfile, language: Language) {
  return {
    name: app.name,
    slug: app.slug,
    store: app.appStoreUrl,
    product: app.hideDetails ? null : {
      tagline: app.tagline[language],
      summary: app.summary[language],
      features: app.features.map(({ title, body }) => ({
        title: title[language],
        body: body[language],
      })),
      facts: app.facts.map((fact) => fact[language]),
      screenshots: app.screenshots.map((shot) => ({
        src: screenshotSrc(shot, language),
        alt: shot.alt[language],
      })),
      notice: app.screenshotNotice?.[language] ?? null,
      guide: app.slug === "loadnote" ? {
        href: `https://loadnote-plugin.ivy-develop.workers.dev/claude#${language}`,
        label: language === "ja" ? "Claude連携ガイド" : "Claude connection guide",
      } : null,
    },
    pendingSummary: app.hideDetails ? app.summary[language] : null,
    previewStatus: app.hideDetails ? app.tagline[language] : null,
    status: app.status?.[language] ?? null,
    supportPath: documentHref(app, language, "support"),
    privacyPath: app.privacy || app.documentLinks?.privacy ? documentHref(app, language, "privacy") : null,
    termsPath: app.terms || app.documentLinks?.terms ? documentHref(app, language, "terms") : null,
  };
}

function museumDocuments(app: AppProfile, language: Language) {
  function legal(kind: "privacy" | "terms") {
    const document = app[kind]?.[language];
    return document ? (
      <>
        <LegalIntro appSlug={app.slug} language={language} document={document} />
        <LegalContent document={document} />
      </>
    ) : app.documentLinks?.[kind] ? (
      <iframe className="museum-guide-document" src={documentHref(app, language, kind)}
        title={`${app.name} ${copy[language][kind]}`} />
    ) : null;
  }

  return {
    support: app.hideDetails ? <p>{app.tagline[language]}</p> : (
      <>
        <SupportIntro language={language} />
        <SupportContent language={language} app={app} inDialog />
        {app.documentLinks?.support && (
          <details>
            <summary>{copy[language].supportLink}</summary>
            <iframe className="museum-guide-document" src={documentHref(app, language, "support")}
              loading="lazy" title={`${app.name} ${copy[language].support}`} />
          </details>
        )}
      </>
    ),
    privacy: legal("privacy"),
    terms: legal("terms"),
  };
}

export function HomePage({ language, detailSlug = "" }: {
  language: Language;
  detailSlug?: AppProfile["slug"] | "";
}) {
  return (
    <main>
      <SignalRoom
        key={`${language}:${detailSlug}`}
        language={language}
        initialDetail={detailSlug}
        profiles={{
          leafia: museumProfile(apps.leafia, language),
          widgetgame: museumProfile(apps.widgetplay, language),
          studyseed: museumProfile(apps.studyseed, language),
          loadnote: museumProfile(apps.loadnote, language),
          yolkaboo: museumProfile(apps.yolkaboo, language),
        }}
        documents={{
          leafia: museumDocuments(apps.leafia, language),
          widgetgame: museumDocuments(apps.widgetplay, language),
          studyseed: museumDocuments(apps.studyseed, language),
          loadnote: museumDocuments(apps.loadnote, language),
          yolkaboo: museumDocuments(apps.yolkaboo, language),
        }}
      />
    </main>
  );
}

function AppStatusPage({ language, app }: { language: Language; app: AppProfile }) {
  return (
    <>
      <SiteHeader language={language} segments={["support", app.slug]} />
      <main className={`support-page support-page-${app.accent} section-shell`}>
        <DecorativeBackdrop variant="quiet" />
        <header className="page-intro">
          <Link className="breadcrumb" href={`/${language}`}>{copy[language].allApps}</Link>
          <div className="support-title-row">
            <img className="app-icon" src={app.icon} alt="" width="88" height="88" />
            <div>
              <h1>{app.name}</h1>
              <h2>{app.tagline[language]}</h2>
            </div>
          </div>
          <p>{app.summary[language]}</p>
        </header>
      </main>
      <SiteFooter language={language} />
    </>
  );
}

export function AppPage({ language, app }: { language: Language; app: AppProfile }) {
  return <HomePage language={language} detailSlug={app.slug} />;
}

function SupportIntro({ language }: { language: Language }) {
  const t = copy[language];
  return <p className="support-intro">{siteConfig.supportEmail ? t.supportIntroAvailable : t.supportIntro}</p>;
}

function SupportContent({
  language,
  app,
  inDialog = false,
}: {
  language: Language;
  app: AppProfile;
  inDialog?: boolean;
}) {
  const t = copy[language];
  const ContactHeading = inDialog ? "h3" : "h2";
  return (
    <>
      <section className="faq-list" aria-label={t.supportTitle}>
        {app.faq.map((item, index) => (
          <details key={item.question.en} open={index === 0}>
            <summary>
              <span>{String(index + 1).padStart(2, "0")}</span>
              {item.question[language]}
              <i aria-hidden="true">＋</i>
            </summary>
            <p>{item.answer[language]}</p>
          </details>
        ))}
      </section>
      <section className="contact-card">
        <div>
          {!inDialog && <span className="eyebrow">CONTACT</span>}
          <ContactHeading>
            {inDialog && siteConfig.supportEmail ? t.contactTitle : siteConfig.supportEmail ?? t.contactUnavailable}
          </ContactHeading>
        </div>
        {siteConfig.supportEmail && (
          <a className="button button-primary" href={`mailto:${siteConfig.supportEmail}?subject=${app.name}%20Support`}>
            {siteConfig.supportEmail}
          </a>
        )}
      </section>
    </>
  );
}

export function SupportPage({
  language,
  app,
}: {
  language: Language;
  app: AppProfile;
}) {
  const t = copy[language];
  if (app.hideDetails) return <AppStatusPage language={language} app={app} />;
  const segments = ["support", app.slug];
  return (
    <>
      <SiteHeader language={language} segments={segments} />
      <main className={`support-page support-page-${app.accent} section-shell`}>
        <DecorativeBackdrop variant="quiet" />
        <header className="page-intro">
          <Link className="breadcrumb" href={`/${language}/apps/${app.slug}`}>
            ← {app.name}
          </Link>
          <span className="eyebrow">{t.supportEyebrow}</span>
          <div className="support-title-row">
            <img className="app-icon" src={app.icon} alt="" width="88" height="88" />
            <div>
              <h1>{app.name}</h1>
              <h2>{t.supportTitle}</h2>
            </div>
          </div>
          <SupportIntro language={language} />
        </header>
        <SupportContent language={language} app={app} />
        {(app.privacy || app.terms || app.documentLinks?.privacy || app.documentLinks?.terms) && <nav className="support-legal-links" aria-label={`${app.name} legal`}>
          {(app.privacy || app.documentLinks?.privacy) && <Link href={documentHref(app, language, "privacy")}>
            {t.privacy}
          </Link>}
          {(app.terms || app.documentLinks?.terms) && <Link href={documentHref(app, language, "terms")}>
            {t.terms}
          </Link>}
        </nav>}
      </main>
      <SiteFooter language={language} />
    </>
  );
}

function LegalIntro({ appSlug, language, document }: {
  appSlug: AppProfile["slug"];
  language: Language;
  document: LegalDocument;
}) {
  // The LoadNote documents already include their own update dates.
  const includesDate = appSlug === "loadnote";
  return (
    <>
      {!includesDate && <p className="legal-date">{copy[language].legalUpdated}</p>}
      <p className="legal-intro">{document.introduction}</p>
    </>
  );
}

function LegalContent({ document }: { document: LegalDocument }) {
  return (
    <article className="legal-document">
      {document.sections.map((section) => (
        <section key={section.title}>
          <h3>{section.title}</h3>
          <div>
            <p>{section.body}</p>
            {section.links && (
              <ul className="legal-section-links">
                {section.links.map(({ href, label }) => (
                  <li key={href}><Link href={href}>{label}</Link></li>
                ))}
              </ul>
            )}
          </div>
        </section>
      ))}
    </article>
  );
}

export function LegalPage({
  language,
  app,
  kind,
}: {
  language: Language;
  app: AppProfile;
  kind: "privacy" | "terms";
}) {
  const t = copy[language];
  const document = app[kind]?.[language];
  if (!document) return null;
  const title = kind === "privacy" ? t.privacy : t.terms;
  const segments = [kind, app.slug];
  return (
    <>
      <SiteHeader language={language} segments={segments} />
      <main className="legal-page section-shell">
        <DecorativeBackdrop variant="quiet" />
        <header className="legal-header">
          <Link className="breadcrumb" href={documentHref(app, language, "support")}>
            ← {app.name} {t.support}
          </Link>
          <span className="eyebrow">{kind.toUpperCase()}</span>
          <h1>{app.name}</h1>
          <h2>{title}</h2>
          <LegalIntro appSlug={app.slug} language={language} document={document} />
        </header>
        <LegalContent document={document} />
      </main>
      <SiteFooter language={language} />
    </>
  );
}

export function NotFoundPage({ language }: { language: Language }) {
  return (
    <>
      <SiteHeader language={language} />
      <main className="not-found section-shell">
        <DecorativeBackdrop variant="quiet" />
        <span className="eyebrow">404</span>
        <h1>{language === "ja" ? "ページが見つかりません。" : "This page could not be found."}</h1>
        <Link className="button button-primary" href={`/${language}`}>
          {language === "ja" ? "ホームへ戻る" : "Back home"}
        </Link>
      </main>
      <SiteFooter language={language} />
    </>
  );
}
