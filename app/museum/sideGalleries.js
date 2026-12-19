import * as THREE from "three";
import { box, mesh, painted, panel, repeatDetail, unlit, walnut } from "./architecture.js";
import { BAY_WIDTH } from "./gallery-path.js";
import { archivolt } from "./masonry.js";
import { createCollections } from "./collections.js";

const span = BAY_WIDTH / 3;
const spring = 2;
const lathe = (profile,n=16) => new THREE.LatheGeometry(
  profile.map(([r,y])=> new THREE.Vector2(r,y)),n);

function pilaster(m) {
  const post = new THREE.Group();
  // The wall behind the lamp is a projecting ashlar pier. Recessed joints
  // divide its lower courses and two mouldings support the upper gallery.
  for (let i=0;i<9;++i) box(post,m.ashlar,0,.2+i*.4,.036,.48,.391,.208);
  box(post,m.ashlar,0,1.76,.17,.36,3.52,.15);
  for (const s of [-1,1]) {
    mesh(post,lathe([[.095,.51],[.12,.56],[.091,.666],[.076,3.23],[.111,3.362],[.11,3.51]],10),
      m.ashlar,s*.202,0,.212);
  }
  for (const [y,w,h,d] of [[.26,.65,.52,.52],[.537,.716,.081,.56],[.608,.565,.063,.434],
    [3.391,.684,.17,.491],[3.50,.92,.053,.595],[3.596,1.11,.141,.634]]) {
    box(post,m.ashlar,0,y,d/2-.151,w,h,d);
  }
  // A bronzed, wall-mounted gasolier, including the return scroll below
  // the arm, a bell cup and a small cap on the opaline shade.
  mesh(post,lathe([[.145,0],[.16,.042],[.126,.068],[.11,.095],[0,.096]]),
    m.gilt,0,2.35,.233).rotation.x = Math.PI/2;
  const path = points => new THREE.CatmullRomCurve3(points.map(([z,y])=>new THREE.Vector3(0,y,z)));
  mesh(post,new THREE.TubeGeometry(path([[.285,2.35],[.412,2.29],[.647,2.31],[.675,2.469]]),14,.032,8),
    m.gold,0,0,0);
  mesh(post,new THREE.TubeGeometry(path([[.65,2.337],[.503,2.218],[.429,2.04],[.334,2.077],
    [.366,2.165],[.42,2.128]]),17,.016,5),m.gilt,0,0,0);
  mesh(post,lathe([[.022,2.363],[.081,2.426],[.064,2.47],[.13,2.499],[.134,2.534]]),
    m.gilt,0,0,.675);
  mesh(post,new THREE.SphereGeometry(.135,16,12),m.light,0,2.654,.675).scale.y = 1.24;
  mesh(post,lathe([[.092,2.782],[.077,2.82],[.031,2.834],[0,2.932]]),m.gilt,0,0,.675);
  panel(post,m.halo,0,2.64,.829,1.91,2.1);
  return post;
}

