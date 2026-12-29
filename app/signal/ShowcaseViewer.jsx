"use client";

/* eslint-disable @next/next/no-img-element -- Local screenshots in the static export. */
import { useEffect, useEffectEvent, useId, useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ChevronRight, CirclePlay, LayoutGrid, Pause, Play, RotateCcw, X } from "lucide-react";
import { flushSync } from "react-dom";
import { asset } from "../museum/museum.js";
import { createViewerTransfer } from "./transfer";
import "./ShowcaseViewer.css";

const reducedMotion=()=>window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function ScreenIndex({room, screens, order, chapters, ja, titleId, select}) {
  return <section className="showcase-index">
    <h2 id={titleId}>{room.name}{ja ? " の画面一覧" : " screens"}</h2>
    <ul>
      {order.map(i => {
        const screen = screens[i];
        const chapter = chapters.find(item => item.screen === i);
        const label = chapter?.gridTitle ?? chapter?.title ?? screen.title ?? screen.caption;
        const info = chapter?.gridAction ?? chapter?.action ?? (screen.title ? screen.caption : screen.description);
        return <li key={screen.src}>
          <button type="button" className="showcase-row" onClick={()=>select({screen:i})}>
            <img src={screen.src} alt="" width="30" height="65" draggable="false"/>
            <span>{label}<small>{info}</small></span>
            <ChevronRight aria-hidden="true" size={17}/>
          </button>
          {chapter?.film && <button type="button" className="showcase-demo"
            aria-label={ja ? chapter.title+"の実演動画を見る" : "Watch demo for "+chapter.title}
            onClick={()=>select({screen:i,clipTime:0})}><CirclePlay size={23}/></button>}
        </li>;
      })}
    </ul>
  </section>;
}

function Preview({children}) {
  return <div className="showcase-pod">
    <div className="showcase-device">{children}</div>
    <span aria-hidden="true" className="showcase-emitter"><i/><i/><i/></span>
  </div>;
}

function Demo({chapter, offset, screen, films, select, ja, closing}) {
  const player = useRef(null);
  const [status, setStatus] = useState("loading");
  const failed = status === "error";
  const pending = status !== "ready";
  const [time, setTime] = useState(offset);
  const [duration, setDuration] = useState(chapter.length ?? 0);
  const [playing, setPlaying] = useState(false);
  const atEnd = duration > 0 && time >= duration;
  const playLabel = playing ? (ja ? "一時停止" : "Pause") : atEnd ? (ja ? "もう一度" : "Replay") : (ja ? "再生" : "Play");

  useEffect(()=>{
    const video = player.current;
    const pauseHidden = () => { if (document.hidden) video.pause(); };
    document.addEventListener("visibilitychange", pauseHidden);
    return () => {
      document.removeEventListener("visibilitychange", pauseHidden);
      video.pause();
    };
  },[]);

  useLayoutEffect(()=>{
    if (closing) player.current?.pause();
  },[closing]);

  function play(video) {
    video.play().catch(()=>{ if (video.paused) setPlaying(false); });
  }
  function ready(event) {
    if (status !== "loading") return;
    const video = event.currentTarget;
    if (Number.isFinite(video.duration)) setDuration(video.duration);
    const start = offset >= video.duration - .001 ? 0 : Math.max(0, offset);
    video.currentTime = start;
    setTime(start);
    setStatus("ready");
    if (!closing && !document.hidden && !reducedMotion()) play(video);
  }
  function toggle() {
    const video = player.current;
    if (!video.paused) return video.pause();
    if (video.ended) video.currentTime = 0;
    play(video);
  }
  function seek(seconds) {
    const video = player.current;
    video.pause();
    video.currentTime = seconds;
    setTime(seconds);
  }
  return <>
    <div className="showcase-preview">
      <Preview>
        {failed ? <img src={screen.src} alt={screen.alt}/> :
          <button className="showcase-movie" type="button" disabled={pending} onClick={toggle} aria-label={playLabel}>
            <video ref={player} muted playsInline preload="auto" src={chapter.film} poster={chapter.poster ?? screen.src}
              onLoadedMetadata={ready} onTimeUpdate={e=>setTime(e.currentTarget.currentTime)}
              onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onEnded={()=>setPlaying(false)}
              onError={()=>setStatus("error")}/>
          </button>}
      </Preview>
    </div>
    <div className="showcase-controls">
      {films.length > 1 && <div className="showcase-films">
        {films.map(item=><button key={item.film} type="button" aria-pressed={item===chapter}
          disabled={item===chapter && pending}
          onClick={()=>{if (item === chapter) {seek(0); play(player.current);} else select({screen:item.screen,clipTime:0});}}>
          {item.title}
        </button>)}
      </div>}
      {failed ? <p role="status">{ja ? "動画を読み込めませんでした。" : "The video could not be loaded."}</p> :
        <div className="showcase-transport">
          <button type="button" disabled={pending} aria-label={playLabel} onClick={toggle}>
            {playing ? <Pause size={18}/> : atEnd ? <RotateCcw size={18}/> : <Play size={18}/>}
          </button>
          <input type="range" disabled={pending} min="0" max={duration || 1} step="0.01" value={time}
            aria-label={ja ? "再生位置" : "Playback position"} onChange={e=>seek(Number(e.target.value))}/>
          <span>{pending ? (ja ? "読み込み中" : "Loading…") : time.toFixed(1)+" / "+duration.toFixed(1)+(ja ? " 秒" : " s")}</span>
          <button type="button" disabled={pending} aria-label={ja ? "最初に戻す" : "Rewind"} onClick={()=>seek(0)}><RotateCcw size={18}/></button>
        </div>}
      <button type="button" className="showcase-link" onClick={()=>select({screen:chapter.screen})}>
        <ArrowLeft size={16}/>{ja ? "画面に戻る" : "Back to screenshot"}
      </button>
    </div>
  </>;
}

