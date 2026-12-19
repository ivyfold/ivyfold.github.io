import * as THREE from "three";
import { archivolt } from "./masonry.js";
import { box, mesh, painted, panel, repeatDetail, unlit } from "./architecture.js";

const EAVES = 10.12;
const RISE = 8.34;
const ROWS = 12;
const CIRCLE = Math.PI * 2;

// A single continuous sky behind all the panes, so the bright patch of
// daylight stays in one place as the visitor turns around the rotunda.
function glazing(count) {
  const map = painted(Math.min(3072, count * 192), 576, (ctx, w, h) => {
    let seed = 371;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#3e76af");
    sky.addColorStop(.28, "#79b6ed");
    sky.addColorStop(.67, "#b9dcf3");
    sky.addColorStop(.92, "#b2c6d8");
    sky.addColorStop(1, "#617284");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Vary the transmission at several scales, from soft veils of cloud
    // down to variations in the individual pieces of rolled glass.
    for (const scale of [15, 30, 62, 174]) {
      const noise = document.createElement("canvas");
      noise.width = scale;
      noise.height = Math.ceil(scale / 4);
      const ink = noise.getContext("2d");
      for (let x = 0; x < noise.width; x++) {
        for (let y = 0; y < noise.height; y++) {
          ink.fillStyle = random() > .36 ? "#fff" : "#536678";
          ink.globalAlpha = random() * 1.8 / Math.sqrt(scale);
          ink.fillRect(x, y, 1, 1);
        }
      }
      ctx.drawImage(noise, 0, 0, w, h);
    }
    const sun = ctx.createRadialGradient(.363 * w, .31 * h, 0, .363 * w, .31 * h, .8 * h);
    sun.addColorStop(0, "#fffbe8");
    sun.addColorStop(.3, "#fffef2d9");
    sun.addColorStop(1, "#fffbe800");
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, w, h);

    // Long bands of changing transmission keep the many panes legible
    // against both the blue shade and the warm break in the cloud.
    const light = ctx.createLinearGradient(0,0,w,0);
    for (const [x,c] of [[0,"#47566751"],[.19,"#16395679"],[.31,"#fff3c2a8"],
      [.49,"#fff8ef00"],[.66,"#3243545b"],[.81,"#fffef599"],[1,"#47566751"]]) {
      light.addColorStop(x,c);
    }
    ctx.fillStyle = light;
    ctx.fillRect(0,0,w,h);

    const dy = h / ROWS;
    for (let row = 0; row < ROWS; row++) {
      const y = row * dy;
      // Fewer subdivisions where the meridians converge at the lantern.
      const dx = w / (count * (row < 2 ? 2 : row < 4 ? 3 : 6));
      for (let x = 0; x < w - .1; x += dx) {
        ctx.fillStyle = random() < .34 ? "#ffffee" : "#436581";
        ctx.globalAlpha = random() * .275;
        ctx.fillRect(x, y, dx, dy);
        ctx.globalAlpha = 1;
        ctx.fillStyle = "#18314563";
        ctx.fillRect(x, y, dx, 3);
        ctx.fillRect(x, y, 3.5, dy);
        ctx.fillStyle = "#ffffffcc";
        ctx.fillRect(x + 1, y + 1, dx - 1, 1);
        ctx.fillRect(x + dx - 2, y, 1, dy);
        ctx.fillStyle = "#1a2b34";
        ctx.fillRect(x - .87, y, 1.74, dy);
        if (row === 10 || row === 5) {
          ctx.strokeStyle = "#293742cf";
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + dx, y + dy);
          ctx.moveTo(x, y + dy);
          ctx.lineTo(x + dx, y);
          ctx.stroke();
        }
      }
      ctx.fillStyle = "#334558";
      ctx.fillRect(0, y - 1.25, w, 2.5);
    }
  });
  return unlit(map, { side: THREE.BackSide, fog: false, color: new THREE.Color(1.24,1.34,1.42) });
}

