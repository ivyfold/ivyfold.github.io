import React from "react";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import { appOverview, asset, guideLinks } from "./museum.js";
import "./HallShowcase.css";

// The phone, its icon, and the framed screens stay live on top of the empty
// cabinet. An exhibit without commissioned scenery can use the botanical hall.
export function HallShowcase({ room, copy, approach, entering, visibility, onInspect, onFollow }) {
  const inspect = () => onInspect(appOverview(room));
  const links = guideLinks(room, copy);
  return (
    <section className="hall-showcase" aria-label={room.name} data-entering={entering} inert={visibility < .5}
      style={{ "--hall-approach": approach, "--hall-label": Math.max(0, 4 * visibility - 3) }}>
      <div className="hall-scene">
        <img className="hall-architecture" src={asset(room.hall ?? "hall-leafia.webp")}
          alt="" width="1672" height="941" draggable="false" />
        <button className="hall-phone" type="button" disabled={Boolean(room.previewStatus)}
          aria-haspopup="dialog" aria-label={room.name + " · " + (room.previewStatus ?? copy.details)} onClick={inspect}>
          <span className="hall-glass" data-app={room.id}
            style={{ "--wallpaper": room.previewStatus ? "none" :
              "url(" + asset(room.displayBackground ?? room.slug + "-display-background.webp") + ")" }}>
            <img className="hall-icon" src={asset(room.entranceIcon)} width="144" height="144" alt="" />
            <span>{room.name}</span>
          </span>
        </button>
        <span className="hall-plate" aria-hidden="true">{room.name}</span>
        <div className="hall-frames">
          {room.frames.slice(0, 3).map((frame) => (
            <button type="button" key={frame.image} aria-haspopup="dialog"
              aria-label={frame.title + " · " + copy.artworkDetails} onClick={() => onInspect({ ...frame, room })}>
              <img src={asset(frame.image)} width="368" height="800" alt="" draggable="false" />
              <span>{frame.title}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="hall-label">
        <h2>{room.name}</h2>
        <p>{room.displayTagline}</p>
        {!room.previewStatus && <div className="hall-links">
          <button type="button" aria-haspopup="dialog" onClick={inspect}>{copy.details}
            <ArrowUpRight size="1em" aria-hidden="true" />
          </button>
          {links.map(({ kind, href, label }) => (
            <a key={kind} href={href} aria-haspopup="dialog" onClick={(event) => onFollow(event, room.id, kind)}>
              {label}
            </a>
          ))}
        </div>}
      </div>
      <span className="hall-scroll" aria-hidden="true">
        <ChevronDown strokeWidth={1.25} />{copy.scrollToGallery}
      </span>
    </section>
  );
}
