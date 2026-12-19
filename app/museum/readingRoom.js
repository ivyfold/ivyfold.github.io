import * as THREE from "three";
import { box, mesh, painted, panel, unlit, walnut } from "./architecture.js";

// Eight bindings share an atlas, so the two bookcases take a single draw
// call for all the volumes even though each spine has its own relief.
function bindings() {
  const colors = ["#96462e", "#326056", "#71422a", "#9f753c", "#6e2732", "#384051", "#87532c", "#525433"];
  const titles = ["FLORA","DISCOURSE","ARTS","ATLAS","FAUNA","COSMOS","OCEANS","BOTANY"];
  const atlas = painted(768, 384, ctx => {
    colors.forEach((color, i) => {
      ctx.save();
      ctx.translate(i * 96, 0);
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 96, 384);
      // Speckled leather grain and the gilt tooling at the spine.
      for (let p=1; p<=2700; ++p) {
        ctx.fillStyle = p%2 ? "#0704002b" : "#ffd98422";
        ctx.fillRect(96*Math.sin(p*9.023)**2,384*Math.cos(p*42.17)**2,1.7,2);
      }
      ctx.fillStyle = "#14090591";
      ctx.fillRect(4, 62, 88, 105);
      ctx.fillStyle = "#d5a55f";
      for (const y of [16, 27, 57, 169, 176, 293, 351, 360]) {
        ctx.fillRect(0, y, 96, y % 2 ? 3 : 6);
      }
      ctx.textAlign = "center";
      ctx.font = '16px Georgia, serif';
      ctx.fillText(titles[i],48,107,76);
      ctx.fillRect(35,123,26,2);
      ctx.fillText(["I","II","III"][i%3],48,147);
      ctx.strokeStyle = "#d5a55f";
      ctx.strokeRect(12,189,72,93);
      ctx.strokeRect(16,193,64,85);
      ctx.font = '38px Georgia, serif';
      ctx.fillText(i % 2 ? "✥" : "❧", 48, 248);
      const edge = ctx.createLinearGradient(0, 0, 96, 0);
      ["#110805df", "#0002", "#fff0c543", "#0000", "#0b0402da"].forEach((c, n) => edge.addColorStop(n / 4, c));
      ctx.fillStyle = edge;
      ctx.fillRect(0, 0, 96, 384);
      const shade = ctx.createLinearGradient(0, 0, 0, 384);
      shade.addColorStop(0, "#0e06049a");
      shade.addColorStop(.32, "#ffd79615");
      shade.addColorStop(1, "#11070559");
      ctx.fillStyle = shade;
      ctx.fillRect(0, 0, 96, 384);
      ctx.restore();
    });
  });
  return new THREE.MeshPhongMaterial({
    map:atlas, emissiveMap:atlas, emissive:"#eead63", emissiveIntensity:.75,
    specular:"#593716",shininess:27,
  });
}

function volume(group, books, x,y,z, width, height, sleeve) {
  const book = box(group, books, x,y,z, width,height,.285);
  const uv = book.geometry.attributes.uv;
  for (let i=0; i<uv.count; i++) {
    // Only the front face carries lettering.
    if (book.geometry.attributes.normal.getZ(i) < .5) uv.setY(i,.23+.09*uv.getY(i));
    uv.setX(i,(sleeve+.012+.976*uv.getX(i))/8);
  }
  return book;
}

