import * as THREE from "three";
import { box, mesh, painted } from "./architecture.js";

const PI = Math.PI;
const TAU = PI * 2;
const up = new THREE.Vector3(0,1,0);
const point = (x,y,z) => new THREE.Vector3(x,y,z);

function pivot(parent,x,y,z) {
  const group = new THREE.Group();
  group.position.set(x,y,z);
  parent.add(group);
  return group;
}

function rod(g, mat, a, b, radius, end = radius, sides = 6) {
  const span = b.clone().sub(a);
  const geometry = new THREE.CylinderGeometry(end, radius, span.length(), sides, 1, true);
  const part = mesh(g,geometry,mat,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);
  part.quaternion.setFromUnitVectors(up,span.normalize());
}

function turned(g, mat, x, y, z, profile, sides = 16) {
  const curve = profile.map(([r,h]) => new THREE.Vector2(r,h));
  return mesh(g,new THREE.LatheGeometry(curve,sides),mat,x,y,z);
}

// Light and pigment across a surface are stored with its vertices. One
// shared material can describe many colours without per-object uniforms.
function pigment(geometry, sample) {
  const pos = geometry.attributes.position;
  const rgb = new THREE.BufferAttribute(new Float32Array(pos.count*3),3);
  for (let i=0; i<pos.count; i++) {
    const c = sample(i,pos.getX(i),pos.getY(i),pos.getZ(i));
    rgb.setXYZ(i,c.r,c.g,c.b);
  }
  geometry.setAttribute("color",rgb);
  return geometry;
}

function surface(g, mat, nx, ny, sample) {
  const geometry = new THREE.PlaneGeometry(1,1,nx,ny);
  const pos = geometry.attributes.position;
  pigment(geometry,i => {
    const [x,y,z,color] = sample((i%(nx+1))/nx, Math.floor(i/(nx+1))/ny);
    pos.setXYZ(i,x,y,z);
    return color;
  });
  geometry.computeVertexNormals();
  mesh(g,geometry,mat,0,0,0);
}

function mount(g,m,variant) {
  const stone = variant === 0 ? m.marble : m.wood;
  turned(g,m.dark,0,0,0,[[.94,0],[.964,.016],[.964,.049],[.916,.055]],20).scale.z = .56;
  turned(g,stone,0,.054,0,[[.92,0],[.863,.017],[.863,.088],[.948,.112],[0,.112]],20).scale.z = .56;
  for (const [r,h] of [[.938,.047],[.93,.147]]) {
    turned(g,m.gilt,0,h,0,[[r,.0],[r,.014],[r-.022,.019]],20).scale.z = .56;
  }
}

function matrixRock(g,m,x,y,z,size,seed) {
  const rock = new THREE.IcosahedronGeometry(1,1);
  const p = rock.attributes.position;
  // Perturb shared corners in position space so fractured edges stay closed.
  for (let i=0; i<p.count; ++i) {
    const a = p.getX(i), b = p.getY(i), c = p.getZ(i);
    const k = 1+.163*Math.sin(a*17+b*8+c*23+seed);
    p.setXYZ(i,a*k,Math.max(-.48,b*k),c*k);
  }
  rock.computeVertexNormals();
  pigment(rock,(i,a,b) => new THREE.Color("#88705a")
    .multiplyScalar((.71+.21*Math.cos(Math.floor(i/3)*251+seed))*(1.04+.54*b)));
  mesh(g,rock,m.pigment,x,y,z).scale.set(...size);
}

