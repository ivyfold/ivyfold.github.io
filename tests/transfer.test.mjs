import test from "node:test";
import assert from "node:assert/strict";
import { lightPaths, createTransfer, createAppTransfer, createViewerTransfer, createIndexTransfer } from "../app/signal/transfer.js";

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

const visible=/^none$/, hidden=/^inset\(100%[ )]/;
const inside=([x,y],b)=>Math.abs(x-b.x)<=b.w/2+.001 && Math.abs(y-b.y)<=b.h/2+.001;

function checkPoints(points, destinations) {
  assert.ok(points.length>0);
  assert.ok(points.every(p=>destinations.some(b=>inside(p,b))));
  for(const box of destinations) assert.ok(points.some(p=>inside(p,box)));
}

// The same virtual frame clock, canvas and viewport offset drive all transitions.
function stage(t,reduced=false) {
  let now=0, request=0, finishes=0, trails=0, points=[];
  const frames=new Map(), preference=new EventTarget();
  preference.matches=reduced;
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
  const canvas={...node({x:400,y:320,w:800,h:640}),getContext:()=>ctx};
  const step=(dt=32)=>{
    assert.ok(request<1000,"the frame loop must settle");
    assert.equal(frames.size,1);
    const [tick]=frames.values();
    frames.clear();
    tick(now+=dt);
    return points;
  };
  function cleanup(animation,elements){
    const before=finishes;
    animation.dispose();
    assert.equal(frames.size,0);
    assert.deepEqual([canvas.width,canvas.height],[0,0]);
    for(const el of elements) assert.ok(!Object.keys(el.style).some(k=>k.startsWith("--")));
    window.dispatchEvent(new Event("resize"));
    document.dispatchEvent(new Event("visibilitychange"));
    preference.dispatchEvent(new Event("change"));
    assert.equal(finishes,before);
  }
  return {
    node,canvas,step,cleanup,points:()=>points,color:()=>ctx.strokeStyle,finish:()=>finishes++,
    resize:()=>{canvas.getBoundingClientRect=node().getBoundingClientRect;},
    flying:()=>trails>0,finished:()=>finishes,
  };
}

