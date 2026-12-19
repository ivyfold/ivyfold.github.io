import * as THREE from "three";
import { box, inscription, mesh, painted, panel, unlit } from "./architecture.js";
import { appOverview } from "./museum.js";

// A porcelain racing chronograph in the span of the start gate.
function chronograph(group, m, enamel) {
  const dial = painted(512,512,(ctx,w,h) => {
    ctx.translate(w/2, h/2);
    const paper = ctx.createRadialGradient(-47,-56,82,0,0,257);
    paper.addColorStop(0,"#fff4dc");
    paper.addColorStop(.8,"#f3dfb4");
    paper.addColorStop(1,"#a4713b");
    ctx.fillStyle = paper;
    ctx.fillRect(-w/2,-h/2,w,h);
    ctx.fillStyle = "#241a14";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold 43px Georgia, serif";
    for (let i=0; i<60; i++) {
      const a = i*Math.PI/30;
      if (i % 5 === 0) ctx.fillText(String(i || 60),175*Math.sin(a),-175*Math.cos(a));
      ctx.save();
      ctx.rotate(a);
      if (i % 5 === 0) ctx.fillRect(-3,-233,6,29);
      else ctx.fillRect(-1.7,-233,3.4,17);
      ctx.restore();
    }
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#88542c";
    for (const r of [139,239]) {
      ctx.beginPath();
      ctx.arc(0,0,r,0,Math.PI*2);
      ctx.stroke();
    }
    for (const [a,length,ink] of [[-.98,123,"#17252b"],[.63,211,"#9e2d18"]]) {
      ctx.save();
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(0,-length);
      ctx.lineTo(-9,-54);
      ctx.lineTo(0,51);
      ctx.lineTo(9,-54);
      ctx.closePath();
      ctx.fillStyle = ink;
      ctx.fill();
      ctx.restore();
    }
  });
  const clock = new THREE.Group();
  clock.position.set(0,4.297,.5);
  group.add(clock);
  for (const [r,d,mat] of [[.633,.28,enamel],[.581,.33,m.gilt],[.543,.351,m.iron]]) {
    mesh(clock,new THREE.CylinderGeometry(r,r,d,48),mat,0,0,0).rotation.x = Math.PI/2;
  }
  const face = unlit(dial);
  const bezel = new THREE.TorusGeometry(.522,.022,8,48);
  for (const sign of [-1,1]) {
    mesh(clock,new THREE.CircleGeometry(.518,48),face,0,0,.18*sign).rotation.y = sign < 0 ? Math.PI : 0;
    mesh(clock,bezel,m.gilt,0,0,.181*sign);
    mesh(clock,new THREE.SphereGeometry(.03,12,8),m.gold,0,0,.186*sign);
    for (let n=0; n<3; n++) {
      const length = .797-.115*n;
      const wing = box(clock,m.gilt,sign*(.554+length/2),.102-.108*n,.025,length,.054,.147);
      wing.rotation.z = sign*.077;
    }
  }
  mesh(clock,new THREE.CylinderGeometry(.112,.082,.12,20),m.gilt,0,.674,0);
  mesh(clock,new THREE.TorusGeometry(.132,.018,6,24),m.gilt,0,.835,0);
}

function gate(group,m,booth,enamel) {
  const [left,right] = booth.layout.posts;
  const arch = rise => new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(left.x,3.27,left.z),
    new THREE.Vector3(0,3.27+2*rise,left.z),
    new THREE.Vector3(right.x,3.27,right.z));
  const outer = arch(1.023), inner = arch(.483);
  mesh(group,new THREE.TubeGeometry(outer,48,.073,10),enamel,0,0,0);
  mesh(group,new THREE.TubeGeometry(outer,48,.018,6),m.gilt,0,.071,0);
  mesh(group,new THREE.TubeGeometry(inner,48,.044,10),m.gilt,0,0,0);
  // Graduated iron rings are tangent to the two rails.
  for (const side of [-1,1]) {
    let x = .726;
    while (x < 3.812) {
      const a = outer.getPoint(.5+x/(2*right.x));
      const b = inner.getPoint(.5+x/(2*right.x));
      const r = (a.y-b.y)/2-.055;
      if (r < .041) break;
      mesh(group,new THREE.TorusGeometry(r,.019,6,20),m.iron,x*side,(a.y+b.y)/2-.01,a.z);
      x += 1.8*r+.047;
    }
  }
  const label = inscription(booth.room.name,true);
  box(group,enamel,0,3.45,.5,2.195,.416,.15);
  for (const side of [-1,1]) {
    const title = panel(group,label,0,3.45,.5+side*.081,2.1,.355);
    title.rotation.y = side < 0 ? Math.PI : 0;
    title.userData.target = appOverview(booth.room);
    box(group,m.gilt,side*.951,3.649,.5,.044,.112,.046);
  }
  for (const {x,z} of booth.layout.posts) {
    mesh(group,new THREE.CylinderGeometry(.082,.127,3.344,16),enamel,x,1.672,z);
    for (const [y,r,h] of [[.068,.174,.136],[.21,.149,.048],[.498,.144,.056],
      [2.964,.108,.028],[3.162,.141,.097],[3.314,.17,.063]]) {
      mesh(group,new THREE.CylinderGeometry(r,r+.012,h,16),m.gilt,x,y,z);
    }
    box(group,m.iron,x,3.228,-.231,.099,.103,1.526);
    box(group,m.iron,x-Math.sign(x)*.088,3.228,-.708,.217,.108,.403);
    mesh(group,new THREE.CylinderGeometry(.094,.148,.139,16),m.iron,x,3.395,z);
    mesh(group,new THREE.SphereGeometry(.154,16,12),m.light,x,3.579,z);
    panel(group,m.halo,x,3.58,z+.162,1.49,1.49);
  }
  chronograph(group,m,enamel);
}

export function circuit(group,m,booth) {
  const enamel = new THREE.MeshPhongMaterial({color:"#63241e",specular:"#c6844f",shininess:38});
  gate(group,m,booth,enamel);
  for (const wing of booth.layout.shelves) {
    const g = new THREE.Group();
    group.add(g);
    g.position.set(wing.x,0,wing.z);
    g.rotation.y = -wing.turn;
    box(g,enamel,0,.228,.112,wing.width,.235,.052);
    for (const y of [.142,.319]) box(g,m.gilt,0,y,.14,wing.width,.013,.011);
    box(g,enamel,0,3.233,-.014,wing.width+.052,.113,.354);
    box(g,m.gilt,0,3.301,-.03,wing.width+.085,.037,.39);
  }
  const center = booth.layout.cabinet.x;
  box(group,m.wood,center,3.205,-1.89,2.763,.252,.879);
  box(group,m.gilt,center,3.093,-1.886,2.804,.039,.909);
  for (let i=-1; i<=1; i++) {
    const x = center+i*.782;
    box(group,m.iron,x,3.161,-1.204,.034,.034,.552);
    mesh(group,new THREE.CylinderGeometry(.061,.137,.118,18),m.gilt,x,3.098,-.966);
    mesh(group,new THREE.SphereGeometry(.068,12,8),m.light,x,3.037,-.966);
    panel(group,m.halo,x,3.004,-.888,.883,.71);
  }
}