function bookcase(group, m, books, width, seed) {
  // Local origin at the back of each cabinet.
  box(group, m.dark, 0, 1.71, .035, width, 3.42, .07);
  for (const sign of [-1, 0, 1]) {
    const x = sign * (width/2 - .045);
    box(group, m.wood, x, 1.72, .221, .09, 3.44, .425);
    for (const offset of [-.025,0,.025]) {
      box(group,m.wood,x+offset,1.84,.44,.013,2.777,.013);
    }
    for (const h of [.45,3.118]) {
      box(group,m.wood,x,h,.451,.112,.067,.052);
      box(group,m.gilt,x,h+.018,.456,.117,.009,.054);
    }
  }
  for (const [y, h, depth] of [[.198,.396,.414], [3.285,.226,.43], [3.429,.078,.467]]) {
    box(group, m.wood, 0, y, depth/2, width, h, depth);
    walnut(group, m, 0, y, depth+.002, width, h);
    box(group, m.gilt, 0, y+h/2, depth, width, .018, .033);
  }
  for (let row = 0; row < 5; ++row) {
    const y = .415 + row * .556;
    box(group, m.wood, 0, y, .222, width, .057, .422);
    box(group, m.gold, 0, y, .436, width, .009, .012);
    for (const sign of [-1, 1]) {
      const count = 14 + (row + seed) % 5;
      const pitch = (width/2 - .144) / count;
      const stack = (seed + row + sign)%3 === 0;
      for (let j = 0; j < count - (stack ? 6 : 0); ++j) {
        const x = sign * (.048 + pitch * (j + .5));
        const hash = Math.sin((seed + row * 351 + j * 71) * sign);
        const set = Math.floor(j/4);
        const h = .385 + .037 * Math.sin(seed+set*42+row*4) + hash * .019;
        const spine = (row + seed + set*5 + (j%4===3 ? 2 : 0) + (sign>0 ? 1 : 0))%8;
        volume(group,books,x,y+.029+h/2,.241+hash*.02,pitch-.003,h,spine);
      }
      if (stack) for (let j=0;j<4;j++) {
        const x = sign*(width/2 - .113 - 3*pitch) + .017*Math.sin(j*47);
        volume(group,books,x,y+.062+j*.065,.232,.065,pitch*5.38,(j+seed)%8)
          .rotation.set(0,.045*Math.sin(seed+j),Math.PI/2,"YXZ");
      }
    }
  }
  for (const sign of [-1,1]) {
    const x = sign*width/4;
    // Downlights and the relieved arch at the top of each niche.
    const arch = new THREE.Shape();
    const a = width/4-.046;
    arch.moveTo(-a,0);
    arch.bezierCurveTo(-a*.63,.199,a*.63,.199,a,0);
    arch.lineTo(a,.205);
    arch.lineTo(-a,.205);
    arch.closePath();
    mesh(group,new THREE.ExtrudeGeometry(arch,{depth:.07,bevelEnabled:false}),m.wood,x,3.066,.408);
    for (const y of [2.069,3.15]) {
      box(group,m.gilt,x,y,.482,.34,.029,.143);
      box(group,m.light,x,y-.018,.483,.314,.01,.099);
      panel(group,m.halo,x,y-.115,.56,1.39,1.01);
    }
  }
}

