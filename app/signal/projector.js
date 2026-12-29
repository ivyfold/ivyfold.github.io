// Units in the projection volume are fractions of the physical phone height.
// The CSS screen and its point cloud use the same centre, yaw and perspective.
const vertex = `
  precision highp float;
  attribute vec4 seed;
  uniform vec2 extent;
  uniform vec3 pose;
  uniform float size,t,scan,build;
  varying float alpha;
  const float tau=6.2831853;
  vec2 project(vec2 p) {
    p*=pose.z;
    return vec2(p.x*cos(pose.x),p.y+pose.y)/(1.+p.x*sin(pose.x)/2.6);
  }
  float edge(vec2 p){
    vec2 d=abs(p)-vec2(.201,.462);
    return length(max(d,vec2(0)))+min(max(d.x,d.y),0.)-.038;
  }
  void main(){
    float a=seed.x,b=seed.y,c=seed.z,k=seed.w;
    float w=t*1.38+tau*a, y=b-.5;
    float heat=1.-scan;
    vec2 p;
    float lum=1.,r=1.;
    if(k<2.){
      // Dust from a curved wave on the walls flies onto the depth-corrected
      // perimeter and the dot matrix of the still-unlit part of the display.
      vec2 dest=vec2((a-.5)*.478,y);
      if(k<1.){
        vec2 dir=vec2(cos(a*tau),sin(a*tau));
        vec2 side=dir/max(abs(dir.x),abs(dir.y));
        vec2 corner=max(abs(side)*vec2(.239,.5)-vec2(.201,.462),vec2(0));
        dest=side*vec2(.239,.5)+sign(dir)*normalize(corner)*(.038-length(corner));
        dest+=dir*(.002+.055*pow(b,9.))*(.4+.6*sin(w*2.+c*52.));
        lum=(.33+heat*.62)*(.4+c);
      }else{
        dest=vec2(floor(a*86.)/86.-.5,floor(b*180.)/180.-.5)*vec2(.47,.98);
        float field=smoothstep(-.015,.018,.5-dest.y-scan);
        float bright=exp(-90.*abs(.5-dest.y-scan));
        lum=field*(.15+.35*c)+bright*.92;
        if(edge(dest)>.0)lum=0.;
      }
      float join=smoothstep(.27*c+.13*(.5-dest.y),.72+.27*c,build);
      float hand=step(.5,a)*2.-1.;
      vec2 room=vec2(hand*(.43+1.25*b),.46+.07*sin(13.*b+t*2.+hand)+.16*(c-.5));
      p=mix(room,project(dest),join);
      p+=sin(3.14159*join)*vec2(.23*cos(w+5.*b),-.32-.31*a+.21*cos(tau*c+join*4.));
      lum*=.50+.50*join;
      r=.76+.54*c;
    }else if(k<3.){
      // An upward vortex, in front at the foot and behind the lit display.
      float u=fract(a+t*(.13+.12*c));
      float spin=4.9*u+b*tau+t*.64;
      float radius=.07+.248*smoothstep(0.,.23,u)+.118*c*c;
      p=vec2(cos(spin)*radius,.61-1.26*u+sin(spin)*.064);
      float above=smoothstep(.1,.34,u);
      float outside=smoothstep(.21,.27,abs(p.x));
      lum=(.5+.78*heat)*(.12+c*c)*(1.-smoothstep(.46,1.,u))*
        mix(1.,outside,above);
      r=.56+1.55*pow(c,6.);
    }else if(k<4.){
      // The luminous pedestal has a rotating corona and separate fine ticks.
      float phase=tau*a+t*(b<.52?.39:-.25);
      float radius=b<.52?.348+.009*c:.225+.13*pow(c,3.);
      p=vec2(cos(phase)*radius,.61+.171*sin(phase)*radius+.004*(c-.5));
      lum=(.22+.51*c)*(1.+.38*cos(6.*phase+t*3.));
      r=.67+c*.67;
    }else if(k<5.){
      // Two continuous sinuous streams from the walls meet at the emitter.
      float side=step(.5,b)*2.-1.;
      float u=fract(a+t*(.05+.09*c));
      float v=1.-u;
      float f=v*8.+t*1.15+side*.67;
      p=vec2(side*(1.42*v+.015),.604-.135*v-.124*sin(3.14*v)+.082*sin(f)*sin(3.14*v));
      p.y+=(fract(b*2.)-.5)*(.04+.18*v)*(c+.06);
      lum=smoothstep(0.,.33,u)*(.15+.52*c)*(.55+.45*cos(f*.73+t))+.05;
      r=.68+1.2*pow(c,6.);
    }else{
      // Loose points carried off the leading edge give each chapter a wipe
      // with a physical front, even when the timeline is scrubbed backwards.
      vec2 dest=vec2((a-.5)*.46,.5-scan);
      p=project(dest)+vec2((a-.5)*.17,.235*(.13-c))*pow(b,3.);
      lum=build*(1.-smoothstep(.87,1.,scan))*smoothstep(.0,.13,scan)*(.36+.58*c);
      r=.75+c*.8;
    }
    float twinkle=.76+.32*sin(38.*a+13.*c+t*(2.+b*4.));
    alpha=lum*twinkle;
    gl_Position=vec4(p*vec2(2.,-2.)/extent,0.,1.);
    gl_PointSize=clamp(size*r*(.85+step(.996,c)*1.5),1.,24.);
  }`;
