"use client";

/* eslint-disable @next/next/no-img-element -- pre-sized, locally exported app screenshots */
import { flushSync } from "react-dom";
import { useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, LayoutGrid, X } from "lucide-react";
import { asset, galleryFor } from "../museum/museum";
import { museumCopy } from "../museum/copy";
import Particles from "./Particles";
import SignalHud from "./SignalHud";
import { GuideDialog } from "../museum/GuideDialog";
import { detailScreens, readRoomLocation, roomPath } from "./detail-model";
import SignalDetails, { Magnifier } from "./SignalDetails";
import { createAppTransfer } from "./transfer";
import "./SignalRoom.css";
import Showcase from "./Showcase";
import ShowcaseViewer from "./ShowcaseViewer";
import { createTour, showcaseScreens } from "./tour";

const themes = {
  leafia:     { accent:"#36f8ff", light:"#00efff", hue:0,   ja:["水やりや肥料の予定と記録を、","鉢ごとに管理。"], en:["Water and feed each plant","on its own schedule."] },
  widgetplay: { accent:"#c3a2ff", light:"#a484ff", hue:43,  ja:["ホーム画面で遊べる、","9つのゲーム。"], en:["Nine games, right on","your Home Screen."] },
  loadnote:   { accent:"#7affbf", light:"#43ff97", hue:-47, ja:["筋トレの重量と回数を記録し、","種目ごとの伸びを確認。"], en:["Log weights and reps.","Track each lift over time."] },
  studyseed:  { accent:"#ffda95", light:"#ffbd51", hue:187 },
  yolkaboo:   { accent:"#ffab83", light:"#ff8154", hue:143, ja:["たまごを運ぶ、","横スクロールレース。"], en:["Race across the hills.","Keep the egg on board."] },
};

