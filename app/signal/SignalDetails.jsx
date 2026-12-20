"use client";

/* eslint-disable @next/next/no-img-element -- Static export uses the original app screenshots. */
import { useId, useLayoutEffect, useRef, useState } from "react";
import { ArrowUpRight, ChevronLeft, ChevronRight, X } from "lucide-react";
import { GuideDialog } from "../museum/GuideDialog";
import { asset, guideLinks } from "../museum/museum.js";
import "./SignalDetails.css";

function Screen({ room, index, advance, lang }) {
  const drag = useRef(null);
  const frame = room.frames[index];
  const ja = lang === "ja";

  function start(event) {
    if (!event.isPrimary || event.button !== 0 || event.target.closest("button")) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
  }

  function finish(event) {
    const from = drag.current;
    if (!from || event.pointerId !== from.id) return;
    drag.current = null;
    const dx = event.clientX - from.x;
    if (Math.abs(dx) > Math.max(32, Math.abs(event.clientY - from.y) * 1.3)) {
      advance(dx < 0 ? 1 : -1);
    }
  }

  return (
    <figure className="signal-detail-screen" onPointerDown={start} onPointerUp={finish}
      onPointerCancel={() => { drag.current = null; }}>
      <button type="button" aria-label={ja ? "前の画面" : "Previous screen"} onClick={() => advance(-1)}>
        <ChevronLeft aria-hidden="true" />
      </button>
      <img key={frame.image} src={asset(frame.image)} draggable="false" alt={room.name + " · " + frame.title}
        width="736" height="1600" />
      <button type="button" aria-label={ja ? "次の画面" : "Next screen"} onClick={() => advance(1)}>
        <ChevronRight aria-hidden="true" />
      </button>
    </figure>
  );
}

export default function SignalDetails({ room, copy, lang, documents, onClose }) {
  const dialog = useRef(null);
  const titleId = useId();
  const [index, setIndex] = useState(0);
  const [guide, setGuide] = useState(null);
  const frame = room.frames[index];
  const count = room.frames.length;

  useLayoutEffect(() => {
    const root = document.documentElement;
    const focus = document.activeElement;
    const overflow = root.style.overflow;
    root.style.overflow = "hidden";
    if (!dialog.current.open) dialog.current.showModal();
    return () => {
      root.style.overflow = overflow;
      focus?.focus({ preventScroll: true });
    };
  }, []);

  function advance(step) {
    setIndex(i => (i + step + count) % count);
  }

  function onKeyDown(event) {
    event.stopPropagation();
    if (!count || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      advance(event.key === "ArrowLeft" ? -1 : 1);
    }
  }

  function openGuide(event, link) {
    if (!documents?.[link.kind] || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    setGuide({ ...link, trigger: event.currentTarget });
  }

  return (
    <>
      <dialog ref={dialog} aria-labelledby={titleId} className="signal-detail" data-preview={Boolean(room.previewStatus)}
        onClose={onClose} onKeyDown={onKeyDown}
        onClick={event => { if (event.target === event.currentTarget) dialog.current.close(); }}>
        <button className="signal-detail-close" type="button" aria-label={lang === "ja" ? "閉じる" : "Close"}
          onClick={() => dialog.current.close()}>
          <X size={21} aria-hidden="true" />
        </button>
        <article className="signal-detail-content">
          <header>
            <h2 id={titleId}>
              <img src={asset(room.entranceIcon)} width="64" height="64" alt="" />
              {room.name}
            </h2>
            <p>{room.previewStatus ?? room.summary}</p>
          </header>
          {!room.previewStatus && <>
            {frame && <>
              <Screen room={room} index={index} advance={advance} lang={lang} />
              <div className="signal-detail-caption" aria-live="polite" aria-atomic="true">
                <div className="signal-detail-counter">
                  {String(index + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
                  <span aria-hidden="true"><i style={{ transform: "scaleX(" + (index + 1) / count + ")" }} /></span>
                </div>
                <h3>{frame.caption}</h3>
                <p>{frame.description}</p>
              </div>
            </>}
            <footer>
              <div className="signal-detail-actions">
                {room.store && <a href={room.store} target="_blank" rel="noopener noreferrer">
                  {copy.appStore}<ArrowUpRight size={17} aria-hidden="true" />
                </a>}
                <a href={room.detailsPath}>{copy.details}<ArrowUpRight size={17} aria-hidden="true" /></a>
                {!room.store && <span>{room.status ?? copy.inDevelopment}</span>}
              </div>
              <nav aria-label={copy.appGuide}>
                {guideLinks(room, copy).map(link => (
                  <a key={link.kind} href={link.href} aria-haspopup={documents?.[link.kind] ? "dialog" : undefined}
                    onClick={event => openGuide(event, link)}>{link.label}</a>
                ))}
              </nav>
            </footer>
          </>}
        </article>
      </dialog>
      {guide && <div className="signal-detail-guide" onKeyDown={event => event.stopPropagation()}>
        <GuideDialog appName={room.name} title={guide.label} closeLabel={copy.closeGuide}
          returnFocus={guide.trigger} onClose={() => setGuide(null)}>
          {documents[guide.kind]}
        </GuideDialog>
      </div>}
    </>
  );
}
