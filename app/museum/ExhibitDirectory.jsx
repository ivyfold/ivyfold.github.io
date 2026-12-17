import React, { useId, useRef } from "react";
import { ChevronRight, Globe, X } from "lucide-react";
import { exhibitionAnchor } from "./gallery-path.js";
import { asset } from "./museum.js";
import "./ExhibitDirectory.css";

export function ExhibitDirectory({ gallery, copy, alternateLanguagePath }) {
  const dialog = useRef(null);
  const titleId = useId();

  function followExhibit(event) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    dialog.current.close();
    const { hash } = event.currentTarget;
    if (hash === window.location.hash) {
      event.preventDefault();
      document.getElementById(hash.slice(1))?.scrollIntoView();
    }
  }

  return (
    <>
      <button className="ivy-directory-trigger" type="button" aria-haspopup="dialog"
        onClick={() => dialog.current.showModal()}>
        {copy.appList}
      </button>
      <dialog className="ivy-directory" aria-labelledby={titleId} ref={dialog}
        onClick={(event) => { if (event.target === event.currentTarget) dialog.current.close(); }}>
        <div className="ivy-directory-panel">
          <header>
            <h2 id={titleId}>{copy.appList}</h2>
            <button type="button" aria-label={copy.closeGuide} onClick={() => dialog.current.close()}>
              <X size={24} strokeWidth={1.5} aria-hidden="true" />
            </button>
          </header>
          <nav aria-labelledby={titleId}>
            {gallery.map((app) => (
              <a key={app.id} href={"#" + exhibitionAnchor(app)} onClick={followExhibit}>
                {(!app.previewStatus || app.entranceIcon) && (
                  <img src={asset(app.entranceIcon)} alt="" width="50" height="50" loading="lazy" />
                )}
                <span>{app.name}<small>{app.displayTagline}</small></span>
                <ChevronRight size={20} strokeWidth={1.5} aria-hidden="true" />
              </a>
            ))}
          </nav>
          <a className="ivy-directory-language" href={alternateLanguagePath} aria-label={copy.switchLanguage}
            hrefLang={copy.alternateLanguage} lang={copy.alternateLanguage}>
            <Globe size={17} strokeWidth={1.5} aria-hidden="true" />
            {copy.alternateLanguage === "ja" ? "日本語" : "English"}
          </a>
        </div>
      </dialog>
    </>
  );
}
