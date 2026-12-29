"use client";

import { useEffect, useRef } from "react";
import { makeCloud, sampleSymbol, duration, clamp, smooth } from "./point-cloud";
import { createRenderer } from "./renderer";

function initialise(host) {
  const preference = matchMedia("(prefers-reduced-motion: reduce)");
  const count = host.clientWidth < 620 ? 13800 : 23800;
  const cache = new Map();
  const cloud = makeCloud(count);
  let canvas, renderer, request = 0, start = 0, last = 0;
  let from, next, active = false, paused = false, frozen = false, dirty = true;
  const view = { x:0, y:0, clock:0, rgb:[], dirty:true };
  let pointerX=0, pointerY=0;
  // Pointer feedback decays independently, never disturbing the actual targets.
  const brush = { x:0, y:0, time:-Infinity };
  view.brush = new Float32Array(3);

  function resize() {
    const side = Math.min(2200,Math.round(host.clientWidth*Math.min(2,window.devicePixelRatio)));
    if (side && side !== canvas.width) {
      canvas.width=canvas.height=side;
      wake();
    }
  }
  function install(software) {
    canvas = document.createElement("canvas");
    renderer = createRenderer(canvas,cloud,software);
    if(!renderer) return install(true);
    if(!software) canvas.addEventListener('webglcontextlost',recover);
    host.replaceChildren(canvas);
    dirty = true;
    resize();
  }
  function recover() {
    renderer.dispose();
    install(true);
  }
  function tick(now) {
    request=0;
    if (!next || paused || document.hidden) return;
    const still=frozen || preference.matches;
    if (!still && !active && now-last<32) { wake(); return; }
    const t = still ? 1 : clamp((now-start)/duration);
    if(active) {
      cloud.update(t);
      const blend = smooth(clamp(t*1.55));
      view.rgb = from.map((c,i)=>c + (next[i]-c)*blend);
      active = t<1;
      dirty=true;
    }
    view.x=still ? 0 : view.x+(pointerX-view.x)*.085;
    view.y=still ? 0 : view.y+(pointerY-view.y)*.085;
    view.clock=still ? 0 : now/1000;
    view.brush[0]=brush.x;
    view.brush[1]=brush.y;
    view.brush[2]=still ? 0 : smooth(clamp(1 - (now-brush.time)/640));
    view.dirty=dirty;
    renderer.draw(view);
    dirty=false;
    last=now;
    if (!still) wake();
  }
  function wake() {
    if(!request && !paused && !document.hidden) request=requestAnimationFrame(tick);
  }
  function point(e) {
    if (paused || frozen || preference.matches || !e.isPrimary) return;
    if (e.pointerType!=="touch") {
      pointerX=e.clientX/window.innerWidth-.5;
      pointerY=e.clientY/window.innerHeight-.5;
    }
    const bounds=host.getBoundingClientRect();
    if (!bounds.width) return;
    const x=(e.clientX-bounds.left)*2/bounds.width-1;
    const y=(e.clientY-bounds.top)*2/bounds.height-1;
    if(Math.abs(x)>.65 || Math.abs(y)>.65) return;
    brush.x=x;
    brush.y=y;
    brush.time=performance.now();
  }
  install(false);
  const observer=new ResizeObserver(resize);
  observer.observe(host);
  preference.addEventListener("change",wake);
  document.addEventListener("visibilitychange",wake);
  window.addEventListener("pointermove",point,{passive:true});
  window.addEventListener("pointerdown",point,{passive:true});
  return {
    select(slug, hex) {
      if(!cache.has(slug)) cache.set(slug,sampleSymbol(slug,count));
      cloud.target(cache.get(slug));
      next = hex.match(/[a-f\d]{2}/gi).map(v=>parseInt(v,16)/255);
      from=view.rgb.length ? view.rgb : next;
      start=performance.now();
      active=true;
      wake();
    },
    freeze(value) { frozen=value; wake(); },
    pause(value) { paused=value; if(!paused) wake(); },
    dispose() {
      cancelAnimationFrame(request);
      observer.disconnect();
      preference.removeEventListener("change",wake);
      document.removeEventListener("visibilitychange",wake);
      window.removeEventListener("pointermove",point);
      window.removeEventListener("pointerdown",point);
      canvas.removeEventListener("webglcontextlost",recover);
      renderer.dispose();
      canvas.remove();
    },
  };
}

export default function Particles({slug, tint, sequence, paused, still}) {
  const host=useRef(null);
  const engine=useRef(null);
  useEffect(()=>{
    engine.current=initialise(host.current);
    return ()=>engine.current.dispose();
  },[]);
  useEffect(()=>engine.current.select(slug,tint),[sequence,slug,tint]);
  useEffect(()=>engine.current.pause(paused),[paused]);
  useEffect(()=>engine.current.freeze(still),[still]);
  return <div className="signal-cloud" aria-hidden="true" ref={host} />;
}
