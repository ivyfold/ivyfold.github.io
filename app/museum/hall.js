import * as THREE from "three";
import { foyerLights } from "./foyer.js";
import { BAY_WIDTH } from "./gallery-path.js";
import { box, mesh, painted, panel, repeatDetail, unlit, walnut } from "./architecture.js";
import { createWhale } from "./whale.js";
import { glassRoof } from "./skylight.js";
import { paving } from "./paving.js";
import { entrancePortal } from "./entrancePortal.js";
import { limestone } from "./masonry.js";
import { sideGalleries } from "./sideGalleries.js";
import { upperArcade } from "./upperArcade.js";
import { winterGarden } from "./winterGarden.js";

// Turned stone pilasters carry the balcony. The three bulbs sit inside
// metal cups, with a single additive glow over each fitting.
function pier(wall, m, turn) {
  const x = -BAY_WIDTH / 2;
  const profile = [[.46,0],[.46,.32],[.42,.35],[.398,.45],[.381,.48],[.42,.54],
    [.34,.62],[.33,.7],[.38,.74],[.33,.8],[.26,3.06],[.3,3.09],[.29,3.18],
    [.36,3.28],[.38,3.4],[.44,3.44],[.44,3.5],[.52,3.57],[.52,3.75],[.61,3.79],[.61,4.11]];
  mesh(wall, new THREE.LatheGeometry(profile.map(([r,y]) => new THREE.Vector2(r,y)), 20),
    m.ashlar, x, 0, .1);
  for (const [y,r] of [[.44,.42],[.7,.376],[3.16,.316],[3.45,.46],[3.84,.62],[4.065,.62]]) {
    mesh(wall,new THREE.CylinderGeometry(r, r, .035, 20),m.gilt,x,y,.1);
  }
  // Bundled shafts rise past the handrail to support the clerestory.
  const shaft = new THREE.Group();
  shaft.position.set(x, 4.04, .1);
  shaft.rotation.y = turn;
  wall.add(shaft);
  const capital = [[.56,0],[.56,.22],[.5,.26],[.49,.39],[.43,.44],[.43,.56],
    [.36,.59],[.31,3.57],[.35,3.63],[.38,3.76],[.49,3.98],[.54,4.04],[.55,4.28]];
  mesh(shaft, new THREE.LatheGeometry(capital.map(([r,y]) => new THREE.Vector2(r,y)),16),
    m.ashlar, 0, 0, .08);
  for (const a of [-1.22, -.61, 0, .61, 1.22]) {
    const dx = Math.sin(a) * .33, dz = Math.cos(a) * .33 + .08;
    mesh(shaft, new THREE.CylinderGeometry(.075, .103, 3.14, 8), m.ashlar, dx, 2.1, dz);
    mesh(shaft, new THREE.CylinderGeometry(.14, .088, .29, 8), m.gilt, dx, 3.76, dz);
  }
  for (const [y,r] of [[.44,.5],[.56,.49],[3.57,.435],[3.96,.515],[4.08,.57]]) {
    mesh(shaft,new THREE.CylinderGeometry(r, r, .043, 16),m.gilt,0,y,.08);
  }
  box(shaft, m.ashlar, 0, 4.34, .09, 1.18, .19, 1.2);
  box(shaft, m.gilt, 0, 4.46, .09, 1.25, .06, 1.24);
  const lamp = new THREE.Group();
  lamp.position.set(x, 4.17, .13);
  lamp.rotation.y = turn;
  wall.add(lamp);
  box(lamp, m.iron, 0, -.1, .48, .065, .08, .64);
  mesh(lamp, new THREE.SphereGeometry(.081, 12, 10), m.gilt, 0, -.11, .719);
  for (const i of [-1,0,1]) {
    const y = i ? .4 : .68;
    const foot = new THREE.Vector3(0,-.11,.72);
    const head = new THREE.Vector3(.242*i,y-.1,.79);
    const rod = mesh(lamp, new THREE.CylinderGeometry(.022,.032,foot.distanceTo(head),10), m.gold, 0,0,0);
    rod.position.lerpVectors(foot, head,.5);
    rod.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),head.sub(foot).normalize());
    mesh(lamp, new THREE.SphereGeometry(.118, 12, 8), m.light, i*.242, y, .79);
    mesh(lamp, new THREE.CylinderGeometry(.101, .041, .099, 12), m.gilt, i*.242, y-.101, .79);
    mesh(lamp, new THREE.CylinderGeometry(.036, .086, .049, 12), m.gold, i*.242, y+.085, .79);
  }
  panel(lamp, m.halo, 0, .5, .95, 2.6, 2.78);
  panel(lamp, m.halo, 0, .5, .96, 1.27, 1.32);
}

