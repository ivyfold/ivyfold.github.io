import * as THREE from "three";
import { box, mesh, panel, unlit, walnut } from "./architecture.js";

const radius = 2.72, spring = 2.45, rise = 1.13;

// A continuous cyclorama curves up from the path over the visitor's line
// of sight. Use only the courtyard beyond the jambs in the source image.
// Its lower and upper poles close the view even when looking up by the glass.
function courtyard(wall, texture) {
  const sky = new THREE.PlaneGeometry(1, 1, 48, 32);
  const { position, uv } = sky.attributes;
  const colors = [];
  for (let i=0; i<position.count; i++) {
    const a = (uv.getX(i)-.5)*Math.PI;
    const t = uv.getY(i);
    const walk = Math.min(1, t*4);
    const elevation = Math.max(0,t-.25)*Math.PI/1.5;
    const r = 5.48 * walk * Math.cos(elevation);
    const x = r*Math.sin(a), z = -r*Math.cos(a), y = 6.43*Math.sin(elevation);
    // Fit the cyclorama below the gallery slab. Bend only the overhead
    // canopy to keep the perspective at eye level and along the path.
    const ceiling = y < 2.96 ? y : 2.96 + .832 * Math.tanh((y-2.96)/.832);
    position.setXYZ(i,x,ceiling+.024,z);
    uv.setXY(i,.513+x*.039,.246+walk*.106+y*(.067+.002*x));
    const patch = .63*sunPatch(x,y,z) + .37;
    const shade = 1.56 + .062*y - (1-patch)*Math.max(0,1-walk**4);
    colors.push(shade,shade,shade*.96);
  }
  sky.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
  sky.computeVertexNormals();
  mesh(wall,sky,unlit(texture("courtyard.webp"),{ vertexColors:true }),0,0,0);
}

// Project the canopy's broken sunlight across the rocks, roots and leaves.
// Baked into the vertices so the exterior needs neither another light nor
// an extra shadow atlas.
function sunPatch(x,y,z) {
  const u=x+.67*y, v=z-.53*y;
  return THREE.MathUtils.smoothstep(
    Math.sin(5*u+3*v)+Math.sin(11*v-8*u)+.47*Math.sin(23*u+17*v), -.3,.82);
}

function rockery(group,texture) {
  const finish = new THREE.MeshLambertMaterial({
    map:texture("plinth-limestone.webp"), vertexColors:true, emissive:"#101006",
  });
  const boulder = (x,z,w,h,d,moss=false) => {
    const surface = new THREE.SphereGeometry(1,moss ? 36 : 12,moss ? 14 : 5,0,2*Math.PI,0,1.59);
    const {position:p}=surface.attributes;
    const colors=[];
    for (let i=0;i<p.count;i++) {
      const u=p.getX(i),v=p.getY(i),t=p.getZ(i);
      const grain=.92+.073*Math.sin(7*u+4*t+x*3)+.06*Math.cos(7*t-v*5);
      const px=w*u*grain, py=h*v*grain, pz=d*t*grain;
      p.setXYZ(i,px,py,pz);
      const sun=sunPatch(x+px,py,z+pz);
      const e=(.44+sun*2.1)*(.31+v*.69);
      if (moss || v+.15*Math.sin(t*12+x)<.45) colors.push(1.18*e,2.16*e,.24*e);
      else colors.push(1.59*e,1.53*e,1.41*e);
    }
    surface.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
    surface.computeVertexNormals();
    mesh(group,surface,finish,x,.025,z);
  };
  // The central gap keeps the sunlit walk visible down to the end of the path.
  for (const bank of [[-2.32,-2.34,2.38,.35,2.12],[2.99,-1.92,1.69,.31,1.77],
    [-.61,-3.98,1.19,.26,1.14]]) boulder(...bank,true);
  for (const rock of [[-1.21,-1.2,.61,.59,.51],[-1.87,-1.04,.37,.36,.41],
    [-.56,-2.03,.41,.539,.433],[-2.41,-1.81,.46,.485,.393],[-3.14,-1.56,.53,.769,.55],
    [-.529,-3.81,.55,.47,.41],[-.04,-3.37,.284,.29,.33],[2.58,-1.13,.66,.631,.56],
    [1.911,-1.64,.374,.438,.331],[2.26,-2.05,.33,.38,.35],[3.44,-2.54,.58,.73,.52]]) {
    boulder(...rock);
  }
}