function stonework(group,m) {
  const wall = new THREE.Shape();
  wall.moveTo(-span/2,0);
  wall.lineTo(-1.22,0);
  wall.absellipse(0,spring,1.22,.96,Math.PI,0,true,0);
  wall.lineTo(1.22,0);
  wall.lineTo(span/2,0);
  wall.lineTo(span/2,3.78);
  wall.lineTo(-span/2,3.78);
  wall.closePath();
  mesh(group,new THREE.ExtrudeGeometry(wall,{depth:.35,curveSegments:16,bevelEnabled:false}),
    m.ashlar,0,0,-.35);

  // Cut stone arch, rolled brass liner and a keystone sunk into the wall.
  mesh(group,archivolt(1.22,.96,spring,15,
    [[.324,-.01],[.311,.105],[.285,.127],[.103,.127],[.08,.094],[.071,.01]],.004),m.ashlar,0,0,0);
  mesh(group,archivolt(1.22,.96,spring,30,
    [[.105,.02],[.092,.142],[.048,.173],[.017,.151],[.003,.112],[0,-.07]]),m.ashlar,0,0,0);
  mesh(group,archivolt(1.22,.96,spring,30,
    [[.023,.148],[.009,.168],[0,.156],[-.007,.126]]),m.gilt,0,0,0);
  const key = new THREE.BoxGeometry(.257,.426,.225);
  const v = key.attributes.position;
  for (let i=0;i<v.count;i++) v.setX(i,v.getX(i)*(v.getY(i)>0 ? 1.15 : .72));
  key.computeVertexNormals();
  mesh(group,key,m.ashlar,0,3.151,.109);
  mesh(group,new THREE.OctahedronGeometry(.081),m.gilt,0,3.174,.219).scale.set(.77,1.37,.52);
  for (const s of [-1,1]) {
    const x = s*1.389;
    box(group,m.ashlar,x,1,.029,.305,2,.172);
    box(group,m.ashlar,x,1.941,.117,.457,.118,.415);
    box(group,m.gilt,x,1.879,.134,.424,.021,.38);
    const shaft = lathe([[.184,.43],[.189,.515],[.157,.57],[.162,.605],[.116,.68],[.104,1.676],
      [.132,1.693],[.116,1.752],[.168,1.839],[.191,1.872]],40);
    const points = shaft.attributes.position;
    for (let i=0;i<points.count;++i) {
      if (points.getY(i)<.67 || points.getY(i)>1.69) continue;
      const u = points.getX(i), w = points.getZ(i);
      const inset = 1-.086*Math.sin(5*Math.atan2(u,w))**2;
      points.setXYZ(i, u*inset,points.getY(i),w*inset);
    }
    shaft.computeVertexNormals();
    mesh(group,shaft,m.ashlar,x,0,.135);
    for (const y of [.592,1.71]) mesh(group,new THREE.CylinderGeometry(.144,.144,.031,16),m.gilt,x,y,.135);
    box(group,m.ashlar,x,.216,.117,.417,.432,.404);
    box(group,m.gilt,s*1.223,1.256,.1,.031,1.48,.093);
  }
  for (const [y,d,h] of [[.074,.409,.148],[.178,.36,.061],[3.53,.21,.08],[3.64,.298,.119]]) {
    box(group,m.ashlar,0,y,d/2-.11,span,h,d);
  }
  for (let i=-6;i<=6;i++) box(group,m.ashlar,i*span/13,3.422,.06,.121,.156,.222);
}

// The back of each cabinet is lined with dark velvet. Bake the falloff of
// the picture light into the cloth, leaving the specimen free to stand out.
function lining() {
  const cloth = painted(384,384,(ctx,w,h)=>{
    const pool = ctx.createRadialGradient(w*.5,h*.156,3,w*.5,h*.413,w*.627);
    ["#bf9253","#75532f","#343424","#18231f","#081110"].forEach((color,i)=>pool.addColorStop(i*.25,color));
    ctx.fillStyle=pool;
    ctx.fillRect(0,0,w,h);
    ctx.fillStyle="#180e0921";
    for (let i=1;i<h;i+=2) ctx.fillRect(0,i,w,1);
    ctx.fillStyle="#efd59c0b";
    for (let i=1;i<w;i+=2) ctx.fillRect(i,0,1,h);
  });
  return unlit(cloth);
}