// The two flanges and pierced web follow the same elliptical arch. Offset
// along its normal so the lower chord is visibly deeper at the springing.
function truss(radius, end) {
  const depth = a => .38 + .89 * (1 - Math.sin(a));
  function point(a, fraction) {
    const x = Math.cos(a), y = Math.sin(a);
    const normal = new THREE.Vector2(RISE * x, radius * y).normalize();
    return new THREE.Vector2(radius * x, RISE * y)
      .addScaledVector(normal, -.055 - fraction * depth(a));
  }
  const angles = Array.from({ length: 25 }, (_, i) => end * i / 24);
  function profile(outside, inside, width, pierced = false) {
    const shape = new THREE.Shape([
      ...angles.map(a => point(a, outside)),
      ...angles.map(a => point(a, inside)).reverse(),
    ]);
    if (pierced) {
      for (let a = .14; a < end - .035;) {
        const p = point(a, .5);
        const r = depth(a) * .34;
        const hole = new THREE.Path();
        hole.absarc(p.x, p.y, r, 0, CIRCLE, true);
        shape.holes.push(hole);
        // Keep the openings evenly spaced as the arc flattens overhead.
        const speed = point(a + .01, .5).distanceTo(p) * 100;
        a += (2 * r + .17) / speed;
      }
    }
    return new THREE.ExtrudeGeometry(shape, {
      depth: width, bevelEnabled: false, curveSegments: 5,
    }).translate(0, 0, -width / 2);
  }
  return {
    web: profile(0, 1, .072, true),
    upper: profile(-.04, .085, .18),
    lower: profile(.90, 1.055, .245),
    lip: profile(.945, .992, .253),
  };
}

// A continuous band of leaded fanlights lights the gallery above the
// triforium. Its deep sill and fluted piers sit inside the outer drum.
function clerestory(group, span, radius, count, iron, bronze, m) {
  const map = painted(1024, 288, (ctx, w, h) => {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    ["#495563", "#c9deee", "#fff2da", "#7c6551"].forEach((c, i) => sky.addColorStop(i / 3, c));
    ctx.fillStyle = "#1b2526";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.translate((i + .5) * w / 4, 0);
      ctx.beginPath();
      ctx.arc(0, 133, 110, Math.PI, 2 * Math.PI);
      ctx.lineTo(110, 271);
      ctx.lineTo(-110, 271);
      ctx.closePath();
      ctx.fillStyle = sky;
      ctx.fill();
      ctx.strokeStyle = "#a67c42";
      ctx.lineWidth = 7;
      ctx.stroke();
      ctx.strokeStyle = "#243237";
      ctx.lineWidth = 4;
      ctx.clip();
      ctx.beginPath();
      for (let j = 0; j <= 10; j++) {
        const a = Math.PI * j / 10;
        ctx.moveTo(0, 133);
        ctx.lineTo(110 * Math.cos(a), 133 - 110 * Math.sin(a));
      }
      for (const r of [42, 87, 101]) {
        ctx.moveTo(-r, 133);
        ctx.arc(0, 133, r, Math.PI, 2 * Math.PI);
      }
      for (let j = -3; j <= 3; j++) {
        ctx.moveTo(j * 29, 133);
        ctx.lineTo(j * 29, 271);
      }
      ctx.stroke();
      ctx.fillStyle = "#283336";
      for (const y of [128, 201, 254]) ctx.fillRect(-110, y, 220, 7);
      ctx.restore();
    }
  });
  map.wrapS = THREE.RepeatWrapping;
  map.repeat.x = count;
  const r = span - .51;
  const panes = new THREE.CylinderGeometry(r, r, 1.61, count * 8, 1, true);
  mesh(group, panes, unlit(map, { side: THREE.BackSide }), 0, EAVES - .79, 0);
  windowFrames(group,r,count,iron,bronze);
  const sill = new THREE.RingGeometry(span - 1.47, radius + .07, count * 8);
  mesh(group, sill, m.dark, 0, 8.54, 0).rotation.x = Math.PI / 2;
  for (const [y, offset, width, mat] of [
    [8.52, 1.23, .21, iron], [8.39, 1.3, .055, bronze], [8.73, 1.2, .04, bronze],
  ]) {
    mesh(group, new THREE.TorusGeometry(span - offset, width, 6, count * 8),
      mat, 0, y, 0).rotation.x = Math.PI / 2;
  }
}