// A pocket field register, brass measuring dividers and a lens in a turned
// bezel. Kept small relative to the mounted specimens to establish scale.
function fieldKit(g,m,kind) {
  const kit = pivot(g,kind===1?0:-.557,.167,kind===1 ? .307 : .22);
  kit.rotation.y = kind===1 ? .135 : -.21;
  box(kit,m.wood,0,.015,0,.368,.03,.25);
  box(kit,m.marble,0,.057,.004,.341,.059,.231);
  box(kit,m.wood,0,.097,0,.366,.023,.25);
  box(kit,m.enamel,-.163,.059,0,.038,.104,.253);
  for (let n=-1; n<=1; n++) box(kit,m.gilt,-.165,.06,n*.083,.041,.108,.012);
  if (kind===1) {
    rod(kit,m.gilt,point(-.136,.118,-.042),point(.128,.118,.092),.015,.005);
    rod(kit,m.gilt,point(-.136,.118,-.042),point(.129,.118,-.072),.015,.005);
    mesh(kit,new THREE.CylinderGeometry(.027,.029,.029,10),m.gold,-.133,.125,-.042);
  } else {
    mesh(kit,new THREE.TorusGeometry(.084,.012,5,20),m.gilt,-.054,.126,-.009).rotation.x = PI/2;
    mesh(kit,new THREE.SphereGeometry(.077,12,6),m.enamel,-.054,.121,-.009).scale.y = .107;
    rod(kit,m.gilt,point(.018,.122,.023),point(.146,.121,.083),.015,.02);
  }
}

function crystals(g,m,v) {
  const tints = [["#452a66","#e2b5ff"],["#196559","#8affe4"],["#ad4a12","#fff1a9"]][v];
  const dark = new THREE.Color(tints[0]), clear = new THREE.Color(tints[1]);
  matrixRock(g,m,0,.26,0,[.764,.207,.404],v);
  for (let i=0; i<16; ++i) {
    const phi = i*2.4 + v;
    const radius = i===0 ? 0 : Math.sqrt(i/16);
    const height = (1.54 - 1.07*radius) * (1 + Math.sin(i*15+v)*.12);
    const r = .093 + .099*(.5+.5*Math.sin(phi*3.7));
    const cluster = pivot(g,Math.cos(phi)*radius*.487,.313,Math.sin(phi)*radius*.268);
    cluster.rotation.z = -.76*radius*Math.cos(phi);
    cluster.rotation.x = .29*radius*Math.sin(phi);
    cluster.rotation.y = phi;
    const form = new THREE.CylinderGeometry(r*.94,r,height,6,1,true);
    const tip = new THREE.ConeGeometry(.94*r,r*1.48,6,1,true);
    for (const [piece,offset] of [[form,height/2],[tip,height+r*.74]]) {
      const stone = piece.toNonIndexed();
      stone.computeVertexNormals();
      pigment(stone,(j,x,y) => dark.clone().lerp(clear,Math.min(.97,(offset+y)/height*.86))
        .multiplyScalar(.65+.38*Math.sin(Math.floor(j/6)*124.2+phi)));
      mesh(cluster,stone,m.gem,0,offset,0);
    }
    matrixRock(g,m,.67*Math.cos(phi),.202,.343*Math.sin(phi),[.15,.087,.105],i+v);
  }
  return ["Amethyst druse","Green beryl","Golden citrine"][v];
}

function fossil(g,m,v) {
  const end = [-.56,-.94,-.16][v];
  const tint = new THREE.Color(["#dfaa62","#edd5ab","#958276"][v]);
  const ribs = [46,39,52][v];
  const shell = pivot(g,0,1.054,.023);
  shell.rotation.y = [-.22,.18,-.1][v];
  // Logarithmic coil with a widening hollow aperture and raised costae.
  surface(shell,m.pigment,ribs*3,10,(u,t) => {
    const phi = t*TAU;
    const a = end+(u-1)*TAU*2.21;
    const r = .568*Math.exp(.175*(a-end));
    const relief = Math.cos(u*ribs*TAU);
    const lip = r*(.527+.055*relief);
    const h = r+Math.cos(phi)*lip;
    const color = tint.clone().multiplyScalar((.61+.22*relief+.06*Math.sin(phi*7+a*2))*(.44+u*.67));
    return [Math.cos(a)*h, Math.sin(a)*h, Math.sin(phi)*lip*.816,color];
  });
  const aperture = mesh(shell,new THREE.CircleGeometry(.29,14),m.dark,
    .568*Math.cos(end),.568*Math.sin(end),0);
  aperture.rotation.order = "ZXY";
  aperture.rotation.set(-PI/2,0,end);
  aperture.scale.y = .816;
  for (const sign of [-1,1]) {
    rod(g,m.gilt,point(sign*.348,.17,-.088),point(sign*.305,.942,-.085),.025);
    matrixRock(g,m,sign*.389,.246,0,[.337,.178,.294],v+sign);
    matrixRock(g,m,sign*.659,.216,.131,[.174,.111,.17],v);
  }
  return ["Ammonite","Ribbed ammonite","Pyritised ammonite"][v];
}