// A hand bound, open volume on the desk. Both printed leaves curl upward
// from the joint; the page block and the thin outer cover follow the curve.
function journal(desk,m,paper) {
  const printed = unlit(painted(1024, 768, (ctx,w,h) => {
    ctx.fillStyle = "#e9ca93";
    ctx.fillRect(0,0,w,h);
    for (const x of [0,w/2]) {
      ctx.strokeStyle = "#a67845";
      ctx.strokeRect(x+31,36,w/2-62,h-72);
      ctx.fillStyle = "#39271d";
      ctx.font = "italic 30px Baskerville, Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText(x ? "II" : "I",x+256,111);
      for (let r=0;r<24;r++) {
        for (let px=61;px<421;) {
          const len = 10+Math.round(38*Math.sin(px*r+41*x)**2);
          ctx.fillRect(x+px,155+22*r,Math.min(449-px,len),5);
          px += len+8;
        }
      }
      ctx.fillText(x ? "39" : "38",x+256,703);
    }
    const shadow = ctx.createLinearGradient(0,0,w,0);
    ["#6a412238","#fff4dd15","#6e471321","#623505d8","#5526013d","#ffe5b452","#ffe5bc31"]
      .forEach((color,i) => shadow.addColorStop([0,.25,.445,.5,.55,.75,1][i],color));
    ctx.fillStyle = shadow;
    ctx.fillRect(0,0,w,h);
  }));
  const book = new THREE.Group();
  desk.add(book);
  book.position.set(-.081,.886,.049);
  book.rotation.y = -.231;
  for (const s of [-1,1]) {
    const block = new THREE.Shape();
    block.moveTo(0,.005);
    block.lineTo(s*.282,.005);
    block.lineTo(s*.282,.058);
    block.quadraticCurveTo(s*.144,.138,0,.052);
    block.closePath();
    mesh(book,new THREE.ExtrudeGeometry(block,{depth:.39,bevelEnabled:false}),paper,0,0,-.195);
    box(book,m.wood,.145*s,0,0,.291,.014,.407);
    const page = new THREE.PlaneGeometry(1,1,12,1);
    const { uv,position } = page.attributes;
    for (let i=0;i<uv.count;++i) {
      const t = s<0 ? 1-uv.getX(i) : uv.getX(i);
      position.setXYZ(i,s*.283*t,.053+.006*t+.166*t*(1-t),(.5-uv.getY(i))*.39);
      uv.setX(i,.5+s*t*.5);
    }
    page.computeVertexNormals();
    mesh(book,page,printed,0,0,0);
  }
  box(book,m.gold,0,.059,.128,.011,.004,.159);
}

function armillary(desk,m) {
  const group = new THREE.Group();
  group.position.set(-.617,.875,-.068);
  desk.add(group);
  for (const [r1,r2,h,y] of [[.12,.134,.037,.019],[.034,.071,.153,.114],[.083,.056,.024,.192]]) {
    mesh(group,new THREE.CylinderGeometry(r1,r2,h,24),m.gilt,0,y,0);
  }
  const hoops = new THREE.Group();
  group.add(hoops);
  hoops.position.y = .387;
  hoops.rotation.z = -.42;
  const ring = new THREE.TorusGeometry(.19,.009,6,32);
  for (const [x,y] of [[0,0],[0,1.57],[1.57,0],[1.07,0]]) {
    mesh(hoops,ring,m.gilt,0,0,0).rotation.set(x,y,0);
  }
  mesh(hoops,new THREE.CylinderGeometry(.008,.008,.456,8),m.gilt,0,0,0);
  mesh(hoops,new THREE.SphereGeometry(.062,12,8),m.gold,0,0,0);
  panel(desk,m.shade,-.617,.875,-.068,.66,.578).rotation.x=-Math.PI/2;
}