function mount(t) {
  const sim=stage(t), {node,canvas}=sim;
  const story=node(), source=node(), boxes=targets(2), entries=boxes.map(node);
  const phones=boxes.map((box,i)=>({...node(box),closest:()=>entries[i]}));
  story.parentElement={querySelector:()=>({querySelectorAll:()=>phones})};
  story.querySelector=id=>id==="#hero" ? source : node();
  const animation=createTransfer(story,canvas,"#acfaff",sim.finish);
  function checkLayout(grid) {
    checkPoints(sim.points(),grid ? boxes : [hero]);
    assert.match(source.style["--wipe"],grid ? hidden : visible);
    for(const phone of phones) assert.match(phone.style["--wipe"],grid ? visible : hidden);
    assert.equal(story.style["--labels"],Number(!grid));
    for(const entry of entries) assert.equal(entry.style["--labels"],Number(grid));
  }
  return {...sim,aim:animation.aim,checkLayout,cleanup:()=>sim.cleanup(animation,[story,source,...phones,...entries])};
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

function checkRetrace(previous,back) {
  assert.equal(back.length,previous.length);
  assert.ok(back.every(([x,y],i)=>Math.hypot(x-previous[i][0],y-previous[i][1])<.001));
}

function reverseFlight(sim) {
  sim.aim(true);
  let previous;
  do {previous=sim.step();} while(!sim.flying() && !sim.finished());
  assert.ok(sim.flying());
  const next=sim.step();
  assert.notDeepEqual(previous,next);
  sim.aim(false);
  checkRetrace(previous,sim.step());
  assert.equal(sim.finished(),0);
}

test("changing direction mid-flight retraces the same points and disposal cancels the pending frame",t=>{
  const sim=mount(t);
  reverseFlight(sim);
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

// The outgoing and incoming layouts deliberately have different coordinates,
// even for equal phone counts. A stale measurement cannot satisfy both.
function room(node, kind, next) {
  const grid=kind==="grid";
  const boxes=grid ? targets(next ? 2 : 4) : [{...hero,x:next ? 600 : 210}];
  const host=node(), shells=boxes.map(node), screens=boxes.map(box=>node(kind==="story" ? hero : box));
  const selector={grid:"#gallery",story:"#story",detail:".signal-device"}[kind];
  host.querySelectorAll=s=>s===".signal-phone" ? screens : [];
  host.querySelector=s=>({"#hero":screens[0],"#chassis":shells[0],".signal-phone":screens[0]})[s] ?? null;
  screens.forEach((screen,i)=>{screen.closest=s=>s===".entry" ? shells[i] : null;});
  return {boxes,screens,elements:[host,...shells,...screens],selector,host};
}

function switchApps(t,from,to,direction,{reduced=false,toColor="#fed083"}={}) {
  const sim=stage(t,reduced);
  const old=room(sim.node,from,false), incoming=room(sim.node,to,true);
  let current=old, swaps=0;
  const outgoingClips=[];
  sim.canvas.parentElement={querySelector:s=>s===current.selector ? current.host : null};
  const swap=()=>{
    assert.equal(++swaps,1);
    assert.equal(sim.finished(),0);
    for(const screen of old.screens) outgoingClips.push(screen.style["--wipe"]);
    current=incoming;
  };
  const animation=createAppTransfer(sim.canvas,"#acfaff",toColor,direction,swap,sim.finish);
  return {...sim,old,incoming,outgoingClips,swapped:()=>swaps,cleanup:()=>sim.cleanup(animation,[...old.elements,...incoming.elements])};
}

for(const [from,to,direction,toColor="#fed083"] of [
  ["story","story",1],["grid","grid",-1],["grid","grid",1],
  ["grid","detail",1],["detail","grid",-1],["detail","detail",1],
  ["story","detail",1,"#acfaff"],["detail","story",-1,"#acfaff"],
  ["grid","detail",1,"#acfaff"],["detail","grid",-1,"#acfaff"],
]) {
  const sameApp=toColor==="#acfaff";
  test((sameApp ? "same app from " : "app change from ")+from+" to "+to+" in direction "+direction+" lands at the new positions",t=>{
    const sim=switchApps(t,from,to,direction,{toColor});
    const start=sim.points();
    assert.equal(sim.color(),"#acfaff");
    checkPoints(start,sim.old.boxes);
    for(const screen of sim.old.screens) assert.match(screen.style["--wipe"],visible);
    assert.equal(sim.swapped(),0);
    let departed=false, collecting=false;
    while(!sim.finished()) {
      const before=sim.swapped();
      const points=sim.step();
      if(sameApp) assert.equal(sim.color(),"#acfaff");
      if(!before && sim.swapped()) {
        for(const screen of sim.incoming.screens) assert.match(screen.style["--wipe"],hidden);
      }
      assert.ok(points.every(([x,y])=>Number.isFinite(x) && Number.isFinite(y)));
      const boxes=sim.swapped() ? sim.incoming.boxes : sim.old.boxes;
      const inFlight=points.some(p=>!boxes.some(b=>inside(p,b)));
      if(sim.swapped()) collecting ||= inFlight;
      else departed ||= inFlight;
    }
    assert.ok(departed && collecting);
    assert.equal(sim.swapped(),1);
    assert.equal(sim.finished(),1);
    for(const clip of sim.outgoingClips) assert.match(clip,hidden);
    assert.equal(sim.color(),toColor);
    const end=sim.points();
    checkPoints(end,sim.incoming.boxes);
    if(from==="grid" && to==="grid") {
      // In a two-row grid the neighbour of the upper right is the lower right.
      const neighbour=direction>0 ? [1,3,0,2] : [2,0,3,1];
      assert.equal(start.length,end.length);
      assert.ok(start.every((point,i)=>{
        const origin=sim.old.boxes.findIndex(box=>inside(point,box));
        return inside(end[i],sim.incoming.boxes[neighbour[origin]]);
      }));
    }
    for(const screen of sim.incoming.screens) assert.match(screen.style["--wipe"],visible);
    sim.cleanup();
  });
}

for(const afterSwap of [false,true]) {
  test("cancelling "+(afterSwap ? "after" : "before")+" the swap leaves no future work",t=>{
    const sim=switchApps(t,"story","grid",-1);
    do {sim.step();} while(afterSwap && !sim.swapped());
    sim.cleanup();
    assert.equal(sim.swapped(),Number(afterSwap));
    assert.equal(sim.finished(),0);
  });
}

test("reduced motion replaces the app once without drawing particles",t=>{
  const sim=switchApps(t,"grid","story",1,{reduced:true});
  assert.equal(sim.step().length,0);
  assert.equal(sim.swapped(),1);
  assert.equal(sim.finished(),1);
  sim.cleanup();
});

test("a viewport change settles the new app before the first flight completes",t=>{
  const sim=switchApps(t,"story","grid",1);
  sim.step();
  sim.resize();
  window.dispatchEvent(new Event("resize"));
  assert.equal(sim.swapped(),1);
  assert.equal(sim.finished(),1);
  sim.cleanup();
});

test("a late frame hides all four old screens before exchanging them",t=>{
  const sim=switchApps(t,"grid","story",-1);
  sim.step(Number.MAX_SAFE_INTEGER);
  assert.equal(sim.swapped(),1);
  for(const clip of sim.outgoingClips) assert.match(clip,hidden);
  checkPoints(sim.points(),sim.incoming.boxes);
  assert.equal(sim.finished(),1);
  sim.cleanup();
});

test("a new selection redirects light before and after the phone changes without flashing a full screen",t=>{
  const sim=stage(t);
  const old=room(sim.node,"story",false), middle=room(sim.node,"grid",true), last=room(sim.node,"story",true);
  let current=old, next=middle;
  sim.canvas.parentElement={querySelector:s=>s===current.selector ? current.host : null};
  const motion=createAppTransfer(sim.canvas,"#eefafa","#a483fc",1,()=>{
    for(const screen of current.screens) assert.match(screen.style["--wipe"],hidden);
    current=next;
  },sim.finish);
  sim.step(250);
  const clip=old.screens[0].style["--wipe"];
  motion.redirect("#43ff97");
  assert.equal(old.screens[0].style["--wipe"],clip);
  sim.step(590);
  assert.equal(current,middle);
  next=last;
  motion.redirect("#ff8154");
  do {
    sim.step();
    for(const screen of current.screens) assert.match(screen.style["--wipe"],hidden);
  } while(current===middle);
  while(!sim.finished()) sim.step();
  assert.equal(sim.finished(),1);
  assert.equal(sim.color(),"#ff8154");
  checkPoints(sim.points(),last.boxes);
  sim.cleanup(motion,[...old.elements,...middle.elements,...last.elements]);
});

test("a missing sprite context cannot leave a phone disabled",t=>{
  const sim=stage(t);
  const current=room(sim.node,"story",false);
  sim.canvas.parentElement={querySelector:s=>s===current.selector ? current.host : null};
  let swapped=0;
  document.createElement=()=>({getContext:()=>null});
  const motion=createAppTransfer(sim.canvas,"#00efff","#ab8aff",-1,()=>swapped++,sim.finish);
  assert.equal(sim.step().length,0);
  assert.equal(swapped,1);
  assert.equal(sim.finished(),1);
  sim.cleanup(motion,current.elements);
});

test("returning from details mid-flight remeasures the new grid even with an unchanged color",t=>{
  const sim=stage(t), color="#acfaff";
  const old=room(sim.node,"grid",false), detail=room(sim.node,"detail",true), back=room(sim.node,"grid",true);
  let current=old;
  sim.canvas.parentElement={querySelector:s=>s===current.selector ? current.host : null};
  const motion=createAppTransfer(sim.canvas,color,color,1,()=>{
    for(const screen of current.screens) assert.match(screen.style["--wipe"],hidden);
    current=current===old ? detail : back;
  },sim.finish);
  while(current===old) sim.step();
  sim.step();
  motion.redirect(color);
  while(!sim.finished()) sim.step();
  assert.equal(current.selector,back.selector);
  assert.equal(sim.finished(),1);
  checkPoints(sim.points(),back.boxes);
  for(const screen of back.screens) assert.match(screen.style["--wipe"],visible);
  sim.cleanup(motion,[...old.elements,...detail.elements,...back.elements]);
});

test("switching to taller details refits the canvas before measuring the phone without a resize event",t=>{
  const sim=stage(t), story=room(sim.node,"story",false), detail=room(sim.node,"detail",true);
  let current=story;
  sim.canvas.parentElement={querySelector:s=>s===current.selector ? current.host : null};
  const motion=createAppTransfer(sim.canvas,"#acfaff","#acfaff",1,()=>{
    current=detail;
    sim.canvas.getBoundingClientRect=sim.node({x:400,y:360,w:800,h:800}).getBoundingClientRect;
  },sim.finish);
  assert.equal(sim.canvas.height,640);
  sim.step(Number.MAX_SAFE_INTEGER);
  assert.equal(sim.canvas.height,800);
  // The enlarged canvas starts 40px higher, so the local landing point moves down.
  checkPoints(sim.points(),detail.boxes.map(box=>({...box,y:box.y+40})));
  sim.cleanup(motion,[...story.elements,...detail.elements]);
});

function viewerPanel(node,count,clip) {
  const boxes=count===1 ? [{...hero,x:550}] :
    Array.from({length:count},(_,i)=>({x:440,y:70+i*82,w:30,h:65}));
  const screens=boxes.map(node), host=node();
  host.querySelector=s=>s===".showcase-index ul" && clip ? node(clip) : null;
  host.querySelectorAll=s=>s==="[data-projection-screen]" ? screens : [];
  return {boxes,screens,host,elements:[host,...screens]};
}

function viewer(t,kind,count,clip) {
  const sim=stage(t), results=[], index=kind==="index";
  const source=index ? viewerPanel(sim.node,count,clip) : room(sim.node,kind,false);
  const target=viewerPanel(sim.node,index ? 1 : count,index ? null : clip);
  const host=index ? source.host : {querySelector:s=>s===source.selector ? source.host : null};
  const transfer=index ? createIndexTransfer : createViewerTransfer;
  const motion=transfer(host,target.host,sim.canvas,"#acfaff",open=>{
    results.push(open);
    sim.finish();
  });
  function check(open) {
    assert.equal(target.host.style["--veil"],index ? undefined : Number(open));
    for(const key of ["--panel","--captions"]) {
      if(index) assert.equal(source.host.style[key],Number(!open));
      assert.equal(target.host.style[key],Number(open));
    }
    checkPoints(sim.points(),open ? target.boxes : source.boxes);
    for (const screen of source.screens) assert.match(screen.style["--wipe"],open ? hidden : visible);
    for (const screen of target.screens) assert.match(screen.style["--wipe"],open ? visible : hidden);
  }
  return {...sim,aim:motion.aim,check,results,cleanup:()=>sim.cleanup(motion,[...target.elements,...source.elements])};
}

for (const [kind,count] of [
  ["story",5],["detail",6],["story",7],["grid",7],["story",1],["grid",1],["detail",1],
  ["index",5],["index",6],["index",7],
]) {
  for (const open of [true,false]) {
    const name=kind==="index" ? count+" thumbnails and the preview" : kind+" and the "+count+"-screen viewer";
    test(name+": "+(open ? "open" : "close")+" lands on every destination",t=>{
      const sim=viewer(t,kind,count);
      sim.aim(open);
      sim.check(!open);
      assert.deepEqual(sim.results,[]);
      sim.step(Number.MAX_SAFE_INTEGER);
      sim.check(open);
      assert.deepEqual(sim.results,[open]);
      sim.cleanup();
    });
  }
}

for (const kind of ["grid","index"]) {
  test("reversing the viewer from "+kind+" mid-flight retraces the light and finishes only the requested direction",t=>{
    const sim=viewer(t,kind,7);
    reverseFlight(sim);
    sim.step(Number.MAX_SAFE_INTEGER);
    sim.check(false);
    assert.deepEqual(sim.results,[false]);
    sim.cleanup();
  });
}

test("disposing an opening viewer cancels its frame and removes all staged styles",t=>{
  const sim=viewer(t,"grid",1);
  sim.aim(true);
  sim.step();
  sim.cleanup();
  assert.deepEqual(sim.results,[]);
});

test("viewer resize settles the current direction",t=>{
  const sim=viewer(t,"story",6);
  sim.aim(false);
  sim.step();
  window.dispatchEvent(new Event("resize"));
  assert.deepEqual(sim.results,[]);
  sim.aim(true);
  sim.resize();
  window.dispatchEvent(new Event("resize"));
  assert.deepEqual(sim.results,[true]);
  sim.cleanup();
});

for (const [kind,open,destination] of [["grid",false,"grid"],["index",true,"preview"]]) {
  test("a scrolled index sends light to the "+destination+" only from visible parts of the list",t=>{
    const sim=viewer(t,kind,7,{x:440,y:315,w:220,h:200});
    sim.aim(open);
    const rows=sim.points().map(([,y])=>y);
    assert.ok(Math.min(...rows)>=215 && Math.max(...rows)<=415);
    for(const center of [234,316,398]) assert.ok(rows.some(y=>Math.abs(y-center)<20));
    sim.step(Number.MAX_SAFE_INTEGER);
    assert.deepEqual(sim.results,[open]);
    sim.cleanup();
  });
}

// Measure the bulk of the light about its own centre. A few trailing sparks
// can still be on their way without defining the size of the whole cloud.
function distribution(points) {
  const cx=points.reduce((sum,[x])=>sum+x,0)/points.length;
  const cy=points.reduce((sum,[,y])=>sum+y,0)/points.length;
  const radii=points.map(([x,y])=>Math.hypot(x-cx,y-cy)).sort((a,b)=>a-b);
  return {cx,cy,spread:radii[Math.ceil(points.length*.8)-1]};
}

for(const [name,setup,forward,centre] of [
  ["tour to grid",mount,true,hero],["grid to tour",mount,false,hero],
  ["grid to index",t=>viewer(t,"grid",7),true,{x:400,y:320}],
  ["index to grid",t=>viewer(t,"grid",7),false,{x:400,y:320}],
  ...["story","grid","detail","index"].flatMap(kind=>{
    const setup=t=>viewer(t,kind,kind==="index" ? 7 : 1);
    return [[kind+" to preview",setup,true,hero],["preview to "+kind,setup,false,hero]];
  }),
  ["app switch",t=>switchApps(t,"grid","grid",1)],
  ["detail return",t=>switchApps(t,"detail","story",-1,{toColor:"#acfaff"})],
]) {
  test(name+" briefly gathers the light at one centre before rebuilding",t=>{
    const sim=setup(t);
    sim.aim?.(forward);
    const count=sim.points().length;
    const before=sim.step(500), entering=sim.step(260), middle=sim.step(40);
    const leaving=sim.step(40), after=sim.step(260);
    for(const frame of [before,entering,middle,leaving,after]) assert.equal(frame.length,count);
    const {cx,cy,spread:core}=distribution(middle);
    if(centre) assert.ok(Math.hypot(cx-centre.x,cy-centre.y)<12,"light meets at the centre of the projection");
    assert.ok(core<=60,"at least 80% of the light gathers within 60px on the 800×640 stage");
    assert.ok(distribution(before).spread>core*1.4 && distribution(after).spread>core*1.4,"light converges then fans out");
    for(const frame of [entering,leaving]) {
      const moving=frame.filter(([x,y],i)=>Math.hypot(x-middle[i][0],y-middle[i][1])>.5);
      assert.ok(moving.length>count/4,"particles keep moving through the centre");
    }
    if(sim.aim) {
      sim.aim(!forward);
      checkRetrace(middle,sim.step(300));
      checkRetrace(before,sim.step(300));
    }
    sim.cleanup();
  });
}
