"use client";

/* eslint-disable @next/next/no-img-element -- Local screenshots in the static export. */
import { useId, useRef } from "react";
import { ArrowUpRight, ChevronDown, ChevronLeft, ChevronRight, Maximize2, X } from "lucide-react";
import { asset, guideLinks } from "../museum/museum.js";
import useProjectionDialog from "./useProjectionDialog";
import "./SignalDetails.css";

const number = i => String(i).padStart(2, "0");

function ScreenControls({ screens, frame, setFrame, lang, moving }) {
  const prev = (frame + screens.length - 1) % screens.length;
  const next = (frame + 1) % screens.length;
  return <div className="signal-pager" inert={moving}>
    <button type="button" aria-label={lang === "ja" ? "前の画面" : "Previous screen"} onClick={()=>setFrame(prev)}>
      <ChevronLeft size={20}/>
    </button>
    <span>{number(frame+1)} <i>/</i> {number(screens.length)}</span>
    <button type="button" aria-label={lang === "ja" ? "次の画面" : "Next screen"} onClick={()=>setFrame(next)}>
      <ChevronRight size={20}/>
    </button>
  </div>;
}

export function Magnifier({screen, onClose, stageRef, light, trigger, ...controls}) {
  const touch = useRef(null);
  const {dialogProps,canvas,moving,close}=useProjectionDialog({stageRef,light,trigger,onClose});
  function move(delta) {
    if (!moving) controls.setFrame((controls.frame+delta+controls.screens.length)%controls.screens.length);
  }
  return <dialog className="signal-magnifier" {...dialogProps} aria-label={screen.alt}
      onKeyDown={e=>{
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          move(e.key === "ArrowLeft" ? -1 : 1);
        }
      }}>
    <button className="signal-zoom-close" type="button" aria-label={controls.lang==="ja"?"閉じる":"Close"}
      onClick={close}><X/></button>
    <img data-projection-screen="" inert={moving} src={screen.src} alt={screen.alt} draggable="false"
      onPointerDown={e=>{
        if(!e.isPrimary) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        touch.current=[e.clientX,e.clientY];
      }}
      onPointerCancel={()=>{touch.current=null;}}
      onPointerUp={e=>{
        if(!touch.current || !e.isPrimary) return;
        const [x,y] = touch.current;
        touch.current=null;
        const dx=e.clientX-x;
        if(Math.abs(dx)>Math.max(32,Math.abs(e.clientY-y)*1.3)) move(dx<0 ? 1 : -1);
      }}/>
    <ScreenControls {...controls} moving={moving}/>
    {moving && <canvas className="projection-transfer" ref={canvas} aria-hidden="true"/>}
  </dialog>;
}

function Overview({product, ja}) {
  return <>
    <h2>{product.tagline}</h2>
    <p>{product.summary}</p>
    <details className="signal-facts" onToggle={e=>{
      if(e.currentTarget.open) e.currentTarget.scrollIntoView({block:"nearest"});
    }}>
      <summary>{ja?"基本情報":"App information"} <ChevronDown size={16} aria-hidden="true"/></summary>
      <ul>{product.facts.map(fact=><li key={fact}>{fact}</li>)}</ul>
      {product.guide && <a href={product.guide.href} target="_blank" rel="noopener noreferrer">
        {product.guide.label} <ArrowUpRight size={16}/></a>}
    </details>
  </>;
}

function Features({features, active, onChange}) {
  const id=useId();
  return <div className="signal-features">
    {features.map(({title,body}, i)=>
      <div key={title}>
        <button type="button" aria-expanded={active===i} aria-controls={id+i}
          onClick={()=>onChange(i===active ? -1 : i)}>
          <span aria-hidden="true">{number(i+1)}</span>{title}<ChevronDown size={16} aria-hidden="true"/>
        </button>
        <p hidden={active!==i} id={id+i}>{body}</p>
      </div>)}
  </div>;
}

export default function SignalDetails({room, product, pendingSummary, copy, lang, view, show, screens, frame, setFrame,
  feature, setFeature, openGuide, zoom, headingRef, switching}) {
  const ja=lang==="ja";
  const screen=screens[frame];
  const tabs=[
    ["overview",copy.details],
    ["features",ja?"主な機能":"Features"],
    ["screens",ja?"アプリ画面":"Screenshots"],
  ];
  return <article className="signal-detail" aria-label={room.name} inert={switching}>
    <header>
      <h1 ref={headingRef} tabIndex={-1}>
        <img src={asset(room.entranceIcon)} alt="" width="62" height="62" />{room.name}
      </h1>
    </header>
    {!product ? <div className="signal-info">
      <h2>{room.previewStatus}</h2>
      <p>{pendingSummary}</p>
    </div> : <>
      <nav aria-label={ja?"紹介内容":"Explore this app"} className="signal-sections">
        {tabs.map(([key,text])=>
          <button type="button" key={key} aria-pressed={key===view} onClick={()=>show(key)}>{text}</button>)}
      </nav>
      <div className="signal-info" key={view}>
        {view==="overview" && <Overview product={product} ja={ja}/>}
        {view==="features" && <Features features={product.features} active={feature} onChange={setFeature}/>}
        {view==="screens" && screen && <>
          <div aria-live="polite" aria-atomic="true" key={screen.src}>
            <h2>{screen.caption}</h2>
            <p>{screen.description}</p>
          </div>
          {product.notice && <small>{product.notice}</small>}
          <div className="signal-browse">
            <ScreenControls {...{screens,frame,setFrame,lang}}/>
            <button type="button" onClick={zoom} aria-haspopup="dialog">
              <Maximize2 size={15} aria-hidden="true"/>{ja?"拡大する":"Enlarge"}
            </button>
          </div>
        </>}
      </div>
      <footer>
        {room.store ? <a className="signal-store" href={room.store} target="_blank" rel="noopener noreferrer">
          {copy.appStore}<ArrowUpRight size={17} aria-hidden="true" /></a>
        : <span className="signal-status">{room.status ?? copy.inDevelopment}</span>}
        <nav aria-label={copy.appGuide}>
          {guideLinks(room,copy).map(link=>
            <a key={link.kind} href={link.href} aria-haspopup="dialog"
              onClick={event=>openGuide(event,link)}>{link.label}</a>)}
        </nav>
      </footer>
    </>}
  </article>;
}
