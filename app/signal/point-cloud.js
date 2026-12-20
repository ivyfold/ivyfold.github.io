import { drawSymbol } from "./symbols.js";
import { drawMonstera } from "./monstera.js";

export function randomSequence(seed = 0x51ab89) {
  return () => {
    seed = Math.imul(1664525, seed) + 1013904223 | 0;
    return (seed >>> 0) / 4294967296;
  };
}

const side = 1024;
const tau = Math.PI * 2;
export const stride = 4;
export const duration = 1680;
export const clamp = x => Math.max(0, Math.min(1, x));
export const smooth = x => x * x * (3 - 2 * x);

// The plates are mathematical paths drawn only once per app. Never sample the
// smartphone or backdrop: the luminous subject is thousands of individual points.
export function sampleSymbol(slug, count) {
  const plate = document.createElement("canvas");
  plate.width = plate.height = side;
  const ctx = plate.getContext("2d", {willReadFrequently:true});
  ctx.fillStyle = "black";
  ctx.fillRect(0, 0, side, side);
  if (slug === "leafia") drawMonstera(ctx);
  else drawSymbol(ctx, slug);
  const pixels = ctx.getImageData(0,0,side,side).data;
  const rnd = randomSequence(4123 + slug.charCodeAt(0) * 41 + slug.length);
  const data = new Float32Array(count * stride);
  // Keep the canvas constant through a change, including interrupted transitions.
  const scale = slug === "leafia" ? 1 : .95;
  let offset = 0;
  // Bound the attempts even for an empty or partially drawn symbol.
  for (let attempt=0; offset<data.length && attempt<count*150; attempt++) {
    const px = rnd() * side, py = rnd() * side;
    const index = ((py|0)*side + (px|0))*4;
    const luminance = pixels[index] / 255;
    const stem = pixels[index]-pixels[index+1] > 120;
    const density = slug === "leafia" ? luminance*(.54+.46*luminance) : luminance;
    if (rnd() >= density) continue;
    const x = px/side - .5, y = py/side - .5;
    const relief = slug === 'leafia'
      ? .13 * Math.cos((x*.84+y*.54)*6) + .024 * Math.sin((y*.84-x*.54)*32)
      : .13 * Math.cos(x*4) * Math.cos(y*4);
    data[offset++] = x * scale;
    data[offset++] = y * scale;
    data[offset++] = relief + (luminance-.5)*.075 + (rnd()-.5)*.06;
    data[offset++] = stem ? 2.4 : .23 + luminance*.7 + rnd()*.22;
  }
  plate.width=plate.height=1;
  return data;
}

// A cloud has stable particle identities. Snapshot the current positions on a
// new selection so a rapid change of mind continues from the visible shape.
export function makeCloud(count) {
  const rnd = randomSequence();
  const current = new Float32Array(count*stride);
  const origin = new Float32Array(count*stride);
  const drift = new Float32Array(count*stride);
  const seeds = new Float32Array(count);
  let goal = null;
  for (let j=0;j<count;j++) {
    const i = j*stride, seed = rnd(), a = rnd()*tau;
    const spread = .14 + .64*rnd();
    seeds[j] = seed;
    drift[i] = Math.cos(a)*spread;
    drift[i+1] = Math.sin(a)*spread*.73;
    drift[i+2] = rnd()-.5;
    drift[i+3] = rnd();
    current[i] = (rnd()-.5)*1.85;
    current[i+1] = Math.sin(current[i]*9)*.13 + (rnd()-.5)*.54;
    current[i+2] = drift[i+2];
    current[i+3] = .08;
  }
  return {
    current, seeds,
    target(next) { origin.set(current); goal=next; },
    update(t) {
      if (t >= 1) { current.set(goal); return; }
      for (let i=0; i<current.length; i+=stride) {
        const phase = drift[i+3];
        const u = clamp((t - .13*phase - .14*(.5+goal[i])) / .73);
        if (u >= 1) { current[i]=goal[i]; current[i+1]=goal[i+1]; current[i+2]=goal[i+2]; current[i+3]=goal[i+3]; continue; }
        const p = smooth(u);
        const burst = 4 * p * (1-p);
        // A curved, off-axis vortex with depth. The last wave lights the
        // contours as particles arrive one after another from left to right.
        const spin = (u-.46)*3.8 + .56*phase;
        const sx = Math.cos(spin), sy = Math.sin(spin);
        const dx = drift[i], dy = drift[i+1];
        current[i] = origin[i]*(1-p)+goal[i]*p + burst*(dx*sx - dy*sy);
        current[i+1] = origin[i+1]*(1-p)+goal[i+1]*p + burst*(dy*sx + dx*sy)*.78;
        current[i+2] = origin[i+2]*(1-p)+goal[i+2]*p + burst*drift[i+2];
        current[i+3] = (origin[i+3]*(1-p)+goal[i+3]*p)*(1-.56*burst)
          + .52*Math.max(0,1-Math.abs(u-.86)*7);
      }
    }
  };
}