function writingDesk(group, m, paper, texture) {
  const desk = new THREE.Group();
  desk.position.set(-1.26, 0, -.727);
  group.add(desk);
  panel(desk, m.shade, 0, .013, 0, 2.48, 1.54).rotation.x = -Math.PI / 2;
  for (const x of [-.793,.793]) for (const z of [-.334,.334]) {
    mesh(desk, new THREE.CylinderGeometry(.067,.04,.77,12), m.wood, x,.39,z);
    for (const y of [.09,.54,.59]) {
      mesh(desk, new THREE.CylinderGeometry(.071,.066,.034,12), m.gilt, x,y,z);
    }
  }
  box(desk,m.wood,0,.698,0,1.67,.219,.727);
  for (const x of [-.409,.409]) {
    walnut(desk,m,x,.69,.367,.787,.168);
    mesh(desk,new THREE.SphereGeometry(.03,10,8),m.gilt,x,.69,.391);
  }
  box(desk,m.wood,0,.822,0,1.84,.086,.858);
  box(desk,m.gilt,0,.8,0,1.845,.009,.86);
  box(desk,m.gilt,0,.868,0,1.522,.007,.656);
  const leather = new THREE.MeshPhongMaterial({ map:texture("prop-books-leather.webp"), shininess:21 });
  box(desk,leather,0,.87,0,1.51,.01,.643);
  journal(desk,m,paper);
  armillary(desk,m);
  // Green glass banker's lamp and its warm pool of light on the open pages.
  const brass = m.gilt;
  for (const [y,top,bottom,h] of [[.90,.111,.142,.05],[1.12,.019,.035,.41],[1.3,.05,.045,.043]]) {
    mesh(desk,new THREE.CylinderGeometry(top,bottom,h,18),brass,.55,y,-.105);
  }
  const glass = new THREE.MeshPhongMaterial({
    color:"#054522", emissive:"#065827", specular:"#faefcb", shininess:48,
  });
  mesh(desk,new THREE.SphereGeometry(1,24,10,0,Math.PI*2,0,Math.PI*.505),glass,.55,1.322,-.105)
    .scale.set(.237,.169,.153);
  mesh(desk,new THREE.SphereGeometry(1,16,8),m.light,.55,1.32,-.105).scale.set(.234,.026,.151);
  for (const s of [-1,1]) {
    box(desk,m.gilt,.55+s*.245,1.262,-.105,.018,.185,.018);
    box(desk,m.gilt,.55+s*.122,1.173,-.105,.251,.018,.018);
    mesh(desk,new THREE.SphereGeometry(.024,8,6),m.gilt,.55+s*.242,1.34,-.105);
  }
  panel(desk,m.halo,.55,1.29,.066,1.18,.667);
  panel(desk,m.halo,.18,.986,.047,1.45,1.05).rotation.x = -Math.PI/2;
}

