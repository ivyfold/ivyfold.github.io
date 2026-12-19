import * as THREE from "three";
import { BAY_WIDTH } from "./gallery-path.js";
import { box, mesh, panel, unlit, walnut } from "./architecture.js";

const SPAN = BAY_WIDTH / 3;
const SPRING = 6.4;
const OPENING = 1.41;
const DEPTH = 3.15;
const cache = new WeakMap();

function moulding(profile, segments = 20) {
  const points = profile.map(([r, z]) => new THREE.Vector2(r, z));
  return new THREE.LatheGeometry(points, segments, Math.PI / 2, Math.PI).rotateX(Math.PI / 2);
}

// Repeat each casting across the rotunda. The material set belongs to one
// scene, so a fresh gallery never inherits another renderer's resources.
function castings(m) {
  if (cache.has(m)) return cache.get(m);
  const shape = new THREE.Shape();
  shape.moveTo(-BAY_WIDTH / 2, 8.52);
  shape.lineTo(-BAY_WIDTH / 2, SPRING);
  for (const centre of [-SPAN, 0, SPAN]) {
    shape.lineTo(centre - OPENING, SPRING);
    shape.absarc(centre, SPRING, OPENING, Math.PI, 0, true);
  }
  shape.lineTo(BAY_WIDTH / 2, SPRING);
  shape.lineTo(BAY_WIDTH / 2, 8.52);
  shape.closePath();
  const arch = new THREE.ExtrudeGeometry(shape, { depth: .69, bevelEnabled: false, curveSegments: 10 });
  const orders = moulding([
    [1.793,.058], [1.746,.178], [1.694,.177], [1.662,.107],
    [1.482,.107], [1.434,.225], [1.356,.188], [1.36,-.56],
  ]);
  // Taper the jambs of the individual voussoirs towards the intrados.
  const stone = new THREE.BoxGeometry(1, .194, .106);
  const pos = stone.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    pos.setX(i, pos.getX(i) * (2 * (1.571 + pos.getY(i)) * Math.tan(Math.PI / 30) - .019));
  }
  stone.computeVertexNormals();
  const parts = {
    arch, orders, stone,
    lattice: new THREE.TorusGeometry(.201, .018, 4, 8),
    pane: unlit(null, { vertexColors: true }),
    fan: moulding([[1.02,0],[.98,.082],[.907,.083],[.883,-.07]], 14),
    stalk: new THREE.CylinderGeometry(.181, .219, 1.806, 10),
    socket: new THREE.CylinderGeometry(.142, .064, .132, 10),
    shade: new THREE.LatheGeometry([[.024,.018],[.282,0],[.272,.047],[.121,.132],[.079,.223]]
      .map(([r,y]) => new THREE.Vector2(r,y)), 12),
    medallion: new THREE.TorusGeometry(.221, .042, 5, 14),
    globe: new THREE.SphereGeometry(.135, 10, 6),
  };
  cache.set(m, parts);
  return parts;
}

function archway(group, m, cast, x) {
  mesh(group, cast.orders, m.ashlar, x, SPRING, 0);
  for (let i = -7; i <= 7; i++) {
    const a = i * Math.PI / 15;
    const block = mesh(group, cast.stone, m.ashlar,
      x + 1.571 * Math.sin(a), SPRING + 1.571 * Math.cos(a), i ? .119 : .223);
    block.rotation.z = -a;
    if (!i) block.scale.set(1, 2.35, 1.88);
  }
  mesh(group, new THREE.TorusGeometry(1.429, .021, 4, 20, Math.PI),
    m.gilt, x, SPRING, .225);
}

// The ironwork stands clear of the column bases and returns into the
// pilasters on each side. The open rings silhouette against the windows.
function balustrade(group, m, cast, x) {
  for (const y of [4.27, 4.886, 4.992]) box(group, m.iron, x, y, .526, 3.16, .043, .074);
  mesh(group, new THREE.CylinderGeometry(.037, .037, 3.18, 8),
    m.gilt, x, 5.024, .526).rotation.z = Math.PI / 2;
  for (let i = -3; i <= 3; i++) {
    const u = x + i * .514;
    box(group, m.iron, u, 4.61, .526, .04, .77, .055);
    if (i === 3) break;
    const ring = mesh(group, cast.lattice, m.iron, u + .257, 4.58, .526);
    ring.scale.set(1.15, 1.38, 1);
    box(group, m.gilt, u + .257, 4.94, .526, .076, .076, .048).rotation.z = Math.PI / 4;
  }
}

