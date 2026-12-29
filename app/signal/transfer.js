// Layout changes and app switches share the same particle field and timing.
// Each point belongs to a fixed spot on both its source and destination.
const duration = 1900;
const handoff = .36;
// A particle travels for 14% of the timeline on either side of the spin.
const travel = .14;
const spreadDelay = (index,count)=>.032*index/Math.max(1,count-1);
const tilt = .46, pitch = .34;
const cosTilt = Math.cos(tilt), sinTilt = Math.sin(tilt);
const cosPitch = Math.cos(pitch), sinPitch = Math.sin(pitch);
const tau = Math.PI * 2;
const clamp = n => Math.min(1,Math.max(0,n));
const smooth = n => n*n*(3-2*n);
const ramp = (t,start,end) => smooth(clamp((t-start)/(end-start)));
const mix = (a,b,t) => a+(b-a)*t;

// Frame coordinates are normalized to the actual DOM bounds, including the
// perspective of the phone at the exact instant playback stopped.
function phonePoint(random, edge) {
  const x=random()-.5, y=random()-.5;
  const scale=edge ? .5/Math.max(.00001,Math.abs(x),Math.abs(y)) : 1;
  const u=x*scale, v=y*scale;
  const dx=Math.max(0,Math.abs(u)-.34), dy=Math.max(0,Math.abs(v)-.424);
  const radius=Math.max(1,Math.hypot(dx/.16,dy/.076));
  return [u-Math.sign(u)*dx*(1-1/radius),v-Math.sign(v)*dy*(1-1/radius)];
}

export function lightPaths(hero, targets, origins) {
  // Seed once per transition. Reversing changes only the direction of time.
  let seed=90743;
  function random() {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  }
  // Keep the same overall particle budget for a four-phone layout or a
  // longer list of thumbnails.
  const budget=Math.min(9000,Math.max(3400,Math.round(hero.h*17.6)));
  const count=Math.round(budget/targets.length);
  const paths=[];
  targets.forEach((box,i)=>{
    const origin=origins?.[i] ?? hero;
    const delay=spreadDelay(i,targets.length);
    for (let j=0;j<count;j++) {
      const edge=j<count*.44;
      const [u,v]=phonePoint(random,edge);
      const [x,y]=phonePoint(random,edge);
      // A uniform shell with two denser spirals. They turn with the shell,
      // so the rotation stays legible even when thousands of points overlap.
      const band=j%3===0;
      const latitude=random()*2-1;
      const longitude=band ? latitude*4.6+(j%2)*Math.PI+(random()-.5)*.41 : random()*tau;
      const radius=1-.085*random()**2;
      const ring=radius*Math.sqrt(1-latitude*latitude);
      const phase=random()*tau;
      const scatter=hero.h*(.02+.12*random()**3);
      paths.push({
        origin,box,u,v,x,y,edge,phase,band,
        sx:ring*Math.cos(longitude), sy:radius*latitude, sz:ring*Math.sin(longitude),
        // The bezel is last to dissolve and first to reappear. All points
        // are on the sphere from handoff until 1-handoff.
        start:handoff-travel-(edge ? .04*random() : .08*(.5-v)+.035*random()),
        end:1-handoff+travel+(edge ? .04*random() : .08*(.5-y)+.035*random())+delay,
        bendX:Math.cos(phase)*scatter,bendY:Math.sin(phase)*scatter,
        energy:random(),trail:j%13===0,
      });
    }
  });
  return paths;
}

function sprite(color) {
  const stamp=document.createElement("canvas");
  stamp.width=stamp.height=32;
  const ctx=stamp.getContext("2d");
  if (!ctx) return null;
  tint(ctx,color);
  return stamp;
}

function tint(ctx,color) {
  ctx.clearRect(0,0,32,32);
  const glow=ctx.createRadialGradient(16,16,0,16,16,16);
  glow.addColorStop(0,"#ffffff");
  glow.addColorStop(.14,"#ffffffed");
  glow.addColorStop(.24,color+"c0");
  glow.addColorStop(.48,color+"39");
  glow.addColorStop(1,color+"00");
  ctx.fillStyle=glow;
  ctx.fillRect(0,0,32,32);
}

