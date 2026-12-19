import * as THREE from "three";
import { box, mesh, painted, panel, unlit } from "./architecture.js";
import { appOverview } from "./museum.js";

const front = 2.36, rear = -1.87, span = 4.08, spring = 3.47;
const arch = (a, z) => new THREE.Vector3(span * Math.sin(a), spring + 2.17 * Math.cos(a), z);

function stem(group, material, points, r, steps = 8) {
  const path = new THREE.CatmullRomCurve3(points);
  mesh(group, new THREE.TubeGeometry(path, steps, r, 5), material, 0, 0, 0);
}

// The mullions and curved glass share the same elliptic section.
function vault(group, m, enamel) {
  const glass = new THREE.PlaneGeometry(1, 1, 36, 1);
  const p = glass.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const v = arch(p.getX(i) * Math.PI, p.getY(i) > 0 ? front : rear);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  glass.computeVertexNormals();
  mesh(group, glass, new THREE.MeshPhongMaterial({
    color: "#9bbfba", specular: "#fffce6", shininess: 66, transparent: true,
    depthWrite: false, opacity: .23, side: THREE.DoubleSide,
  }), 0, 0, 0);
  for (let i = 0; i <= 6; i++) {
    const edge = i === 0 || i === 6;
    const z = rear + (front-rear)*i/6;
    const rib = Array.from({length: 25}, (_, j) => arch((j-12)*Math.PI/24, z));
    stem(group, enamel, rib, edge ? .092 : .045, 36);
    if (!edge) continue;
    const lip = i ? .083 : -.083;
    stem(group, m.gilt, rib.map(v => v.clone().add(new THREE.Vector3(0, 0, lip))), .022, 36);
    const inside = rib.map(v => new THREE.Vector3(v.x * .954, v.y - .238, z));
    stem(group, enamel, inside, .03, 36);
    for (let j = 0; j < rib.length - 1; j++) {
      const pos = rib[j].clone().lerp(inside[j], .5);
      const rosette = mesh(group, new THREE.TorusGeometry(.09, .014, 4, 10), m.gilt, pos.x, pos.y, z);
      rosette.scale.x = 1.11;
      stem(group,enamel,[inside[j],rib[j+1]],.014,1);
    }
  }
  for (let i=-8; i<=8; i++) {
    const { x, y } = arch(i * Math.PI/16, 0);
    const size = Math.abs(i) === 8 ? .15 : i ? .035 : .087;
    box(group, enamel, x, y, (front+rear)/2, size, size, front-rear+.16);
    if (Math.abs(i) === 8) {
      for (let j=0; j<6; j++) {
        const z = rear + (front-rear)*(j+.5)/6;
        const inset = mesh(group,new THREE.TorusGeometry(.148,.018,4,14),m.gilt,x,y-.205,z);
        inset.rotation.y = Math.PI/2;
        inset.scale.x = 1.85;
        box(group,enamel,x,y-.365,z,.085,.052,(front-rear)/6);
      }
    }
  }
}

