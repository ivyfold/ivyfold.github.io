import test from "node:test";
import assert from "node:assert/strict";
import { playback } from "../app/signal/playback.js";
import { createTour } from "../app/signal/tour.js";

// Mimic only the browser events the clock subscribes to. No actual timer runs
// while a user is scrubbing a paused video.
function mount(t, room={slug:"leafia"}, resumeTime) {
  const events = new EventTarget();
  const callbacks = new Map();
  class Element {
    style = {setProperty() {}};
    classList = {toggle() {}};
    setAttribute() {}
    animate() {}
  }
  const host={
    querySelector: id=>id==="#playhead" && room.previewStatus ? null : (nodes[id] ??= new Element()),
    querySelectorAll: ()=>room.previewStatus ? [] : tabs,
    addEventListener: (type,fn)=>callbacks.set(type,fn),
    removeEventListener: type=>callbacks.delete(type),
  };
  const movie={
    paused:true, readyState:0, currentTime:0, seeking:false,
    hasAttribute(){return !!this.src;},
    play(){this.paused=false;return Promise.resolve();},
    pause(){this.paused=true;},
  };
  const tour=createTour(room,"ja","作成中");
  const tabs=tour.chapters.map(()=>new Element());
  const pages=tour.chapters.map(part=>({querySelector:()=>part.film ? movie : null}));
  const nodes={"#frames":Object.assign(new Element(),{children:pages})};
  let frame;
  const projector={draw:next=>{frame=next;}};
  globalThis.document=events;
  let nextFrame;
  globalThis.requestAnimationFrame=fn=>{nextFrame=fn;return 1;};
  globalThis.cancelAnimationFrame=()=>{nextFrame=null;};
  let clock;
  t.after(()=>{
    clock?.dispose();
    delete globalThis.document;
    delete globalThis.requestAnimationFrame;
    delete globalThis.cancelAnimationFrame;
  });
  clock=playback(host,projector,tour,"#ffffff",true,resumeTime!=null,resumeTime);
  return {clock,movie,events,tick:()=>nextFrame(100),frame:()=>frame,emit:type=>callbacks.get(type)?.({target:movie})};
}

test("pausing during assembly leaves the preview visible, without overriding an explicit seek", t=>{
  const {clock,frame}=mount(t,{slug:"studyseed",previewStatus:"作成中"});
  clock.pause(true);
  assert.equal(frame().scan,1);
  clock.seek(.1);
  assert.equal(frame().t,.1);
});

test("a paused seek is applied when metadata or an older seek completes", t=>{
  const {clock,movie,emit}=mount(t);
  clock.seek(8);
  assert.equal(movie.currentTime,0);
  movie.readyState=1;
  emit("loadedmetadata");
  assert.ok(Math.abs(movie.currentTime-1.15)<.001);
  movie.seeking=true;
  clock.seek(9.1);
  clock.seek(9.4);
  movie.seeking=false;
  emit("seeked");
  assert.ok(Math.abs(movie.currentTime-2.55)<.001);
  assert.equal(movie.paused,true);
});

test("video playback halts for a dialog, a hidden tab and a scene change", t=>{
  const {clock,movie,events,emit}=mount(t);
  movie.readyState=1;
  clock.seek(8);
  clock.pause(false);
  assert.equal(movie.paused,false);
  clock.suspend(true);
  assert.equal(movie.paused,true);
  clock.suspend(false);
  emit("seeked");
  assert.equal(movie.paused,false);
  events.hidden=true;
  events.dispatchEvent(new Event("visibilitychange"));
  assert.equal(movie.paused,true);
  events.hidden=false;
  events.dispatchEvent(new Event("visibilitychange"));
  emit("seeked");
  assert.equal(movie.paused,false);
  clock.jump(2);
  assert.equal(movie.paused,true);
});

test("return from four screens finishes the reveal without restarting a running clip", t=>{
  const {clock,frame,movie,tick}=mount(t);
  clock.suspend(true);
  clock.reveal();
  assert.equal(frame().scan,1);
  movie.readyState=1;
  clock.jump(1);
  clock.reveal();
  assert.equal(frame().index,1);
  assert.equal(frame().scan,1);
  clock.seek(8.4);
  clock.pause(false);
  clock.reveal();
  assert.equal(frame().t,8.4);
  assert.equal(movie.paused,true);
  clock.suspend(false);
  tick();
  assert.equal(movie.paused,false);
  assert.ok(Math.abs(movie.currentTime-1.55)<.001);
});

test("returning from app details resumes the previous chapter and video offset",t=>{
  const {clock,frame,movie,emit}=mount(t,undefined,8.4);
  assert.equal(frame().t,8.4);
  assert.equal(frame().index,1);
  movie.readyState=1;
  emit("loadedmetadata");
  assert.equal(movie.paused,true);
  assert.ok(Math.abs(movie.currentTime-1.55)<.001);
  clock.pause(false);
  assert.equal(movie.paused,false);
  assert.equal(clock.position(),8.4);
});

test("a visit to details during a reveal returns to an assembled phone",t=>{
  const {frame}=mount(t,undefined,.2);
  assert.equal(frame().scan,1);
  assert.equal(frame().index,0);
});
