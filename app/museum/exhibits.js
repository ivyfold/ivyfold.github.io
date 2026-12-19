import * as THREE from "three";
import { makeBooksProp, makeDumbbellProp, makeGameProp, makeYolkabooProp } from "./exhibitProps.js";
import { pavilion } from "./pavilion.js";
import { appOverview } from "./museum.js";
import { createPhoneDisplay } from "./phoneDisplay.js";
import { box, inscription, mesh, panel, unlit, walnut } from "./architecture.js";

function roundShape(width, height, radius) {
  const x = width / 2;
  const y = height / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-x + radius, -y);
  shape.lineTo(x - radius, -y);
  shape.quadraticCurveTo(x, -y, x, -y + radius);
  shape.lineTo(x, y - radius);
  shape.quadraticCurveTo(x, y, x - radius, y);
  shape.lineTo(-x + radius, y);
  shape.quadraticCurveTo(-x, y, -x, y - radius);
  shape.lineTo(-x, -y + radius);
  shape.quadraticCurveTo(-x, -y, -x + radius, -y);
  return shape;
}

function screenGeometry(width, height) {
  const geometry = new THREE.ShapeGeometry(roundShape(width, height, .097), 12);
  const positions = geometry.getAttribute("position");
  const uv = geometry.getAttribute("uv");
  for (let i = 0; i < uv.count; i += 1) {
    uv.setXY(i, positions.getX(i) / width + .5, positions.getY(i) / height + .5);
  }
  return geometry;
}

const caseModels = {
  widgetgame: [makeGameProp, 1.13],
  loadnote: [makeDumbbellProp, 1.31],
  studyseed: [makeBooksProp, 1.09],
  yolkaboo: [makeYolkabooProp, 1.36],
};

function companion(island, m, texture, booth) {
  const { side, room } = booth;
  const pos = side * 3.345;
  panel(island, m.shade, pos, .469, .039, 1.23, 1.27).rotation.x = -Math.PI / 2;
  if (room.id === "leafia") {
    const leaves = unlit(texture("leafia-pedestal-plant.webp"),
      { alphaTest: .48, color: "#ffeacc", side: THREE.DoubleSide });
    panel(island, leaves, pos, 1.163, .217, 1.03, 1.41).rotation.y = .25;
    return;
  }
  const model = caseModels[room.id];
  if (!model) return;
  const [create, scale] = model;
  const stand = new THREE.Group();
  stand.position.set(pos, .435, .049);
  stand.rotation.y = -side * .19;
  island.add(stand);
  box(stand, m.wood, 0, .215, 0, .81, .43, .621);
  walnut(stand, m, 0, .215, .313, .804, .421);
  for (const y of [.05, .425]) box(stand, m.gilt, 0, y, 0, .852, .024, .657);
  box(stand, m.marble, 0, .467, 0, .845, .063, .652);
  panel(stand, m.shade, 0, .5, 0, .87, .61).rotation.x = -Math.PI / 2;
  const object = create(texture);
  object.position.y = .501;
  object.scale.setScalar(scale);
  stand.add(object);
}

function vitrine(island, m, center, top, width) {
  // Leave the ends glazed, so that the phone comes into view as you
  // approach from either side aisle and the prints stay visible.
  for (const sign of [-1, 1]) {
    const edge = center + sign * width / 2;
    panel(island, m.glass, edge, 1.769, -.388, 2.615, 2.669).rotation.y = sign * Math.PI / 2;
    for (const z of [-1.708, .927]) {
      box(island, m.dark, edge, 1.77, z, .052, 2.737, .052);
      box(island, m.gilt, edge, 1.77, z+.028, .036, 2.733, .01);
    }
    for (const [y, h] of [[.224,.39],[3.233,.235]]) {
      walnut(island, m, center + sign*.65, y, .95, 1.27, h);
      walnut(island, m, edge+sign*.034, y, -.39, 2.62, h).rotation.y = sign * Math.PI / 2;
    }
  }
  for (const [y,h] of [[.215,.43], [3.243,.276]]) {
    box(island, m.wood, center, y, -.39, 2.63, h, 2.67);
    for (const edge of [y-h/2,y+h/2]) {
      box(island,m.wood,center,edge,-.39,2.665,.068,2.701);
      box(island,m.gilt,center,edge+.025,-.39,2.68,.013,2.73);
    }
  }
  for (const i of [-1,0,1]) {
    const lamp = center + .869*i;
    mesh(island, new THREE.CylinderGeometry(.122,.158,.094,18), m.gilt, lamp, top-.062, .56);
    mesh(island, new THREE.CylinderGeometry(.132,.11,.016,18), m.light, lamp, top-.112, .56);
    panel(island, m.halo, lamp, top-.143, .732, 1.17, .94);
  }
  panel(island, m.glass, center, 1.77, .927, width, 2.66);
}