export default function ShowcaseViewer({room, screens, chapters, lang, stageRef, light, initial, onClose}) {
  const dialog = useRef(null);
  const body = useRef(null);
  const canvas = useRef(null);
  const transfer = useRef(null);
  const [phase,setPhase] = useState(()=>initial.index && !reducedMotion() ? "opening" : "ready");
  const moving = phase !== "ready";
  const closing = phase === "closing";
  const touch = useRef(null);
  const titleId = useId();
  const [view, select] = useState(initial);
  const ja = lang === "ja";
  const screen = screens[view.screen];
  const chapter = chapters.find(item => item.screen === view.screen);
  const movie = !!chapter?.film && Number.isFinite(view.clipTime);
  const films = chapters.filter(item => item.film);
  // Keep the four projected screens in tour order, then show the remaining gallery.
  const order = [...new Set([...chapters.map(item=>item.screen), ...screens.keys()])].filter(i=>screens[i]);
  const position = order.indexOf(view.screen);
  const label = chapter?.title ?? screen?.title ?? screen?.caption;

  useLayoutEffect(()=>{
    const element = dialog.current;
    const previous = initial.trigger ?? document.activeElement;
    element.showModal();
    return ()=>{
      element.close();
      previous?.focus({preventScroll:true});
    };
  },[initial.trigger]);
  useLayoutEffect(()=>{
    body.current.scrollTop = 0;
    if (!dialog.current.contains(document.activeElement)) dialog.current.querySelector("button").focus({preventScroll:true});
  },[view]);

  // Keep the native modal in the top layer until the light is back in the
  // room. A settled close measures the current scroll position or preview.
  const finish=useEffectEvent(open=>{
    if (open) flushSync(()=>setPhase("ready"));
    else onClose();
  });
  useLayoutEffect(()=>{
    if (!moving) return;
    const animation=createViewerTransfer(stageRef.current,dialog.current,canvas.current,light,finish);
    transfer.current=animation;
    return ()=>{
      animation.dispose();
      transfer.current=null;
    };
  },[moving,stageRef,light]);
  useLayoutEffect(()=>transfer.current?.aim(!closing),[moving,closing]);

  function close() {
    if (initial.index && !reducedMotion()) setPhase("closing");
    else onClose();
  }
  function move(step) {
    if (moving) return;
    if (movie) {
      if (films.length < 2) return;
      const next = films[(films.indexOf(chapter) + step + films.length) % films.length];
      select({screen:next.screen, clipTime:0});
    } else select({screen:order[(position + step + order.length) % order.length]});
  }
  function keys(e) {
    if (!screen || e.altKey || e.metaKey || e.ctrlKey || e.target.tagName === "INPUT") return;
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      move(e.key === "ArrowLeft" ? -1 : 1);
    }
  }
  function swipe(e) {
    const start = touch.current;
    touch.current = null;
    if (start?.id !== e.pointerId) return;
    const dx = e.clientX - start.x;
    if (Math.abs(dx) > Math.max(32, Math.abs(e.clientY - start.y) * 1.3)) move(dx < 0 ? 1 : -1);
  }

  return <dialog className="showcase-viewer" ref={dialog} aria-labelledby={titleId}
    data-collection={initial.index} data-mode={!screen ? "index" : movie ? "movie" : "image"} onKeyDown={keys}
    onCancel={e=>{e.preventDefault(); close();}} onClick={e=>{if (e.target === e.currentTarget) close();}}>
    <div className="showcase-shell">
      <button type="button" className="showcase-close" onClick={close} aria-label={ja ? "閉じる" : "Close"}><X size={22}/></button>
      <div className="showcase-body" ref={body} inert={moving}>
        {!screen ? <ScreenIndex {...{room, screens, order, chapters, ja, titleId, select}}/> :
          <section className="showcase-content">
            <div className="showcase-explain" aria-live="polite" aria-atomic="true">
              <div className="showcase-label"><img src={asset(room.entranceIcon)} alt="" width="32" height="32"/>{room.name}</div>
              <h2 id={titleId}>{movie ? label : chapter?.gridTitle ?? label}</h2>
              <p>{movie ? chapter.action : screen.description}{movie && !ja && <small> · Japanese demo</small>}</p>
            </div>
            {movie ? <Demo key={chapter.film} {...{chapter, screen, films, select, ja}} offset={view.clipTime} closing={closing}/> : <>
              <div className="showcase-preview" onPointerDown={e=>{
                if (!e.isPrimary || e.button !== 0) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                touch.current = {id:e.pointerId, x:e.clientX, y:e.clientY};
              }} onPointerCancel={()=>{touch.current=null;}} onPointerUp={swipe}>
                <Preview><img key={screen.src} src={screen.src} alt={screen.alt} draggable="false"/></Preview>
              </div>
              <div className="showcase-controls">
                <div className="showcase-pages">
                  <button type="button" aria-label={ja ? "前の画面" : "Previous screen"} onClick={()=>move(-1)}><ArrowLeft size={19}/></button>
                  <span>{position+1} / {order.length}</span>
                  <button type="button" aria-label={ja ? "次の画面" : "Next screen"} onClick={()=>move(1)}><ArrowRight size={19}/></button>
                  <button type="button" className="showcase-link" onClick={()=>select({index:true})}>
                    <LayoutGrid size={16}/>{ja ? "画面一覧" : "All screens"}
                  </button>
                </div>
                {chapter?.film && <button type="button" className="showcase-link" onClick={()=>select({screen:view.screen,clipTime:0})}>
                  <CirclePlay size={19}/>{ja ? "実演動画を見る" : "Watch demo"}{chapter.gridTitle && " · "+chapter.title}
                </button>}
              </div>
            </>}
          </section>}
      </div>
    </div>
    {moving && <canvas className="projection-transfer" ref={canvas} aria-hidden="true"/>}
  </dialog>;
}
