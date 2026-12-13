import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

function box(group, dimensions, radius, material, x, y, z) {
  const geometry = new RoundedBoxGeometry(...dimensions, 2, radius);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  group.add(mesh);
  return mesh;
}

function crossControl() {
  const arm = .021;
  const end = .058;
  const points = [[-arm, end], [arm, end], [arm, arm], [end, arm], [end, -arm], [arm, -arm],
    [arm, -end], [-arm, -end], [-arm, -arm], [-end, -arm], [-end, arm], [-arm, arm]];
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.ExtrudeGeometry(shape, {
    depth: .012, bevelEnabled: true, bevelSize: .004, bevelThickness: .004, bevelSegments: 2,
  });
}

export function makeGameProp(texture, materials = {}) {
  const exhibit = new THREE.Group();
  exhibit.name = "Handheld console on a walnut cradle";
  const walnut = texture("prop-console-walnut.webp") ?? materials.wood;
  const wood = new THREE.MeshStandardMaterial({
    color: "#f2dfc9", map: walnut, bumpMap: walnut, bumpScale: .004, roughness: .65,
  });
  box(exhibit, [.70, .042, .30], .012, wood, 0, .021, 0);
  for (const side of [-1, 1]) {
    box(exhibit, [.082, .127, .128], .012, wood, side * .235, .087, -.072).rotation.x = -.17;
    box(exhibit, [.076, .060, .071], .012, wood, side * .235, .061, .087).rotation.x = -.11;
  }

  const handheld = new THREE.Group();
  handheld.position.set(0, .231, .019);
  handheld.rotation.x = -.137;
  exhibit.add(handheld);
  const grain = texture("prop-console-grain.webp");
  const housing = new THREE.MeshStandardMaterial({
    color: "#657081", map: grain, bumpMap: grain, bumpScale: .005, roughness: .66, metalness: .09,
  });
  const face = housing.clone();
  face.color.set("#8792a4");
  box(handheld, [.677, .365, .078], .039, housing, 0, 0, -.013);
  box(handheld, [.687, .376, .050], .025, face, 0, 0, .024);

  const bezel = new THREE.MeshPhysicalMaterial({ color: "#111213", roughness: .43, clearcoat: .24 });
  box(handheld, [.311, .207, .025], .012, bezel, -.005, .015, .051);
  const screenMap = texture("prop-console-screen.webp");
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(.280, .175), new THREE.MeshStandardMaterial({
    color: "#9eb0c8", map: screenMap, emissive: "#b3cfff", emissiveMap: screenMap,
    emissiveIntensity: 1.0, roughness: .35,
  }));
  screen.position.set(-.005, .015, .064);
  handheld.add(screen);

  const rubber = new THREE.MeshStandardMaterial({ color: "#28292c", roughness: .71 });
  const directionPad = new THREE.Mesh(crossControl(), rubber);
  directionPad.position.set(-.231, -.003, .049);
  handheld.add(directionPad);
  const buttons = new THREE.CylinderGeometry(.0275, .030, .018, 16);
  const brass = new THREE.MeshStandardMaterial({ color: "#ac8046", roughness: .34, metalness: .43 });
  for (const [x, y] of [[.213, -.013], [.277, .002]]) {
    const button = new THREE.Mesh(buttons, brass);
    button.rotation.x = Math.PI / 2;
    button.position.set(x, y, .054);
    handheld.add(button);
  }
  return exhibit;
}

const bookSizes = [
  { width: .716, height: .150, depth: .401, x: -.004, z: 0, turn: .031, cover: "leather" },
  { width: .667, height: .139, depth: .374, x: .012, z: -.009, turn: -.058, cover: "olive" },
  { width: .616, height: .131, depth: .350, x: -.013, z: .003, turn: .071, cover: "linen" },
];

export function makeBooksProp(texture) {
  const exhibit = new THREE.Group();
  exhibit.name = "Three clothbound and leather books";
  const paper = texture("prop-books-paper.webp");
  const edges = new THREE.MeshStandardMaterial({
    color: "#faebd5", map: paper, bumpMap: paper, bumpScale: .002, roughness: .94,
  });
  let elevation = 0;
  for (const { width, height, depth, x, z, turn, cover } of bookSizes) {
    const book = new THREE.Group();
    book.position.set(x, elevation, z);
    book.rotation.y = turn;
    exhibit.add(book);

    const board = .014;
    const grain = texture(`prop-books-${cover}.webp`);
    const binding = new THREE.MeshStandardMaterial({
      map: grain, bumpMap: grain, bumpScale: .004, roughness: cover === "leather" ? .72 : .88,
    });
    box(book, [width - .022, height - 2 * board, depth - .018], .006, edges, 0, height / 2, -.004);
    const base = box(book, [width, board, depth], .005, binding, 0, board / 2, 0);
    const top = base.clone();
    top.position.y = height - board / 2;
    book.add(top);
    box(book, [width - .009, height, .037], .016, binding, 0, height / 2, depth / 2 - .011);
    elevation += height;
  }
  return exhibit;
}