function cabinet(island, m, texture, booth, scenery) {
  const { side, room } = booth;
  const preview = Boolean(room.previewStatus);
  const center = side * 2.53;
  const width = 2.58;
  const top = 3.107;
  const backdropZ = -1.716 - (room.id === "loadnote" ? booth.layout.cabinetZ : 0);
  panel(island, scenery, center, 1.785, backdropZ, width, 2.77, [.035,.16,.356,.516]);
  if (room.id === "yolkaboo" || room.id === "loadnote") {
    // Open podiums for the racing cart and the barbell rack.
    const finish = room.id === "yolkaboo" ? "#68291c" : "#224436";
    const lacquer = new THREE.MeshPhongMaterial({ color: finish, shininess: 35 });
    for (const [y,h,material] of [[.047,.093,m.wood],[.26,.34,lacquer],[.092,.034,m.gilt],[.424,.023,m.gilt]]) {
      const base = mesh(island,new THREE.CylinderGeometry(1.3,1.32,h,48),material,center,y,.014);
      base.scale.z = .707;
    }
    box(island,m.wood,center,.203,-.866,2.53,.405,1.687);
  } else {
    vitrine(island, m, center, top, width);
  }
  companion(island, m, texture, booth);
  const wall = new THREE.Group();
  wall.position.z = -.28;
  island.add(wall);
  const x = center - side*.216;
  for (const [y,r,h,mat] of [[.473,.763,.073,m.wood],[.649,.752,.334,m.marble],
    [.812,.738,.027,m.gilt],[.841,.675,.029,m.wood],[.892,.683,.084,m.gilt],
    [.942,.689,.018,m.gold]]) {
    mesh(wall, new THREE.CylinderGeometry(r, r+.005, h, 50), mat, x, y, .558).scale.z = .668;
  }
  // A soft contact shadow makes the handset sit firmly on the plinth.
  panel(wall, m.shade, x, .954, .579, 1.316, .583).rotation.x = -Math.PI / 2;
  const shell = new THREE.ExtrudeGeometry(roundShape(.932, 1.991, .136),
    { depth: .1, bevelSize: .025, bevelThickness: .02, bevelSegments: 4 });
  const y = 1.977;
  mesh(wall, shell, m.gold, x, y, .54);
  mesh(wall, new THREE.ShapeGeometry(roundShape(.942, 2, .14)), m.dark, x, y, .665);
  const display = createPhoneDisplay(room, texture(room.entranceIcon),
    preview ? null : texture(room.displayBackground ?? room.slug + "-display-background.webp"), m.displayWidth / 512);
  const phone = mesh(wall, screenGeometry(.883, 1.918), unlit(display.texture), x, y, .67);
  mesh(wall, new THREE.ShapeGeometry(roundShape(.26, .068, .034)), m.dark, x, 2.83, .672);
  for (const h of [2.538,2.388,2.149]) {
    box(wall,m.gold,x-.498,h,.59,.023,h === 2.538 ? .072 : .142,.038);
  }
  box(wall,m.gold,x+.498,2.283,.59,.023,.206,.038);
  box(wall, m.wood, x, .646, 1.006, 1.058, .232, .126);
  const tag = panel(wall, inscription(room.name), x, .648, 1.072, 1.04, .213);
  if (!preview) phone.userData.target = tag.userData.target = appOverview(room);
  return display;
}

