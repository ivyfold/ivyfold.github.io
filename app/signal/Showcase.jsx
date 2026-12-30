"use client";

/* eslint-disable @next/next/no-img-element -- Local screenshots in the static export. */
import { useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { ArrowUpRight, Columns4, Pause, Play, RotateCcw } from "lucide-react";
import { asset } from "../museum/museum";
import { createProjector } from "./projector";
import { playback, timeLabel } from "./playback";
import { createTransfer } from "./transfer";
import "./Showcase.css";

function ScreenGrid({chapters, screens, open, ja, moving}) {
  return <div id="gallery" inert={moving} role="group" aria-label={ja?"主な4画面":"Four key screens"}>
    {chapters.map(({screen,title,gridTitle,action,gridAction})=>
      <button type="button" className="entry" key={screen} onClick={event=>open({screen,trigger:event.currentTarget})} aria-haspopup="dialog">
        <span className="pod">
          <span className="signal-emitter" aria-hidden="true"><i/><i/><i/><i/></span>
          <span className="signal-phone"><span className="signal-glass">
            <img className="signal-screen" alt="" draggable="false" src={screens[screen].src}/>
          </span></span>
        </span>
        <span className="caption"><b>{gridTitle ?? title}</b><span>{gridAction ?? action}</span></span>
      </button>
    )}
  </div>;
}

export default function Showcase({room, theme, screens, tour, lang, grid, toggleGrid, paused, setPaused, open, details, suspended, switching, bookmark, transferRef, collecting}) {
  const host=useRef(null);
  const projector=useRef(null);
  const clock=useRef(null);
  const canvas=useRef(null);
  const [movingTour,setMovingTour]=useState(null);
  if (switching && movingTour) setMovingTour(null);
  const moving=movingTour===tour && !switching;
  const locked=moving || switching || collecting;
  const ja=lang==="ja";
  const preview=room.previewStatus;
  const playLabel=paused ? (ja?"紹介を再生":"Play tour") : (ja?"紹介を一時停止":"Pause tour");
  const toggle=<button type="button" id="playStory" aria-label={playLabel} title={playLabel}
    onClick={()=>setPaused(!paused)}>{paused?<Play/>:<Pause/>}</button>;

  useLayoutEffect(()=>{
    const root=host.current;
    projector.current=createProjector(root.querySelector("#dust"),root.querySelector("#theatre"),root.querySelector("#hero"));
    return ()=>projector.current.dispose();
  },[]);
  // App switches start a new tour but retain the user's playback preference.
  const startPaused=useEffectEvent(()=>paused || switching);
  useLayoutEffect(()=>{
    // Details unmount the player. Restore its position only on the same tour.
    const resume=bookmark.current?.tour===tour ? bookmark.current.time : undefined;
    const player=playback(host.current,projector.current,tour,theme.light,ja,startPaused(),resume);
    clock.current=player;
    return ()=>{
      bookmark.current={tour,time:player.position()};
      player.dispose();
    };
  },[tour,theme,ja,bookmark]);
  useLayoutEffect(()=>clock.current.suspend(suspended || grid || moving || switching),[suspended,grid,moving,switching,tour]);
  useLayoutEffect(()=>clock.current.pause(paused),[paused,tour]);
  useLayoutEffect(()=>{
    if (collecting && !grid) clock.current.reveal();
  },[collecting,grid]);

  // Keep both real layouts mounted while the particles travel. Another click
  // reverses the same flight without remounting the canvas or the recording.
  const finishLayout=useEffectEvent(()=>{
    setMovingTour(null);
    if (!suspended) transferRef.current?.after?.();
  });
  useLayoutEffect(()=>{
    if (!moving) return;
    const animation=createTransfer(host.current,canvas.current,theme.light,finishLayout);
    transferRef.current=animation;
    return ()=>{
      animation.dispose();
      transferRef.current=null;
    };
  },[moving,theme.light,transferRef]);
  useLayoutEffect(()=>transferRef.current?.aim(grid),[moving,grid,transferRef]);

  function switchLayout() {
    if (!moving && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      clock.current.suspend(true);
      setMovingTour(tour);
    }
    if (grid) clock.current.reveal();
    toggleGrid();
  }

  return <>
    <section className="projection-product" inert={switching} aria-labelledby="appName">
      <div id="copy" key={room.slug}>
        <h1 id="appName" aria-live="polite">{room.name}</h1>
        <p id="tagline">{preview || theme[lang].map(line=><span key={line}>{line}</span>)}</p>
        <div className="projection-actions">
          {preview ? toggle :
            <button type="button" id="film" onClick={switchLayout}>
              {grid?<Play/>:<Columns4/>}
              {grid ? (ja?"紹介を再生":"Play tour") : (ja?"4画面を並べる":"View 4 screens")}
            </button>}
          {room.store ? <a id="store" href={room.store} target="_blank" rel="noopener noreferrer">
            App Store<ArrowUpRight/></a> : !preview && <span className="projection-status">{room.status}</span>}
        </div>
      </div>
    </section>
    <section id="story" ref={host} hidden={grid && !moving} inert={locked} aria-label={ja?"アプリ紹介":"App tour"}>
      <div id="theatre">
        <div className="lightshaft" aria-hidden="true"/>
        <div id="well" aria-hidden="true"><div className="disc"><i/><i/><i/></div></div>
        <button type="button" id="hero" aria-label={preview?room.name:tour.chapters[0].title}
          aria-haspopup={preview?undefined:"dialog"} onClick={event=>preview?details():open({...clock.current.current(),trigger:event.currentTarget})}>
          <span id="chassis">
            <span className="wire"/>
            <span className="panel">
              <span id="frames" key={room.slug}>
                {preview ? <span className="signal-preview">
                  <img draggable="false" src={asset(room.entranceIcon)} alt="" width="180" height="180"/>
                  {room.name}<small>{preview}</small>
                </span> : tour.chapters.map(({screen,film,poster},i)=>
                  <span key={screen} hidden={i!==0} className="projection-page">
                    <img draggable="false" alt="" src={poster ?? screens[screen].src}/>
                    {film && <video preload="none" playsInline muted aria-hidden="true" onError={e=>{e.currentTarget.hidden=true;}}/>}
                  </span>
                )}
              </span>
              <i id="touch" hidden/>
            </span>
            <span id="scan"/>
          </span>
        </button>
        <div id="dust" aria-hidden="true"/>
      </div>
      <p id="subtitle">{tour.chapters[0].cues[0][1]}</p>
      {!preview && <>
        <div id="scenes" role="group" aria-label={ja?"場面を選ぶ":"Choose a scene"}>
          {tour.chapters.map(({screen,title,action,poster},i)=>
            <button type="button" key={screen} aria-pressed={i===0} onClick={()=>clock.current.jump(i)}>
              <span className="mark"/><img alt="" draggable="false" src={poster ?? screens[screen].src}/>
              <span className="label"><b>{title}</b><span>{action}</span></span>
            </button>
          )}
        </div>
        <div id="controls">
          {toggle}
          <span id="stamp">0:00</span>
          <div className="track"><input id="playhead" type="range" min="0" max={tour.total} step=".01" defaultValue="0"
            aria-label={ja?"紹介の再生位置":"Playback position"} onInput={e=>{
              clock.current.seek(e.currentTarget.valueAsNumber);
              setPaused(true);
            }}/></div>
          <span>{timeLabel(Math.round(tour.total))}</span>
          <button type="button" aria-label={ja?"最初から投影":"Restart tour"} onClick={()=>{
            clock.current.replay();
            setPaused(false);
          }}><RotateCcw/></button>
        </div>
      </>}
    </section>
    {(grid || moving) && <ScreenGrid key={room.slug} {...{screens,open,ja}} moving={locked} chapters={tour.chapters}/>}
    {moving && <canvas className="projection-transfer" aria-hidden="true" ref={canvas}/>}
  </>;
}