// Centre the sphere above the active projection, or inside the full-screen
// viewer. Its position is independent of the incoming layout at the swap.
function sphere(area,phones,crossing=false) {
  const r=Math.min(area.width*.22,area.height*.18,190);
  // The app emblem moves across the stage on detail entry and return.
  // Keep the ball below that path in portrait and to its right in landscape.
  if (crossing) return area.width<=area.height
    ? {x:area.width*.5,y:area.height*.57,r}
    : {x:area.width*.74,y:area.height*.46,r};
  const centre=(axis,length)=>{
    const mid=phones ? phones.reduce((n,p)=>n+p.box[axis],0)/phones.length : length/2;
    return Math.max(r,Math.min(length-r,mid));
  };
  return {x:centre("x",area.width),y:centre("y",area.height),r};
}

function drawLight(ctx,lamp,paths,globe,t,color,direction=1) {
  // Rotating the precomputed sphere in 3D keeps the front and back moving
  // in opposite directions. All positions depend only on the shared clock.
  const angle=direction*tau*3.7*(t-.5);
  const sin=Math.sin(angle), cos=Math.cos(angle);
  const strength=ramp(t,0,.085)*(1-ramp(t,.89,1));
  const size=Math.max(1,paths[0].origin.h/450);
  const leaving=t<.5;
  const side=(leaving ? 1 : -1)*direction;
  const spin=ramp(t,.15,handoff)*(1-ramp(t,1-handoff,.85));
  const {x:cx,y:cy,r}=globe;
  const scale=r/100*Math.sqrt(5000/paths.length);
  ctx.beginPath();
  for (const p of paths) {
    const phone=leaving ? p.origin : p.box;
    const px=phone.x+(leaving ? p.u : p.x)*phone.w;
    const py=phone.y+(leaving ? p.v : p.y)*phone.h;
    const f=smooth(clamp((leaving ? t-p.start : p.end-t)/travel));
    const arc=4*f*(1-f);

    const rx=p.sx*cos+p.sz*sin, rz=p.sz*cos-p.sx*sin;
    const ry=p.sy*cosPitch+rz*sinPitch;
    const depth=rz*cosPitch-p.sy*sinPitch;
    const gx=cx+r*(rx*cosTilt+ry*sinTilt);
    const gy=cy+r*(ry*cosTilt-rx*sinTilt);
    const bx=p.bendX-side*(py-cy)*.21, by=p.bendY+side*(px-cx)*.21;
    const x=mix(px,gx,f)+arc*bx;
    const y=mix(py,gy,f)+arc*by;

    const pulse=.78+.22*Math.sin(p.phase+15*t);
    const atRest=leaving ? (p.edge ? .34 : .18) : (p.edge ? .95 : .55);
    const front=.5+.5*depth;
    const light=(.16+.84*front*front)*(p.band ? 1.35 : .72);
    ctx.globalAlpha=clamp(strength*pulse*(.35+.65*p.energy)*(mix(atRest,light,f)+.35*arc));
    const base=(phone.h<100 ? .63 : size)*(1.6+p.energy*1.65);
    const glow=scale*(1.8+p.energy*2.3+front*1.4);
    const dot=mix(base,glow,f)+arc+(p.energy>.985 ? 2.6 : 0);
    ctx.drawImage(lamp,x-dot,y-dot,dot*2,dot*2);
    if (p.trail && (arc || spin)) {
      // Follow the tangent of the flight, then the visible rotating surface.
      const length=arc*.034*(leaving ? 1 : -1);
      const sweep=spin*direction*r*.16*front;
      const dx=length*(gx-px+(4-8*f)*bx)+sweep*(rz*cosTilt-rx*sinPitch*sinTilt);
      const dy=length*(gy-py+(4-8*f)*by)-sweep*(rz*sinTilt+rx*sinPitch*cosTilt);
      ctx.moveTo(x,y);
      ctx.lineTo(x-dx,y-dy);
    }
  }
  ctx.globalAlpha=strength*mix(.46,.32,spin);
  ctx.strokeStyle=color;
  ctx.lineWidth=.8*size;
  ctx.stroke();
  ctx.globalAlpha=1;
}