function pier(group, m, cast, x) {
  box(group, m.ashlar, x, 5.269, -.285, .774, 2.262, .655);
  for (const sign of [-1, 1]) {
    mesh(group, cast.stalk, m.ashlar, x + sign * .261, 5.285, .125);
  }
  for (const [y, width, height, depth, finish] of [
    [4.35, 1.02, .405, .561, m.ashlar], [4.58, 1.05, .052, .565, m.gilt],
    [6.165, .95, .084, .404, m.gilt], [6.26, 1, .14, .435, m.ashlar],
    [6.378, 1.194, .11, .492, m.ashlar],
  ]) box(group, finish, x, y, (depth - .63) / 2, width, height, depth + .63);

  // Carved bosses in the two spandrels between the arches.
  mesh(group, cast.medallion, m.ashlar, x, 7.708, .113);
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3;
    const petal = mesh(group, new THREE.OctahedronGeometry(.124), m.ashlar,
      x + .087 * Math.sin(a), 7.708 + .087 * Math.cos(a), .12);
    petal.scale.set(.55, 1, .71);
    petal.rotation.z = -a;
  }
  mesh(group, new THREE.IcosahedronGeometry(.071), m.gilt, x, 7.708, .191);

  // Opal wall lights and flared bronze cups, with a warm spill on the stone.
  box(group, m.iron, x, 5.51, .362, .089, .086, .682);
  box(group, m.gilt, x, 5.594, .683, .082, .2, .082);
  mesh(group, cast.socket, m.gilt, x, 5.695, .683);
  mesh(group, cast.globe, m.light, x, 5.84, .683).scale.y = 1.22;
  panel(group, m.halo, x, 5.84, .417, 2.8, 2.8);
  panel(group, m.halo, x, 5.84, .85, 1.39, 1.39);
}

// Leaded glass is much dimmer than the skylight. The two-tone panes sit
// behind projecting mullions and fan ribs, over three metres behind the rail.
function fanlight(group, m, cast, x, azimuth) {
  const glazing = new THREE.Shape();
  glazing.moveTo(-.918, -1.72);
  glazing.lineTo(.918, -1.72);
  glazing.absarc(0, 0, .918, 0, Math.PI, false);
  glazing.closePath();
  const window = new THREE.ShapeGeometry(glazing, 8);
  const pos = window.attributes.position;
  const color = new THREE.BufferAttribute(new Float32Array(pos.count * 3), 3);
  const sun = .5 + .5 * Math.cos(azimuth - .89);
  const glass = new THREE.Color("#83a1b3").lerp(new THREE.Color("#ffe4b1"), sun);
  for (let i = 0; i < pos.count; i++) {
    const q = .51 + .24 * pos.getY(i);
    color.setXYZ(i, glass.r * q, glass.g * q, glass.b * q);
  }
  window.setAttribute("color", color);
  mesh(group, window, cast.pane, x, 6.44, -3.075);
  mesh(group, cast.fan, m.wood, x, 6.44, -2.989);
  for (let i = -3; i <= 3; i++) {
    box(group, m.iron, x + i * .301, 5.553, -3, Math.abs(i) === 3 ? .164 : .044, 1.79, .12);
    const a = i * Math.PI / 8;
    box(group, m.iron, x + Math.sin(a) * .46, 6.44 + Math.cos(a) * .46,
      -3, .037, .931, .07).rotation.z = -a;
  }
  for (const y of [4.71, 5.31, 5.91, 6.44]) box(group, m.iron, x, y, -2.984, 1.92, .061, .116);
  box(group, m.wood, x, 4.67, -2.951, 2.21, .092, .376);
}