function framedPrint(wall, m, texture, room, frame, x, width) {
  const h = width / .46;
  const y = 1.697;
  const target = { room, ...frame };
  panel(wall, m.shade, x + .034, y - .11, .063, width*1.61, h*1.38);
  box(wall, m.dark, x, y - .026, .108, width + .09, h + .09, .085);
  box(wall, m.gilt, x, y, .157, width + .088, h + .088, .068);
  box(wall, m.dark, x, y, .192, width + .04, h + .04, .013);
  box(wall, m.gold, x, y, .20, width + .024, h + .024, .014);
  // Separate convex mouldings put fine specular lines on both sides of
  // the rebate. Only the paper itself is emissive, with darkened edges
  // behind the lip and a subdued reflection at oblique viewing angles.
  for (const side of [-1,1]) {
    mesh(wall,new THREE.CylinderGeometry(.011,.011,h+.076,8),m.gilt,
      x+side*(width/2+.032),y,.193);
    mesh(wall,new THREE.CylinderGeometry(.011,.011,width+.078,8),m.gilt,
      x,y+side*(h/2+.032),.193).rotation.z = Math.PI/2;
  }
  const paper = unlit(texture(frame.image, m.displayWidth));
  paper.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace("#include <map_fragment>", `
      #include <map_fragment>
      vec2 inside = min(vMapUv,1.-vMapUv)*vec2(1.,2.174);
      float bevel = smoothstep(.0,.034,min(inside.x,inside.y));
      float wash = .81+.14*vMapUv.y;
      diffuseColor.rgb *= (.72+.28*bevel)*wash*vec3(1.,.974,.942);
    `);
  };
  const print = panel(wall, paper, x, y, .209, width, h);
  panel(wall,m.glass,x,y,.213,width,h);
  const tagY = y - h / 2 - .181;
  box(wall, m.dark, x, tagY, .12, width + .099, .179, .071);
  const tag = panel(wall, inscription(frame.title), x, tagY, .157, width + .09, .168);
  for (const side of [-1,1]) {
    mesh(wall,new THREE.SphereGeometry(.009,8,5),m.gold,x+side*(width/2+.014),tagY,.158);
  }
  tag.userData.target = print.userData.target = target;
  const lamp = y + h / 2 + .285;
  box(wall, m.gold, x, lamp + .041, .24, .045, .045, .36);
  mesh(wall, new THREE.CylinderGeometry(.046, .046, .468, 14), m.gilt, x, lamp + .032, .42).rotation.z = Math.PI/2;
  box(wall, m.light, x, lamp - .013, .415, .42, .018, .086);
  panel(wall, m.halo, x, lamp - .036, .464, .99, .57);
}

function displayWall(island, m, booth, scenery, texture, shelf, frames) {
  const { room } = booth;
  const rack = new THREE.Group();
  rack.position.set(shelf.x, 0, shelf.z);
  rack.rotation.y = -shelf.turn;
  island.add(rack);
  const { width } = shelf;
  const log = room.id === "loadnote";
  const race = room.id === "yolkaboo";
  const spacing = (width - .072) / frames.length;
  if (!log) {
    box(rack, m.wood, 0, 1.57, .019, width, 3.14, .046);
    for (const [y,h,d,mat] of [[.048,.096,.18,m.wood],[.103,.012,.189,m.gilt],
      [.37,.056,.126,m.wood],[.401,.014,.14,m.gilt],[3.033,.045,.131,m.gilt],
      [3.101,.103,.136,m.wood],[3.16,.023,.144,m.gilt]]) {
      box(rack, mat, 0,y,d/2,width+.053,h,d);
    }
    for (const sign of [-1,1]) {
      box(rack,m.gilt,sign*(width/2-.022),1.715,.076,.027,2.663,.031);
    }
  }
  frames.forEach((frame,index) => {
    const x = spacing * (index + .5 - frames.length/2);
    if (!log) {
      panel(rack,scenery,x,1.75,.055,spacing+.002,2.74,[.653,.354,.094,.402]);
      if (!race) walnut(rack,m,x,.219,.106,spacing-.014,.303);
    }
    framedPrint(rack,m,texture,room,frame,x,Math.min(.814,spacing-.161));
  });
}

export function createExhibit(island, m, texture, booth) {
  const { room, layout, side } = booth;
  const scenery = unlit(texture(room.hall));
  pavilion(island, m, booth, texture, scenery);
  const { shelves, cabinetZ } = layout;
  if (room.frames.length) {
    const split = Math.floor(room.frames.length / shelves.length);
    shelves.forEach((shelf,i) => displayWall(island,m,booth,scenery,texture,shelf,
      room.frames.slice(i*split, i === shelves.length-1 ? undefined : (i+1)*split)));
  }
  const stand = new THREE.Group();
  stand.position.set(layout.cabinet.x - side*2.53, 0, cabinetZ);
  island.add(stand);
  return cabinet(stand,m,texture,booth,scenery);
}
