import * as THREE from "three";
import { box, inscription, mesh, painted, panel } from "./architecture.js";
import { appOverview } from "./museum.js";

// A leather-bound archive wall. The linen chart follows the same spacing as
// the actual prints and the curves are engraved on a separate brass frieze.
function ledger(group, m, booth, leather) {
  const { x, width, z } = booth.layout.shelves[0];
  const wall = new THREE.Group();
  group.add(wall);
  wall.position.set(x,0,z);
  const linen = painted(1536,768,(ctx,w,h) => {
    const fade = ctx.createLinearGradient(0,0,0,h);
    ["#2b2016","#515944","#324438","#1e2d24"].forEach((color,i) => fade.addColorStop(i/3,color));
    ctx.fillStyle = fade;
    ctx.fillRect(0,0,w,h);
    for (let i = 0; i < h; i += 16) {
      ctx.fillStyle = i % 80 === 0 ? "#ddbb8260" : "#ddbb8229";
      ctx.fillRect(0,i,w,1);
    }
    ctx.fillStyle = "#d5ad7829";
    for (let i = 0; i < w; i += 16) ctx.fillRect(i,0,1,h);
  });
  box(wall,leather,0,1.638,.012,width,3.276,.077);
  panel(wall,new THREE.MeshLambertMaterial({ map: linen }),0,1.719,.054,width-.03,2.753);
  for (const side of [-1,1]) {
    const edge = side * (width/2+.027);
    box(wall,m.wood,edge,1.668,.035,.124,3.336,.154);
    box(wall,m.gilt,edge,1.674,.117,.023,3.324,.013);
  }
  for (const [y,h,d,mat] of [[.17,.34,.18,leather],[.061,.065,.225,m.wood],[.34,.025,.208,m.gilt],
    [3.071,.034,.207,m.gilt],[3.196,.224,.176,m.wood],[3.32,.03,.226,m.gilt],[3.37,.077,.279,m.wood]]) {
    box(wall,mat,0,y,.044,width+.157,h,d);
  }
  for (const s of [-1,1]) {
    for (let i = 0; i < 27; ++i) {
      const tick = i%5 === 0 ? .09 : .044;
      box(wall,m.gilt,s*(.059+i*.099),3.09+tick/2,.14,.009,tick,.012);
    }
  }
  // Recessed indicator strip above the five sheets.
  const points = [.24,.3,.26,.42,.49,.39,.5,.56,.54,.68,.54,.73,.84,.77,.93];
  for (let i=1; i<points.length; ++i) {
    const dy = (points[i]-points[i-1])*.141;
    const d = (width-.218)/(points.length-1);
    const run = box(wall,m.gilt,(i-.5)*d-(width-.218)/2,
      3.15+points[i-1]*.141+dy/2,.141,Math.hypot(d,dy)+.001,.009,.013);
    run.rotation.z = Math.atan2(dy,d);
  }
}

