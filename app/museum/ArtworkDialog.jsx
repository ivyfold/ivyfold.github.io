import React, { useLayoutEffect, useRef, useState } from "react";
import { ArrowUpRight, ChevronLeft, ChevronRight, X } from "lucide-react";
import { asset } from "./museum.js";
import "./ExhibitOverview.css";
import "./ArtworkPager.css";

function ExhibitOverview({ art, copy, onClose }) {
  const { room } = art;
  return (
    <article className="exhibit-overview-layout">
      <button className="exhibit-overview-close" type="button" aria-label={copy.close} onClick={onClose}>
        <X aria-hidden="true" />
      </button>
      <div className="exhibit-overview-copy">
        <div className="exhibit-overview-identity">
          <img src={asset(room.entranceIcon)} alt="" width="112" height="112" />
          <h2 id="depth-artwork-title">{art.title}</h2>
        </div>
        <p className="exhibit-overview-summary">{room.summary}</p>
        <p className="exhibit-overview-description">{art.description}</p>
        <div className="exhibit-overview-links">
          {room.store && (
            <a className="exhibit-overview-primary" href={room.store} target="_blank" rel="noopener noreferrer">
              {copy.appStore}
            </a>
          )}
          <a className={room.store ? "exhibit-overview-detail" : "exhibit-overview-primary"} href={room.detailsPath}>
            {copy.details} <ArrowUpRight className="ui-icon" aria-hidden="true" />
          </a>
          {!room.store && <span className="exhibit-overview-status">{room.status ?? copy.inDevelopment}</span>}
        </div>
      </div>
      <div className="exhibit-overview-stage">
        <img className="exhibit-overview-scene" src={asset(room.slug + "-exhibit-stage.webp")}
          alt="" width="800" height="1000" />
        <figure className="exhibit-overview-phone">
          <img src={asset(art.image)} alt={room.name + " · " + copy.appScreen} width="736" height="1600" />
        </figure>
      </div>
    </article>
  );
}

function ArtworkPager({ room, frame, index, advance, copy, onClose }) {
  const swipe = useRef(null);
  const english = copy.alternateLanguage === "ja";

  function startSwipe(event) {
    swipe.current = advance && event.isPrimary && event.pointerType === "touch" && !event.target.closest("button")
      ? { id: event.pointerId, x: event.clientX, y: event.clientY } : null;
  }

  function finishSwipe(event) {
    const start = swipe.current;
    swipe.current = null;
    if (!start || event.pointerId !== start.id) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) > Math.max(38, Math.abs(dy) * 1.35)) advance(dx < 0 ? 1 : -1);
  }

  return (
    <article className="artwork-layout">
      <button type="button" className="artwork-close" aria-label={copy.close} onClick={onClose}>
        <X size={22} strokeWidth={1.5} aria-hidden="true" />
      </button>
      <figure className="artwork-display" onPointerDown={startSwipe} onPointerUp={finishSwipe}
        onPointerCancel={() => { swipe.current = null; }}>
        <img src={asset(frame.image)} alt={room.name + " · " + frame.title} width="736" height="1600" draggable="false" />
        {advance && (
          <figcaption>
            <button type="button" aria-label={english ? "Previous screen" : "前の画面"} onClick={() => advance(-1)}>
              <ChevronLeft size={21} aria-hidden="true" />
            </button>
            <span>{String(index + 1).padStart(2, "0")} / {String(room.frames.length).padStart(2, "0")}</span>
            <button type="button" aria-label={english ? "Next screen" : "次の画面"} onClick={() => advance(1)}>
              <ChevronRight size={21} aria-hidden="true" />
            </button>
          </figcaption>
        )}
      </figure>
      <div className="artwork-caption">
        <p className="artwork-identity">
          <img src={asset(room.entranceIcon)} width="38" height="38" alt="" />
          {room.name}
        </p>
        <div aria-live="polite" aria-atomic="true">
          <h2 id="depth-artwork-title">{frame.title}</h2>
          <p>{frame.description}</p>
        </div>
        <div className="artwork-links">
          <a href={room.detailsPath}>{copy.details}</a>
          {room.store && (
            <a href={room.store} target="_blank" rel="noopener noreferrer">
              {copy.appStore} <ArrowUpRight size={16} aria-hidden="true" />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

export function ArtworkDialog({ art, copy, onClose }) {
  const ref = useRef(null);
  const overview = art.kind === "app";
  const frames = art.room.frames;
  const [index, setIndex] = useState(() => overview ? -1 : frames.findIndex((frame) => frame.image === art.image));
  const canBrowse = index >= 0 && frames.length > 1;

  function advance(step) {
    setIndex((current) => (current + step + frames.length) % frames.length);
  }

  function onKeyDown(event) {
    event.stopPropagation();
    if (!canBrowse || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      advance(event.key === "ArrowRight" ? 1 : -1);
    }
  }

  useLayoutEffect(() => {
    const dialog = ref.current;
    const focus = document.activeElement;
    const root = document.documentElement;
    const position = { top: scrollY, left: scrollX, behavior: "instant" };
    const { overflow, scrollBehavior } = root.style;
    root.style.overflow = "hidden";
    root.style.scrollBehavior = "auto";
    if (!dialog.open) dialog.showModal();
    window.scrollTo(position);
    return () => {
      root.style.overflow = overflow;
      focus?.focus({ preventScroll: true });
      window.scrollTo(position);
      root.style.scrollBehavior = scrollBehavior;
    };
  }, []);
  const close = () => ref.current.close();
  return (
    <dialog ref={ref} className={overview ? "exhibit-overview" : "artwork-pager"} data-app={art.room.slug}
      aria-labelledby="depth-artwork-title" onClose={onClose}
      onKeyDown={onKeyDown}
      onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
      {overview ? <ExhibitOverview art={art} copy={copy} onClose={close} /> : (
        <ArtworkPager room={art.room} frame={frames[index] ?? art} index={index}
          advance={canBrowse ? advance : null} copy={copy} onClose={close} />
      )}
    </dialog>
  );
}