function heavens(g,m,v) {
  const support = [[.386,0],[.39,.059],[.342,.089],[.188,.111],[.124,.157],
    [.084,.239],[.078,.349],[.113,.399],[.112,.452],[.035,.485]];
  turned(g,m.wood,0,.165,0,support);
  for (const [h,r] of [[.215,.393],[.38,.131],[.531,.107]]) {
    turned(g,m.gilt,0,h,0,[[r,.0],[r,.026],[r-.011,.029]]);
  }
  const sky = pivot(g,0,1.244,0);
  const ring = (r,thickness,pitch,roll,yaw,mat) => {
    const orbit = mesh(sky,new THREE.TorusGeometry(r,thickness,5,32),mat,0,0,0);
    orbit.rotation.set(pitch,yaw,roll,"ZYX");
    return orbit;
  };
  ring(.711,.036,0,0,0,m.gilt);
  ring(.659,.02,0,0,.39,m.gold);
  ring(.62,.024,1.29,.43-v*.28,0,m.gilt);
  ring(.566,.019,1.09,-.15-v*.28,.354,m.gilt);
  ring(.485,.022,1.54,-.35,.24+v*.27,m.gilt);
  for (let i=0; i<24; i++) {
    const a = i*PI/12;
    box(sky,m.iron,.715*Math.sin(a),.715*Math.cos(a),.036,.013,i%3 ? .027 : .047,.009).rotation.z = -a;
  }
  const planets = pivot(sky,0,0,0);
  planets.rotation.z = .32-.48*v;
  rod(planets,m.gilt,point(0,-.726,0),point(0,.748,0),.021);
  mesh(planets,new THREE.SphereGeometry(.061,10,6),m.gold,0,.758,0);
  const core = [.229,.161,.276][v];
  mesh(planets,new THREE.SphereGeometry(core,18,10),v===1 ? m.gilt : m.enamel,0,0,0);
  mesh(planets,new THREE.TorusGeometry(core,.012,5,24),m.gilt,0,0,0).rotation.x = PI/2;
  for (let i=0; i<=v; ++i) {
    const a = 1.75+2.1*i;
    const p = point(.46*Math.sin(a),.46*Math.cos(a),.097);
    rod(planets,m.gold,point(0,0,0),p,.009);
    mesh(planets,new THREE.SphereGeometry(.066,10,6),i===1 ? m.enamel : m.gilt,p.x,p.y,p.z);
  }
  return ["Armillary sphere","Heliocentric orrery","Celestial globe"][v];
}
function telescope(g,m,v) {
  const legTips = [[-.682,.166,.218],[.682,.166,.215],[.064,.166,-.441]];
  const brace = [];
  for (const xyz of legTips) {
    const foot = point(...xyz);
    const top = point(.105*foot.x,1.064,.208*foot.z);
    const low = foot.clone().lerp(top,.084);
    const high = foot.clone().lerp(top,.88);
    rod(g,m.gilt,foot,low,.025,.051,10);
    rod(g,m.wood,low,high,.045,.071,10);
    rod(g,m.gilt,high,top,.075,.059,10);
    const ring = foot.clone().lerp(top,.39);
    rod(g,m.gilt,ring,ring.clone().lerp(top,.073),.062,.061,10);
    brace.push(ring);
  }
  brace.forEach((a,i) => rod(g,m.gold,a,brace[(i+1)%3],.012));
  turned(g,m.gilt,0,1.036,0,[[.186,0],[.195,.069],[.124,.078],[.089,.151],[.069,.17]]);
  const barrel = pivot(g,0,1.27,0);
  barrel.rotation.z = v===1 ? -.508 : .35+.168*v;
  barrel.rotation.y = v===2 ? -.217 : .193;
  const tube = (left,right,r,mat,offset=0) => {
    mesh(barrel,new THREE.CylinderGeometry(r,r,right-left,16),mat,(left+right)/2,offset,0)
      .rotation.z = -PI/2;
  };
  const finish = [m.gilt,m.enamel,m.wood][v];
  tube(-.986,-.783,.047,m.iron);
  tube(-.872,-.53,.079,m.gilt);
  tube(-.55,.622,.129,finish);
  tube(.602,.974,.16,m.gold);
  tube(.971,.98,.155,m.enamel);
  for (const [x,r] of [[-.968,.062],[-.802,.09],[-.566,.134],[-.462,.139],
    [-.12,.155],[.122,.154],[.533,.14],[.62,.166],[.92,.173],[.957,.176]]) {
    tube(x-.022,x+.022,r,m.gilt);
  }
  tube(-.441,.234,.037,m.gilt,.212);
  tube(-.496,-.415,.025,m.dark,.212);
  for (const x of [-.278,.168]) box(barrel,m.gold,x,.165,0,.028,.091,.045);
  mesh(barrel,new THREE.CylinderGeometry(.127,.127,.317,18),m.iron,0,0,0).rotation.x = PI/2;
  mesh(barrel,new THREE.CylinderGeometry(.071,.071,.348,16),m.gilt,0,0,0).rotation.x = PI/2;
  return ["Brass refractor","Marine telescope","Mahogany telescope"][v];
}