// Fit the equipment into the two narrow side racks. These are turned clubs
// and spherical cast iron weights, the type found in a period gymnasium.
function apparatus(group, m, booth, leather) {
  const iron = new THREE.MeshPhongMaterial({color:"#373834",shininess:24,specular:"#8c8068"});
  const profile = [[0,0],[.079,0],[.086,.033],[.09,.218],[.081,.322],[.045,.449],
    [.027,.517],[.021,.66],[.037,.676],[.036,.697],[.022,.712],[0,.716]];
  const club = new THREE.LatheGeometry(profile.map(([x,y]) => new THREE.Vector2(x,y)), 14);
  const weight = new THREE.SphereGeometry(1,14,10);
  const center = booth.layout.cabinet.x;
  for (const side of [-1,1]) {
    const x = center + side * 1.39;
    for (const z of [1.46,-1.33]) {
      mesh(group,new THREE.CylinderGeometry(.083,.105,3.36,16),m.wood,x,1.68,z);
      for (const [y,r,h] of [[.08,.134,.13],[.26,.119,.034],[.45,.111,.034],[3.017,.102,.029],
        [3.171,.124,.093],[3.308,.128,.054]]) {
        mesh(group,new THREE.CylinderGeometry(r,r+.007,h,16),m.gilt,x,y,z);
      }
    }
    for (const [y,h,mat] of [[.235,.403,leather],[.45,.032,m.gilt],[1.313,.061,m.wood],[1.35,.017,m.gilt],
      [3.19,.218,m.wood],[3.311,.032,m.gilt]]) {
      box(group,mat,x,y,.065,.173,h,2.793);
    }
    const z = -.258;
    // Clubs rest on a lower rail, held by a pair of slender brass retainers.
    for (const dx of [-.088,.088]) box(group,m.gilt,x+dx,.742,z,.014,.024,2.105);
    for (const end of [-1,1]) box(group,m.wood,x,.837,z+end*1.039,.156,.85,.055);
    for (let j=-4; j<=4; j++) {
      const u = z+j*.217;
      const size = 1.121-Math.abs(j)*.041;
      mesh(group,club,m.wood,x,.469,u).scale.y = size;
      for (const y of [.112,.307]) mesh(group,new THREE.CylinderGeometry(.09,.09,.013,14),m.gilt,x,.469+y*size,u);
    }
    // Two pairs of graduated weights sit in brass cradles over the clubs.
    for (let i=0; i<4; i++) {
      const u = z+(i-1.5)*.54;
      const r = .067+i*.009;
      mesh(group,new THREE.CylinderGeometry(.018,.018,.348,12),iron,x,1.361+r,u).rotation.x = Math.PI/2;
      for (const s of [-1,1]) {
        box(group,m.gilt,x,1.38,u+s*.086,.082,.052,.021);
        mesh(group,weight,iron,x,1.361+r,u+s*.158).scale.setScalar(r);
        mesh(group,new THREE.CylinderGeometry(r+.003,r+.003,.013,14),m.gilt,x,1.361+r,u+s*.158).rotation.x = Math.PI/2;
      }
    }
  }
}

function canopy(group, m, booth, leather) {
  const { x } = booth.layout.cabinet;
  // Bent ash ribs cross the open bay. The sign hangs below the front rib.
  const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-1.39,3.234,0),
    new THREE.Vector3(0,4.679,0),new THREE.Vector3(1.39,3.234,0));
  for (const z of [-1.33,.067,1.46]) {
    mesh(group,new THREE.TubeGeometry(curve,32,.074,10),m.wood,x,0,z);
    mesh(group,new THREE.TubeGeometry(curve,32,.019,6),m.gilt,x,0,z+.074);
  }
  for (const t of [.17,.33,.5,.67,.83]) {
    const v = curve.getPoint(t);
    box(group,m.wood,x+v.x,v.y,.062,.05,.045,2.866);
  }
  for (const s of [-1,1]) {
    const u = x+s*.717;
    box(group,m.gilt,u,3.642,1.46,.022,.26,.023);
    mesh(group,new THREE.CylinderGeometry(.011,.011,.638,8),m.iron,u,3.462,.067);
    mesh(group,new THREE.CylinderGeometry(.063,.153,.134,16),m.gilt,u,3.083,.067);
    mesh(group,new THREE.SphereGeometry(.084,12,8),m.light,u,3.019,.067);
    panel(group,m.halo,u,2.99,.166,1.08,.84);
  }
  box(group,leather,x,3.389,1.46,2.154,.407,.106);
  panel(group,inscription(booth.room.name,true),x,3.389,1.519,2.104,.357).userData.target = appOverview(booth.room);
}

export function training(group, m, booth, texture) {
  const grain = texture("prop-books-leather.webp");
  const leather = new THREE.MeshPhongMaterial({map:grain,bumpMap:grain,bumpScale:.002,
    color:"#b98360",specular:"#7c5036",shininess:19});
  ledger(group,m,booth,leather);
  apparatus(group,m,booth,leather);
  canopy(group,m,booth,leather);
}