function reveal(ctx, element, box, cut, color) {
  const clip=cut<=0 ? "none" : cut>=1 ? "inset(100% 0 0)" : "inset("+(cut*100).toFixed(2)+"% -25% -12%)";
  element.style.setProperty("--wipe",clip);
  if (cut<=0 || cut>=1) return;
  // A bright front traces the boundary between the dots and the real UI.
  const y=box.y+box.h*(cut-.5);
  const x=box.x-box.w*.5;
  const glow=ctx.createLinearGradient(x,y,x+box.w,y);
  glow.addColorStop(0,color+"00");
  glow.addColorStop(.16,color);
  glow.addColorStop(.5,"white");
  glow.addColorStop(.84,color);
  glow.addColorStop(1,color+"00");
  ctx.fillStyle=glow;
  ctx.shadowBlur=11;
  ctx.shadowColor=color;
  ctx.fillRect(x,y-1,box.w,2);
  ctx.shadowBlur=0;
}

function surface(canvas,finish) {
  const ctx=canvas.getContext("2d");
  // The tour uses the small viewport and details use the dynamic viewport.
  // On mobile these heights can differ even without a window resize.
  let area, scale;
  function fit() {
    const next=canvas.getBoundingClientRect();
    if (area && next.width===area.width && next.height===area.height) return;
    area=next;
    scale=Math.min(window.devicePixelRatio || 1,2,2200/area.width);
    canvas.width=Math.round(area.width*scale);
    canvas.height=Math.round(area.height*scale);
  }
  fit();
  const bounds=node=>{
    const b=node.getBoundingClientRect();
    return {x:b.left-area.left+b.width/2,y:b.top-area.top+b.height/2,w:b.width,h:b.height};
  };
  // A changed viewport invalidates the measured rectangles. Settle on
  // the requested layout immediately instead of landing at obsolete positions.
  const preference=matchMedia("(prefers-reduced-motion: reduce)");
  function resized() {
    const next=canvas.getBoundingClientRect();
    if (next.width!==area.width || next.height!==area.height) finish();
  }
  window.addEventListener("resize",resized);
  document.addEventListener("visibilitychange",finish);
  preference.addEventListener("change",finish);
  return {
    ctx,bounds,area,preference,fit,
    clear() {
      ctx.setTransform(scale,0,0,scale,0,0);
      ctx.clearRect(0,0,area.width,area.height);
      ctx.globalCompositeOperation="lighter";
    },
    release() {
      window.removeEventListener("resize",resized);
      document.removeEventListener("visibilitychange",finish);
      preference.removeEventListener("change",finish);
      canvas.width=canvas.height=0;
    },
  };
}

function storyPhone(story,bounds) {
  return {phone:story.querySelector("#hero"),group:story,box:bounds(story.querySelector("#chassis"))};
}

export function createTransfer(story,canvas,color,finish) {
  return connectPhones(story.parentElement,canvas,color,finish,story,null);
}

function viewerPhones(dialog,bounds) {
  const list=dialog.querySelector(".showcase-index ul");
  const clip=list && bounds(list);
  const phones=[];
  for (const phone of dialog.querySelectorAll(".showcase-row img, .showcase-device")) {
    const box=bounds(phone);
    // Measure again on close. A short viewport may show only part of a row.
    if (clip) {
      const top=Math.max(clip.y-clip.h/2,box.y-box.h/2);
      const bottom=Math.min(clip.y+clip.h/2,box.y+box.h/2);
      if (bottom<=top) continue;
      box.y=(top+bottom)/2;
      box.h=bottom-top;
    }
    phones.push({phone,box});
  }
  return phones;
}

export function createViewerTransfer(stage,dialog,canvas,color,finish) {
  return connectPhones(stage,canvas,color,finish,null,dialog);
}