const fragment = `
  precision mediump float;
  varying float alpha;
  uniform vec3 hue;
  void main(){
    vec2 q=gl_PointCoord-.5;
    float d=dot(q,q);
    float core=1.-smoothstep(.002,.030,d);
    float halo=.16*exp(-21.*d)+.09*exp(-7.*d);
    gl_FragColor=vec4((hue*(halo+core)+vec3(.28)*core)*alpha,1.);
  }`;

// Match the two reference projections exactly. Other apps use their room light.
function paletteFor(light) {
  const hex = light.toLowerCase();
  if (hex === "#00efff") return { rgb: [.12, .94, 1], ink: "#68faff" };
  if (hex === "#43ff97") return { rgb: [.30, .94, .67], ink: "#70ffbc" };
  const rgb = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
  return { rgb, ink: hex };
}

function seeds() {
  const counts = [4250, 15480, 2900, 2900, 4400, 1600];
  const points = new Float32Array(counts.reduce((a, b) => a + b) * 4);
  let index = 0, seed = 9622174;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    return (seed >>> 0) / 4294967296;
  }
  counts.forEach((n, k) => {
    for (let i = 0; i < n; i++) {
      points[index++] = k === 1 ? (i % 86 + .25) / 86 : random();
      points[index++] = k === 1 ? (Math.floor(i / 86) + .25) / 180 : random();
      points[index++] = random();
      points[index++] = k;
    }
  });
  return points;
}