function trees(group,texture) {
  const bark = new THREE.MeshLambertMaterial({
    map:texture("prop-console-walnut.webp"), vertexColors:true, emissive:"#201509",
  });
  const green = new THREE.MeshLambertMaterial({
    side: THREE.DoubleSide, vertexColors:true, emissive:"#253407",
  });
  const vertices=[], colors=[], uvs=[], indices=[];
  // Use actual folded blades for both the leafy crowns and the young grasses.
  // Build their indexed mesh directly instead of creating thousands of meshes.
  function blade(base,axis,breadth,arch,brightness) {
    const idx=vertices.length/3;
    for (let i=0; i<=3; i++) {
      const t=i/3;
      const p=base.clone().addScaledVector(axis,t);
      p.y += 4*arch*t*(1-t);
      const light=brightness*(.29+.71*t);
      const w=i===1 ? 1 : .724;
      for (const s of i===0 || i===3 ? [0] : [-1,1]) {
        vertices.push(p.x+s*w*breadth.x,p.y+s*w*breadth.y,p.z+s*w*breadth.z);
        colors.push((.28+.17*brightness)*light,.64*light,.047*light);
        uvs.push((s+1)/2,t);
      }
    }
    // One point at the root and tip, two pairs along the curve.
    indices.push(idx,idx+2,idx+1, idx+1,idx+2,idx+3,
      idx+2,idx+4,idx+3, idx+3,idx+4,idx+5);
  }
  function spray(base,angle,scale,count,grass) {
    const sun = sunPatch(base.x,base.y,base.z);
    for (let i=0;i<count;i++) {
      const a = angle+i*2.391;
      const l = scale*(.57+.43*Math.sin(a*6.231)**2);
      const len = grass ? l*(.21+.62*i/count) : l;
      const axis = new THREE.Vector3(len*Math.cos(a),l*(grass ? 1.02-i/count : Math.sin(a*3.17)*.55),len*Math.sin(a));
      const halfWidth = l*(grass ? .054 : .224);
      const edge = new THREE.Vector3(-Math.sin(a),Math.cos(a*1.81)*.64,Math.cos(a)).multiplyScalar(halfWidth);
      const light=(grass ? .533+.48*sun : .81+sun)*(.39+.73*Math.sin(a*3.21)**2);
      blade(base,axis,edge,l*(grass ? .25 : .14),light);
    }
  }
  // Taper a curved cylinder around the same centreline used for the forks.
  function branch(points,start,end,steps=8,sides=6) {
    const curve = new THREE.CatmullRomCurve3(points);
    const tube = new THREE.TubeGeometry(curve,steps,1,sides);
    const {position:p,uv}=tube.attributes;
    const tones=[];
    for(let i=0;i<=steps;i++) {
      const t=i/steps, c=curve.getPointAt(t);
      const r=THREE.MathUtils.lerp(start,end,t);
      for(let j=0;j<=sides;j++) {
        const k=i*(sides+1)+j;
        const v=new THREE.Vector3().fromBufferAttribute(p,k).lerp(c,1-r*(1+.063*Math.sin(j*11)));
        p.setXYZ(k,v.x,v.y,v.z);
        uv.setXY(k,t,j/sides);
        const e=.53+1.35*sunPatch(v.x,v.y,v.z);
        tones.push(.76*e,1.02*e,.83*e);
      }
    }
    tube.setAttribute("color",new THREE.Float32BufferAttribute(tones,3));
    mesh(group,tube,bark,0,0,0);
    return curve;
  }
  function tree(x,z,scale,turn) {
    const local=(u,y,v)=>new THREE.Vector3(x+scale*u*turn,scale*y,z+scale*v);
    const trunk=branch([local(0,.16,0),local(-.074,.724,.039),local(.085,1.51,-.08),
      local(.416,2.15,0),local(.39,2.69,.099),local(.742,3.47,.174)],.179*scale,.029*scale,16,10);
    for (let j=0;j<6;j++) {
      const a=j*2.399, dx=Math.cos(a), dz=Math.sin(a);
      branch([trunk.getPointAt(.117),local(dx*.212,.369,dz*.171),local(dx*.516,.179,dz*.471)],
        .079*scale,.021*scale,4,5);
    }
    for(let j=0;j<9;j++) {
      const a=j*2.472+2.74;
      const base=trunk.getPointAt(.279+.086*j);
      const reach=new THREE.Vector3(1.396*Math.cos(a)*turn,1.473-.077*j,1.036*Math.sin(a)).multiplyScalar(scale);
      const end=base.clone().add(reach);
      const elbow=base.clone().lerp(end,.49);
      elbow.y -= .18*scale;
      elbow.x += Math.sin(a*3.11)*.173*scale;
      const fork = branch([base,elbow,end],(.079-.006*j)*scale,.009*scale,7);
      for (let i=0;i<6;i++) {
        const p=fork.getPointAt(.43+.114*i);
        const b=a+i*2.1;
        const bud=p.clone().addScaledVector(new THREE.Vector3(.479*Math.cos(b),.225+.197*Math.sin(3.3*b),.461*Math.sin(b)),scale);
        const joint=p.clone().lerp(bud,.52);
        joint.y+=.058*Math.sin(b);
        const twig=branch([p,joint,bud],.014*scale,.003*scale,3,4);
        for (const t of [.44,.77,1]) spray(twig.getPointAt(t),b+t*6,.171*scale,9,false);
      }
    }
  }
  tree(-1.68,-2.56,.941,1);
  tree(2.44,-2.21,.824,-1);
  for (let i=0;i<56;i++) {
    const a = i*2.391;
    const x=i%2 ? -1.942+1.446*Math.cos(a) : 2.725+1.12*Math.cos(a);
    const z=-1.793+.774*Math.sin(a);
    spray(new THREE.Vector3(x,.171,z),a,.31+.212*Math.sin(2.67*a)**2,16,true);
  }
  const foliage=new THREE.BufferGeometry();
  foliage.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
  foliage.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
  foliage.setAttribute("uv",new THREE.Float32BufferAttribute(uvs,2));
  foliage.setIndex(indices);
  foliage.computeVertexNormals();
  mesh(group,foliage,green,0,0,0);
}