// A low patinated cartouche suspended from the ironwork.
function medallion(group, m, room) {
  const face = unlit(painted(1024, 228, (ctx, w, h) => {
    ctx.fillStyle = "#122b24";
    ctx.fillRect(0,0,w,h);
    ctx.strokeStyle = "#af8a49";
    ctx.lineWidth = 3;
    for (const r of [9,17]) ctx.strokeRect(r,r,w-2*r,h-2*r);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#f1d7a3";
    ctx.font = '132px Baskerville, Georgia, serif';
    ctx.fillText(room.name, w/2, h/2+7, w*.66);
    for (const s of [-1,1]) {
      ctx.beginPath();
      ctx.moveTo(w/2+s*239,h/2);
      ctx.lineTo(w/2+s*448,h/2);
      ctx.stroke();
      for (let n=0;n<4;n++) for (const j of [-1,1]) {
        ctx.beginPath();
        ctx.ellipse(w/2 + s*(300+n*37), h/2+j*15, 20, 7, s*j*.72,0,Math.PI*2);
        ctx.fill();
      }
    }
  }));
  const y = 4.087;
  box(group,m.iron,0,y,front,2.25,.501,.134);
  for (const sign of [-1,1]) {
    box(group,m.gilt,0,y+sign*.252,front,2.276,.031,.153);
    const title = panel(group,face,0,y,front+.069*sign,2.23,.477);
    if (sign<0) title.rotation.y = Math.PI;
    title.userData.target = appOverview(room);
    const v = arch(sign*Math.asin(.86/span),front);
    box(group,m.gilt,v.x,(v.y+y+.25)/2,front,.018,v.y-y-.25,.018);
    for (const h of [v.y-.127, y+.339]) {
      mesh(group,new THREE.SphereGeometry(.044,8,6),m.gilt,v.x,h,front);
    }
    // Symmetrical wrought-iron brackets spring from the cast columns.
    for (const z of [front,rear]) {
      const curve = [[4.08,2.63],[3.95,3.08],[3.7,3.47],[3.28,3.85],[2.89,4.09],
        [2.76,4.38],[2.98,4.55],[3.13,4.36],[3,4.25],[2.917,4.332]];
      stem(group,m.iron,curve.map(([x,h])=>new THREE.Vector3(x*sign,h,z)),.043,27);
      stem(group,m.gilt,curve.map(([x,h])=>new THREE.Vector3(x*sign,h,z+.041)),.011,27);
    }
  }
}

// A folded, heart-shaped blade with its base at the local origin. Both
// varieties use the photographed leaf grain, with UVs following the midrib.
function blade() {
  const leaf = new THREE.PlaneGeometry(1,1,4,6);
  const { position, uv } = leaf.attributes;
  for (let i=0; i<position.count; i++) {
    const t = uv.getY(i), across = uv.getX(i)*2-1;
    const width = Math.sin(Math.PI * t ** .65) ** .8;
    const lobe = width * across**2;
    position.setXYZ(i, across * width * .38, t - .29*lobe*(1-t)**3,
      .18*Math.sin(t*Math.PI) - .11*lobe - .21*t**3);
    uv.setXY(i, .91-.87*t, .5+across*.45*width);
  }
  leaf.computeVertexNormals();
  return leaf;
}

// Fine pinnate leaflets, applied to bent fronds so each fern can be viewed
// in the round. Alpha testing keeps the nearer and farther leaflets ordered.
export function ferns(group) {
  const frond = new THREE.MeshPhongMaterial({
    alphaTest: .48, side: THREE.DoubleSide, shininess: 14, specular: "#354015",
    emissive: "#0b1306",
    map: painted(192,512,(ctx,w,h) => {
      ctx.fillStyle = "#92ae45";
      ctx.fillRect(w/2-1.75, 0, 3.5, h);
      for (let i=0;i<34;i++) for (const sign of [-1,1]) {
        const t = (i + .4 + .34*sign)/34, r = Math.sin(Math.PI*t**.64);
        ctx.save();
        ctx.translate(w/2, h*(1-t*.99));
        ctx.scale(sign,1);
        const x = 5 + 84*Math.abs(r)*(.94+.06*Math.sin(i*52));
        const y = -12 - 28*t;
        const gradient = ctx.createLinearGradient(0,0,x,y);
        gradient.addColorStop(0,"#1c4816");
        gradient.addColorStop(.5, i%3 === 0 ? "#638926" : "#618c3e");
        gradient.addColorStop(1,"#9cb957");
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.moveTo(-1,0);
        ctx.bezierCurveTo(5,-9,x*.69,y-9,x,y);
        ctx.quadraticCurveTo(x*.58,y+11,-1,3);
        ctx.fill();
        ctx.restore();
      }
    }),
  });
  const leaf = new THREE.PlaneGeometry(1,1,1,9);
  const {uv,position} = leaf.attributes;
  for (let i=0; i<uv.count; i++) {
    const t = uv.getY(i);
    position.setXYZ(i, .26*(uv.getX(i)-.5), Math.sin(t*3.41)*.35 - t*t*.33, .87*t);
  }
  leaf.computeVertexNormals();
  return (x,y,z,r,n) => {
    for (let i=0;i<n;i++) {
      const blade = mesh(group,leaf,frond,x,y,z);
      blade.scale.setScalar(r*(.64+.36*Math.sin(i*7.98)**2));
      blade.rotation.set(-.7 + .96*i/n, x + i*2.4, Math.sin(i*4)*.43, "YXZ");
    }
  };
}

