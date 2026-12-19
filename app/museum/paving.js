import * as THREE from "three";
import { glazingShadow } from "./daylight.js";
import { Reflector } from "three/addons/objects/Reflector.js";
import { BAY_WIDTH } from "./gallery-path.js";

// Only shade the small patch of floor under each pavilion. The marble remains
// a single continuous walk target, even through the entrance and open sides.
function layCarpets(scene, booths, stone) {
  const geometry = new THREE.PlaneGeometry(10.8, 7.6);
  const fragmentShader = `
    uniform vec3 dye;
    uniform vec3 matSize;
    uniform vec2 caseCenter;
    uniform vec4 walls[6];
    uniform vec4 turns[3];
    uniform vec3 poles[4];
    uniform float style;
    float rect(vec2 p, vec2 bounds, float bevel) {
      vec2 q = abs(p) - bounds + bevel;
      return min(max(q.x,q.y),0.) + length(max(q,0.)) - bevel;
    }
    uniform sampler2D grain;
    varying vec2 p;
    float stripe(float distanceToLine, float width, float aa) {
      return (1.-smoothstep(width-aa, width+aa, abs(distanceToLine))) * min(1., width/aa);
    }
    void main() {
      float edge = -rect(p,matSize.xy,matSize.z);
      float aa = max(.001, .52*fwidth(edge));

      // Woven double border, fine diamond pattern and softly mottled wool.
      float nap = texture2D(grain, p*.87).r + texture2D(grain, p.yx*2.19).r;
      vec2 thread = abs(fract(vec2(p.x+p.y, p.y-p.x)/.54)-.5);
      float lattice = stripe(min(thread.x, thread.y)-.01, .018, max(.001, fwidth(edge)*1.9));
      vec3 wool = dye * (1.04 + .16*lattice + .85*nap);
      float trim = stripe(edge-.066, .014, aa) + stripe(edge-.188, .008, aa);
      float braid = abs(fract((abs(p.x)+abs(p.y))/.22)-.5);
      trim += .62 * stripe(edge-.126, .035, aa) * smoothstep(.25, .45, braid);
      wool = mix(wool, vec3(.63,.357,.105), clamp(trim, 0., 1.));

      // Inlaid laurel borders and jacquard medallions. Leave most of
      // the weave in shade, with a ribbon of light near the aisle.
      vec2 motif = vec2(p.x+p.y,p.x-p.y)*5.82;
      float leaf = abs(cos(motif.x)*sin(motif.y));
      float patina = smoothstep(.72,.79,leaf) * .29;
      wool *= .69+.11*sin(p.x*.79)+patina;
      if (style == 1.) {
        float rim = stripe(edge-.34,.034,aa);
        wool += rim * vec3(.28,.15,.04)*(.6+.39*cos(47.*atan(p.y,p.x)));
      } else if (style == 2.) {
        float lozenge = length(thread);
        wool += vec3(.054,.043,.027)*stripe(lozenge-.26,.022,aa);
      } else if (style == 3.) {
        // Split oak lifting platform with dark rubber at the ends.
        float strip = fract((p.x + .073)*4.);
        wool = mix(vec3(.016,.021,.019)*(1.+nap),vec3(.22,.084,.031)*(.65+.6*nap+.1*sin(floor(p.x*4.))),
          step(abs(p.x),2.32));
        wool *= .65+.35*smoothstep(.0,.047,strip);
        wool += vec3(.39,.22,.08)*trim;
      }
      float gap = 20.;
      for (int i=0; i<6; ++i) {
        vec2 v = p - walls[i].xy;
        vec2 t = i%2 == 0 ? turns[i/2].xy : turns[i/2].zw;
        gap = min(gap,rect(vec2(dot(t,v),dot(t,vec2(v.y,-v.x))),walls[i].zw, .025));
      }
      for (int i=0; i<4; ++i) gap = min(gap,length(p-poles[i].xy)-poles[i].z);
      float light = smoothstep(-.05,.31,gap)*.53 + smoothstep(.02,1.06,gap)*.35 + .12;
      float lamps = (1.-smoothstep(.0,.98,abs(p.y+1.08))) *
                    (.55+.45*cos((p.x+.26)*6.28)) * smoothstep(.8,1.8,abs(p.x-caseCenter.x));
      float spill = 1.-smoothstep(.16,1.78,length((p-caseCenter)*vec2(.57,1.)));
      vec3 amber = vec3(.18,.076,.016);
      vec3 carpet = (wool + amber*(.55*lamps + .62*spill))*light;

      // Let the contact shadow and the warm light fade onto the stone.
      float outside = 1.-smoothstep(.0,.76,-edge);
      float cover = smoothstep(-aa,aa,edge);
      vec3 fringe = mix(vec3(.011,.005,.002), amber, spill);
      gl_FragColor = vec4(mix(fringe,carpet,cover), mix(.44*outside, 1., cover));
      #include <colorspace_fragment>
    }`;
  for (const booth of booths) {
    const { halfWidth, halfDepth, corner, cabinet, blocks, posts } = booth.layout;
    const walls = [], turns = [], poles = [];
    for (let i = 0; i < 6; ++i) {
      const b = blocks[i];
      walls.push(b ? b.x : 30, b?.z ?? 0, (b?.width ?? 0)/2, (b?.depth ?? 0)/2);
      turns.push(Math.cos(b?.turn ?? 0), Math.sin(b?.turn ?? 0));
    }
    for (let i = 0; i < 4; ++i) {
      const p = posts[i];
      poles.push(p?.x ?? 30, p?.z ?? 0, p?.radius ?? 0);
    }
    const material = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: {
        grain: { value: stone },
        dye: { value: new THREE.Color(booth.color) },
        matSize: { value: [halfWidth,halfDepth,corner] },
        caseCenter: { value: [cabinet.x,cabinet.z + cabinet.depth/2] },
        walls: { value: walls }, turns: { value: turns }, poles: { value: poles },
        style: { value: ({ yolkaboo: 1, widgetgame: 2, loadnote: 3 })[booth.room.id] ?? 0 },
      },
      vertexShader: `
        varying vec2 p;
        void main() {
          p = vec2(position.x, -position.y);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        }`,
      fragmentShader,
    });
    const carpet = new THREE.Mesh(geometry, material);
    carpet.rotation.set(-Math.PI/2, -booth.angle, 0, "YXZ");
    carpet.position.set(booth.x, .006, booth.z);
    carpet.renderOrder = -1;
    scene.add(carpet);
  }
}

