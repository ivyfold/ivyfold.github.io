// One reversible timeline. A point always belongs to the same place on the
// large projection and to one of the four smaller displays.
const duration = 1650;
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

export function lightPaths(hero, targets) {
  // Seed once per transition. Reversing changes only the direction of time.
  let seed=90743;
  function random() {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  }
  const count=Math.min(2250,Math.max(850,Math.round(hero.h*4.4)));
  const stacked=targets[2].y>targets[0].y+targets[0].h*.5;
  const paths=[];
  targets.forEach((box,i)=>{
    const side=box.x<hero.x ? -1 : 1;
    // Split into four curved streams. On a phone they fan into the corners;
    // on desktop the outer pair takes the higher arcs.
    const bendX=side*hero.h*(stacked ? .18 : .07);
    const bendY=hero.h*(stacked ? (i<2?-.16:.16) : (i===0||i===3?-.29:.20));
    for (let j=0;j<count;j++) {
      const edge=j<count*.44;
      const [u,v]=phonePoint(random,edge);
      const [x,y]=phonePoint(random,edge);
      const scatter=hero.h*(.014+.15*random()**4);
      const phase=random()*tau;
      paths.push({
        box, u,v,x,y,edge,phase,
        // Peel away from top to bottom and assemble from the bases up.
        start:.075+.19*(v+.5)+.16*random(),
        end:.54+.15*(.5-y)+.14*random()+.018*i,
        bendX:bendX+Math.cos(phase)*scatter,
        bendY:bendY+Math.sin(phase)*scatter,
        energy:random(), trail:j%12===0,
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
  const glow=ctx.createRadialGradient(16,16,0,16,16,16);
  glow.addColorStop(0,"#ffffff");
  glow.addColorStop(.14,"#ffffffed");
  glow.addColorStop(.24,color+"c0");
  glow.addColorStop(.48,color+"39");
  glow.addColorStop(1,color+"00");
  ctx.fillStyle=glow;
  ctx.fillRect(0,0,32,32);
  return stamp;
}

function drawLight(ctx, lamp, paths, hero, t, color) {
  const strength=ramp(t,0,.085)*(1-ramp(t,.89,1));
  const size=Math.max(1,hero.h/450);
  ctx.beginPath();
  for (const p of paths) {
    const {box}=p;
    const f=smooth(clamp((t-p.start)/(p.end-p.start)));
    const arc=4*f*(1-f);
    // The edges fold into thin ribbons mid-flight, then reopen to form the
    // radiused bezel and illuminated point matrix of each recipient.
    const spread=1-.92*arc;
    const x=mix(hero.x,box.x,f)+spread*mix(p.u*hero.w,p.x*box.w,f)+arc*p.bendX;
    const y=mix(hero.y,box.y,f)+spread*mix(p.v*hero.h,p.y*box.h,f)+arc*p.bendY;
    const pulse=.78+.22*Math.sin(p.phase+15*t);
    const atRest=p.edge ? mix(.34,.95,f) : mix(.18,.55,f);
    ctx.globalAlpha=strength*pulse*(.35+.65*p.energy)*mix(atRest,.89,arc);
    const r=size*(1.6+p.energy*1.65+arc*1.3+(p.energy>.985?3:0));
    ctx.drawImage(lamp,x-r,y-r,r*2,r*2);
    if (p.trail && arc>0) {
      // Tangent of the curved path. These short streaks stay continuous
      // even if the user reverses direction during a frame.
      const length=arc*.046;
      ctx.moveTo(x,y);
      ctx.lineTo(x-length*(box.x-hero.x+(4-8*f)*p.bendX),
        y-length*(box.y-hero.y+(4-8*f)*p.bendY));
    }
  }
  ctx.globalAlpha=.46*strength;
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

export function createTransfer(story, canvas, color, finish) {
  const gallery=story.parentElement.querySelector("#gallery");
  const hero=story.querySelector("#hero");
  const phones=[...gallery.querySelectorAll(".signal-phone")];
  const entries=phones.map(phone=>phone.closest(".entry"));
  const ctx=canvas.getContext("2d");
  const area=canvas.getBoundingClientRect();
  const scale=Math.min(window.devicePixelRatio || 1,2,2200/area.width);
  canvas.width=Math.round(area.width*scale);
  canvas.height=Math.round(area.height*scale);
  const bounds=node=>{
    const b=node.getBoundingClientRect();
    return {x:b.left-area.left+b.width/2,y:b.top-area.top+b.height/2,w:b.width,h:b.height};
  };
  const source=bounds(story.querySelector("#chassis"));
  const boxes=phones.map(bounds);
  const lamp=ctx && sprite(color);
  const paths=ctx && lightPaths(source,boxes);
  let position, destination, request, last;

  function draw(t) {
    ctx.setTransform(scale,0,0,scale,0,0);
    ctx.clearRect(0,0,area.width,area.height);
    ctx.globalCompositeOperation="lighter";
    story.style.setProperty("--labels",1-ramp(t,0,.17));
    story.style.setProperty("--beam",1-ramp(t,.04,.37));
    reveal(ctx,hero,source,ramp(t,.04,.275),color);
    for (let i=0;i<phones.length;i++) {
      const delay=i*.018;
      const phone=phones[i];
      reveal(ctx,phone,boxes[i],1-ramp(t,.71+delay,.94+delay),color);
      const entry=entries[i];
      entry.style.setProperty("--beam",ramp(t,.51+delay,.76+delay));
      entry.style.setProperty("--labels",ramp(t,.78+delay,.94+delay));
    }
    drawLight(ctx,lamp,paths,source,t,color);
  }
  function tick(now) {
    const delta=Math.max(0,now-last)/duration;
    last=now;
    position=clamp(position+(destination ? delta : -delta));
    draw(position);
    if (position===destination) finish();
    else request=requestAnimationFrame(tick);
  }

  // A changed viewport invalidates all five measured rectangles. Settle on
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
    aim(grid) {
      destination=Number(grid);
      if (position!==undefined) return;
      if (!lamp || preference.matches || !area.width || !source.h) {
        request=requestAnimationFrame(finish);
        return;
      }
      position=1-destination;
      draw(position);
      last=performance.now();
      request=requestAnimationFrame(tick);
    },
    dispose() {
      cancelAnimationFrame(request);
      window.removeEventListener("resize",resized);
      document.removeEventListener("visibilitychange",finish);
      preference.removeEventListener("change",finish);
      story.style.removeProperty("--labels");
      story.style.removeProperty("--beam");
      hero.style.removeProperty("--wipe");
      for (const [i,phone] of phones.entries()) {
        phone.style.removeProperty("--wipe");
        const entry=entries[i];
        entry.style.removeProperty("--beam");
        entry.style.removeProperty("--labels");
      }
      canvas.width=canvas.height=0;
    },
  };
}
