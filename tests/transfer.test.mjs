import test from "node:test";
import assert from "node:assert/strict";
import { lightPaths, createTransfer } from "../app/signal/transfer.js";

const hero={x:400,y:320,w:160,h:340};
const targets=columns=>Array.from({length:4},(_,i)=>({
  x:100+(i%columns)*200,y:150+Math.floor(i/columns)*300,w:100,h:220,
}));

test("each phone receives both bezel and screen particles in a row and in a two-by-two layout",()=>{
  for (const columns of [4,2]) {
    const boxes=targets(columns);
    const paths=lightPaths(hero,boxes);
    assert.deepEqual(new Set(paths.map(p=>p.box)),new Set(boxes));
    for (const box of boxes) {
      const arrivals=paths.filter(p=>p.box===box);
      assert.ok(arrivals.some(p=>p.edge) && arrivals.some(p=>!p.edge));
      assert.ok(arrivals.every(p=>[p.u,p.v,p.x,p.y].every(n=>Math.abs(n)<=.500001)));
      assert.ok(arrivals.every(p=>0<=p.start && p.start<p.end && p.end<=1));
    }
  }
});

function mount(t) {
  let now=0, request=0, finishes=0, trails=0, points=[];
  const frames=new Map(), preference=new EventTarget();
  const gradient=()=>({addColorStop(){}});
  const ctx={
    createLinearGradient:gradient,createRadialGradient:gradient,fillRect(){},setTransform(){},
    beginPath(){},moveTo(){},lineTo(){trails++;},stroke(){},clearRect(){points=[];trails=0;},
    drawImage(_,x,y,w,h){points.push([x+w/2,y+h/2]);},
  };
  const globals={
    window:new EventTarget(), document:Object.assign(new EventTarget(),{createElement:()=>({getContext:()=>ctx})}),
    matchMedia:()=>preference,requestAnimationFrame:fn=>{frames.set(++request,fn);return request;},cancelAnimationFrame:id=>frames.delete(id),
  };
  Object.assign(globalThis,globals);
  t.mock.method(performance,"now",()=>now);
  t.after(()=>{for(const key of Object.keys(globals)) delete globalThis[key];});
  const node=({x,y,w,h}=hero)=>({
    style:{setProperty(k,v){this[k]=v;},removeProperty(k){delete this[k];}},
    getBoundingClientRect:()=>({left:31+x-w/2,top:49+y-h/2,width:w,height:h}),
  });
  const story=node(), source=node(), boxes=targets(2), entries=boxes.map(node);
  const phones=boxes.map((box,i)=>({...node(box),closest:()=>entries[i]}));
  story.parentElement={querySelector:()=>({querySelectorAll:()=>phones})};
  story.querySelector=id=>id==="#hero" ? source : node();
  const canvas={...node({x:400,y:320,w:800,h:640}),getContext:()=>ctx};
  const animation=createTransfer(story,canvas,"#acfaff",()=>finishes++);
  const step=(dt=32)=>{
    assert.equal(frames.size,1);
    const [tick]=frames.values();
    frames.clear();
    tick(now+=dt);
    return points;
  };
  function checkLayout(grid) {
    const destinations=grid ? boxes : [hero];
    assert.ok(points.length>0);
    const inside=([x,y],b)=>Math.abs(x-b.x)<=b.w/2+.001 && Math.abs(y-b.y)<=b.h/2+.001;
    assert.ok(points.every(p=>destinations.some(b=>inside(p,b))));
    for(const box of destinations) assert.ok(points.some(p=>inside(p,box)));
    const visible=/^none$/, hidden=/^inset\(100%[ )]/;
    assert.match(source.style["--wipe"],grid ? hidden : visible);
    for(const phone of phones) assert.match(phone.style["--wipe"],grid ? visible : hidden);
    assert.equal(story.style["--labels"],Number(!grid));
    for(const entry of entries) assert.equal(entry.style["--labels"],Number(grid));
  }
  function cleanup(){
    const before=finishes;
    animation.dispose();
    assert.equal(frames.size,0);
    assert.deepEqual([canvas.width,canvas.height],[0,0]);
    for(const el of [story,source,...phones,...entries]) assert.ok(!Object.keys(el.style).some(k=>k.startsWith("--")));
    window.dispatchEvent(new Event("resize"));
    document.dispatchEvent(new Event("visibilitychange"));
    preference.dispatchEvent(new Event("change"));
    assert.equal(finishes,before);
  }
  return {
    aim:animation.aim,step,cleanup,checkLayout,
    resize:()=>{canvas.getBoundingClientRect=node().getBoundingClientRect;},
    flying:()=>trails>0,finished:()=>finishes,
  };
}

for(const grid of [true,false]) {
  test(grid ? "the projection splits across four phones" : "the four phones rebuild one projection",t=>{
    const sim=mount(t);
    sim.aim(grid);
    sim.checkLayout(!grid);
    sim.step(Number.MAX_SAFE_INTEGER);
    sim.checkLayout(grid);
    assert.equal(sim.finished(),1);
    sim.cleanup();
  });
}

test("changing direction mid-flight retraces the same points and disposal cancels the pending frame",t=>{
  const sim=mount(t);
  sim.aim(true);
  let previous;
  do {previous=sim.step();} while(!sim.flying() && !sim.finished());
  assert.ok(sim.flying());
  const next=sim.step();
  assert.notDeepEqual(previous,next);
  sim.aim(false);
  const back=sim.step();
  assert.equal(back.length,previous.length);
  assert.ok(back.every(([x,y],i)=>Math.hypot(x-previous[i][0],y-previous[i][1])<.001));
  assert.equal(sim.finished(),0);
  sim.cleanup();
});

test("a redundant resize does not interrupt a flight, a changed layout does",t=>{
  const sim=mount(t);
  sim.aim(true);
  window.dispatchEvent(new Event("resize"));
  assert.equal(sim.finished(),0);
  sim.resize();
  window.dispatchEvent(new Event("resize"));
  assert.equal(sim.finished(),1);
  sim.cleanup();
});