// Floor coordinates are in metres, with +Y pointing towards the first exhibit.
// All light patches and slab edges stay fixed in the building as the camera moves.
export function paving(scene, plan, texture, reflect) {
  const size = 2 * (plan.radius + BAY_WIDTH);
  const geometry = new THREE.PlaneGeometry(size, size);
  const stone = texture("plinth-marble.jpg");
  stone.wrapT = stone.wrapS = THREE.RepeatWrapping;
  const surface = reflect
    ? new Reflector(geometry, { textureWidth: 448, textureHeight: 304, multisample: 0, clipBias: .002 })
    : new THREE.Mesh(geometry, new THREE.ShaderMaterial());
  const mat = surface.material;
  mat.uniforms.stone = { value: stone };
  mat.uniforms.radius = { value: plan.radius };
  mat.uniforms.sector = { value: 2 * Math.PI / plan.walls.length };
  mat.defines = reflect ? { POLISHED: 1 } : {};
  mat.vertexShader = `
    varying vec2 pos;
    #ifdef POLISHED
      uniform mat4 textureMatrix;
      varying vec4 reflected;
    #endif
    void main() {
      pos = position.xy;
      #ifdef POLISHED
        reflected = textureMatrix * vec4(position, 1.);
      #endif
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
    }`;
  mat.fragmentShader = `
    uniform sampler2D stone;
    uniform float radius;
    uniform float sector;
    varying vec2 pos;
    #ifdef POLISHED
      uniform sampler2D tDiffuse;
      varying vec4 reflected;
    #endif

    ${glazingShadow}
    // Hash the tile, not the pixel. Adjacent cuts of marble have independent
    // colour, vein direction, polish and a slight difference in surface slope.
    vec3 slab(vec2 id) {
      vec3 a = fract(id.xyx * vec3(.1031,.1030,.0973));
      a += dot(a, a.yzx+33.33);
      return fract((a.xxy+a.yxx)*a.zyx);
    }

    void main() {
      float r = length(pos);
      float theta = atan(pos.x,pos.y+.00001);
      float angle = mod(theta+sector*.5,sector)-sector*.5;
      float wall = radius - r*cos(angle);
      float along = r*sin(angle);
      float occlusion = smoothstep(.4,2.45,wall);
      vec2 p = mat2(.78,.626,-.626,.78)*pos / .92;
      vec2 id = floor(p);
      vec3 cut = slab(id);
      float dark = mod(id.x+id.y,2.);
      vec2 side = fract(p)-.5;
      vec2 flip = step(vec2(.5),cut.xy)*2.-1.;
      // Explicit gradients prevent blurred patches along discontinuous UVs.
      vec2 uv = side*flip*.24+cut.xy;
      float vein = textureGrad(stone,uv,dFdx(p)*flip*.24,dFdy(p)*flip*.24).r - .095;
      float fleck = texture2D(stone,p.yx*.81).r-.095;
      vec3 body = mix(vec3(.42,.325,.243),vec3(.172,.157,.145),dark);
      body *= .88+.24*cut.z + clamp(vein*mix(-1.7,2.6,dark),-.45,.6) + .44*fleck;
      body *= mix(vec3(1.08,.97,.91),vec3(.88,.98,1.07),cut.x);

      float edge = .5-max(abs(side.x),abs(side.y));
      float pixel = max(max(fwidth(p.x),fwidth(p.y)),.001);
      float seam = (1.-smoothstep(.0,.004+pixel,edge)) * min(1.,.006/pixel);
      body *= 1.-.61*seam;

      // A mariner's rose in the marble directly below the whale. Fold
      // each octant about its centre; no extra decals or coplanar surfaces.
      float aa = clamp(fwidth(r)*.65,.001,.085);
      float border = abs(r-2.36);
      float inlay = 1.-smoothstep(.116-aa,.116+aa,border);
      float brass = 1.-smoothstep(.012-aa,.012+aa,abs(border-.114));
      float arc = mod(theta+.3926991,.7853982)-.3926991;
      float wing = mod(theta,.7853982)-.3926991;
      float ticks = abs(mod(theta, .0654498)-.0327249)*r;
      float cutWidth = (1.-smoothstep(.008-aa,.008+aa,ticks))*
                       (1.-smoothstep(.048-aa,.048+aa,border));
      brass += cutWidth*smoothstep(.18,.56,abs(cos(8.*theta)));
      float tip = abs(sin(arc))*r + .11*(r*cos(arc)-2.18);
      float ray = abs(sin(wing))*r + .132*(r*cos(wing)-1.44);
      float compass = 1.-smoothstep(-aa,aa,min(tip,ray));
      float face = smoothstep(-aa,aa,r*sin(tip < ray ? arc : wing));
      float core = 1.-smoothstep(.16-aa,.16+aa,r);
      float outline = 1.-smoothstep(.012-aa,.012+aa,abs(min(tip,ray)));
      float circle = 1.-smoothstep(.014-aa,.014+aa,abs(abs(r-1.68)-.046));
      brass = clamp(brass+core+outline+circle*(1.-compass),0.,1.);
      body = mix(body,vec3(.078,.052,.033)*(.93+vein*1.45),inlay);
      body = mix(body,mix(vec3(.099,.063,.032),vec3(.53,.294,.103),face)*(1.+fleck),compass);
      body = mix(body,vec3(.79,.431,.143)*(1.+vein),brass);

      float sun = daylight(pos)*smoothstep(1.01,1.98,wall);
      vec3 ambient = mix(vec3(.37,.235,.147),vec3(.51,.508,.57),occlusion);
      vec3 lit = body*(ambient + vec3(2.41,1.84,1.42)*sun);
      lit += vec3(.68,.456,.357)*sun*(1.-seam*.75);
      // Soft tungsten spill from case lights, concentrated near the wall.
      float lamp = 1.-smoothstep(.04,.54,abs(mod(along-.32,.94)-.47));
      lit += vec3(.195,.088,.025)*lamp*(1.-smoothstep(.6,3.3,wall));

      vec3 view = normalize(cameraPosition - vec3(pos.x,0.,-pos.y));
      float grazing = 1.-clamp(view.y,0.,1.);
      float gloss = (.098+.47*grazing*grazing*grazing) * (.83+.31*cut.y);
      vec3 bounce = vec3(.35,.31,.28);
      #ifdef POLISHED
        vec2 bend = (cut.xy-.5)*.007 + vec2(vein,fleck)*.026;
        vec2 mirrorUV = reflected.xy/reflected.w + bend;
        vec2 blur = vec2(.002,.014)*(.64+.77*cut.x);
        bounce = texture2D(tDiffuse,mirrorUV).rgb*.32
               + texture2D(tDiffuse,mirrorUV+blur).rgb*.23
               + texture2D(tDiffuse,mirrorUV-blur).rgb*.23
               + texture2D(tDiffuse,mirrorUV+blur*2.2).rgb*.11
               + texture2D(tDiffuse,mirrorUV-blur*2.2).rgb*.11;
      #endif
      lit += bounce * (gloss+.24*brass) * (1.-.85*seam);
      gl_FragColor = vec4(lit*(.12+.88*smoothstep(.3,1.16,wall)),1.);
      #include <colorspace_fragment>
    }`;
  surface.rotation.x = -Math.PI / 2;
  scene.add(surface);
  layCarpets(scene, plan.booths, stone);
  // Receive the same sun shadow over both the marble and the carpet.
  // The overlay never writes depth or changes the floor pick geometry.
  const shadows = new THREE.Mesh(geometry, new THREE.ShadowMaterial({
    color: "#17141a", opacity: .52, depthWrite: false,
  }));
  shadows.rotation.x = -Math.PI / 2;
  shadows.position.y = .009;
  shadows.receiveShadow = true;
  shadows.renderOrder = 0;
  scene.add(shadows);
  return surface;
}