// Both layouts exist at the same time. Reversing the clock carries each
// particle back to its original position, including during an early close.
function connectPhones(stage,canvas,color,finish,story,dialog) {
  let position, destination, request, last, finished=false;
  function complete() {
    if (finished) return;
    finished=true;
    cancelAnimationFrame(request);
    finish(!!destination);
  }
  const {ctx,bounds,clear,release,preference,area}=surface(canvas,complete);
  const from=story ? [storyPhone(story,bounds)] : projections(stage,bounds);
  const to=dialog ? viewerPhones(dialog,bounds) : projections(stage,bounds);
  const source=from[0].box;
  const globe=sphere(area,dialog ? null : from);
  const lamp=ctx && sprite(color);
  // The first four list items follow tour order. Additional streams split
  // from those phones, or all converge on a single enlarged preview.
  const streams=to.length ? Math.max(4,to.length) : 0;
  const targets=Array.from({length:streams},(_,i)=>to[i%to.length].box);
  const origins=dialog ? targets.map((_,i)=>from[i%from.length].box) : null;
  const paths=lamp && to.length && lightPaths(source,targets,origins);

  function draw(t) {
    clear();
    for (const {phone,group,box} of from) {
      group.style.setProperty("--labels",1-ramp(t,0,.17));
      group.style.setProperty("--beam",1-ramp(t,.04,.32));
      reveal(ctx,phone,box,ramp(t,.035,.195),color);
    }
    if (dialog) {
      dialog.style.setProperty("--veil",ramp(t,.22,.62));
      dialog.style.setProperty("--panel",ramp(t,.58,.78));
      dialog.style.setProperty("--captions",ramp(t,.73,.94));
    }
    for (const [i,{phone,box,group}] of to.entries()) {
      const delay=spreadDelay(i,to.length);
      reveal(ctx,phone,box,1-ramp(t,.805+delay,.965+delay),color);
      group?.style.setProperty("--beam",ramp(t,.62+delay,.81+delay));
      group?.style.setProperty("--labels",ramp(t,.78+delay,.94+delay));
    }
    drawLight(ctx,lamp,paths,globe,t,color);
  }
  function tick(now) {
    const delta=Math.max(0,now-last)/duration;
    last=now;
    position=clamp(position+(destination ? delta : -delta));
    draw(position);
    if (position===destination) complete();
    else request=requestAnimationFrame(tick);
  }

  return {
    aim(forward) {
      destination=Number(forward);
      if (position!==undefined || request) return;
      if (!paths || preference.matches || !area.width || !source.h) {
        request=requestAnimationFrame(complete);
        return;
      }
      position=1-destination;
      draw(position);
      last=performance.now();
      request=requestAnimationFrame(tick);
    },
    dispose() {
      cancelAnimationFrame(request);
      release();
      for (const {phone,group} of [...from,...to]) {
        phone.style.removeProperty("--wipe");
        group?.style.removeProperty("--beam");
        group?.style.removeProperty("--labels");
      }
      for (const key of ["--veil","--panel","--captions"]) dialog?.style.removeProperty(key);
    },
  };
}

// Only the currently visible layout participates. In particular the upcoming
// app has one preview phone even when its neighbours have four screens.
function projections(stage,bounds) {
  const gallery=stage.querySelector("#gallery");
  if (gallery) return [...gallery.querySelectorAll(".signal-phone")].map(phone=>({
    phone, group:phone.closest(".entry"), box:bounds(phone),
  }));
  const story=stage.querySelector("#story");
  if (story) return [storyPhone(story,bounds)];
  const group=stage.querySelector(".signal-device");
  const phone=group.querySelector(".signal-phone");
  return [{phone,group,box:bounds(phone)}];
}

function blendLight(from,to,t) {
  let result="#";
  for (let i=1;i<7;i+=2) {
    const channel=hex=>parseInt(hex.slice(i,i+2),16);
    result+=Math.round(mix(channel(from),channel(to),t)).toString(16).padStart(2,"0");
  }
  return result;
}