// Orchid sprays set among the greenery in the glass case, their stems bent
// by the weight of the flowers. The blooms use a common pair of meshes.
function orchids(group, m, x, y, z) {
  const petals = new THREE.SphereGeometry(1,6,4);
  const ivory = new THREE.MeshPhongMaterial({color:"#fff8e1",emissive:"#877657",shininess:22});
  for (const sign of [-1,1]) {
    const stalk = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x,y,z),
      new THREE.Vector3(x+.038*sign,y+.52,z+.1),
      new THREE.Vector3(x+.22*sign,y+.82+.131*sign,z+.163),
      new THREE.Vector3(x+.344*sign,y+.765+.131*sign,z+.25),
    ]);
    mesh(group,new THREE.TubeGeometry(stalk,10,.006,4),m.iron,0,0,0);
    for (let i=0;i<5;i++) {
      const spray = new THREE.Group();
      group.add(spray);
      spray.position.copy(stalk.getPointAt(.47+i*.13));
      spray.rotation.set(.46*Math.cos(i*3),sign*(i%2 ? .71 : -.39),i*1.3);
      spray.scale.setScalar(1-i*.09);
      for (let j=0;j<5;j++) {
        const a = j*Math.PI*.4;
        const oval = mesh(spray,petals,ivory,.053*Math.cos(a),.053*Math.sin(a),.006*(j%2));
        oval.rotation.z = a;
        oval.scale.set(.054,.04,.012);
      }
      mesh(spray,petals,m.gold,0,0,.02).scale.set(.021,.026,.024);
    }
  }
}

