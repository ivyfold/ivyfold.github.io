import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Footprints, ChevronLeft, ChevronRight } from "lucide-react";
import { exhibitionAnchor } from "./gallery-path.js";
import { asset } from "./museum.js";
import { projectIcon, renderEntrance } from "./renderEntrance.js";
import { useIconOrbit } from "./useIconOrbit.js";
import "./Entrance.css";

export function Entrance({ gallery: apps, copy }) {
  const canvas = useRef(null);
  const engine = useRef(null);
  const tiles = useRef(null);
  const pose = useRef(0);
  const [fallback, setFallback] = useState(false);

  const placeIconTargets = useCallback((position) => {
    const stage = tiles.current;
    if (!stage) return;
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    Array.from(stage.children).forEach((icon, i) => {
      const view = projectIcon(i, position, width, height, apps.length);
      icon.hidden = !view.visible;
      if (!view.visible) return;
      icon.style.left = view.x + "px";
      icon.style.top = (view.y - view.scale * .125) + "px";
      icon.style.width = view.scale + "px";
      icon.style.zIndex = Math.round(10 * view.depth) + 12;
      const lens = fallback ? "perspective(600px) " : "";
      icon.style.transform = `translate(-50%, -100%) ${lens}rotateY(${view.yaw}rad)`;
    });
  }, [apps.length, fallback]);

  function hitIcon(event) {
    if (fallback) return event.target.closest?.("[data-orbit-tile]")?.dataset.orbitTile;
    return engine.current?.pick(event.clientX, event.clientY);
  }

  function visitApp(id) {
    const app = apps.find((candidate) => candidate.id === id);
    if (!app) return;

    const anchor = exhibitionAnchor(app);
    if (window.location.hash === "#" + anchor) {
      document.getElementById(anchor)?.scrollIntoView();
    } else {
      window.location.assign("#" + anchor);
    }
  }

  const { index, dragging, pointer, move } = useIconOrbit(apps.length, position => {
    pose.current = position;
    engine.current?.setPosition(position);
    placeIconTargets(position);
  }, { hitTest: hitIcon, onTap: visitApp });
  const activeApp = apps[index];

  useEffect(() => {
    if (fallback) return;
    engine.current = renderEntrance(canvas.current, apps, () => setFallback(true));
    engine.current?.setPosition(pose.current);
    return () => {
      engine.current?.dispose();
      engine.current = null;
    };
  }, [apps, fallback]);

  useLayoutEffect(() => {
    const update = () => placeIconTargets(pose.current);
    const observer = new ResizeObserver(update);
    observer.observe(tiles.current);
    update();
    return () => observer.disconnect();
  }, [placeIconTargets]);

  function keyboard(event) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "ArrowUp" || event.key === "w") {
      event.preventDefault();
      window.location.hash = "exhibition";
      return;
    }
    const direction = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!direction) return;
    event.preventDefault();
    move(direction);
  }

  return (
    <section className="ivy-entrance" aria-label={copy.entranceLabel}>
      <picture className="ivy-room">
        <source media="(max-aspect-ratio: 4/5)" srcSet={asset("rotunda-hall-portrait.webp")} />
        <img src={asset("rotunda-hall.webp")} alt="" width="1672" height="941" draggable="false" fetchPriority="high" />
      </picture>
      <div className="ivy-room-shade" aria-hidden="true" />
      <header className="ivy-intro">
        <p className="ivy-brand">ivy develop</p>
        <h1>{copy.title}</h1>
        <p className="ivy-catch">{copy.catchphrase}</p>
      </header>
      <div className="ivy-orbit" role="group" aria-roledescription={copy.carouselRole} aria-label={copy.carouselLabel}
        aria-describedby="ivy-swipe-hint" tabIndex="0" onKeyDown={keyboard} data-dragging={dragging}
        data-current-app={activeApp.id} {...pointer}
        onPointerMove={(event) => {
          pointer.onPointerMove(event);
          if (event.pointerType === "mouse" && !dragging) {
            event.currentTarget.toggleAttribute("data-icon-hovered", Boolean(hitIcon(event)));
          }
        }}
        onPointerLeave={(event) => {
          pointer.onPointerLeave(event);
          event.currentTarget.removeAttribute("data-icon-hovered");
        }}>
        {!fallback && <canvas className="ivy-canvas" ref={canvas} aria-hidden="true" />}
        <div ref={tiles} className={fallback ? "ivy-icon-targets ivy-fallback" : "ivy-icon-targets"}>
          {apps.map((app, appIndex) => (
            <button key={app.id} type="button" className="ivy-icon-target" data-orbit-tile={app.id}
              aria-label={app.name} aria-pressed={appIndex === index} onClick={(event) => {
                if (event.detail === 0) visitApp(app.id);
              }}>
              {fallback && (app.previewStatus && !app.entranceIcon
                ? <span className="ivy-placeholder-icon" aria-hidden="true" />
                : <img src={asset(app.entranceIcon)} alt="" draggable="false" />)}
            </button>
          ))}
        </div>
        <div className="ivy-actions">
          <nav className="ivy-swipe" aria-label={copy.carouselLabel}>
            <button type="button" hidden={apps.length < 2} aria-label={copy.previous} onClick={() => move(-1)}>
              <ChevronLeft aria-hidden="true" strokeWidth={1.5} />
            </button>
            <h2 className="ivy-app-name" aria-live="polite" aria-atomic="true">
              <a href={"#" + exhibitionAnchor(activeApp)}>{activeApp.name}</a>
            </h2>
            <button type="button" hidden={apps.length < 2} aria-label={copy.next} onClick={() => move(1)}>
              <ChevronRight aria-hidden="true" strokeWidth={1.5} />
            </button>
          </nav>
          <span hidden id="ivy-swipe-hint">{copy.swipeHint}</span>
          <a className="ivy-scroll-cue" href="#exhibition">
            <Footprints aria-hidden="true" strokeWidth={1.4} />
            {copy.explore}
          </a>
        </div>
      </div>
    </section>
  );
}