export function makeDumbbellProp(texture) {
  const exhibit = new THREE.Group();
  exhibit.name = "Hex dumbbell";
  const grain = texture("prop-console-grain.webp");
  const rubber = new THREE.MeshStandardMaterial({
    color: "#333832", roughness: .84, bumpMap: grain, bumpScale: .002,
  });
  const steel = new THREE.MeshStandardMaterial({
    color: "#aaa9a2", metalness: .85, roughness: .37, bumpMap: grain, bumpScale: .004,
  });
  const weights = new THREE.CylinderGeometry(.143, .143, .13, 6);
  for (const x of [-.235, .235]) {
    const weight = new THREE.Mesh(weights, rubber);
    weight.rotation.z = Math.PI / 2;
    weight.position.set(x, .125, 0);
    exhibit.add(weight);
  }
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, .43, 24), steel);
  handle.rotation.z = Math.PI / 2;
  handle.position.y = .125;
  exhibit.add(handle);
  return exhibit;
}

export function makeYolkabooProp() {
  const exhibit = new THREE.Group();
  exhibit.name = "Yolkaboo egg-delivery cart";
  const enamel = new THREE.MeshPhysicalMaterial({
    color: "#70bce5", roughness: .42, metalness: .12, clearcoat: .32,
  });
  const trim = new THREE.MeshStandardMaterial({ color: "#2e5b7b", roughness: .57, metalness: .15 });
  const cushion = new THREE.MeshStandardMaterial({ color: "#d8bf9a", roughness: .89 });
  const rubber = new THREE.MeshStandardMaterial({ color: "#39373a", roughness: .86 });
  const gold = new THREE.MeshStandardMaterial({ color: "#edaf42", roughness: .47, metalness: .29 });

  box(exhibit, [.532, .044, .228], .017, trim, 0, .092, 0);
  box(exhibit, [.554, .096, .245], .021, enamel, -.014, .142, 0);
  box(exhibit, [.464, .034, .223], .014, cushion, -.035, .186, 0);
  box(exhibit, [.117, .045, .252], .014, trim, .232, .153, 0);

  const tireGeometry = new THREE.CylinderGeometry(.077, .077, .036, 24);
  const hubGeometry = new THREE.CylinderGeometry(.043, .043, .010, 20);
  const boltGeometry = new THREE.CylinderGeometry(.013, .013, .013, 12);
  for (const x of [-.211, .203]) {
    for (const side of [-1, 1]) {
      for (const [geometry, material, distance] of [
        [tireGeometry, rubber, .137], [hubGeometry, gold, .158], [boltGeometry, trim, .166],
      ]) {
        const wheel = new THREE.Mesh(geometry, material);
        wheel.rotation.x = Math.PI / 2;
        wheel.position.set(x, .077, side * distance);
        exhibit.add(wheel);
      }
    }
  }

  const lamp = new THREE.Mesh(boltGeometry, gold);
  lamp.rotation.z = Math.PI / 2;
  lamp.position.set(.293, .155, 0);
  exhibit.add(lamp);

  const eggCenter = new THREE.Vector3(-.043, .327, 0);
  const eggRadius = new THREE.Vector3(.106, .141, .097);
  const ceramic = new THREE.MeshPhysicalMaterial({
    color: "#f6e7ca", roughness: .35, clearcoat: .34, clearcoatRoughness: .44,
  });
  const eggGeometry = new THREE.SphereGeometry(1, 28, 20);
  const vertices = eggGeometry.attributes.position;
  for (let index = 0; index < vertices.count; index++) {
    const y = vertices.getY(index);
    const taper = 1 - .2 * y;
    vertices.setXYZ(index, vertices.getX(index) * eggRadius.x * taper,
      y * eggRadius.y, vertices.getZ(index) * eggRadius.z * taper);
  }
  eggGeometry.computeVertexNormals();
  const egg = new THREE.Mesh(eggGeometry, ceramic);
  egg.position.copy(eggCenter);
  exhibit.add(egg);

  const blue = new THREE.MeshStandardMaterial({ color: "#438cbd", roughness: .65 });
  const cocoa = new THREE.MeshStandardMaterial({ color: "#43312d", roughness: .62 });
  const peach = new THREE.MeshStandardMaterial({ color: "#d89b6a", roughness: .64 });
  const markGeometry = new THREE.SphereGeometry(1, 14, 8);
  const front = new THREE.Vector3(0, 0, 1);
  for (const [x, y, width, height, material] of [
    [-.46, .62, .020, .013, blue], [.46, -.47, .020, .017, blue],
    [-.53, -.38, .016, .019, blue], [.68, .44, .013, .020, blue],
    [-.175, .19, .009, .014, cocoa], [.177, .19, .009, .014, cocoa],
    [-.31, .01, .010, .006, peach], [.31, .01, .010, .006, peach],
    [.008, -.052, .011, .005, cocoa],
  ]) {
    const z = Math.sqrt(1 - x * x - y * y);
    const taper = 1 - .2 * y;
    const normal = new THREE.Vector3(x / eggRadius.x, y / eggRadius.y, z / eggRadius.z).normalize();
    const mark = new THREE.Mesh(markGeometry, material);
    mark.position.copy(eggCenter).add(new THREE.Vector3(
      x * eggRadius.x * taper, y * eggRadius.y, z * eggRadius.z * taper,
    ));
    mark.position.addScaledVector(normal, -.001);
    mark.quaternion.setFromUnitVectors(front, normal);
    mark.scale.set(width, height, .0035);
    exhibit.add(mark);
  }
  return exhibit;
}