function hardware(gl) {
  const program = gl.createProgram();
  if (!program) return null;
  for (const [type, src] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    if (!shader) {
      gl.deleteProgram(program);
      return null;
    }
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  const buffer = gl.createBuffer();
  if (!buffer) {
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  const points = seeds();
  const count = points.length / 4;
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW);
  const slot = gl.getAttribLocation(program, "seed");
  gl.enableVertexAttribArray(slot);
  gl.vertexAttribPointer(slot, 4, gl.FLOAT, false, 0, 0);
  const u = {};
  for (const name of ["extent", "pose", "size", "t", "scan", "build", "hue"]) {
    u[name] = gl.getUniformLocation(program, name);
  }
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE);
  return {
    draw(frame, palette, {width, height, h, scale}) {
      gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(u.extent, width / h, height / h);
      gl.uniform3f(u.pose, frame.angle * Math.PI / 180, frame.lift, frame.scale);
      gl.uniform1f(u.size, Math.min(6.1, Math.max(3.65, h * .0108)) * scale);
      gl.uniform1f(u.t, frame.t);
      gl.uniform1f(u.scan, frame.scan);
      gl.uniform1f(u.build, frame.build);
      gl.uniform3fv(u.hue, palette.rgb);
      gl.drawArrays(gl.POINTS, 0, count);
    },
    dispose() {
      gl.useProgram(null);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}

// Without WebGL, keep the emitter and moving screen edge over the video.
function software(ctx) {
  const {canvas} = ctx;
  const tau = 2 * Math.PI;
  return {
    draw(s, palette, {h, scale}) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(h * scale, 0, 0, h * scale, canvas.width / 2, canvas.height / 2);
      ctx.fillStyle = palette.ink;
      ctx.globalCompositeOperation = "lighter";
      const yaw = Math.cos(s.angle * Math.PI / 180), r = 1.25 / h;
      for (let i = 0; i < 3850; i++) {
        const a = i / 3850, b = i * .618034 % 1, c = i * .352437 % 1;
        const u = (b + s.t * (.14 + .07 * c)) % 1;
        let x, y;
        if (i < 1600) {
          const phi = b * tau, cs = Math.cos(phi), sn = Math.sin(phi);
          const k = Math.max(Math.abs(cs), Math.abs(sn));
          const destX = .235 * cs / k * yaw, destY = .495 * sn / k;
          const f = Math.pow(s.build, .65 + c);
          x = (b > .5 ? 1 : -1) * (.6 + c) * (1 - f) + destX * f + .02 * (c - .5);
          y = .51 * (1 - f) + destY * f - .28 * Math.sin(Math.PI * f);
        } else if (i < 2800) {
          x = Math.cos(u * 4 + c * tau + s.t) * (.30 + .1 * c);
          y = .61 - u * 1.15;
          if (Math.abs(x) < .24 && u > .09) continue;
        } else {
          x = (a > .864 ? 1 : -1) * (1 - u) * 1.24;
          y = .61 - .13 * (1 - u) + .07 * Math.sin(x * 8 + s.t) * Math.sin(u * Math.PI) + .06 * (c - .5);
        }
        ctx.globalAlpha = (.26 + .55 * c) * (.72 + .25 * Math.sin(s.t * 3 + b * 50));
        ctx.fillRect(x, y, r, r);
      }
    },
    dispose() {
      canvas.width = canvas.height = 0;
    },
  };
}

// The caller owns the container. A fresh canvas allows a switch to 2D after
// context loss and prevents a Strict Mode remount from reusing a lost context.
export function createProjector(container, host, hero) {
  let canvas, renderer, lastFrame, lastLight, palette, disposed = false;
  const view = {width: 0, height: 0, h: 0, scale: 1};

  function paint() {
    if (lastFrame && view.width && view.height && view.h) {
      renderer?.draw(lastFrame, palette, view);
    }
  }
  function resize() {
    if (disposed) return;
    view.width = host.clientWidth;
    view.height = host.clientHeight;
    view.h = hero.clientHeight;
    if (!view.width || !view.height || !view.h) return;
    view.scale = Math.min(window.devicePixelRatio || 1, 1.75, 2048 / view.width);
    const w = Math.round(view.width * view.scale);
    const h = Math.round(view.height * view.scale);
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    paint();
  }
  function install(useSoftware) {
    canvas = document.createElement("canvas");
    canvas.style.cssText = "display:block;width:100%;height:100%";
    canvas.setAttribute("aria-hidden", "true");
    if (useSoftware) {
      const ctx = canvas.getContext("2d");
      renderer = ctx && software(ctx);
    } else {
      const gl = canvas.getContext("webgl", {
        alpha: false, antialias: false, depth: false, powerPreference: "low-power",
      });
      renderer = gl && hardware(gl);
      if (!renderer) {
        gl?.getExtension("WEBGL_lose_context")?.loseContext();
        return install(true);
      }
      canvas.addEventListener("webglcontextlost", recover);
    }
    container.replaceChildren(canvas);
    resize();
  }
  function release() {
    canvas.removeEventListener("webglcontextlost", recover);
    renderer?.dispose();
    canvas.remove();
  }
  function recover() {
    if (disposed) return;
    release();
    install(true);
  }

  install(false);
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  observer.observe(hero);
  return {
    draw(frame, light) {
      if (disposed) return;
      if (light !== lastLight) {
        palette = paletteFor(light);
        lastLight = light;
      }
      lastFrame = frame;
      paint();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      observer.disconnect();
      release();
    },
  };
}
