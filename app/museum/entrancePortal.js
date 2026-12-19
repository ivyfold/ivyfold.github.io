import * as THREE from "three";
import { box, mesh, panel, painted, unlit, inscription, walnut } from "./architecture.js";
import { archivolt } from "./masonry.js";
import { ferns } from "./greenhouse.js";

const rise = .134, tread = .344, steps = 6;
const landing = rise*steps;
const turn = (profile,n=16)=>new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),n);

function vestibule(group,m) {
  const w = 2.58, y = 2.414, r = .95;
  const portal = new THREE.Shape();
  portal.moveTo(-3.973,0);
  portal.lineTo(-w,0);
  portal.absellipse(0,y,w,r,Math.PI,0,true,0);
  portal.lineTo(w,0);
  portal.lineTo(3.973,0);
  portal.lineTo(3.973,3.8);
  portal.lineTo(-3.973,3.8);
  portal.closePath();
  mesh(group,new THREE.ExtrudeGeometry(portal,{depth:.61,curveSegments:22,bevelEnabled:false}),m.ashlar,0,0,-.59);
  mesh(group,archivolt(w,r,y,21,[[.354,0],[.326,.185],[.306,.213],[.129,.213],[.105,.141],[.093,.01]],.0027),
    m.ashlar,0,0,0);
  mesh(group,archivolt(w,r,y,42,[[.131,.127],[.093,.226],[.045,.231],[.005,.186],[0,-.037]]),
    m.gold,0,0,0);

  // A ribbed walnut barrel vault, continuous up to the transom.
  mesh(group,archivolt(w-.013,r-.013,y,42,[[0,0],[0,-5.36]]),m.wood,0,0,0);
  for (let i=0;i<5;i++) {
    const z = -.28-i*1.17;
    mesh(group,archivolt(w,r,y,42,[[.017,.13],[-.079,.104],[-.079,-.074],[.017,-.1]]),m.iron,0,0,z);
    mesh(group,archivolt(w,r,y,42,[[-.079,.08],[-.089,.061],[-.089,.029],[-.079,.019]]),m.gilt,0,0,z);
    for (const s of [-1,1]) {
      box(group,m.wood,s*2.51,1.22,z,.181,2.44,.214);
      box(group,m.gilt,s*2.406,1.22,z,.032,2.44,.057);
      if (i===4) continue;
      const bay = new THREE.Group();
      bay.position.set(2.52*s,0,z-.583);
      bay.rotation.y=-s*Math.PI/2;
      group.add(bay);
      walnut(bay,m,0,.811,.002,.96,1.53);
      box(bay,m.gilt,0,1.504,.029,.974,.02,.107);
      box(bay,m.iron,0,1.977,.021,.708,.79,.038);
      panel(bay,m.light,0,1.977,.043,.527,.701);
      for (const x of [-.26,0,.26]) box(bay,m.gold,x,1.974,.057,.042,.745,.088);
      box(bay,m.gold,0,2.106,.061,.546,.035,.091);
      panel(bay,m.halo,0,1.98,.113,1.72,1.93);
    }
  }
  for (const sign of [-1,1]) {
    box(group,m.wood,sign*2.632,1.232,-2.62,.233,2.48,5.27);
    box(group,m.ashlar,sign*2.83,1.2,.149,.608,2.465,.394);
    box(group,m.gilt,sign*2.611,1.189,.357,.052,2.386,.058);
    box(group,m.ashlar,sign*2.86,2.413,.17,.707,.175,.553);
    box(group,m.gilt,sign*2.86,2.327,.184,.699,.021,.543);
    for (let k=0;k<7;k++) box(group,m.ashlar,sign*3.531,.269+.521*k,.065,1.197,.51,.148);
    for (const a of [3.12,3.769]) {
      mesh(group,turn([[.162,0],[.161,.412],[.124,.508],[.109,.537],[.126,.602],[.099,.654],
        [.086,3.091],[.103,3.138],[.174,3.238],[.178,3.292],[.218,3.353],[.215,3.712]]),
      m.ashlar,a*sign,0,.205);
      for (const h of [.589,3.161]) mesh(group,new THREE.CylinderGeometry(.129,.131,.033,18),m.gilt,a*sign,h,.209);
    }
  }
}

