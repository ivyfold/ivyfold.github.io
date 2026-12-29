// Drive the projection, subtitles and recordings with a single clock.
// Update only the moving elements so the rest of the room is not re-rendered.
export const timeLabel = t => "0:" + String(Math.floor(t)).padStart(2,"0");

export function playback(host, projector, tour, light, ja, initiallyPaused, resumeTime) {
  const find = id => host.querySelector("#"+id);
  const hero=find("hero"), chassis=find("chassis"), portrait=find("frames");
  const touch=find("touch"), seek=find("playhead"), subtitle=find("subtitle");
  const stamp=find("stamp"), tabs=[...host.querySelectorAll("#scenes button")];
  const pages=[...portrait.children];
  let paused=initiallyPaused, suspended=false, previous=0, request=0;
  const entry=i=>tour.starts[i]+(i===0 ? 2.42 : .87);
  let time=resumeTime ?? (paused?entry(0):0), frame, video, index=-1, blocked=false;
  const live=()=>!paused && !suspended && !document.hidden;

  function alignVideo() {
    if (!video || video.error) return;
    const run=live() && frame.inFilm;
    if (!run && !video.paused) video.pause();
    // A browser may block autoplay. Seeking then shows the same action.
    if (video.readyState>=1 && !video.seeking &&
        Math.abs(frame.clipTime-video.currentTime) > (run && !blocked ? .14 : .026)) {
      video.currentTime=frame.clipTime;
    }
    if (run && video.paused && !video.ended && !blocked) {
      const target=video;
      target.play().catch(e=>{
        if (target===video && e.name==="NotAllowedError") blocked=true;
      });
    }
  }

  function changeScene() {
    video?.pause();
    index=frame.index;
    tabs.forEach((tab,i)=>{
      tab.setAttribute("aria-pressed",String(i===index));
      tab.classList.toggle("complete",i<index);
    });
    if (tabs.length) {
      const caption=frame.part.title;
      hero.setAttribute("aria-label",ja ? caption+"を拡大" : "Enlarge "+caption);
      pages.forEach((page,i)=>{page.hidden=i!==index;});
    }
    video=pages[index].querySelector("video");
    if (video && !video.hasAttribute("src")) {
      video.src=frame.part.film;
      video.preload="auto";
    }
    blocked=false;
  }

  function draw() {
    frame=tour.frame(time);
    if (frame.index!==index) changeScene();
    alignVideo();
    const {scan,build,angle,lift,scale,cue,local,part,tap}=frame;
    chassis.style.transform="perspective(var(--lens)) translateY("+(lift*100)+"%) rotateY("+angle+"deg) scale("+scale+")";
    chassis.style.setProperty("--cut",(100*(1-scan)).toFixed(3)+"%");
    chassis.style.setProperty("--body",build.toFixed(3));
    chassis.style.setProperty("--energy",(1-scan).toFixed(3));
    if (part.focus) {
      const [x,y,amount]=part.focus;
      portrait.style.transformOrigin=x*100+"% "+y*100+"%";
      portrait.style.transform="scale("+(1+frame.zoom*amount)+")";
    } else portrait.style.transform="none";
    touch.hidden=!tap;
    if (tap) {
      touch.style.left=tap.x*100+"%";
      touch.style.top=tap.y*100+"%";
      touch.style.opacity=Math.min(1,tap.progress*6,(1-tap.progress)*1.5);
      touch.style.transform="translate(-50%,-50%) scale("+(.3+tap.progress*1.45)+")";
    }
    projector.draw(frame,light);
    if (subtitle.textContent!==cue) {
      subtitle.textContent=cue;
      if (live()) subtitle.animate([{opacity:.15,translate:"0 7px"},{opacity:1,translate:"0 0"}],
        {duration:400,easing:"ease-out"});
    }
    if (seek) {
      seek.value=time;
      seek.style.setProperty("--played",(time/tour.total*100).toFixed(2)+"%");
      tabs[index].style.setProperty("--progress",local/part.seconds);
      const label=timeLabel(time);
      if (stamp.textContent!==label) stamp.textContent=label;
    }
  }

  function tick(now) {
    request=0;
    if (!live()) return;
    if (!previous || now-previous>=1000/60-1) {
      if (previous) time=(time+Math.min(.18,(now-previous)*.001))%tour.total;
      previous=now;
      draw();
    }
    request=requestAnimationFrame(tick);
  }
  function wake() {
    previous=0;
    if (!live()) {
      cancelAnimationFrame(request);
      request=0;
      video?.pause();
    } else if (!request) request=requestAnimationFrame(tick);
  }
  // A grid opened during the initial projection or between scenes should
  // come back to a readable phone, with no second assembly animation.
  function settle({scan,index}=frame) {
    if (scan===1) return;
    const exit=index===tour.chapters.length-1 ? tour.total-1.1 : tour.starts[index+1]-.48;
    time=Math.max(entry(index),Math.min(time,exit));
  }
  // A fast scrub can finish before metadata or the previous seek completes.
  const mediaReady=e=>{if (e.target===video) alignVideo();};
  host.addEventListener("loadedmetadata",mediaReady,true);
  host.addEventListener("seeked",mediaReady,true);
  document.addEventListener("visibilitychange",wake);
  if (resumeTime!=null) settle(tour.frame(time));
  draw();
  wake();
  return {
    position:()=>time,
    reveal() { settle(); draw(); },
    current:()=>({screen:frame.part.screen,clipTime:frame.clipTime}),
    jump(i) {
      time=paused ? entry(i) : tour.starts[i]+.01;
      previous=0;
      draw();
    },
    seek(t) { time=t; paused=true; wake(); draw(); },
    replay() { time=0; paused=false; blocked=false; wake(); draw(); },
    pause(value) {
      if (value===paused) return;
      paused=value;
      // The pause button should leave something to read even mid-scan.
      // A deliberate seek, including all the way to zero, remains exact.
      if (value) settle();
      else {
        if (time>=tour.total-.01) time=0;
        blocked=false;
      }
      wake();
      draw();
    },
    suspend(value) { suspended=value; wake(); },
    dispose() {
      suspended=true;
      wake();
      host.removeEventListener("loadedmetadata",mediaReady,true);
      host.removeEventListener("seeked",mediaReady,true);
      document.removeEventListener("visibilitychange",wake);
    },
  };
}