// A pair of carved brackets and pilasters carries the coffered study roof.
// The left pilaster sits inside the corner already occupied by the shelves.
function library(group, m, name) {
  const depth = 3.43;
  const front = 1.317;
  const z = front - depth/2;
  const frieze = new THREE.MeshPhongMaterial({ color:"#202c26", shininess:17 });
  for (const [y,h,over,mat] of [
    [3.414,.094,.025,m.wood],[3.474,.031,.094,m.wood],[3.492,.011,.102,m.gilt],
    [3.689,.379,0,frieze],[3.888,.022,.081,m.gilt],[3.927,.061,.103,m.wood],
    [4.011,.123,.055,m.dark],[4.104,.068,.168,m.wood],[4.151,.024,.183,m.gilt],
    [4.198,.074,.21,m.wood],
  ]) box(group,mat,0,y,z,6.14+over,h,depth+over);
  for (const sign of [-1,1]) {
    for (let i=0;i<36;i++) {
      box(group,m.wood,(i-17.5)*.173,4.011,z+sign*1.775,.081,.116,.091);
    }
    for (let i=0;i<20;i++) {
      box(group,m.wood,sign*3.127,4.011,z+(i-9.5)*.173,.091,.116,.081);
    }
    walnut(group,m,0,3.688,z+sign*1.721,6.14,.355).rotation.y = sign<0 ? Math.PI : 0;
    walnut(group,m,sign*3.074,3.688,z,3.429,.355).rotation.y = sign*Math.PI/2;
    for (const h of [3.551,3.829]) {
      box(group,m.gilt,0,h,z+sign*1.735,6.14,.014,.02);
      box(group,m.gilt,sign*3.086,h,z,.02,.014,3.467);
    }
    const x = sign*2.92;
    box(group,m.wood,x,1.677,1.18,.205,3.354,.227);
    for (let i=-2;i<=2;i++) {
      mesh(group,new THREE.CylinderGeometry(.016,.016,2.374,8),m.wood,x+i*.038,1.608,1.298);
    }
    for (const [y,w,h,mat] of [[.178,.262,.356,m.wood],[.369,.294,.036,m.wood],[.4,.241,.018,m.gilt],
      [2.826,.242,.029,m.gilt],[2.89,.259,.095,m.wood],[3.142,.274,.4,m.wood],
      [3.31,.296,.022,m.gilt],[3.349,.333,.053,m.wood]]) {
      box(group,mat,x,y,1.18,w,h,w);
    }
    for (const r of [.064,.092]) {
      mesh(group,new THREE.TorusGeometry(r,.008,6,20),m.gilt,x,3.121,1.319);
    }
    mesh(group,new THREE.SphereGeometry(.048,8,6),m.gilt,x,3.121,1.31);
    const bracket = new THREE.Shape();
    bracket.moveTo(0,0);
    bracket.lineTo(0,.591);
    bracket.lineTo(.953,.591);
    bracket.bezierCurveTo(.4,.533,.211,.435,0,0);
    mesh(group,new THREE.ExtrudeGeometry(bracket,{depth:.154,bevelEnabled:false}),m.wood,x,2.812,1.093)
      .scale.x = -sign;
  }
  // Cross beams, recessed green baize and an alabaster reading light.
  for (let i=0;i<4;i++) {
    const x = -2.25+1.5*i;
    box(group,frieze,x,3.365,z,1.43,.02,3.13);
    for (const h of [-1.517,1.517]) box(group,m.gilt,x,3.345,z+h,1.36,.016,.02);
    for (const dx of [-.675,.675]) box(group,m.gilt,x+dx,3.345,z,.02,.016,3.04);
  }
  const cx = -1.245;
  for (const [y,rt,rb,h,mat] of [[3.339,.122,.052,.073,m.gilt],[3.086,.013,.013,.441,m.gilt],
    [2.866,.052,.073,.065,m.gilt],[2.795,.082,.323,.124,m.gilt],
    [2.727,.326,.329,.022,m.gold],[2.561,.068,.041,.042,m.gilt]]) {
    mesh(group,new THREE.CylinderGeometry(rt,rb,h,24),mat,cx,y,.308);
  }
  mesh(group,new THREE.SphereGeometry(.304,22,8,0,2*Math.PI,Math.PI/2,Math.PI/2),m.light,cx,2.718,.308)
    .scale.y = .478;
  panel(group,m.halo,cx,2.659,.609,1.86,1.48);
  const title = painted(1280,192,(ctx,w,h) => {
    ctx.fillStyle = "#1b2a23";
    ctx.fillRect(0,0,w,h);
    ctx.strokeStyle = "#bb8a4b";
    ctx.lineWidth = 3;
    ctx.strokeRect(9,9,w-18,h-18);
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    ctx.font = '500 131px Baskerville, "Yu Mincho", serif';
    ctx.fillStyle = "#efce8d";
    ctx.fillText(name,w/2,h/2+9,w*.8);
  });
  box(group,m.gilt,0,3.688,1.351,2.327,.359,.066);
  panel(group,unlit(title),0,3.688,1.388,2.302,.336);
}

export function readingRoom(group, m, booth, texture) {
  const books = bindings();
  const paper = new THREE.MeshLambertMaterial({ map:texture("prop-books-paper.webp"), emissive:"#6e522b" });
  const back = new THREE.Group(), left = new THREE.Group();
  back.position.set(-1.15,0,-1.761);
  left.rotation.y = Math.PI/2;
  left.position.set(-3.06,0,-.243);
  group.add(back,left);
  bookcase(back,m,books,2.86,9);
  bookcase(left,m,books,3.04,2);
  for (const x of [-.746,.746]) {
    walnut(left,m,x,1.73,-.004,1.454,3.29).rotation.y = Math.PI;
  }
  // The reverse of the bookcase is visible from the side gallery.
  const engraving = unlit(texture(booth.room.hall));
  for (const sign of [-1,1]) {
    const x = sign*.746;
    box(left,m.dark,x,1.796,-.067,1.172,1.622,.111);
    box(left,m.gilt,x,1.796,-.136,1.138,1.59,.046);
    panel(left,engraving,x,1.796,-.163,1.075,1.525,sign<0 ? [.047,.177,.161,.56] : [.801,.323,.178,.501])
      .rotation.y = Math.PI;
  }
  writingDesk(group,m,paper,texture);
  library(group,m,booth.room.name);
}
