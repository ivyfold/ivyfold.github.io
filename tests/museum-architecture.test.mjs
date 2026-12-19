import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";
import { batchArchitecture, materials } from "../app/museum/architecture.js";
import { createFloorPlan, wallAhead } from "../app/museum/gallery-path.js";
import { buildHall } from "../app/museum/hall.js";
import { winterGarden } from "../app/museum/winterGarden.js";

function withGeometry(build) {
  // Skip bitmap painting only. Keep real geometry, transforms and picking.
  const saved = globalThis.document;
  const texture = () => new THREE.Texture();
  try {
    globalThis.document = { createElement: () => ({ getContext: () => null }) };
    return build(materials(texture),texture);
  } finally {
    if (saved === undefined) delete globalThis.document;
    else globalThis.document = saved;
  }
}

function hall() {
  const rooms = ["leafia", "widgetgame", "loadnote", "studyseed", "yolkaboo"];
  const plan = createFloorPlan(rooms.map(id => ({ id, slug: id })));
  const surfaces = new THREE.Group();
  const scene = new THREE.Scene();
  scene.add(surfaces);
  const { walls } = withGeometry((m, texture) =>
    buildHall(scene, surfaces, plan, m, texture, { home: "Entrance" }, false));
  scene.updateMatrixWorld(true);
  return { plan, walls, surfaces };
}

test("side cases clear the entrance and garden notices when turning away", () => {
  const plan = createFloorPlan(Array.from({length:5},(_,i) => ({slug:String(i)})));
  for (const end of plan.bays.slice(-2)) {
    const eye = { x:4.82, z:end.z - 4.7*end.nz };
    const yaw = Math.atan2(-eye.x,eye.z-end.z);
    assert.equal(wallAhead(plan, { ...eye, yaw }), end);
    const towardCase = Math.atan2(3.1,eye.z-end.z);
    assert.equal(wallAhead(plan, { ...eye, yaw:towardCase }), null);
  }
});

test("the trees and sky stay below the balcony without blocking the window", () => {
  const garden = new THREE.Group();
  withGeometry((m, texture) => winterGarden(garden, { ...m, ashlar: m.marble }, texture));
  const bounds = new THREE.Box3().setFromObject(garden, true);
  assert.ok(bounds.max.y < 3.96);
  assert.ok(bounds.max.z < 1.14);
  const view = firstSolid(garden, new THREE.Vector3(.46,1.58,2), new THREE.Vector3(0,0,-1));
  assert.ok(view && view.distance > 3);
});

function firstSolid(surfaces, origin, direction) {
  const solids = [];
  surfaces.traverse(part => {
    if (part.isMesh && !part.material.transparent) solids.push(part);
  });
  return new THREE.Raycaster(origin, direction).intersectObjects(solids, false)[0];
}

test("the five-app hall has 24 distinct three-dimensional specimens behind the arches", () => {
  const { plan, walls, surfaces } = hall();
  const names = [];
  for (const [i, bay] of plan.walls.entries()) {
    if (!bay.id.startsWith("arcade-")) continue;
    walls[i].traverse(part => {
      if (!part.isGroup || !part.name) return;
      const size = new THREE.Box3().setFromObject(part).getSize(new THREE.Vector3());
      assert.ok(Math.min(size.x, size.y, size.z) > .1, part.name);
      names.push(part.name);
    });
    // Looking straight into the centre case must reveal a recessed object
    // or its backing, never a solid wall across the opening or an empty void.
    const outward = new THREE.Vector3(bay.nx, 0, bay.nz);
    const eye = new THREE.Vector3(bay.x, 1.58, bay.z).addScaledVector(outward, -2);
    const hit = firstSolid(surfaces, eye, outward);
    assert.ok(hit && hit.distance > 2 && hit.distance < 4, bay.id);
  }
  assert.equal(names.length, 24);
  assert.equal(new Set(names).size, 24);
});

test("batching preserves the entrance pick surface and repeated architectural details", () => {
  const { plan, surfaces } = hall();
  const eye = new THREE.Vector3(.03, 1.58, plan.startZ);
  const entrance = () => firstSolid(surfaces, eye, new THREE.Vector3(0, 0, 1));
  const before = entrance();
  assert.ok(before?.object.userData.target?.entrance);

  batchArchitecture(surfaces);
  surfaces.updateMatrixWorld(true);
  const after = entrance();
  assert.ok(after?.object.userData.target?.entrance);
  assert.ok(Math.abs(after.distance - before.distance) < .0001);
  let repeated = 0;
  surfaces.traverse(part => {
    if (!part.isMesh) return;
    assert.ok(part.geometry.attributes.position.array.every(Number.isFinite));
    if (!part.isInstancedMesh) return;
    const matrix = new THREE.Matrix4();
    const placements = new Set();
    for (let i = 0; i < part.count; i++) {
      part.getMatrixAt(i, matrix);
      assert.ok(matrix.elements.every(Number.isFinite));
      placements.add(matrix.elements.join(","));
    }
    assert.equal(placements.size, part.count);
    if (part.count > 1) repeated++;
  });
  assert.ok(repeated > 0);
});