// Deep stone reveals around a single open arch, with the glass set back
// behind the moulding. The visible garden is physically behind the wall.
function fanlight(wall,m) {
  const masonry=new THREE.Shape();
  masonry.moveTo(-3.985,0);
  masonry.lineTo(-radius,0);
  masonry.lineTo(-radius,spring);
  masonry.absellipse(0,spring,radius,rise,Math.PI,0,true);
  masonry.lineTo(radius,0);
  masonry.lineTo(3.985,0);
  masonry.lineTo(3.985,3.8);
  masonry.lineTo(-3.985,3.8);
  masonry.closePath();
  const arch=new THREE.ExtrudeGeometry(masonry,{depth:.476,bevelEnabled:false,curveSegments:32});
  mesh(wall,arch,m.ashlar,0,0,-.329);
  for (const [r,d,z,finish] of [
    [1.06,.109,.196,m.wood],[1.084,.024,.297,m.gilt],[1.016,.033,.285,m.gilt],
    [.994,.056,.108,m.iron],[.971,.012,.149,m.gilt],[.399,.028,.122,m.iron],
    [.405,.012,.148,m.gilt],
  ]) {
    const band = new THREE.TorusGeometry(radius*r,d,6,48,Math.PI);
    mesh(wall,band,finish,0,spring,z).scale.y = rise/radius;
  }
  for (let j=1;j<12;j++) {
    const angle=j*Math.PI/12;
    const x=radius*Math.cos(angle),y=rise*Math.sin(angle);
    const beam=box(wall,m.iron,x*.69,spring+y*.69,.09,Math.hypot(x,y)*.61,.025,.057);
    beam.rotation.z=Math.atan2(y,x);
    mesh(wall,new THREE.SphereGeometry(.033,8,6),m.gold,x*.403,spring+y*.403,.158);
  }
  const lunette=new THREE.Shape();
  lunette.absellipse(0,0,radius,rise,0,Math.PI,false);
  lunette.closePath();
  const pane=new THREE.ShapeGeometry(lunette,32);
  const {uv,position}=pane.attributes;
  for (let i=0;i<uv.count;i++) {
    uv.setXY(i,.5+position.getX(i)/(2*radius),position.getY(i)/rise);
  }
  mesh(wall,pane,m.glass,0,spring,.054);

  for (let i=-3; i<=3; i++) {
    const x=i*radius/3;
    const width=Math.abs(i)===3 ? .097 : .041;
    box(wall,m.iron,x,1.415,.111,width,2.09,.115);
    box(wall,m.gilt,x,1.422,.174,.011,2.058,.013);
    for (const y of [.537,2.349]) {
      box(wall,m.gilt,x,y,.12,width+.025,.087,.124);
    }
    if (i<3) panel(wall,m.glass,x+radius/6,1.424,.054,radius/3,2.048);
  }
  // The sill is one solid course that crosses the opening and runs
  // through the jambs, with individual walnut panels set into its front.
  box(wall,m.wood,0,.192,.057,5.771,.412,1.048);
  for(let i=0;i<6;i++) {
    const x=(i-2.5)*.932;
    walnut(wall,m,x,.193,.586,.904,.216);
  }
  for (const [y,h,d,z,finish] of [
    [.043,.086,1.093,.064,m.wood],[.086,.012,1.103,.064,m.gilt],
    [.333,.029,1.072,.074,m.gilt],[.404,.114,1.179,.062,m.ashlar],
    [.466,.023,.311,.069,m.iron],[spring,.091,.31,.101,m.iron],[spring+.027,.011,.32,.103,m.gilt],
  ]) box(wall,finish,0,y,z,5.781,h,d);
}

