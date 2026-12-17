import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowUp, Maximize2 } from "lucide-react";
import { appOverview, asset, guideLinks } from "./museum.js";
import { courtyardStart, currentRoom, distanceLabel, exhibitionAnchor, finish } from "./gallery-path.js";
import { renderGallery } from "./renderGallery.js";
import { courtyardTitleLines } from "./courtyard.js";
import { HallShowcase } from "./HallShowcase.jsx";
import { SupportPlaques } from "./SupportPlaques.jsx";
import "./DepthGallery.css";

function NextNotice({ notice, className }) {
  return (
    <section className={className}>
      <h2>{notice.title}</h2>
      <p>{notice.body}</p>
    </section>
  );
}

function GalleryFallback({ rooms, copy, nextNotice, onInspect, onFollow }) {
  return (
    <section id="exhibition" className="depth-fallback" tabIndex={-1} aria-label={copy.hallLabel}>
      <h2>{copy.artworks}</h2>
      {rooms.map((room) => (
        <section key={room.id} id={exhibitionAnchor(room)} aria-label={room.name}>
          <h3>{room.name}</h3>
          {room.previewStatus ? (
            <>
              {room.entranceIcon && <img className="app-icon" src={asset(room.entranceIcon)} width="80" height="80" alt="" />}
              <p>{room.previewStatus}</p>
            </>
          ) : (
            <>
              <button className="depth-fallback-overview" type="button" aria-haspopup="dialog"
                onClick={() => onInspect(appOverview(room))}>
                {copy.viewScreen} <Maximize2 className="ui-icon" aria-hidden="true" />
              </button>
              <a href={room.detailsPath}>{copy.details}</a>
              <nav className="depth-fallback-guide" aria-label={room.name + " " + copy.appGuide}>
                <ul>
                  {guideLinks(room, copy).map(({ kind, href, label }) => (
                    <li key={href}>
                      <a href={href} aria-haspopup="dialog" onClick={(event) => onFollow(event, room.id, kind)}>
                        {label}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
              <div className="fallback-frames">
                {room.frames.map((frame) => (
                  <button key={frame.image} type="button" aria-haspopup="dialog"
                    onClick={() => onInspect({ ...frame, room })}>
                    <img src={asset(frame.image)} width="736" height="1600" alt="" loading="lazy" />
                    <strong>{frame.title}</strong>
                    <span className="fallback-caption">{frame.caption}</span>
                    <span className="fallback-frame-details">
                      {copy.artworkDetails} <Maximize2 className="ui-icon" aria-hidden="true" />
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}
        </section>
      ))}
      <div id="exhibition-courtyard" className="depth-fallback-courtyard">
        <picture>
          <source media="(max-width: 620px)" srcSet={asset("courtyard-portrait.webp")} />
          <img src={asset("courtyard.webp")} width="1672" height="941" alt="" loading="lazy" />
        </picture>
        <NextNotice notice={nextNotice} className="depth-fallback-next" />
      </div>
    </section>
  );
}

function frameInView(room, distance) {
  if (distance < room.phoneAt + .12) return null;
  return room.frames.find((frame) => frame.at > distance + .70) ?? room.frames.at(-1);
}

export function DepthGallery({ rooms, copy, distance, staticMode, nextNotice, onInspect, onOpenGuide, onUnavailable }) {
  const canvas = useRef(null);
  const renderer = useRef(null);
  const pressed = useRef(null);
  const anchorsRef = useRef([]);
  const position = useRef(distance);
  const [ready, setReady] = useState(false);
  const [readableGuide, setReadableGuide] = useState(null);

  useLayoutEffect(() => {
    position.current = distance;
    renderer.current?.setDistance(distance);
  }, [distance]);

  useEffect(() => {
    const surface = canvas.current;
    if (staticMode || !surface) return;
    setReady(false);
    setReadableGuide(null);

    function updatePlaques(positions) {
      let visibleGuide = null;
      positions.forEach(({ transform, scale, visible }, index) => {
        const plaque = anchorsRef.current[index];
        if (!plaque) return;
        const readable = visible && scale >= .42;
        plaque.inert = !readable;
        plaque.style.visibility = readable ? "visible" : "hidden";
        if (readable) {
          plaque.style.setProperty("--depth-plaque-scale", scale);
          plaque.style.transform = transform;
          visibleGuide = rooms[index].id;
        }
      });
      setReadableGuide(visibleGuide);
    }

    const gallery = renderer.current = renderGallery(
      surface, rooms, () => setReady(true), onUnavailable, updatePlaques, copy, nextNotice,
    );
    if (!gallery) return;
    gallery.setDistance(position.current);
    return () => {
      gallery.dispose();
      renderer.current = null;
    };
  }, [rooms, copy, nextNotice, staticMode, onUnavailable]);

  function onPointerDown(event) {
    if (!event.isPrimary || event.button !== 0 || !ready) return;
    pressed.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
  }

  function onPointerMove(event) {
    if (event.pointerType === "mouse" && ready) {
      renderer.current?.hover(event.clientX, event.clientY);
    }
  }

  function onPointerUp(event) {
    const origin = pressed.current;
    if (!origin || origin.id !== event.pointerId) return;
    pressed.current = null;
    if (Math.hypot(event.clientX - origin.x, event.clientY - origin.y) >= 6) return;
    const selected = renderer.current?.pick(event.clientX, event.clientY);
    if (selected) onInspect(selected);
  }

  function clearPointer() {
    pressed.current = null;
    renderer.current?.clearHover();
  }

  function followGuide(event, appId, kind) {
    if (event.defaultPrevented || event.button !== 0
      || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (onOpenGuide(appId, kind, event.currentTarget)) event.preventDefault();
  }

  const room = currentRoom(rooms, distance);
  // Start revealing each case just before the room anchor. Using the same
  // distance for scrolling and deep links keeps the arrival view identical.
  const showcase = rooms.findLast((candidate) => distance >= candidate.startAt - 1.8) ?? rooms[0];
  const offset = distance - showcase.startAt;
  const approach = Math.max(0, offset - .25) / 2.9;
  const visibility = Math.max(0, Math.min(1, (3.15 - offset) / 1.3,
    showcase === rooms[0] ? 1 : (offset + 1.8) / 1.6));
  const inHall = visibility >= .5;
  const entering = offset < 0;
  const crossing = entering ? 1 - visibility : visibility;
  const boundary = (crossing * 1.3 - .15) * 100 + "%";
  const atExhibit = ready && !staticMode && distance >= room.startAt;
  useEffect(() => {
    if (!atExhibit || room.previewStatus) return;
    for (const name of [room.phone, room.slug + "-exhibit-stage.webp"]) {
      const image = new Image();
      image.fetchPriority = "low";
      image.src = asset(name);
    }
  }, [atExhibit, room]);

  if (staticMode) {
    return <GalleryFallback rooms={rooms} copy={copy} nextNotice={nextNotice}
      onInspect={onInspect} onFollow={followGuide} />;
  }
  const atEnd = distance >= finish - .10;
  const inCourtyard = distance >= courtyardStart;
  const frame = frameInView(room, distance);
  const openNearby = () => onInspect(frame ? { ...frame, room } : appOverview(room));

  return (
    <section id="museum-gallery-panel" className="depth-gallery" tabIndex={-1}
      aria-label={copy.hallLabel}
      data-distance={distanceLabel(distance)} data-app={room.id} data-ready={ready}
      data-courtyard={inCourtyard} style={{ "--hall-edge": boundary }}>
      <canvas ref={canvas} className="depth-canvas" aria-hidden="true"
        onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp}
        onPointerLeave={clearPointer} onPointerCancel={clearPointer} />
      <div className="depth-shade" aria-hidden="true" />
      <div className="depth-plaque-stage" hidden={!ready || inHall}>
        <SupportPlaques copy={copy} rooms={rooms} anchorsRef={anchorsRef} onFollow={followGuide} />
      </div>
      {visibility > 0 && <HallShowcase room={showcase} copy={copy} approach={approach}
        entering={entering} visibility={visibility} onInspect={onInspect} onFollow={followGuide} />}
      {visibility > 0 && visibility < 1 && <div className="hall-post" aria-hidden="true" />}
      <header className="depth-header">
        <a href="#entrance" aria-label={copy.entranceLabel}>ivy develop</a>
      </header>
      {visibility > .16 ? null : !ready ? <p className="depth-loading" role="status">{copy.loading}</p> : (
        inCourtyard ? (
          <>
            <NextNotice notice={nextNotice} className="depth-end-copy" />
            {atEnd && (
              <>
                <p className="depth-courtyard-mobile-title" aria-hidden="true">
                  {courtyardTitleLines(nextNotice.title).map((line) => <span key={line}>{line}</span>)}
                </p>
                <p className="depth-scroll-note"><ArrowUp className="ui-icon" aria-hidden="true" />{copy.scrollBack}</p>
              </>
            )}
          </>
        ) : (
          <aside className="depth-caption" data-viewing-artwork={Boolean(frame)} aria-label={copy.currentExhibit}>
            <h2>{room.name}</h2>
            {room.previewStatus ? <p className="depth-preview-status">{room.previewStatus}</p> : (
              <>
                <div className="depth-caption-links"><button type="button" onClick={openNearby} aria-haspopup="dialog"
                  aria-label={frame ? frame.title + " · " + frame.caption + " · " + copy.artworkDetails : undefined}>
                  {frame ? frame.title + " · " + copy.artworkDetails : copy.viewScreen} <Maximize2 className="ui-icon" aria-hidden="true" />
                </button><a href={room.detailsPath}>{copy.details}</a></div>
                {readableGuide !== room.id && (
                  <nav className="depth-caption-guide" aria-label={room.name + " " + copy.appGuide}>
                    {guideLinks(room, copy).map(({ kind, href, label }) => (
                      <a href={href} key={href} aria-haspopup="dialog"
                        onClick={(event) => followGuide(event, room.id, kind)}>{label}</a>
                    ))}
                  </nav>
                )}
              </>
            )}
          </aside>
        )
      )}
    </section>
  );
}