// Pendants hang clear of the shelves, so they move against the spines
// in the visitor's sightline when crossing a bay.
function pendant(group, m, cast, x) {
  box(group, m.iron, x, 7.543, -1.606, .029, 1.697, .029);
  mesh(group, cast.shade, m.gilt, x, 6.551, -1.606);
  mesh(group, cast.globe, m.light, x, 6.523, -1.606).scale.set(1.33, 1, 1.33);
  panel(group, m.halo, x, 6.518, -1.364, 1.947, 1.947);
}

// Recessed mahogany stacks alternate with windows along the upper walk.
function stacks(group, m, x, offset) {
  box(group, m.dark, x, 5.72, -2.947, 2.49, 2.926, .31);
  for (const side of [-1, 1]) box(group, m.wood, x + side * 1.212, 5.714, -2.72, .129, 2.95, .54);
  for (let shelf = 0; shelf <= 3; shelf++) {
    const y = 5.31 + shelf * .581;
    box(group, m.wood, x, y, -2.742, 2.43, .056, .593);
    box(group, m.gilt, x, y, -2.442, 2.427, .014, .011);
    if (shelf === 3) break;
    for (let j = -4; j <= 4; j++) {
      const n = offset + j + 4 + shelf;
      const h = .409 + .092 * Math.sin(n * 3.75);
      const leather = [m.wood, m.iron, m.dark, m.wood, m.gold][n % 5];
      box(group, leather, x + j * .249, y + .028 + h / 2, -2.657, .232, h, .352);
    }
  }
  box(group, m.wood, x, 7.163, -2.708, 2.761, .181, .715);
  box(group, m.gilt, x, 7.251, -2.698, 2.82, .032, .784);
  box(group, m.iron, x, 7.056, -2.337, .787, .051, .101);
  box(group, m.light, x, 7.024, -2.34, .622, .018, .037);
  panel(group, m.halo, x, 6.924, -2.289, 1.98, 1.835);
}

export function upperArcade(wall, m, bay, sector) {
  const cast = castings(m);
  const group = new THREE.Group();
  wall.add(group);
  // The backs of adjoining bays flare out from the inner polygon.
  const width = BAY_WIDTH + 2 * DEPTH * Math.tan(sector / 2);
  box(group, m.dark, 0, 6.33, -DEPTH - .042, width + .06, 4.48, .17);
  box(group, m.dark, 0, 8.421, -1.73, width, .163, 3.06);
  box(group, m.wood, 0, 4.063, -1.789, width, .196, 2.767);
  for (const [y, depth, h, mat] of [
    [3.75, .51, .13, m.wood], [3.82, .52, .034, m.gilt],
    [3.96, .46, .26, m.wood], [4.09, .56, .046, m.gilt], [4.16, .603, .104, m.ashlar],
    [8.29, .33, .143, m.ashlar], [8.379, .424, .053, m.gilt], [8.487, .58, .173, m.iron],
  ]) box(group, mat, 0, y, (depth - .8) / 2, BAY_WIDTH, h, depth + .8);
  for (let i = -3; i <= 3; ++i) {
    walnut(group, m, i * BAY_WIDTH / 7, 3.96, .464, BAY_WIDTH/7-.015, .21);
  }
  mesh(group, cast.arch, m.ashlar, 0, 0, -.61);
  for (const sign of [-1, 1]) {
    pier(group, m, cast, sign * SPAN / 2);
    box(group, m.ashlar, sign * (BAY_WIDTH / 2 - .235), 5.264, -.318, .47, 2.274, .625);
    box(group, m.wood, sign * width / 6, 6.294, -2.859, .41, 4.16, .53);
  }
  for (let i = -1; i <= 1; ++i) {
    archway(group, m, cast, SPAN * i);
    balustrade(group, m, cast, SPAN * i);
    const x = width * i / 3;
    if ((bay.index + i) % 2) {
      fanlight(group, m, cast, x, bay.angle + sector * i / 3);
    } else {
      stacks(group, m, x, bay.index * 3 + i + 1);
      pendant(group, m, cast, i * (SPAN + width / 3) / 2);
    }
  }
}