function ship(g,m,v) {
  const amber = new THREE.Color(["#ad5e2d","#825438","#5f4a39"][v]);
  for (const x of [-.43,.43]) {
    turned(g,m.gilt,x,.166,0,[[.112,0],[.107,.03],[.057,.05],[.05,.137],[.104,.162],[.11,.205]],10);
  }
  // Carvel hull, built up from changing cross sections. The cap rail and
  // deck share the exact outer edge with the last strake.
  function section(u,angle) {
    const beam = Math.sin(u*PI)**.68;
    const freeboard = .63+.121*Math.pow(2*u-1,2);
    return [1.876*(u-.5)*(1-.134*Math.sin(angle)),
      freeboard-.337*Math.sin(angle),.274*Math.cos(angle)*beam];
  }
  surface(g,m.pigment,20,12,(u,t) => {
    const angle = PI*t;
    const plank = amber.clone().multiplyScalar(.46+.123*Math.cos(t*12*PI));
    const c = t===0 || t===1 ? new THREE.Color("#e7b05f") : plank;
    return [...section(u,angle),c];
  });
  surface(g,m.pigment,20,1,(u,t) => [...section(u,t*PI),amber]);
  for (let i=1; i<=12; i++) {
    const [x,y,z] = section(i/13,.233);
    box(g,m.iron,x,y,z+.012,.057,.045,.036);
  }
  const mastCount = v===1 ? 2 : 3;
  const sailColor = new THREE.Color(["#fff2ce","#ffde98","#e7dcc8"][v]);
  for (let i=0; i<mastCount; i++) {
    const x = (i-(mastCount-1)/2)*.53;
    const top = (v===1 ? 1.88-.193*i : 2.013-Math.abs(1-i)*.326);
    rod(g,m.wood,point(x,.56,0),point(x,top,0),.028,.014);
    for (const sign of [-1,1]) {
      rod(g,m.dark,point(x,.983*top,0),point(x+sign*.198,.633,sign*.159),.006,.006,4);
    }
    const tiers = (i===1 && v===0) || (i===0 && v!==0) ? 3 : 2;
    const height = (top-.853)/tiers;
    for (let j=0; j<tiers; j++) {
      const y = top-.119-j*height;
      const half = (.149+.086*(j+1)/tiers)*(v===1?1.26:1);
      rod(g,m.wood,point(x-half-.013,y,-.021),point(x+half+.013,y,.085),.014);
      surface(g,m.pigment,8,6,(s,t) => {
        const bow = Math.sin(PI*t);
        const c = sailColor.clone().multiplyScalar(.675+.24*bow+.095*Math.sin(4*PI*s));
        return [x+(s-.5)*2*half*(.915+.112*t),y-height*t*.924-.043*t*Math.sin(PI*s),
          -.02+.108*s+.166*bow,c];
      });
    }
    box(g,i===0?m.gold:m.enamel,x+.073,top-.042,0,.159,.064,.012);
  }
  const prow = point(1.112,.882,0);
  rod(g,m.wood,point(.69,.638,0),prow,.021,.013);
  rod(g,m.dark,point((mastCount-1)*.265,1.644,0),prow,.007,.007,4);
  surface(g,m.pigment,5,5,(u,t) => {
    const x = (mastCount-1)*.265;
    return [x+.059+(1.008-x)*u*t, 1.509-t*.697, .071*Math.sin(PI*t), sailColor];
  });
  return ["Three-masted barque","Brigantine","Merchant ship"][v];
}

