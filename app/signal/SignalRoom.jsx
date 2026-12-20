"use client";

/* eslint-disable @next/next/no-img-element -- pre-sized, locally exported app screenshots */
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, X } from "lucide-react";
import { asset, galleryFor } from "../museum/museum";
import { museumCopy } from "../museum/copy";
import Particles from "./Particles";
import SignalHud from "./SignalHud";
import SignalDetails from "./SignalDetails";
import "./SignalRoom.css";

const themes = {
  leafia:     { accent:"#36f8ff", light:"#00efff", hue:0,   ja:["観葉植物のお世話を、","もっと簡単に。"] },
  widgetplay: { accent:"#c3a2ff", light:"#a484ff", hue:43,  ja:["ホーム画面で遊べる、","9つのゲーム。"] },
  loadnote:   { accent:"#7affbf", light:"#43ff97", hue:-47, ja:["トレーニングの","重量と回数を記録。"] },
  studyseed:  { accent:"#ffda95", light:"#ffbd51", hue:187 },
  yolkaboo:   { accent:"#ffab83", light:"#ff8154", hue:143, ja:["たまごを運ぶ、","横スクロールレース。"] },
};
const anchor = room => "#exhibition-" + room.slug;

function AppMenu({rooms, current, lang, copy, languagePath, choose, close}) {
  const ref = useRef(null);
  useEffect(()=>{
    const dialog=ref.current;
    const previous=document.activeElement;
    dialog.showModal();
    return ()=>previous?.focus({preventScroll:true});
  },[]);
  return (
    <dialog className="signal-menu" ref={ref} aria-labelledby="signal-list"
      onClose={close} onClick={e=>{ if(e.target===e.currentTarget) ref.current.close(); }}>
      <section>
        <header>
          <h2 id="signal-list">{lang==="ja"?"アプリ一覧":"All apps"}</h2>
          <button type="button" onClick={()=>ref.current.close()} aria-label={copy.closeGuide}><X /></button>
        </header>
        {rooms.map((room,i)=>
          <button className="signal-option" key={room.id} type="button" aria-current={room.id===current.id}
            onClick={()=>choose(i)}>
            <img src={asset(room.entranceIcon)} width="50" height="50" alt=""/>
            <span>{room.name}<small>{room.summary}</small></span>
            {room===current ? <Check aria-hidden="true"/> : <ArrowRight aria-hidden="true"/>}
          </button>
        )}
        <a className="signal-language" href={languagePath+anchor(current)} hrefLang={copy.alternateLanguage}>
          {copy.switchLanguage} <ArrowUpRight aria-hidden="true" size={16} />
        </a>
      </section>
    </dialog>
  );
}

function Phone({room, inspect, label}) {
  return (
    <div className="signal-device">
      <div className="signal-emitter" aria-hidden="true"><i/><i/><i/><i/></div>
      <button type="button" className="signal-phone" onClick={inspect} aria-label={room.name+" · "+label}
        aria-haspopup="dialog">
        <span className="signal-glass">
          {room.phone ? (
            <img className="signal-screen" draggable="false" src={asset(room.phone)} width="736" height="1600"
              fetchPriority="high" alt="" />
          ) : (
            <span className="signal-preview">
              <img draggable="false" src={asset(room.entranceIcon)} alt="" width="180" height="180"/>
              {room.name}
              <small>{room.previewStatus}</small>
            </span>
          )}
          {room.slug!=="widgetplay" && <i className="signal-lens" />}
        </span>
      </button>
    </div>
  );
}