function stair(group,m) {
  const weave = painted(512,128,(ctx,w,h)=>{
    ctx.fillStyle = "#982629";
    ctx.fillRect(0,0,w,h);
    for (let i=0;i<w;i+=2) {
      ctx.fillStyle = i%6 ? "#390b1520" : "#ffbd7714";
      ctx.fillRect(i,0,1,h);
    }
    ctx.strokeStyle = "#daa46448";
    ctx.lineWidth = 2;
    for (let i=-1;i<=8;i++) for (let j=0;j<3;j++) {
      const x = 64*i + (j%2)*32, y = 64*j;
      ctx.beginPath();
      for(let k=0;k<=8;k++) {
        const a = k*Math.PI/4, r = k%2 ? 6 : 22;
        ctx.lineTo(x+r*Math.cos(a), y+r*Math.sin(a));
      }
      ctx.stroke();
    }
    const shadow = ctx.createLinearGradient(0,0,0,h);
    shadow.addColorStop(0,"#230c11a6");
    shadow.addColorStop(.3,"#35071700");
    shadow.addColorStop(.97,"#f4b07014");
    shadow.addColorStop(1,"#32070f45");
    ctx.fillStyle = shadow;
    ctx.fillRect(0,0,w,h);
  });
  const red = new THREE.MeshLambertMaterial({map:weave,emissive:"#4b0b09",emissiveIntensity:.41});
  const stone = m.ashlar;
  box(group,stone,0,landing/2,-4.105,5.24,landing,2.53);
  box(group,stone,0,-.041,-.276,5.21,.103,1.263);
  const strips = [[0,1.83,red],[-.86,.019,m.gilt],[.86,.019,m.gilt],[-.81,.035,m.gold],[.81,.035,m.gold]];
  for (let i=0;i<steps;i++) {
    const h = (i+1)*rise;
    const z = -.776-i*tread;
    box(group,stone,0,h/2,z-tread/2,5.12,h,tread+.003);
    box(group,stone,0,h-.019,z,4.17,.038,.078);
    for (const [x,width,material] of strips) {
      const over = x ? .01 : .005;
      box(group,material,x,h- .004+over,z-.139,width,.008,tread+.039);
      box(group,material,x,h-.068,z+.036+over,width,.136,.009);
    }
    mesh(group,new THREE.CylinderGeometry(.01,.01,1.947,8),m.gilt,0,h-rise+.022,z+.065).rotation.z=Math.PI/2;
  }
  for (const [x,width,material] of strips) {
    box(group,material,x, x ? landing+.008 : landing+.004,-4.005,width,.007,2.338);
    box(group,material,x, x ? .024 : .02,-.188,width,.008,1.116);
  }

  const spindle = turn([[.086,0],[.073,.076],[.051,.099],[.061,.193],[.034,.31],[.021,.43],
    [.036,.477],[.028,.501],[.071,.593],[.073,.656]],10);
  const slope = Math.atan2(rise,tread);
  for (const side of [-1,1]) {
    const x = side*1.78;
    for (let i=0;i<steps;i++) {
      const z = -.776-tread*i;
      box(group,stone,x,rise*(i+1)/2+.05,z-tread/2,.254,rise*(i+1)+.102,tread);
      for (const t of [.243,.752]) mesh(group,spindle,stone,x,(i+1+t)*rise+.014,z-t*tread);
    }
    const span = Math.hypot(rise,tread)*steps+.16;
    for (const [mat,width,height,h] of [[stone,.223,.119,.163],[stone,.165,.09,.807],[m.gilt,.188,.033,.856]]) {
      box(group,mat,x,h+landing/2,-.776-steps*tread/2,width,height,span).rotation.x=slope;
    }
    for (const end of [0,1]) {
      const z = end ? -2.975 : -.619;
      const h = landing*end;
      box(group,stone,x,(h+.857)/2,z,.355,h+.857,.351);
      for (const [y,wide,deep,mat] of [[.08,.452,.16,stone],[.18,.405,.041,m.gilt],
        [.78,.384,.062,m.gold],[.89,.466,.16,stone]]) {
        box(group,mat,x,h+y,z,wide,deep,wide);
      }
      mesh(group,turn([[.164,.961],[.164,1],[.072,1.069],[.081,1.097],[.067,1.178],
        [.142,1.223],[.165,1.28]]),m.gold,x,h,z);
      mesh(group,new THREE.SphereGeometry(.154,20,12),m.light,x,h+1.389,z).scale.y=1.213;
      mesh(group,turn([[.136,1.498],[.081,1.58],[.059,1.594],[.0,1.721]]),m.gilt,x,h,z);
      panel(group,m.halo,x,h+1.394,z+.181,1.93,1.93);
    }
  }
}