// Separate upper and lower wings share a painted cuticle. The curves lift
// clear of their pins and catch different highlights from the case light.
function wingMap() {
  return painted(768,256,(c,w,h) => {
    const colors = [["#142c5a","#38bfc4"],["#7d3017","#eaa541"],["#48412a","#e2dd8e"]];
    for (const [i, species] of colors.entries()) {
      c.save();
      c.translate(i*w/3,0);
      c.beginPath();
      c.rect(0,0,w/3,h);
      c.clip();
      const field = c.createLinearGradient(0,0,250,0);
      field.addColorStop(0,"#160f0c");
      field.addColorStop(.21,species[0]);
      field.addColorStop(.64,species[1]);
      field.addColorStop(.87,species[0]);
      field.addColorStop(1,"#1e1614");
      c.fillStyle = field;
      c.fillRect(0,0,256,h);
      c.strokeStyle = "#171015ac";
      c.lineWidth = 4;
      for (let n=0; n<12; n++) {
        c.beginPath();
        c.moveTo(0,193);
        c.quadraticCurveTo(123,129+n*5,255,n*23);
        c.stroke();
      }
      for (let j=0; j<10; j++) {
        const y = 41+j*20;
        c.fillStyle = "#ffe5a7";
        c.beginPath();
        c.arc(227-j*.79,y,3+(j%3),0,TAU);
        c.fill();
      }
      for (const [r,ink] of [[28,"#e8ce84"],[22,"#331b0f"],[15,species[0]],[7,"#ede4c9"]]) {
        c.fillStyle = ink;
        c.beginPath();
        c.arc(168,88,r,0,TAU);
        c.fill();
      }
      c.restore();
    }
  });
}

function butterfly(parent,m,x,y,size,kind,angle) {
  const insect = pivot(parent,x,y,.147);
  insect.scale.setScalar(size);
  insect.rotation.z = angle;
  const thorax = new THREE.SphereGeometry(1,9,8);
  mesh(insect,thorax,m.dark,0,0,.05).scale.set(.051,.372,.052);
  rod(insect,m.gilt,point(0,0,-.161),point(0,0,.135),.012);
  for (const sign of [-1,1]) {
    rod(insect,m.iron,point(0,.298,.056),point(sign*.134,.527,.087),.013,.006);
    for (const hind of [true,false]) {
      const wing = new THREE.PlaneGeometry(1,1,7,12);
      const {position,uv} = wing.attributes;
      for (let i=0; i<position.count; i++) {
        const u = uv.getX(i), t = uv.getY(i);
        const outer = hind ? .41+.19*Math.sin(PI*t) : .588+.227*Math.sin(PI*t)+.1*t;
        const scallop = Math.cos(t*8*PI)*u*.024;
        const dy = hind ? -.089-.487*t : .012+.581*t;
        const lift = Math.sin(PI*u)*Math.pow(t,3)*(hind ? -.061 : .052);
        position.setXYZ(i,sign*u*(outer+scallop),dy*(.374+.626*u)+lift,.04+u*(hind ? .179 : .321)+u*u*.043);
        uv.setXY(i,(kind+.006+.988*u)/3,.012+.976*t);
      }
      wing.computeVertexNormals();
      mesh(insect,wing,m.wings,0,0,0);
    }
  }
}