function planting(group, m, texture) {
  const geometry = blade();
  const varieties = ["green", "variegated"].map(kind => new THREE.MeshPhongMaterial({
    map: texture("leafia-leaf-"+kind+".webp"), side:THREE.DoubleSide,
    specular: "#65724d", shininess: 35, emissive: "#24400b", emissiveIntensity: .43,
    color: kind === "green" ? "#98efc2" : "#e5f2ba",
  }));
  const clay = new THREE.MeshLambertMaterial({ map: texture("leafia-pot-clay.webp"), color:"#e8bd87" });
  const pot = new THREE.LatheGeometry([[.215,.01],[.239,.07],[.207,.16],[.315,.46],
    [.327,.576],[.34,.602],[.34,.65],[.292,.65],[.29,.55]].map(([r,y])=>new THREE.Vector2(r,y)),24);
  const fern = ferns(group);
  // Lush stepped beds behind the specimen, below the screen and to the
  // left of its bezel. Keep the right-hand prints completely unobstructed.
  for (let i=0;i<5;i++) {
    const x = -3.38+.318*i;
    fern(x,.485,-.81,.679+.14*Math.cos(i*11),12);
  }
  mesh(group,pot,clay,-3.48,.429,-.614).scale.set(.84,1.43,.84);
  fern(-3.48,1.308,-.614,.76,18);
  orchids(group,m,-3.48,1.29,-.614);
  let index = 0;
  const shoot = (at, length, direction, tilt) => {
    const leaf = mesh(group, geometry, varieties[+(++index%4===0)], at.x, at.y, at.z);
    leaf.scale.setScalar(length);
    leaf.rotation.set(tilt, direction, .39*Math.sin(index*2.04), "YXZ");
  };
  for (const s of [-1,1]) {
    const x = span*s;
    fern(x,.61,front,.73,15);
    for (const z of [.918,-.686]) {
      const y = 2.864+.149*Math.sin(z*3.2+s);
      const cx = x*.949;
      const bowl = mesh(group,new THREE.SphereGeometry(.25,18,7,0,2*Math.PI,Math.PI/2,Math.PI/2),
        clay,cx,y,z);
      bowl.scale.y = .81;
      mesh(group,new THREE.CylinderGeometry(.265,.257,.036,20),m.gilt,cx,y,z);
      for (const a of [0,2.094,4.189]) {
        stem(group,m.gilt,[
          new THREE.Vector3(cx+.245*Math.sin(a),y,z+.245*Math.cos(a)),
          new THREE.Vector3(x,spring,z),
        ],.006,1);
      }
      fern(cx,y,z,.715,21);
    }
    panel(group,m.shade,x,.012,front,1.02,1.06).rotation.x = -Math.PI/2;
    mesh(group, pot, clay, x,0,front);
    for (const [y,r] of [[.079,.244],[.565,.334],[.631,.347]]) {
      mesh(group,new THREE.CylinderGeometry(r,r,.022,24),m.gilt,x,y,front);
    }
    mesh(group,new THREE.CylinderGeometry(.3,.3,.042,24),m.dark,x,.601,front);
    for (let i=0; i<13; i++) {
      const a = i*2.4;
      const r = .14 + .11*(i%4)/3;
      shoot(new THREE.Vector3(x+r*Math.sin(a),.615,front+r*Math.cos(a)),
        .42 + .347*(i%7)/6, a, .16+1.287*i/13);
    }
    const vine = Array.from({length: 38}, (_,i) => {
      const a = i*.48 + .23*Math.sin(i*2.14);
      return new THREE.Vector3(x+.143*Math.sin(a), .63+i*.082,front+.143*Math.cos(a));
    });
    stem(group, varieties[0], vine, .018, 45);
    vine.forEach((v,i)=>shoot(v, .24+.126*Math.sin(i)**2, i*.48, 1.37+.63*Math.cos(i*2.7)));
    // A planted trough along the top rail breaks the skyline of the back wall.
    for (let i=0; i<28; ++i) {
      const v = new THREE.Vector3(s*(.05+i*.136),3.413,rear+.018);
      if (i%6===2) fern(v.x,v.y,v.z,.483,8);
      shoot(v,.2+.46*Math.cos(i*1.91)**2, .84*i, .13+i%3*.37);
      shoot(v,.26+.16*Math.sin(i*1.2)**2, i%2 ? 0 : Math.PI, 1.33);
    }
    // Wisteria-like trailing foliage follows each arch, falling clear of
    // the pictures below and leaving a gap around the enamel nameplate.
    for (let j=0; j<8; j++) {
      const v = arch(s*(1.43-j*.132),front+.09);
      const end = v.clone().add(new THREE.Vector3(.085*s, -.24-.69*Math.cos(j*2.32+s)**2, 0));
      stem(group,varieties[0],[v,end],.009,2);
      for (let i=0; i<=5; i++) {
        shoot(v.clone().lerp(end, i/5), .29-.02*i, i*2.4+j, 2.03+i*.093);
      }
    }
  }
}

export function greenhouse(group, m, booth, texture) {
  const enamel = new THREE.MeshPhongMaterial({
    color: "#0c2c28", specular: "#b49456", shininess: 28,
  });
  vault(group, m, enamel);
  medallion(group, m, booth.room);
  for (const s of [-1,1]) {
    for (const z of [front, rear]) {
      const x = span*s;
      mesh(group,new THREE.CylinderGeometry(.075,.098,spring,12),enamel,x,spring/2,z);
      for (const [y,r,h] of [[.134,.133,.26],[2.91,.103,.051],[3.25,.113,.09],[3.38,.144,.095]]) {
        mesh(group,new THREE.CylinderGeometry(r,r*.92,h,14),m.gilt,x,y,z);
      }
      mesh(group,new THREE.SphereGeometry(.104,12,8),m.gilt,x,3.618,z);
    }
    // Frosted pendants at the two open corners.
    const x = s*3.49;
    const z = front-.036;
    box(group,m.gilt,x,3.786,z,.019,1.79,.019);
    mesh(group,new THREE.CylinderGeometry(.054,.159,.106,16),m.gilt,x,2.95,z);
    mesh(group,new THREE.SphereGeometry(.149,16,10),m.light,x,2.814,z).scale.y = 1.17;
    mesh(group,new THREE.SphereGeometry(.05,10,6),m.gilt,x,2.634,z);
    panel(group,m.halo,x,2.81,z+.153,1.86,1.86);
  }
  box(group, enamel, 0,3.35,rear,8.18,.12,.24);
  box(group, m.gilt, 0,3.416,rear,8.22,.024,.256);
  planting(group, m, texture);
}
