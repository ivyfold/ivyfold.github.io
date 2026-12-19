import * as THREE from "three";
import { box, inscription, mesh, panel } from "./architecture.js";
import { appOverview } from "./museum.js";

// A visible movement in the end cabinets. The rims have real notches and
// open spokes so that the second tier is visible between the wheels.
function wheel(g, m, x, y, r, z, metal) {
  const rim = new THREE.Shape();
  const teeth = Math.round(r * 64);
  for (let i = 0; i < teeth * 4; i++) {
    const a = i * Math.PI / (teeth * 2);
    const d = r - (i % 4 < 2 ? .024 : 0);
    if (i === 0) rim.moveTo(d, 0);
    else rim.lineTo(d * Math.cos(a), d * Math.sin(a));
  }
  const hole = new THREE.Path();
  hole.absarc(0, 0, r * .77, 0, Math.PI * 2, true);
  rim.holes.push(hole);
  mesh(g, new THREE.ExtrudeGeometry(rim, { depth: .025, bevelEnabled: false, curveSegments: 14 }),
    metal, x, y, z);
  for (let i = 0; i < 3; i++) {
    box(g, metal, x, y, z + .011, r * 1.75, .037, .018).rotation.z = i * Math.PI / 3;
  }
  for (const [radius, depth, mat] of [[.078,.044,m.iron],[.055,.069,m.gilt],[.019,.091,m.dark]]) {
    mesh(g, new THREE.CylinderGeometry(radius, radius, depth, 12), mat, x, y, z).rotation.x = Math.PI / 2;
  }
}

function automaton(group, m, navy, fitting) {
  const g = new THREE.Group();
  const { x, z, depth } = fitting;
  group.add(g);
  g.position.set(x, 0, z);
  g.rotation.y = Math.sign(x) * Math.PI / 2;
  box(g, navy, 0, 1.705, -.073, depth, 3.41, .088);
  for (const sign of [-1,1]) {
    const u = sign * (depth / 2 - .081);
    box(g,m.wood,u,1.67,0,.153,3.34,.256);
    box(g,m.gilt,u,1.705,.131,.039,3.3,.011);
    box(g,m.gilt,u,1.705,-.133,.039,3.3,.011);
  }
  for (const [y,h] of [[.26,.52],[3.178,.464]]) {
    box(g,m.wood,0,y,0,depth,h,.263);
    for (const d of [-1,1]) box(g,m.gilt,0,y + d * (h / 2 - .051),0,depth+.015,.026,.29);
  }
  // A pair of chain-hung counterweights below a geared escapement.
  for (const s of [-1,1]) {
    const u = s * (depth / 2 - .345);
    const y = s < 0 ? 1.02 : 1.38;
    box(g,m.gilt,u,(2.95+y)/2,.008,.012,2.95-y,.012);
    mesh(g,new THREE.CylinderGeometry(.068,.068,.383,16),m.gilt,u,y,.011);
    for (const dy of [-.16,.16]) {
      mesh(g,new THREE.CylinderGeometry(.074,.074,.026,16),m.iron,u,y+dy,.011);
    }
  }
  for (const [u,y,r,z,mat] of [[-.232,2.285,.508,.063,m.gilt],[.46,1.92,.341,.011,m.gold],
    [.07,1.396,.37,.061,m.gilt],[-.411,1.048,.247,.012,m.gold],[.42,2.509,.207,.009,m.gilt]]) {
    wheel(g,m,u,y,r,z,mat);
  }
  panel(g,m.glass,0,1.725,.159,depth-.255,2.444);
  box(g,m.light,0,2.932,.113,depth-.314,.012,.033);
  panel(g,m.halo,0,2.921,.168,depth,.91);
}

function pediment(group, m, booth, navy) {
  const { x, width, z } = booth.layout.shelves[0];
  const sign = inscription(booth.room.name, true);
  // Panelled entablature with a shallow curved crest. Keep the corners open
  // so the lit screens are visible from both sides of the main walk.
  const g = new THREE.Group();
  group.add(g);
  g.position.set(x, 3.171, z + .192);
  for (const [y,w,h,d,material] of [
    [.114,.31,.17,1.053,m.wood],[.203,.4,.026,1.118,m.gilt],[.381,.185,.362,.91,navy],
    [.574,.254,.03,.974,m.gilt],[.61,.33,.047,1.057,m.wood],[.65,.376,.02,1.098,m.gilt],
  ]) box(g,material,0,y,0,width+w,h,d);
  const crest = new THREE.Shape();
  crest.moveTo(-1.39,.657);
  crest.quadraticCurveTo(0,1.389,1.39,.657);
  crest.closePath();
  mesh(g,new THREE.ExtrudeGeometry(crest,{depth:.808,bevelEnabled:false}),navy,0,0,-.404);
  for (const s of [-1,1]) {
    const plate = panel(g,sign,0,.383,s*.461,1.962,.332);
    plate.rotation.y = s > 0 ? 0 : Math.PI;
    plate.userData.target = appOverview(booth.room);
    const rise = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-1.39,.657,.414*s), new THREE.Vector3(0,1.389,.414*s), new THREE.Vector3(1.39,.657,.414*s));
    mesh(g,new THREE.TubeGeometry(rise,32,.022,6),m.gilt,0,0,0);
    for (let i = -5; i <= 5; ++i) {
      const a = i*.234;
      box(g,m.gilt,-.146*Math.sin(a),.668+.146*Math.cos(a),.419*s,.015,.293,.022).rotation.z = a;
    }
    for (const side of [-1,1]) {
      for (let k = 0; k < 3; ++k) {
        box(g,m.gilt,side*1.767,.38+(k-1)*.058,s*.465,1.29-.16*Math.abs(k-1),.009,.012);
      }
    }
  }
  for (let i = -13; i <= 13; i++) {
    box(g,m.wood,i*.189,.047,.537,.084,.091,.097);
  }
  // A faceted enamel hip roof over the glass cabinet.
  const center = booth.layout.cabinet.x;
  const roof = new THREE.CylinderGeometry(.826,2.104,.543,4,1,false,Math.PI/4);
  mesh(group,roof,navy,center,3.724,-.471);
  for (const [y,w,h,mat] of [[3.427,3.024,.073,m.gilt],[4,1.219,.041,m.gilt],[4.044,1.166,.047,m.wood]]) {
    box(group,mat,center,y,-.471,w,h,w);
  }
  for (const dx of [-1,1]) for (const dz of [-1,1]) {
    const ridge = new THREE.LineCurve3(
      new THREE.Vector3(dx*.574,4,dz*.574), new THREE.Vector3(dx*1.49,3.454,dz*1.49));
    mesh(group,new THREE.TubeGeometry(ridge,1,.022,6),m.gilt,center,0,-.471);
  }
}

export function playArcade(group, m, booth, texture) {
  const navy = new THREE.MeshPhongMaterial({
    color: "#18273e", specular: "#705e48", shininess: 27,
    bumpMap: texture("prop-console-grain.webp"), bumpScale: .002,
  });
  for (const end of booth.layout.fittings) automaton(group,m,navy,end);
  pediment(group,m,booth,navy);
}