function sideLights(wall,m) {
  const post = [[.114,.0],[.133,.107],[.125,.176],[.087,.211],[.074,.246],
    [.061,2.658],[.095,2.704],[.103,2.782],[.126,2.809],[.128,2.918]];
  const shaft=new THREE.LatheGeometry(post.map(([r,y])=>new THREE.Vector2(r,y)),12);
  for (const sign of [-1,1]) {
    const x=sign*3.409;
    box(wall,m.wood,x,1.844,.183,1.139,3.688,.084);
    for (const [y,h] of [[.477,.676],[1.999,2.193],[3.383,.439]]) {
      walnut(wall,m,x,y,.229,.897,h);
      for (const side of [-1,1]) {
        box(wall,m.gilt,x,y+side*h/2,.245,.903,.016,.023);
      }
    }
    for (const side of [-1,1]) {
      const u=x+side*.393;
      box(wall,m.wood,u,.253,.288,.247,.506,.201);
      box(wall,m.wood,u,3.529,.288,.264,.317,.213);
      mesh(wall,shaft,m.ashlar,u,.489,.325);
      for (const y of [.495,.721,3.228,3.377]) {
        mesh(wall,new THREE.CylinderGeometry(.13,.138,.045,14),m.gilt,u,y,.325);
      }
    }
    // Pierced brass sconces stand proud of the marquetry in each reveal.
    const y=1.86;
    const plate = mesh(wall,new THREE.CylinderGeometry(.155,.163,.043,24),m.gilt,x,y,.265);
    plate.scale.z = 1.48;
    plate.rotation.x = Math.PI/2;
    mesh(wall,new THREE.CylinderGeometry(.031,.045,.259,10),m.iron,x,y,.391).rotation.x=Math.PI/2;
    for (const [h,rt,rb,d] of [[-.059,.048,.021,.081],[.012,.078,.056,.072],[.078,.143,.067,.093],
      [.327,.133,.148,.056],[.373,.051,.118,.051],[.412,.016,.047,.047]]) {
      mesh(wall,new THREE.CylinderGeometry(rt,rb,d,16),m.gilt,x,y+h,.501);
    }
    mesh(wall,new THREE.SphereGeometry(.132,16,10),m.light,x,y+.216,.501).scale.y=1.41;
    for(let j=0;j<6;j++) {
      const a=j*Math.PI/3;
      mesh(wall,new THREE.CylinderGeometry(.008,.008,.211,6),m.gold,
        x+.137*Math.sin(a),y+.213,.501+.137*Math.cos(a));
    }
    panel(wall,m.halo,x,y+.216,.658,1.434,1.531);
  }
}

export function winterGarden(wall,m,texture) {
  courtyard(wall,texture);
  rockery(wall,texture);
  const planting = new THREE.Group();
  trees(planting,texture);
  planting.scale.y = Math.min(1,3.8/new THREE.Box3().setFromObject(planting).max.y);
  wall.add(planting);
  fanlight(wall,m);
  sideLights(wall,m);
}