function insects(g,m,v) {
  const board = pivot(g,0,1,-.113);
  board.rotation.x = -.136;
  box(board,m.wood,0,0,-.065,1.748,1.581,.126);
  box(board,m.felt,0,0,.003,1.612,1.46,.029);
  for (const s of [-1,1]) {
    box(board,m.gilt,0,s*.735,.033,1.644,.021,.024);
    box(board,m.gilt,s*.812,0,.033,.023,1.454,.027);
  }
  butterfly(board,m,0,.243,.727,v,.052-v*.058);
  for (const side of [-1,1]) {
    butterfly(board,m,side*.389,-.414,.408,(v+(side===1?1:2))%3,side*.149);
  }
  return ["Blue morpho","Tawny butterflies","Swallowtails"][v];
}
function coral(g,m,v) {
  const color = new THREE.Color(["#ec6652","#efd3a9","#de8d45"][v]);
  let seed = 4813+v;
  const random = () => (seed = seed*16807%2147483647)/2147483647;
  function branch(start,angle,radius,length,stage) {
    const p = start.clone().add(point(Math.sin(angle)*length,Math.cos(angle)*length,
      (random()-.5)*length*.58));
    const shape = new THREE.CylinderGeometry(radius*.68,radius,length,6,1,true);
    pigment(shape,(_,x,y) => color.clone().multiplyScalar(.411+p.y*.343+y*.12));
    const center = p.clone().lerp(start,.5);
    mesh(g,shape,m.pigment,center.x,center.y,center.z).quaternion
      .setFromUnitVectors(up,p.clone().sub(start).normalize());
    if (stage===0) {
      const polyp = new THREE.IcosahedronGeometry(radius*.84);
      mesh(g,pigment(polyp,()=>color),m.pigment,p.x,p.y,p.z);
      return;
    }
    for (const sign of [-1,1]) {
      const fork = angle*.69+sign*(.237+random()*.487);
      branch(p,fork,radius*.727,length*(.679+.162*random()),stage-1);
    }
  }
  for (let i=-2; i<=2; ++i) {
    const length = .468-.091*Math.abs(i)+random()*.063;
    branch(point(i*.131,.293,i%2*.075),i*.47,.062,length,3);
    matrixRock(g,m,i*.272,.257,.012,[.226,.191,.33],v+i);
  }
  for (let i=-2; i<=2; ++i) matrixRock(g,m,i*.267,.218,.348,[.132,.094,.096],i+8);
  return ["Red coral","Ivory coral","Gold sea fan"][v];
}