// The printed leading is on the outer glass. Bring the arched iron frames
// and sill forward one reveal so they silhouette when seen from underneath.
function windowFrames(group,r,count,iron,bronze) {
  const n = count*4, half = Math.tan(Math.PI/n)*r;
  const window = new THREE.Group();
  const w = half*.849;
  mesh(window,archivolt(w,.612,9.37,14,
    [[.084,-.024],[.08,.158],[.022,.158],[-.006,.116],[-.006,-.04]]),iron,0,0,0);
  mesh(window,archivolt(w,.612,9.37,14,[[.036,.16],[.014,.16]]),bronze,0,0,0);
  for (const sign of [-1,1]) {
    box(window,iron,sign*(w+.033),9,.067,.091,.77,.19);
    box(window,bronze,sign*(w+.023),9,.165,.027,.772,.018);
  }
  box(window,iron,0,9.371,.071,half*2,.063,.197);
  box(window,bronze,0,9.401,.169,half*2,.014,.016);
  const positions = Array.from({length:n},(_,i)=>{
    const a = CIRCLE*(i+.5)/n;
    return new THREE.Matrix4().makeRotationY(a+Math.PI)
      .setPosition(Math.sin(a)*(r-.063),0,Math.cos(a)*(r-.063));
  });
  repeatDetail(group,window,positions);
}

// Rows of gas pendants hang directly from the side trusses. Keep the
// longitudinal axis clear for the whale and the clock at each end.
function pendantLamps(group,span,count,iron,bronze,m) {
  const radius = span*.733;
  const head = EAVES + RISE*Math.sqrt(1-(radius/span)**2) - .32;
  const height = 7.24, drop = head - height;
  const lamp = new THREE.Group();
  const turned = (profile,mat,n=16) => mesh(lamp,new THREE.LatheGeometry(
    profile.map(([r,y])=>new THREE.Vector2(r,y)),n),mat,0,0,0);
  turned([[.092,.911],[.052,1.123],[.022,1.14],[.022,drop-.42],[.082,drop-.39],[.09,drop]],iron,10);
  turned([[0,-.925],[.092,-.758],[.072,-.683],[.263,-.607],[.348,-.512],[.346,-.462],
    [.297,-.446]],bronze);
  turned([[.168,-.552],[.309,-.414],[.403,.114],[.426,.312],[.387,.385]],m.light,8);
  turned([[.398,.267],[.517,.343],[.519,.401],[.411,.433],[.358,.622],[.215,.799],
    [.111,.856],[.09,.974],[.024,1.008]],iron);
  for (const [r,y,h] of [[.325,-.398,.029],[.414,.23,.022],[.517,.355,.035],[.383,.518,.028],
    [.136,.867,.033],[.085,1.08,.052],[.059,1.36,.038]]) {
    mesh(lamp,new THREE.CylinderGeometry(r+.01,r+.01,h,16),m.gilt,0,y,0);
  }
  for (let i=0;i<8;i++) {
    const arm = new THREE.Group();
    arm.rotation.y = CIRCLE*i/8;
    lamp.add(arm);
    box(arm,bronze,0,-.052,.37,.027,.84,.046).rotation.x = .131;
    const path = new THREE.CatmullRomCurve3([[.419,.354],[.598,.408],[.61,.62],
      [.451,.736],[.226,.803],[.154,.991],[.236,1.041],[.263,.97]].map(([r,y])=>new THREE.Vector3(0,y,r)));
    mesh(arm,new THREE.TubeGeometry(path,14,.022,5),bronze,0,0,0);
    mesh(arm,new THREE.SphereGeometry(.041,6,4),m.gilt,0,.964,.263);
  }
  const placements = [];
  for (let i=0;i<count;i++) {
    const a = CIRCLE*i/count;
    if (i%2===0 || Math.abs(Math.sin(a))<.66) continue;
    placements.push(new THREE.Matrix4().makeRotationY(a+Math.PI)
      .setPosition(radius*Math.sin(a),height,radius*Math.cos(a)));
  }
  // Crossed glow cards fade towards the edge of the frosted shade.
  for (const a of [0,Math.PI/2,Math.PI,Math.PI*1.5]) {
    const halo = panel(lamp,m.halo,.435*Math.sin(a),-.044,.435*Math.cos(a),3.02,3.22);
    halo.rotation.y = a;
  }
  repeatDetail(group,lamp,placements);
}