function clockTower(wall, m) {
  const face = painted(768, 768, (ctx, width, height) => {
    const r = width / 2;
    ctx.translate(r, height / 2);
    const enamel = ctx.createRadialGradient(-80, -70, 30, 0, 0, r);
    enamel.addColorStop(0, "#fff8df");
    enamel.addColorStop(.81, "#efdaab");
    enamel.addColorStop(1, "#94673b");
    ctx.fillStyle = enamel;
    ctx.fillRect(-r, -r, width, height);
    ctx.strokeStyle = "#57391e";
    ctx.fillStyle = "#211b18";
    ctx.font = "bold 78px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const rad of [223, 233, 321, 349]) {
      ctx.beginPath();
      ctx.lineWidth = rad === 223 ? 6 : 3;
      ctx.arc(0, 0, rad, 0, 2 * Math.PI);
      ctx.stroke();
    }
    const hours = ["XII","I","II","III","IIII","V","VI","VII","VIII","IX","X","XI"];
    for (let i = 0; i < 60; i++) {
      if (!(i % 5)) ctx.fillText(hours[i / 5], 0, -274, 107);
      const bold = !(i % 5);
      ctx.fillRect(-2, -349, bold ? 8 : 4, bold ? 28 : 16);
      ctx.rotate(Math.PI / 30);
    }
    for (const [angle, size] of [[-1,202],[1.05,309]]) {
      ctx.save();
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.moveTo(-9,55);
      ctx.lineTo(-13,-size * .58);
      ctx.lineTo(-21,-size * .64);
      ctx.lineTo(0,-size);
      ctx.lineTo(21,-size * .64);
      ctx.lineTo(13,-size * .58);
      ctx.lineTo(9,55);
      ctx.fill();
      ctx.restore();
    }
  });
  const clock = new THREE.Group();
  clock.position.set(0, 6.19, 1.18);
  wall.add(clock);
  // Suspended by a pair of chains from the cantilevered wrought iron beam.
  box(clock, m.iron, 0, 2.23, -.47, 3.34, .125, 1.16);
  box(clock, m.gilt, 0, 2.15, .095, 3.36, .054, .08);
  for (const side of [-1,1]) {
    mesh(clock, new THREE.CylinderGeometry(.034, .034, 1.37, 10), m.gilt, side * .93, 1.53, -.14);
  }
  mesh(clock, new THREE.CylinderGeometry(1.45, 1.4, .34, 64), m.iron, 0, 0, -.17).rotation.x = Math.PI / 2;
  for (const [r, depth] of [[1.42,.05],[1.29,.025],[1.23,.039]]) {
    mesh(clock, new THREE.TorusGeometry(r, depth, 8, 64), m.gilt, 0, 0, .036);
  }
  mesh(clock, new THREE.CircleGeometry(1.24,64), unlit(face), 0, 0, .016);
  mesh(clock, new THREE.SphereGeometry(.073,12,8), m.gilt, 0, 0, .037);
}

