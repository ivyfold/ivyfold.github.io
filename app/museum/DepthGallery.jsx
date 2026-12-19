import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, ChevronLeft, Compass, Footprints, House, Images, Maximize2, Move, Trees, X } from "lucide-react";
import { appOverview, asset, guideLinks } from "./museum.js";
import { createFloorPlan, exhibitionAnchor, mapCoordinate } from "./gallery-path.js";
import { renderGallery } from "./renderGallery.js";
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

function FloorPlan({ plan, copy, marker, facing, revisit }) {
  const coord = value => mapCoordinate(plan, value);
  const guide = useRef(null);
  const toggle = useRef(null);
  function close() {
    guide.current.open = false;
    toggle.current.focus({ preventScroll: true });
  }
  useEffect(() => {
    const menu = guide.current;
    function dismiss(event) {
      if (menu.open && !menu.contains(event.target)) menu.open = false;
    }
    function escape(event) {
      if (menu.open && event.key === "Escape") close();
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, []);
  return (
    <details className="walk-plan" ref={guide}>
      <summary ref={toggle}>
        <Compass strokeWidth={1.1} size={25} /><X size={20} />{copy.map}
      </summary>
      <MapLinks plan={plan} marker={marker} copy={copy} facing={facing} coord={coord}
        revisit={(event,id) => { close(); revisit(event,id); }} />
    </details>
  );
}

function MapLinks({ plan, marker, copy, facing, coord, revisit }) {
  return (
    <nav className="walk-map" aria-label={copy.map} style={{ "--map-icon": Math.min(19, 354 / plan.radius) + "%" }}>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <polygon points={plan.walls.map(w => [50 + w.nx * 44, 50 + w.nz * 44].join(",")).join(" ")} />
        <path d="M50 17 V86 M13 47 H87" strokeDasharray="1.5 2" opacity=".65" />
      </svg>
      <a className="walk-centre" href="#exhibition" title={copy.central} aria-label={copy.central}
        onClick={event => revisit(event,"exhibition")} />
      <span ref={marker} className="walk-position" aria-hidden="true" />
      {plan.bays.map(bay => {
        const title = bay.room?.name ?? (bay.id === "entrance" ? copy.home : copy.garden);
        return (
          <a key={bay.id} href={"#" + bay.id} title={title} aria-label={title}
            style={{ left: coord(bay.x) + "%", top: coord(bay.z) + "%" }}
            aria-current={facing === bay ? "location" : undefined}
            onClick={event => revisit(event, bay.id)}>
            {bay.room ? <img src={asset(bay.room.entranceIcon)} alt="" draggable="false" /> :
              bay.id === "entrance" ? <House size={17} /> : <Trees size={17} />}
          </a>
        );
      })}
    </nav>
  );
}

export function DepthGallery({ rooms, copy, destination, staticMode, nextNotice, onInspect, onOpenGuide, onUnavailable }) {
  const plan = useMemo(() => createFloorPlan(rooms), [rooms]);
  const canvas = useRef(null);
  const stick = useRef(null);
  const marker = useRef(null);
  const engine = useRef(null);
  const handlers = useRef({});
  const [facing, setFacing] = useState(null);
  const [ready, setReady] = useState(false);
  useLayoutEffect(() => {
    handlers.current = { onInspect, onUnavailable, destination };
  });

  useEffect(() => {
    if (staticMode) return;
    const renderer = renderGallery({
      canvas: canvas.current, stick: stick.current, marker: marker.current,
      plan, copy,
      events: {
        inspect: art => handlers.current.onInspect(art),
        unavailable: () => handlers.current.onUnavailable(),
        ready: () => setReady(true),
        facing: setFacing,
      },
    });
    engine.current = renderer;
    renderer?.visit(handlers.current.destination.id);
    return () => {
      renderer?.dispose();
      engine.current = null;
    };
  }, [plan, copy, staticMode]);

  useLayoutEffect(() => { engine.current?.visit(destination.id); }, [destination]);

  function followGuide(event, appId, kind) {
    if (event.defaultPrevented || event.button !== 0
      || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (onOpenGuide(appId, kind, event.currentTarget)) event.preventDefault();
  }

  if (staticMode) {
    return <GalleryFallback rooms={rooms} copy={copy} nextNotice={nextNotice}
      onInspect={onInspect} onFollow={followGuide} />;
  }
  const room = facing?.room;
  const atGarden = facing?.id === "exhibition-courtyard";
  function revisit(event, id) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (window.location.hash === "#" + id) {
      event.preventDefault();
      engine.current?.visit(id);
    }
  }

  return (
    <section id="museum-gallery-panel" className="walk-hall" tabIndex={-1}
      aria-label={copy.hallLabel} data-app={room?.id} data-ready={ready}>
      <canvas ref={canvas} className="walk-surface" aria-hidden="true" />
      <div className="walk-shade" aria-hidden="true" />
      <a className="walk-brand" href="#entrance" aria-label={copy.entranceLabel}>
        <ChevronLeft aria-hidden="true" size={22} strokeWidth={1.4} />ivy develop
      </a>
      <FloorPlan plan={plan} copy={copy} marker={marker} facing={facing} revisit={revisit} />
      <div className="walk-stick" ref={stick} aria-hidden="true">
        <span /><Move strokeWidth={.65} />
      </div>
      <aside className="walk-caption" aria-label={copy.currentExhibit}>
        {room ? (
          <>
            <div className="walk-title">
              <h2>{room.name}</h2>
              <p>{room.displayTagline}</p>
            </div>
            {!room.previewStatus && (
              <div className="walk-links">
                <button type="button" aria-haspopup="dialog" onClick={() => onInspect(appOverview(room))}>
                  {copy.details}<ArrowUpRight size={15} />
                </button>
                <button type="button" aria-haspopup="dialog" onClick={() => onInspect({ ...room.frames[0], room })}>
                  <Images size={16} />{copy.artworks} ({room.frames.length})
                </button>
                {guideLinks(room, copy).map(({ kind, href, label }) => (
                  <a href={href} aria-haspopup="dialog" key={kind}
                    onClick={event => followGuide(event, room.id, kind)}>{label}</a>
                ))}
              </div>
            )}
          </>
        ) : atGarden ? (
          <NextNotice className="walk-notice" notice={nextNotice} />
        ) : facing?.id === "entrance" ? (
          <a href="#entrance" className="walk-home">{copy.home} ↗</a>
        ) : (
          <div className="walk-title"><h2>{copy.central}</h2><p>{copy.aisle}</p></div>
        )}
      </aside>
      {!facing && <div className="walk-hints">
        <span><kbd>{copy.keyboard}</kbd>{copy.walk}</span>
        <span><Move size={16} />{copy.mouse} · {copy.look}</span>
        <span><Footprints size={16} />{copy.forward}</span>
      </div>}
      {!ready && <div className="walk-loading" role="status"><span>ivy develop</span>{copy.loading}</div>}
    </section>
  );
}
