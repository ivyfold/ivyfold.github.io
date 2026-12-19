"use client";

import { useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from "react";
import type { Language } from "../site-data";
import { ExhibitDirectory } from "./ExhibitDirectory";
import { Entrance } from "./Entrance";
import { ArtworkDialog } from "./ArtworkDialog";
import { GuideDialog } from "./GuideDialog";
import { DepthGallery } from "./DepthGallery";
import { museumCopy } from "./copy";
import { galleryFor } from "./museum";
import { exhibitionAnchor } from "./gallery-path";
import "./museum.css";

type MuseumProfile = {
  name: string;
  slug: string;
  store: string | null;
  previewStatus: string | null;
  status: string | null;
  supportPath: string;
  privacyPath: string | null;
  termsPath: string | null;
};
type MuseumArtwork = {
  kind?: "app";
  title: string;
  image: string;
  description: string;
  room: { name: string; slug: string; summary: string; store: string | null; detailsPath: string };
};
type MuseumAppId = "leafia" | "widgetgame" | "studyseed" | "loadnote" | "yolkaboo";
type GuideKind = "support" | "privacy" | "terms";
type MuseumModal =
  | { type: "artwork"; artwork: MuseumArtwork }
  | { type: "guide"; appId: MuseumAppId; kind: GuideKind; returnFocus: HTMLElement };

export function MuseumExperience({
  language,
  alternateLanguagePath,
  profiles,
  nextNotice,
  documents,
}: {
  language: Language;
  alternateLanguagePath: string;
  profiles: Record<MuseumAppId, MuseumProfile>;
  nextNotice: { title: string; body: string };
  documents: Record<MuseumAppId, Record<GuideKind, ReactNode>>;
}) {
  const [modal, setModal] = useState<MuseumModal | null>(null);
  const gallery = useMemo(() => galleryFor(language, profiles), [language, profiles]);
  const copy = museumCopy[language];
  const guideTitles = { support: copy.supportLink, privacy: copy.privacyLink, terms: copy.termsLink };
  const [destination, setDestination] = useState({ id: "entrance" });
  const [unavailable, setUnavailable] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const staticMode = unavailable || reduceMotion;
  const entering = destination.id === "entrance";

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduceMotion(preference.matches);
    update();
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);

  useLayoutEffect(() => {
    const ids = new Set(["exhibition", "exhibition-courtyard", ...gallery.map(exhibitionAnchor)]);
    const follow = () => {
      const hash = window.location.hash.slice(1);
      setDestination({ id: ids.has(hash) ? hash : "entrance" });
      setModal(null);
    };
    follow();
    window.addEventListener("hashchange", follow);
    return () => window.removeEventListener("hashchange", follow);
  }, [gallery]);

  useLayoutEffect(() => {
    if (staticMode) document.getElementById(destination.id)?.scrollIntoView({ behavior: "instant" });
  }, [destination, staticMode]);

  function openGuide(appId: MuseumAppId, kind: GuideKind, returnFocus: HTMLElement) {
    if (!documents[appId]?.[kind]) return false;
    setModal({ type: "guide", appId, kind, returnFocus });
    return true;
  }

  return (
    <div className="museum-experience">
      <div className="museum-view" data-static={staticMode}>
        <ExhibitDirectory gallery={gallery} copy={copy} alternateLanguagePath={alternateLanguagePath}
          onRevisit={(id: string) => setDestination({ id })} />
        <div id="entrance" hidden={!entering && !staticMode}>
          <Entrance gallery={gallery} copy={copy} />
        </div>
        {(!entering || staticMode) && (
          <DepthGallery rooms={gallery} copy={copy} destination={destination}
            staticMode={staticMode} onUnavailable={() => setUnavailable(true)}
            nextNotice={nextNotice}
            onInspect={(artwork: MuseumArtwork) => setModal({ type: "artwork", artwork })}
            onOpenGuide={openGuide}
          />
        )}
      </div>
      {modal?.type === "artwork" && (
        <ArtworkDialog art={modal.artwork} copy={copy} onClose={() => setModal(null)} />
      )}
      {modal?.type === "guide" && (
        <GuideDialog
          title={guideTitles[modal.kind]}
          appName={profiles[modal.appId].name}
          closeLabel={copy.closeGuide}
          returnFocus={modal.returnFocus}
          onClose={() => setModal(null)}
        >
          {documents[modal.appId][modal.kind]}
        </GuideDialog>
      )}
    </div>
  );
}