function cabinet(m) {
  const group = new THREE.Group();
  stonework(group,m);
  panel(group,lining(),0,1.84,-1.405,2.57,2.65);
  for (const side of [-1,1]) {
    box(group,m.wood,side*1.271,1.852,-.8,.116,2.72,1.34);
    box(group,m.gilt,side*1.2,1.789,-1.372,.047,2.423,.069);
  }
  // Semi-elliptical soffit, picture rail and the curved pane in front.
  mesh(group,archivolt(1.226,.969,spring,30,[[0,0],[0,-1.421]]),m.wood,0,0,0);
  for (const z of [-1.39,-.391]) {
    mesh(group,archivolt(1.223,.968,spring,30,
      [[0,.014],[-.021,.014],[-.021,-.013],[0,-.013]]),m.gilt,0,0,z);
  }
  box(group,m.gold,0,2.908,-.381,.926,.053,.213);
  box(group,m.light,0,2.871,-.378,.819,.026,.132);
  panel(group,m.halo,0,2.804,-.29,1.39,.944);
  box(group,m.dark,0,.466,-.622,2.52,.244,1.616);
  box(group,m.marble,0,.564,-.57,2.588,.07,1.69);
  // Ground the elliptical mount on the stone shelf, even at a grazing angle.
  const contact = panel(group,m.shade,0,.5996,-.7,2.71,1.566);
  contact.rotation.x = -Math.PI/2;
  box(group,m.gilt,0,.524,.264,2.596,.025,.054);
  box(group,m.wood,0,.278,.072,2.48,.497,.348);
  for (let i=-1;i<=1;++i) walnut(group,m,i*.806,.342,.25,.79,.299);
  box(group,m.gold,0,.345,.28,1.26,.222,.055);
  const opening = new THREE.Shape();
  opening.moveTo(-1.224,.594);
  opening.lineTo(1.224,.594);
  opening.absellipse(0,spring,1.224,.966,0,Math.PI,false,0);
  opening.closePath();
  const pane = new THREE.ShapeGeometry(opening,16);
  const {uv} = pane.attributes;
  for (let i=0;i<uv.count;i++) uv.setXY(i,.5+uv.getX(i)/2.448,(uv.getY(i)-.594)/2.372);
  mesh(group,pane,m.glass,0,0,.055);
  return group;
}

function names(titles) {
  const rows = Math.ceil(titles.length/2);
  return unlit(painted(1024,rows*86,(ctx)=>{
    titles.forEach((name,i)=>{
      ctx.save();
      ctx.translate(i%2*512,Math.floor(i/2)*86);
      const patina = ctx.createLinearGradient(0,0,512,36);
      ["#8c5225","#f6d492","#d9ae63","#ebb675","#915527"].forEach((color,i)=>patina.addColorStop(i*.25,color));
      ctx.fillStyle = patina;
      ctx.fillRect(0,0,512,86);
      ctx.strokeStyle = "#613319";
      ctx.lineWidth = 2;
      ctx.strokeRect(7,7,498,72);
      ctx.fillStyle = "#241608";
      ctx.font = "bold 37px Georgia,serif";
      ctx.textAlign = "center";
      ctx.fillText(name,256,55,432);
      for (const x of [21,491]) {
        ctx.beginPath();
        ctx.arc(x,43,5,0,2*Math.PI);
        ctx.fill();
      }
      ctx.restore();
    });
  }));
}

export function sideGalleries(parent,m,texture,arcades) {
  const display = createCollections(m,texture);
  const cases = [], columns = [], titles = [];
  for (const wall of arcades) {
    wall.updateMatrix();
    const at = x => wall.matrix.clone().multiply(new THREE.Matrix4().makeTranslation(x,0,0));
    for (const x of [-span/2,span/2]) columns.push(at(x));
    for (let slot=0;slot<3;slot++) {
      const center = (slot-1)*span;
      cases.push(at(center));
      const group = new THREE.Group();
      group.position.x = center;
      wall.add(group);
      const name = display(group,titles.length);
      titles.push({group,name});
    }
  }
  const atlas = names(titles.map(t=>t.name));
  const rows = Math.ceil(titles.length/2);
  titles.forEach(({group},i)=>{
    panel(group,atlas,0,.345,.309,1.227,.199,[i%2/2,Math.floor(i/2)/rows,.5,1/rows]);
  });
  repeatDetail(parent,cabinet(m),cases);
  repeatDetail(parent,pilaster(m),columns);
}
