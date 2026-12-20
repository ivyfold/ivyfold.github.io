// Additive light with a tiny hot core and a much softer halo. Use one point
// draw, without a full-screen bloom framebuffer or an animation dependency.
const vertex = `
attribute vec4 point;
attribute float seed;
uniform float clock, size;
uniform vec2 gaze;
uniform vec3 brush;
varying float intensity;
void main() {
  float t = clock;
  vec2 p=point.xy;
  float depth=point.z;
  float phase=seed*127.0;
  vec2 lean=gaze*.38 + .08*vec2(sin(t*.62),cos(t*.52));
  p += (depth-.075)*lean;
  p.y += sin(t*1.55+3.6*p.x)*.007;
  p += .002*vec2(cos(t*1.8+phase),sin(phase+t*1.7));
  vec2 delta=p-brush.xy;
  float wave=brush.z * (1.-smoothstep(.0,.145,length(delta)));
  p+=wave*(delta*.81+vec2(-delta.y,delta.x)*.74);
  float twinkle = .85 + .23*sin(t*(1.25+seed*2.0)+phase);
  float front = fract(t*.18)*1.8-.9;
  float trace = max(0.,1.-abs(p.x+0.32*p.y-front)*14.);
  intensity = point.w * twinkle * (1.+trace*.7+wave*.95) * (.6+1.05*seed);
  gl_Position = vec4(p.x,-p.y,0.,1.);
  gl_PointSize = size*(.7+seed*.48+step(.993,seed)*1.02+depth*.48);
}`;
const fragment = `
precision mediump float;
uniform vec3 tint;
varying float intensity;
void main() {
  vec2 uv=gl_PointCoord-.5;
  float d=dot(uv,uv);
  float hot = 1.-smoothstep(.0007,.012,d);
  float halo = .12*exp(-16.*d) + .16*exp(-95.*d);
  vec3 colour = tint * (hot+halo) + vec3(.26)*hot*hot*max(0.,intensity-.77);
  gl_FragColor=vec4(colour*intensity,1.);
}`;

function programFor(gl) {
  const program=gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  return program;
}

function webGLPoints(canvas, gl, program, cloud) {
  gl.useProgram(program);
  function buffer(name, array, width, mode) {
    const slot=gl.getAttribLocation(program,name);
    const obj=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,obj);
    gl.bufferData(gl.ARRAY_BUFFER,array,mode);
    gl.enableVertexAttribArray(slot);
    gl.vertexAttribPointer(slot,width,gl.FLOAT,false,0,0);
    return obj;
  }
  const seeds=buffer('seed',cloud.seeds,1,gl.STATIC_DRAW);
  const points=buffer('point',cloud.current,4,gl.DYNAMIC_DRAW);
  const uniform = name=>gl.getUniformLocation(program,name);
  const brushSlot=uniform("brush");
  const time=uniform("clock"), gaze=uniform("gaze"), tint=uniform("tint"), size=uniform("size");
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE,gl.ONE);
  return {
    draw({clock,x,y,rgb,dirty,brush}) {
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      if(dirty) gl.bufferSubData(gl.ARRAY_BUFFER,0,cloud.current);
      gl.uniform1f(time,clock);
      gl.uniform2f(gaze,x,y);
      gl.uniform3fv(brushSlot,brush);
      gl.uniform3fv(tint,rgb);
      gl.uniform1f(size,canvas.width/(cloud.seeds.length<15000?98:125));
      gl.drawArrays(gl.POINTS,0,cloud.seeds.length);
    },
    dispose() {
      gl.deleteBuffer(points);
      gl.deleteBuffer(seeds);
      gl.deleteProgram(program);
    },
  };
}

// A lightweight software path for browsers without WebGL. It uses the same
// moving vertices, so app selection, replay and reduced motion still work.
function canvasPoints(canvas, cloud) {
  const ctx=canvas.getContext("2d");
  const {seeds,current}=cloud;
  return {
    draw({clock,x,y,rgb,brush}) {
      const w=canvas.width, s=w*.5;
      ctx.clearRect(0,0,w,w);
      ctx.globalCompositeOperation="lighter";
      ctx.fillStyle='rgb('+rgb.map(v=>Math.round(v*255)).join(',')+')';
      const step=seeds.length>15000 ? 2 : 1;
      for(let n=0;n<seeds.length;n+=step) {
        const i=n*4, z=current[i+2]-.075, seed=seeds[n];
        let px=(1+current[i]+z*.38*x)*s;
        let py=(1+current[i+1]+z*.38*y+Math.sin(clock*1.55+3.6*current[i])*.007)*s;
        if(brush[2]>0) {
          const dx=current[i]-brush[0], dy=current[i+1]-brush[1];
          const wave=brush[2]*s*Math.max(0,1-Math.sqrt(dx*dx+dy*dy)/.145);
          px+=wave*(dx*.81-dy*.74);
          py+=wave*(dy*.81+dx*.74);
        }
        const size=w*(.00085+.0011*seed);
        ctx.globalAlpha=Math.min(1,current[i+3]*(.82+.18*Math.cos(seed*200+clock*2)));
        ctx.fillRect(px,py,size,size);
      }
    },
    dispose() {},
  };
}

export function createRenderer(canvas, cloud, software) {
  if (!software) {
    const gl = canvas.getContext("webgl",{alpha:false,antialias:false,depth:false,powerPreference:"low-power"});
    if (gl) {
      const program=programFor(gl);
      // The canvas cannot switch contexts. The owner can replace it if
      // driver compilation fails or the GPU context is subsequently lost.
      return program && webGLPoints(canvas,gl,program,cloud);
    }
  }
  return canvasPoints(canvas,cloud);
}