export function createAppTransfer(canvas,fromColor,toColor,direction,swap,finish) {
  const stage=canvas.parentElement;
  let swapped=false, finished=false, request, redirect;
  function complete() {
    if (finished) return;
    finished=true;
    cancelAnimationFrame(request);
    if (!swapped || redirect) swap();
    finish();
  }
  const {ctx,bounds,clear,release,preference,area,fit}=surface(canvas,complete);
  const copyPanel=()=>stage.querySelector("[data-crossing=true] > :is(.projection-product,.signal-detail)");
  let copy=copyPanel();
  let phones=projections(stage,bounds);
  const source=phones[0].box;
  const origins=Array.from({length:4},(_,i)=>phones[i%phones.length].box);
  const targets=origins.map(box=>({...box}));
  const paths=ctx && lightPaths(source,targets,origins);
  const globe=sphere(area,phones,!!copy);
  const lamp=ctx && sprite(fromColor);
  let color=fromColor;

  function reset() {
    copy?.style.removeProperty("opacity");
    for (const {phone,group} of phones) {
      phone.style.removeProperty("--wipe");
      group.style.removeProperty("--beam");
      group.style.removeProperty("--labels");
    }
  }
  function paintScreens(t,color) {
    // Keep text clear of the travelling light, particularly on portrait grids.
    copy?.style.setProperty("opacity",swapped ? ramp(t,.63,.84) : 1-ramp(t,.05,.28),"important");
    for (const [i,{phone,group,box}] of phones.entries()) {
      const delay=spreadDelay(i,phones.length);
      const cut=swapped ? 1-ramp(t-delay,.805,.965) : ramp(t,.035,.195);
      reveal(ctx,phone,box,cut,color);
      group.style.setProperty("--beam",swapped ? ramp(t-delay,.62,.81) : 1-ramp(t,.04,.32));
      group.style.setProperty("--labels",swapped ? ramp(t-delay,.76,.94) : 1-ramp(t,0,.19));
    }
  }
  function changeProjection() {
    // Hide the source even when a slow frame crossed the hand-off point.
    paintScreens(handoff,fromColor);
    swap();
    swapped=true;
    reset();
    fit();
    clear();
    copy=copyPanel();
    phones=projections(stage,bounds);
    // Exchange light with the neighbouring phone. On a 2x2 grid follow
    // the perimeter rather than traversing the diagonal.
    const order=phones.length===4 && phones[2].box.y>phones[0].box.y+phones[0].box.h*.5
      ? [0,1,3,2] : [0,1,2,3];
    for (let i=0;i<4;i++) {
      const next=order[(order.indexOf(i)+direction+4)%4];
      Object.assign(targets[i],phones[next%phones.length].box);
    }
  }
  let previous=performance.now(), position=0;
  function tick(now) {
    const dt=Math.max(0,now-previous)/duration;
    previous=now;
    clear();
    if (redirect) {
      // Retrace only the landing portion. Never flash a fully assembled
      // intermediate app, or restart from the original phone on rapid taps.
      position=Math.max(handoff,position-2*dt);
      if (position===handoff) {
        toColor=redirect;
        redirect=null;
        changeProjection();
      }
    } else {
      position=clamp(position+dt);
      if (!swapped && position>=handoff) changeProjection();
    }
    const next=blendLight(fromColor,toColor,ramp(position,handoff,.72));
    if (color!==next) {
      color=next;
      tint(lamp.getContext("2d"),color);
    }
    paintScreens(position,color);
    drawLight(ctx,lamp,paths,globe,position,color,direction);
    if (position===1) complete();
    else request=requestAnimationFrame(tick);
  }
  if (!lamp || preference.matches || !area.width || !source.h) {
    request=requestAnimationFrame(complete);
  } else {
    tick(previous);
  }
  return {
    redirect(color) {
      if (swapped) redirect=color;
      else toColor=color;
    },
    dispose() {
      cancelAnimationFrame(request);
      reset();
      release();
    },
  };
}