function AppMenu({rooms, current, lang, copy, languagePath, choose, close}) {
  const ref = useRef(null);
  useEffect(()=>{
    const dialog=ref.current;
    const previous=document.activeElement;
    if(!dialog.open) dialog.showModal();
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
        <a className="signal-language" href={languagePath} hrefLang={copy.alternateLanguage}>
          {copy.switchLanguage} <ArrowUpRight aria-hidden="true" size={16} />
        </a>
      </section>
    </dialog>
  );
}

function Phone({room, inspect, label, shot, magnify, switching}) {
  // A phone assembled by the transfer is already in its final pose. Only
  // direct detail loads need the standalone entrance animation.
  const [intro]=useState(!switching);
  return (
    <div className="signal-device" inert={switching}>
      <div className="signal-emitter" aria-hidden="true"><i/><i/><i/><i/></div>
      <button type="button" className="signal-phone" style={intro ? undefined : {animation:"none"}} onClick={inspect} aria-label={room.name+" · "+label}
        aria-haspopup={magnify?"dialog":undefined}>
        <span className="signal-glass">
          {room.phone ? (
            <img className="signal-screen" key={shot?.src ?? room.phone} draggable="false" src={shot?.src ?? asset(room.phone)} width="736" height="1600"
              fetchPriority="high" alt={shot?.alt ?? ""} />
          ) : (
            <span className="signal-preview">
              <img draggable="false" src={asset(room.entranceIcon)} alt="" width="180" height="180"/>
              {room.name}
              <small>{room.previewStatus}</small>
            </span>
          )}
          {!shot && room.slug!=="widgetplay" && <i className="signal-lens" />}
        </span>
      </button>
    </div>
  );
}

// Map each feature to its closest screen in the existing localized gallery.
const featureImages = {
  leafia: [0,2,3,1],
  widgetplay: [0,2,1,3],
  loadnote: [0,1,0],
  yolkaboo: [0,1,4],
};

export default function SignalRoom({language, initialDetail="", profiles, documents}) {
  const rooms=useMemo(()=>galleryFor(language,profiles),[language,profiles]);
  const [{selected,view}, setLocation]=useState(()=>({
    selected:Math.max(0,rooms.findIndex(r=>r.slug===initialDetail)),
    view:initialDetail ? "overview" : null,
  }));
  const [flight,setFlight]=useState(null);
  const canvas=useRef(null);
  const transfer=useRef(null);
  const layoutTransfer=useRef(null);
  const stageRef=useRef(null);
  const active=flight?.target.selected ?? selected;
  const activeView=flight ? flight.target.view : view;
  const bookmark=useRef(null);
  const switching=!!flight;
  const [frame,setFrame]=useState(0);
  const [feature,setFeature]=useState(0);
  const [sequence,setSequence]=useState(0);
  const [overlay,setOverlay]=useState(null);
  const [gridMode,setGridMode]=useState(false);
  const [paused,setPaused]=useState(false);
  useEffect(()=>{
    const reduced=matchMedia("(prefers-reduced-motion: reduce)");
    const update=()=>{
      if (reduced.matches) {
        setPaused(true);
        setGridMode(true);
      }
    };
    update();
    reduced.addEventListener("change",update);
    return ()=>reduced.removeEventListener("change",update);
  },[]);
  const tabs=useRef([]);
  const touch=useRef(null);
  const ignoreClick=useRef(false);
  const headingRef=useRef(null);
  const readRef=useRef(null);
  const focusAfterMove=useRef(false);
  const room=rooms[selected];
  const { product, pendingSummary }=profiles[room.id];
  const screens=useMemo(()=>detailScreens(room,product,language),[room,product,language]);
  const grid=gridMode && !!product;
  const gallery=useMemo(()=>showcaseScreens(room,screens,language),[room,screens,language]);
  const tour=useMemo(()=>createTour(room,language,pendingSummary),[room,language,pendingSummary]);
  const cover=room.slug==="leafia" && language==="en" ? product.screenshots[0] : null;
  const featureFrame=featureImages[room.slug]?.[feature];
  const shot=view==="screens" ? screens[frame] : view==="features" ? screens[featureFrame] : null;
  const copy=museumCopy[language];
  const theme=themes[room.slug];
  const nextTheme=themes[rooms[active].slug];
  const ja=language==="ja";
  const label=ja ? "アプリ一覧" : "All apps";
  const zoom=event=>setOverlay({zoom:true,trigger:event.currentTarget});
  const viewer=!!overlay?.index || overlay?.screen!=null;
  const advance=step=>setFrame(i=>(i+step+screens.length)%screens.length);

  // Enter the detail once. Switching sections updates that history entry so
  // Back always leaves the detail, irrespective of how many screens were seen.
  function afterLayout(open) {
    // Measure the settled tour or grid. Only the last request should open.
    if (layoutTransfer.current) layoutTransfer.current.after=open;
    else open();
  }
  function show(section) {
    const next=product ? section : "overview";
    const path=roomPath(language,room.slug,next);
    if(!view) history.pushState({fromSignal:room.slug},"",path);
    else history.replaceState({fromSignal:history.state?.fromSignal},"",path);
    navigate({selected,view:next});
  }
  function applyLocation(target) {
    setLocation(target);
    if (target.selected!==selected) {
      setFrame(0);
      setFeature(0);
    }
  }
  function closeDetails() {
    if (!activeView) return;
    const slug=rooms[active].slug;
    if(history.state?.fromSignal===slug) {
      history.back();
      return;
    }
    history.replaceState(null,"",roomPath(language,slug,null));
    navigate({selected:active,view:null});
  }
  function inspectPhone(event) {
    if(view==="screens") return zoom(event);
    if(view && !product) return closeDetails();
    if(view==="features" && shot) setFrame(featureFrame);
    show("screens");
  }
  function openGuide(event,link) {
    if(!documents[room.id]?.[link.kind] || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    setOverlay({ ...link,trigger:event.currentTarget });
  }
  // Navigation and the room respond immediately. Leave the actual phone in
  // place until it has broken into light, then measure its replacement.
  function choose(index) {
    const i=(index+rooms.length)%rooms.length;
    setOverlay(null);
    if (flight && i===active) return;
    const target={selected:i,view:activeView ? "overview" : null};
    const fromSignal=history.state?.fromSignal;
    history.replaceState(fromSignal && fromSignal===rooms[i].slug ? {fromSignal} : null,"",roomPath(language,rooms[i].slug,target.view));
    setSequence(v=>v+1);
    navigate(target);
  }
  function navigate(target) {
    const {selected:i,view:section}=target;
    // Browsers can fire both popstate and hashchange for a single Back.
    if (i===active && section===activeView) return;
    const crossing=!!section!==!!activeView;
    if (crossing) focusAfterMove.current=true;
    if ((!switching && !crossing && i===selected) || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setFlight(null);
      applyLocation(target);
      return;
    }
    const distance=(i-active+rooms.length)%rooms.length;
    const forward=crossing ? !!section : distance<=rooms.length/2;
    setFlight({target,direction:forward ? 1 : -1,crossing:crossing || flight?.crossing});
  }
  const swap=useEffectEvent(()=>{
    // The new DOM must be ready to measure before painting this frame.
    flushSync(()=>applyLocation(flight.target));
  });
  const launch=useEffectEvent(()=>createAppTransfer(canvas.current,theme.light,nextTheme.light,
    flight.direction,swap,()=>setFlight(null)));
  useLayoutEffect(()=>{
    if (!switching) return;
    const animation=launch();
    transfer.current=animation;
    return ()=>{
      animation.dispose();
      transfer.current=null;
    };
  },[switching]);
  // A change of view can move every phone without changing the light color.
  useLayoutEffect(()=>transfer.current?.redirect(nextTheme.light),[flight,nextTheme.light]);
  const followHistory=useEffectEvent(initial=>{
    const target=readRoomLocation(rooms,location);
    if (target.selected===active && target.view===activeView) return;
    // Restore a direct URL without replaying a transition from the default app.
    if (initial) applyLocation(target);
    else {
      setOverlay(null);
      navigate(target);
    }
  });
  useEffect(()=>{
    if (location.hash) queueMicrotask(()=>followHistory(true));
    const follow=()=>followHistory(false);
    window.addEventListener("popstate",follow);
    window.addEventListener("hashchange",follow);
    return ()=>{
      window.removeEventListener("popstate",follow);
      window.removeEventListener("hashchange",follow);
    };
  },[rooms]);
  useEffect(()=>{
    if (switching || overlay || !focusAfterMove.current) return;
    focusAfterMove.current=false;
    (view ? headingRef : readRef).current?.focus({preventScroll:true});
  },[view,switching,overlay]);
  useEffect(()=>{
    document.title=view ? room.name+" — "+(product?.tagline ?? room.previewStatus)
      : "ivy develop | "+(ja?"iPhoneアプリの作品集":"A collection of iPhone apps");
  },[view,room,product,ja]);
  useEffect(()=>{
    if(overlay) return;
    const keys=e=>{
      if(e.altKey||e.ctrlKey||e.metaKey||e.defaultPrevented||e.target.tagName==="INPUT") return;
      if(e.key==="Escape" && activeView) {
        e.preventDefault();
        closeDetails();
      }
      if(e.key==="ArrowLeft"||e.key==="ArrowRight") {
        e.preventDefault();
        const step=e.key==="ArrowLeft"?-1:1;
        const onTabs=tabs.current.includes(e.target);
        if(!switching && view==="screens" && !onTabs) return advance(step);
        const next=(active+step+rooms.length)%rooms.length;
        if(onTabs) tabs.current[next].focus({preventScroll:true});
        choose(next);
      }
    };
    window.addEventListener("keydown",keys);
    return ()=>window.removeEventListener("keydown",keys);
  });
  function down(e) {
    ignoreClick.current=false;
    touch.current=null;
    if(e.isPrimary && e.button===0 && !overlay && !e.target.closest("input,#controls,a"))
      touch.current={id:e.pointerId,x:e.clientX,y:e.clientY};
  }
  function up(e) {
    const start=touch.current;
    touch.current=null;
    if(!start||start.id!==e.pointerId||overlay) return;
    const dx=e.clientX-start.x,dy=e.clientY-start.y;
    if(Math.abs(dx)>Math.max(40,1.4*Math.abs(dy))) {
      ignoreClick.current=true;
      const step=dx<0?1:-1;
      if(!switching && view==="screens") advance(step);
      else choose(active+step);
    }
  }
  return (
    <div className="signal-root" lang={language} data-room={room.slug} data-view={view ?? "home"}
      data-mode={view?"detail":grid?"grid":"story"} data-paused={paused}
      style={{"--signal-accent":nextTheme.accent,"--signal-light":nextTheme.light,"--room-hue":nextTheme.hue+"deg"}}>
      <section className="signal-stage" ref={stageRef} data-crossing={flight?.crossing} aria-label={copy.title} onPointerDown={down} onPointerUp={up}
        onPointerCancel={()=>{touch.current=null;}}
        onClickCapture={e=>{if(ignoreClick.current && e.detail) {e.preventDefault();e.stopPropagation();ignoreClick.current=false;}}}>
        <div className="signal-room" aria-hidden="true"/>
        {(view || room.previewStatus) && <div className="signal-hud-wrap" aria-hidden="true">
          <SignalHud slug={room.slug} lang={language} key={room.slug}/>
        </div>}
        <Particles slug={rooms[active].slug} tint={nextTheme.light} sequence={sequence} paused={!!overlay} still={paused}/>
        <div className="signal-pass" key={sequence} aria-hidden="true"/>
        <header className="signal-header">
          <button type="button" className="signal-brand" onClick={()=>activeView ? closeDetails() : choose(0)} aria-label={"ivy develop · "+copy.title}>ivy develop</button>
          {view && <button type="button" className="signal-back" onClick={closeDetails}>
            <ArrowLeft aria-hidden="true" size={19}/>{ja?"戻る":"Back"}
          </button>}
          {!view && <div className="projection-links" inert={switching}>
            <button type="button" ref={readRef} onClick={()=>afterLayout(()=>show("overview"))}>
              {ja?"詳しく見る":"Details"}<ArrowUpRight aria-hidden="true"/>
            </button>
            {gallery.length>0 && <button type="button" aria-haspopup="dialog" onClick={event=>{
              const trigger=event.currentTarget;
              afterLayout(()=>setOverlay({index:true,trigger}));
            }}>
              {ja?"全"+gallery.length+"画面を見る":"All "+gallery.length+" screens"}<LayoutGrid aria-hidden="true"/>
            </button>}
          </div>}
          <button type="button" className="signal-list" aria-label={label} aria-haspopup="dialog" aria-expanded={overlay==="list"}
            onClick={()=>setOverlay("list")}><span className="signal-list-text">{label}</span><span aria-hidden="true"/></button>
        </header>
        {view ? <>
          <SignalDetails key={"detail-"+room.id} {...{room,product,pendingSummary,copy,view,show,screens,frame,setFrame,feature,
            setFeature,openGuide,zoom,headingRef,switching}} lang={language}/>
          <Phone switching={switching || !!overlay?.zoom} room={room} inspect={inspectPhone} shot={shot ?? cover} magnify={view==="screens"}
            label={view==="screens" ? (ja?"拡大する":"Enlarge") : room.previewStatus ? (ja?"戻る":"Back") : copy.viewScreen}/>
        </> : <Showcase {...{room,theme,tour,grid,paused,setPaused,switching,bookmark}} lang={language} screens={gallery}
          transferRef={layoutTransfer} collecting={viewer} suspended={!!overlay} open={setOverlay} details={()=>show("overview")}
          toggleGrid={()=>{if(grid) setPaused(false); setGridMode(!grid);}}/>}
        {switching && <canvas className="projection-transfer" aria-hidden="true" ref={canvas}/>}
        <nav className="signal-nav" aria-label={label}>
          <button type="button" className="signal-arrow" aria-label={copy.previous} onClick={()=>choose(active-1)}>
            <ArrowLeft aria-hidden="true" strokeWidth={1.15}/></button>
          {rooms.map((item,i)=>
            <button className="signal-tab" type="button" key={item.slug} ref={node=>{tabs.current[i]=node;}} aria-pressed={active===i}
              onClick={()=>choose(i)} aria-label={item.name}>
              <img src={asset(item.entranceIcon)} width="44" height="44" alt="" draggable="false"/>
              <span>{item.name}</span>
            </button>
          )}
          <button type="button" className="signal-arrow" aria-label={copy.next} onClick={()=>choose(active+1)}>
            <ArrowRight aria-hidden="true" strokeWidth={1.15}/></button>
        </nav>
      </section>
      {overlay==="list" && <AppMenu rooms={rooms} current={rooms[active]} lang={language}
        copy={copy} languagePath={roomPath(copy.alternateLanguage,rooms[active].slug,activeView)} choose={choose}
        close={()=>setOverlay(null)}/>}
      {viewer &&
        <ShowcaseViewer room={room} screens={gallery} chapters={tour.chapters} lang={language}
          stageRef={stageRef} light={theme.light} initial={overlay} onClose={()=>setOverlay(null)}/>}
      {overlay?.zoom && <Magnifier screen={shot} lang={language} {...{screens,frame,setFrame,stageRef}}
        trigger={overlay.trigger} light={theme.light}
        onClose={()=>setOverlay(null)}/>}
      {overlay?.kind && <div className="signal-detail-guide">
        <GuideDialog appName={room.name} title={overlay.label} closeLabel={copy.closeGuide}
          returnFocus={overlay.trigger} onClose={()=>setOverlay(null)}>
          {documents[room.id][overlay.kind]}
        </GuideDialog>
      </div>}
    </div>
  );
}