function makeBanner() {
  const fabric = painted(320, 736, (ctx, w, h) => {
    ctx.fillStyle = "#183932";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#b59b5d";
    ctx.lineWidth = 6;
    ctx.strokeRect(12, 10, w - 24, h - 24);
    ctx.lineWidth = 2;
    ctx.strokeRect(23, 22, w - 46, h - 48);
    ctx.translate(w / 2, h * .49);
    ctx.beginPath();
    ctx.ellipse(0, 0, 105, 136, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#d7bd7d";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, 103);
    ctx.lineTo(0, -55);
    ctx.stroke();
    for (let n = 0; n < 2; n++) {
      ctx.scale(-1,1);
      for (let i = 0; i < 3; ++i) {
        const y = 70 - i * 44;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(9, y - 35, 53, y - 27, 64, y - 64);
        ctx.bezierCurveTo(71, y - 7, 26, y - 10, 0, y);
        ctx.fill();
      }
    }
    ctx.beginPath();
    ctx.ellipse(0, -75, 12, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    const folds = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
    ["#0009","#fff2","#0002","#0006","#fff1","#0007","#fff2","#0006"].forEach((c,i) => folds.addColorStop(i/7, c));
    ctx.fillStyle = folds;
    ctx.fillRect(-w / 2, -h / 2, w, h * 1.1);
  });
  return unlit(fabric, { side: THREE.DoubleSide });
}

function pennant(wall, m, material) {
  const silk = new THREE.PlaneGeometry(1.75, 3.89, 28, 8);
  const { position, uv } = silk.attributes;
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i), v = uv.getY(i);
    const hem = (1 - v) * Math.abs(u - .5) * .96;
    position.setY(i, position.getY(i) + hem);
    position.setZ(i, .083 * Math.sin(6 * Math.PI * u) * (1 - .8 * v));
  }
  mesh(wall, silk, material, 0, 6.32, .87);
  mesh(wall, new THREE.CylinderGeometry(.044, .044, 2.12, 10),
    m.gilt, 0, 8.26, .87).rotation.z = Math.PI / 2;
  for (const side of [-1, 1]) box(wall, m.iron, side * .92, 8.26, .52, .066, .086, .73);
}

export function buildHall(scene, group, plan, materials, texture, copy, reflect) {
  const m = materials;
  const floor = paving(scene, plan, texture, reflect);
  glassRoof(group, m, plan.radius / Math.cos(Math.PI / plan.walls.length), plan.walls.length);
  const whale = createWhale();
  whale.position.set(.13, 7.28, -.5);
  whale.scale.setScalar(1.42);
  whale.rotation.y = -.41;
  whale.rotation.z = -.051;
  whale.traverse(part => {
    if (part.isMesh) part.castShadow = part.receiveShadow = true;
  });
  scene.add(whale);
  foyerLights(group, m, plan.standards);
  const banner = makeBanner();
  m.ashlar = limestone(m.marble.map,plan);
  const arcades = [];
  const sector = 2 * Math.PI / plan.walls.length;
  const corner = new THREE.Group();
  pier(corner,m,sector/2);
  const walls = plan.walls.map(bay => {
    const wall = new THREE.Group();
    wall.position.set(bay.x, 0, bay.z);
    wall.rotation.y = -bay.angle;
    group.add(wall);
    upperArcade(wall, m, bay, sector);
    if (bay.id === "entrance" || bay.id === "exhibition-courtyard") {
      const garden = bay.id === "exhibition-courtyard";
      if (garden) {
        pennant(wall, m, banner);
        winterGarden(wall,m,texture);
      } else {
        clockTower(wall, m);
        entrancePortal(wall,m,copy);
      }
      for (const sign of [-1,1]) {
        box(wall, m.wood, sign * 4.8, 1.85, .13, 1.72, 3.7, .25);
        for (let j = 0; j < 2; j++) {
          walnut(wall, m, sign * 4.8, .94 + 1.83*j, .26, 1.62, 1.74);
        }
        box(wall, m.gilt, sign * 3.96, 1.85, .28, .07, 3.7, .1);
        const column = [[.292,0],[.292,.13],[.256,.17],[.227,.245],[.221,.294],
          [.203,.336],[.162,3.185],[.188,3.239],[.19,3.321],[.227,3.416],[.236,3.508]];
        mesh(wall,new THREE.LatheGeometry(column.map(([r,y])=>new THREE.Vector2(r,y)),22),
          m.ashlar,sign*4.16,0,.33);
        box(wall,m.ashlar,sign*4.16,3.593,.31,.563,.19,.532);
        for (const y of [.15, .26, 3.3, 3.48]) {
          mesh(wall, new THREE.CylinderGeometry(.24, .24, .08, 14), m.gilt, sign * 4.16, y, .33);
        }
      }
    } else {
      if (bay.index === 1 || bay.index === plan.walls.length - 1) pennant(wall, m, banner);
      arcades.push(wall);
    }
    return wall;
  });
  repeatDetail(group,corner,walls.map(wall=>{
    wall.updateMatrix();
    return wall.matrix;
  }));
  sideGalleries(group,m,texture,arcades);
  return { walls, floor };
}