function potterySlip() {
  return painted(768,384,(ctx,w,h) => {
    ctx.fillStyle = "#c16f46";
    ctx.fillRect(0,0,w,h);
    ctx.fillStyle = "#2a211b";
    for (const y of [0,48,65,116,235,258,287,345,370]) ctx.fillRect(0,y,w,y===0?39:7);
    ctx.fillRect(0,74,w,39);
    ctx.fillRect(0,297,w,42);
    for (let i=0; i<24; i++) {
      const x = i*32;
      ctx.strokeStyle = "#eeb672";
      ctx.lineWidth = 4;
      for (const y of [79,303]) {
        ctx.beginPath();
        ctx.moveTo(x,y+30);
        ctx.lineTo(x,y);
        ctx.lineTo(x+25,y);
        ctx.lineTo(x+25,y+20);
        ctx.lineTo(x+16,y+20);
        ctx.lineTo(x+16,y+10);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.ellipse(x,151,9,31,-.44,0,TAU);
      ctx.ellipse(x,203,9,31,.44,0,TAU);
      ctx.fill();
    }
  });
}

function pottery(g,m,v) {
  const profiles = [
    [[0,0],[.219,0],[.247,.034],[.239,.09],[.184,.144],[.164,.2],
      [.337,.437],[.432,.694],[.477,.929],[.45,1.103],[.37,1.228],
      [.213,1.31],[.169,1.38],[.175,1.61],[.238,1.622],[.244,1.69],[.185,1.691],[.172,1.559]],
    [[0,0],[.271,0],[.274,.063],[.246,.089],[.145,.118],[.14,.253],
      [.385,.43],[.52,.67],[.528,.823],[.497,.934],[.345,1.041],
      [.31,1.138],[.346,1.227],[.46,1.345],[.465,1.402],[.402,1.407],[.351,1.325]],
    [[0,0],[.169,0],[.174,.064],[.142,.093],[.26,.193],[.382,.32],
      [.45,.54],[.455,.663],[.412,.88],[.327,1.018],[.195,1.195],[.143,1.306],
      [.148,1.558],[.174,1.591],[.21,1.625],[.202,1.686],[.15,1.688],[.132,1.518]],
  ];
  function vase(x,z,k,s) {
    const vessel = pivot(g,x,.167,z);
    vessel.scale.setScalar(s);
    turned(vessel,m.ceramic,0,0,0,profiles[k],s<1?14:28);
    const rim = profiles[k].at(-1);
    mesh(vessel,new THREE.CircleGeometry(rim[0],22),m.dark,0,rim[1],0).rotation.x = -PI/2;
    for (const sign of [-1,1]) {
      const knots = k===1 ? [[.472,.686],[.72,.814],[.73,1.028],[.372,1.245]]
        : [[.282,1.012],[.604,1.282],[.486,1.573],[.137,1.521]];
      const grip = new THREE.CatmullRomCurve3(knots.map(([a,b])=>point(sign*a,b,0)));
      mesh(vessel,new THREE.TubeGeometry(grip,11,.053,6),m.dark,0,0,0);
    }
  }
  vase(-.133,-.092,v,1);
  vase(.644,.169,(v+1)%3,.351);
  return ["Terracotta amphora","Attic krater","Storage vessel"][v];
}

// Number only the cases, so different hall sizes keep the same rotation.
export function createCollections(m,texture) {
  const finishes = {
    ...m,
    pigment: new THREE.MeshPhongMaterial({ vertexColors:true, side:THREE.DoubleSide,
      emissive:"#391b0b", emissiveIntensity:.54, shininess:18, specular:"#59402c" }),
    gem: new THREE.MeshPhongMaterial({ vertexColors:true, flatShading:true,
      envMap:m.gilt.envMap, combine:THREE.AddOperation, reflectivity:.34,
      specular:"#fff3d8", shininess:51, emissive:"#42363a", emissiveIntensity:.49 }),
    enamel: new THREE.MeshPhongMaterial({color:"#164044", specular:"#efe0b0",
      shininess:53, envMap:m.gilt.envMap, combine:THREE.AddOperation, reflectivity:.24 }),
    felt: new THREE.MeshLambertMaterial({map:texture("prop-books-linen.webp"), color:"#65806b"}),
    wings: new THREE.MeshPhongMaterial({map:wingMap(), side:THREE.DoubleSide,
      specular:"#9acbdb", shininess:16, emissive:"#3f2713", emissiveIntensity:.47}),
    ceramic: new THREE.MeshPhongMaterial({map:potterySlip(), specular:"#926e53", shininess:18,
      emissive:"#48250a", emissiveIntensity:.39}),
  };
  const specimens = [heavens,crystals,ship,insects,telescope,fossil,pottery,coral];
  return (group,slot) => {
    const variant = Math.floor(slot/specimens.length)%3;
    const stand = pivot(group,0,.6,-.7);
    mount(stand,m,variant);
    const specimen = specimens[slot%specimens.length];
    // Keep the full beam of the ship parallel to the glass, but vary the
    // mounts slightly so their depth is readable when approached head on.
    stand.rotation.y = specimen===ship ? 0 : (variant-1)*.114;
    const title = specimen(stand,finishes,variant);
    if (specimen===heavens || specimen===insects || specimen===pottery) fieldKit(stand,finishes,0);
    if (specimen===ship || specimen===telescope) fieldKit(stand,finishes,1);
    stand.name = title;
    return title;
  };
}