export default function SignalRoom({language, alternateLanguagePath, profiles, documents}) {
  const rooms = useMemo(()=>galleryFor(language,profiles),[language,profiles]);
  const [selected, setSelected] = useState(0);
  const [sequence, setSequence] = useState(0);
  const [overlay, setOverlay] = useState(null);
  const tabs=useRef([]);
  const touch=useRef(null);
  const ignoreClick=useRef(false);
  const room=rooms[selected];
  const copy=museumCopy[language];
  const theme=themes[room.slug];
  const ja=language==="ja";
  const label=ja ? "アプリ一覧" : "All apps";
  const inspect=()=>setOverlay("details");

  function choose(index) {
    const i=(index+rooms.length)%rooms.length;
    setSelected(i);
    setSequence(v=>v+1);
    setOverlay(null);
    if(location.hash!==anchor(rooms[i])) history.replaceState(history.state,"",anchor(rooms[i]));
  }
  useEffect(()=>{
    const follow=()=>{
      const index=rooms.findIndex(item=>anchor(item)===location.hash);
      setSelected(Math.max(0,index));
      setOverlay(null);
    };
    follow();
    window.addEventListener("hashchange",follow);
    return ()=>window.removeEventListener("hashchange",follow);
  },[rooms]);
  useEffect(()=>{
    if(overlay) return;
    const keys=e=>{
      if(e.altKey||e.ctrlKey||e.metaKey||e.defaultPrevented) return;
      if(e.key==="ArrowLeft"||e.key==="ArrowRight") {
        e.preventDefault();
        const next=(selected+(e.key==="ArrowLeft"?-1:1)+rooms.length)%rooms.length;
        if(tabs.current.includes(e.target)) tabs.current[next].focus({preventScroll:true});
        choose(next);
      }
    };
    window.addEventListener("keydown",keys);
    return ()=>window.removeEventListener("keydown",keys);
  });
  function down(e) {
    ignoreClick.current=false;
    if(e.isPrimary && e.pointerType!=="mouse" && !overlay)
      touch.current={id:e.pointerId,x:e.clientX,y:e.clientY};
  }
  function up(e) {
    const start=touch.current;
    touch.current=null;
    if(!start||start.id!==e.pointerId||overlay) return;
    const dx=e.clientX-start.x,dy=e.clientY-start.y;
    if(Math.abs(dx)>Math.max(40,1.4*Math.abs(dy))) {
      ignoreClick.current=true;
      choose(selected+(dx<0?1:-1));
    }
  }
  return (
    <div className="signal-root" lang={language} data-room={room.slug}
      style={{"--signal-accent":theme.accent,"--room-hue":theme.hue+"deg"}}>
      <section className="signal-stage" aria-label={copy.title} onPointerDown={down} onPointerUp={up}
        onPointerCancel={()=>{touch.current=null;}}
        onClickCapture={e=>{if(ignoreClick.current && e.detail) {e.preventDefault();e.stopPropagation();ignoreClick.current=false;}}}>
        <div className="signal-room" aria-hidden="true"/>
        <div className="signal-hud-wrap" aria-hidden="true">
          <SignalHud slug={room.slug} lang={language} key={room.slug}/>
        </div>
        <Particles slug={room.slug} tint={theme.light} sequence={sequence} paused={!!overlay}/>
        <div className="signal-pass" key={room.slug+sequence} aria-hidden="true"/>
        <header className="signal-header">
          <button type="button" className="signal-brand" onClick={()=>choose(0)} aria-label={"ivy develop · "+copy.title}>ivy develop</button>
          <button type="button" className="signal-list" aria-haspopup="dialog" aria-expanded={overlay==="list"}
            onClick={()=>setOverlay("list")}>{label}<span aria-hidden="true"/></button>
        </header>
        <div className="signal-story">
          <div key={room.slug} aria-live="polite" aria-atomic="true">
            <h1>{room.name}</h1>
            <p>{ja && theme.ja ? theme.ja.map(line=><span key={line}>{line}</span>) : room.summary}</p>
          </div>
          <button type="button" className="signal-read" onClick={inspect} aria-haspopup="dialog">
            {ja?"詳しく見る":"View details"}<ArrowUpRight size={22} strokeWidth={1.35} aria-hidden="true"/>
          </button>
        </div>
        <Phone key={room.slug} room={room} inspect={inspect} label={copy.viewScreen}/>
        <nav className="signal-nav" aria-label={label}>
          <button type="button" className="signal-arrow" aria-label={copy.previous} onClick={()=>choose(selected-1)}>
            <ArrowLeft aria-hidden="true" strokeWidth={1.15}/></button>
          {rooms.map((item,i)=>
            <button className="signal-tab" type="button" key={item.slug} ref={node=>{tabs.current[i]=node;}} aria-pressed={selected===i}
              onClick={()=>choose(i)} aria-label={item.name}>
              <img src={asset(item.entranceIcon)} width="44" height="44" alt="" draggable="false"/>
              <span>{item.name}</span>
            </button>
          )}
          <button type="button" className="signal-arrow" aria-label={copy.next} onClick={()=>choose(selected+1)}>
            <ArrowRight aria-hidden="true" strokeWidth={1.15}/></button>
        </nav>
      </section>
      {overlay==="list" && <AppMenu rooms={rooms} current={room} lang={language}
        copy={copy} languagePath={alternateLanguagePath} choose={choose} close={()=>setOverlay(null)}/>}
      {overlay==="details" && <SignalDetails room={room} copy={copy} lang={language}
        documents={documents[room.id]} onClose={()=>setOverlay(null)}/>}
    </div>
  );
}