function landingDoors(group,m) {
  const leadlight = painted(512,384,(ctx,w,h)=>{
    const glow = ctx.createRadialGradient(w/2,h*.42,6,w/2,h*.42,w*.616);
    ["#ffffee","#ffefbd","#fcbd6c","#8c6030"].forEach((col,i)=>glow.addColorStop(i/3,col));
    ctx.fillStyle=glow;
    ctx.fillRect(0,0,w,h);
    for (let i=0;i<=16;i++) for (let j=0;j<=12;j++) {
      ctx.fillStyle = (i+j)%2 ? "#e7994229" : "#fff5bd73";
      ctx.fillRect(i*32,j*32,32,32);
      ctx.strokeStyle="#331d1280";
      ctx.lineWidth=1.3;
      ctx.strokeRect(i*32,j*32,32,32);
    }
  });
  const glass = unlit(leadlight,{color:new THREE.Color(1.56,1.42,1.21)});
  box(group,m.wood,0,1.923,-5.362,5.385,3.973,.25);
  panel(group,glass,0,2.18,-5.21,4.617,2.349);
  for (const side of [-1,1]) {
    const leaf = new THREE.Group();
    leaf.position.set(.566*side,landing,-5.131);
    group.add(leaf);
    box(leaf,m.wood,0,.321,0,1.152,.619,.151);
    walnut(leaf,m,0,.323,.09,1.011,.472);
    for (const y of [.069,.611,1.857]) box(leaf,m.wood,0,y,.053,1.161,.101,.148);
    for (let i=-2;i<=2;i++) {
      const w = Math.abs(i)===2;
      box(leaf,w ? m.wood : m.iron,i*.275,1.195,.017,w ? .118 : .02, w ? 2.349 : 1.864,.123);
    }
    for (const y of [.96,1.42,2.201]) box(leaf,m.iron,0,y,.063,1.062,.026,.048);
    const handle = -side*.432;
    for (const y of [.701,1.12]) box(leaf,m.gold,handle,y,.174,.053,.051,.198);
    mesh(leaf,new THREE.CylinderGeometry(.028,.028,.479,10),m.gilt,handle,.91,.266);
    for (const x of [1.272,2.124]) box(group,m.ashlar,x*side,1.874,-5.083,.246,3.82,.36);
    for (const x of [1.55,1.816]) box(group,m.gilt,x*side,1.943,-5.046,.034,2.216,.064);
    for (const y of [1.202,1.748,2.323,2.742]) box(group,m.wood,side*1.75,y,-5.046,1.105,.035,.065);
  }
  box(group,m.gold,0,2.827,-4.982,2.58,.413,.096);
  panel(group,inscription("ivy develop",true),0,2.829,-4.921,2.54,.396);
}

// The visitor stays in the rotunda. A single invisible pick surface across
// the stair flight makes even its narrow banisters a reliable return target.
export function entrancePortal(wall,m,copy) {
  vestibule(wall,m);
  stair(wall,m);
  landingDoors(wall,m);
  const fern = ferns(wall);
  for (const side of [-1,1]) {
    const x = 2.238*side;
    mesh(wall,turn([[.231,0],[.253,.043],[.187,.136],[.165,.302],[.309,.426],
      [.318,.62],[.354,.715],[.36,.774],[.284,.764]],24),m.iron,x,0,-.19);
    for (const y of [.617,.698]) mesh(wall,new THREE.CylinderGeometry(.346,.337,.027,24),m.gilt,x,y,-.19);
    fern(x,.747,-.19,1.021,35);
  }
  for (const x of [-1.216,1.216]) box(wall,m.iron,x,3.615,.31,.068,.124,.57);
  box(wall,m.gilt,0,3.492,.546,3.092,.426,.122);
  panel(wall,inscription(copy.home,true),0,3.492,.61,3.046,.401);
  const hit = new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false});
  panel(wall,hit,0,1.86,.615,5.146,3.72).userData.target = {entrance:true};
}