export function glassRoof(group, m, radius, sides) {
  const count = sides * 2;
  const span = radius * Math.cos(Math.PI / sides) - .22;
  const end = Math.acos(1.38 / span);
  const iron = new THREE.MeshPhongMaterial({
    color: "#24424a", emissive: "#081b21", specular: "#939e9c", shininess: 27,
  });
  const bronze = new THREE.MeshPhongMaterial({
    color: "#986e3f", emissive: "#422d1b", specular: "#fde2a1", shininess: 32,
  });
  const glass = new THREE.SphereGeometry(span, count * 6, ROWS * 2,
    1.5 * Math.PI, CIRCLE, Math.PI / 2 - end, end);
  mesh(group, glass, glazing(count), 0, EAVES, 0).scale.y = RISE / span;

  function ring(r, y, thickness, material) {
    mesh(group, new THREE.TorusGeometry(r, thickness, 5, count * 6),
      material, 0, EAVES + y, 0).rotation.x = Math.PI / 2;
  }
  // Close the shallow space between the polygonal cornice and round dome.
  mesh(group, new THREE.RingGeometry(span - .61, radius + .12, count * 6),
    m.dark, 0, EAVES, 0).rotation.x = Math.PI / 2;
  clerestory(group, span, radius, count, iron, bronze, m);
  pendantLamps(group,span,count,iron,bronze,m);
  ring(span - .36, -.01, .18, iron);
  ring(span - .49, -.10, .043, bronze);
  ring(span - .22, .14, .052, bronze);
  for (const row of [3, 6, 9]) {
    const a = end * row / ROWS;
    ring((span - .075) * Math.cos(a), (RISE - .075) * Math.sin(a), .053, iron);
  }

  const brace = new THREE.Shape();
  brace.moveTo(-1.49, -1.38);
  brace.bezierCurveTo(-1.49, -.7, -2.23, .43, -1.9, 1.92);
  brace.lineTo(-1.7, 1.94);
  brace.bezierCurveTo(-1.88, .67, -1.21, -.66, -1.21, -1.3);
  brace.closePath();
  const web = new THREE.ExtrudeGeometry(brace, { depth: .16, bevelEnabled: false });
  const rib = truss(span, end);
  for (let i = 0; i < count; i++) {
    const arch = new THREE.Group();
    arch.position.y = EAVES;
    arch.rotation.y = Math.PI / 2 - CIRCLE * i / count;
    group.add(arch);
    // Static batching applies each object's world matrix to its geometry.
    for (const [name, geometry] of Object.entries(rib)) {
      mesh(arch, geometry.clone(), name === "lip" ? bronze : iron, 0, 0, 0);
    }
    mesh(arch, web, iron, span, 0, -.08);
    box(arch, iron, span - .91, -.73, 0, 1.1, 1.56, .43);
    for (const y of [-1.36, -.22, .055]) {
      box(arch, iron, span - .91, y, 0, 1.41, .18, .51);
      box(arch, bronze, span - .91, y + .048, 0, 1.44, .042, .55);
    }
    box(arch, bronze, span - .49, .185, 0, 1.06, .056, .47);
    box(arch, iron, 1.06, RISE - .33, 0, 1.91, .085, .08);
  }
  // An open central lantern caps the meeting point of the ribs.
  ring(1.67, RISE - .25, .20, iron);
  ring(1.55, RISE - .4, .055, bronze);
  mesh(group, new THREE.CircleGeometry(1.56, count * 2),
    m.light, 0, EAVES + RISE - .13, 0).rotation.x = Math.PI / 2;
  mesh(group, new THREE.CylinderGeometry(.24, .16, .25, 16), m.gold,
    0, EAVES + RISE - .42, 0);
}
