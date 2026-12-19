import assert from "node:assert/strict";
import test from "node:test";
import { PerspectiveCamera, Vector3 } from "three";
import { arrival, boothPoint, createFloorPlan, fieldOfView, wallAhead } from "../app/museum/gallery-path.js";
import { moveVisitor, routeTo } from "../app/museum/booth-navigation.js";

const plan = createFloorPlan(["leafia", "widgetgame", "loadnote", "studyseed", "yolkaboo"]
  .map(id => ({ id, slug: id === "widgetgame" ? "widgetplay" : id })));
const start = arrival(plan, "exhibition", 1.8);
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const clearance = .28;
const tolerance = 1e-6;

// Check actual distances against the local fixtures independently of the
// routing polygons. A diagonal wing has its own angle within the booth.
function assertWalkable(point) {
  for (const { nx, nz } of plan.walls) {
    assert.ok(point.x * nx + point.z * nz <= plan.limit + tolerance, "inside outer walls");
  }
  for (const light of plan.standards) {
    assert.ok(distance(point, light) >= light.radius + clearance - tolerance, "clear of foyer lights");
  }
  for (const booth of plan.booths) {
    const x = (point.x - booth.x) * -booth.nz + (point.z - booth.z) * booth.nx;
    const z = (point.x - booth.x) * -booth.nx + (point.z - booth.z) * -booth.nz;
    for (const block of booth.layout.blocks) {
      const dx = x - block.x, dz = z - block.z;
      const c = Math.cos(block.turn), s = Math.sin(block.turn);
      const u = Math.abs(dx * c + dz * s) - block.width / 2;
      const v = Math.abs(dz * c - dx * s) - block.depth / 2;
      assert.ok(Math.max(u, v) >= clearance - tolerance,
        booth.id + " fixture at " + block.x + ", " + block.z);
    }
    for (const post of booth.layout.posts) {
      assert.ok(Math.hypot(x - post.x, z - post.z) >= post.radius + clearance - tolerance,
        booth.id + " post");
    }
  }
}

function checkPath(from, to) {
  assertWalkable(from);
  const path = routeTo(plan, from, to);
  assert.ok(path.length > 0);
  for (const point of path) {
    const steps = Math.ceil(distance(point, from) * 20);
    for (let i = 1; i <= steps; i++) {
      assertWalkable({
        x: from.x + (point.x - from.x) * i / steps,
        z: from.z + (point.z - from.z) * i / steps,
      });
    }
    from = point;
  }
  return path;
}

test("portrait and desktop arrivals face the intended exhibit from a safe spot", () => {
  for (const aspect of [390 / 844, .83, .84, 1, 16 / 9, 2.3]) {
    const entry = arrival(plan, "exhibition", aspect);
    assertWalkable(entry);
    assert.equal(wallAhead(plan, entry), null);
    for (const bay of plan.bays.filter(b => b.id !== "entrance")) {
      const pose = arrival(plan, bay.id, aspect);
      assertWalkable(pose);
      assert.equal(wallAhead(plan, pose), bay, bay.id + " at aspect " + aspect);
    }
  }
});

test("tap routes enter each booth, go behind it and return to the aisle", () => {
  // In front of the prints, the writing desk, or the right wing of the track.
  const viewingX = { leafia: 1.2, widgetgame: -1.2, loadnote: 1.2, studyseed: -1.2, yolkaboo: 2.1 };
  for (const booth of plan.booths) {
    const inside = boothPoint(booth, viewingX[booth.room.id], .5);
    const behind = boothPoint(booth, 0, -3.3);
    assert.deepEqual(checkPath(start, inside).at(-1), inside);
    const detour = checkPath(inside, behind);
    assert.ok(detour.length > 1);
    assert.deepEqual(detour.at(-1), behind);
    assert.deepEqual(checkPath(behind, start).at(-1), start);
    assert.deepEqual(routeTo(plan, inside, inside), []);
  }
});

test("clear taps go straight and both walking and tapping stop at the glass", () => {
  for (const booth of plan.booths) {
    const { x, z, depth } = booth.layout.cabinet;
    const at = offset => boothPoint(booth, x, z + depth / 2 + offset);
    const from = at(1.85);
    assert.deepEqual(checkPath(from, at(.6)), [at(.6)]);
    const tap = checkPath(from, at(.05));
    assert.equal(tap.length, 1);
    assert.ok(distance(tap[0], at(clearance)) < tolerance);
    const pose = { ...from, yaw: booth.angle };
    moveVisitor(plan, pose, 0, 9);
    assertWalkable(pose);
    assert.ok(distance(pose, at(clearance)) < tolerance);
  }
});

test("the desk and frame banks, including both angled wings, allow a side slide", () => {
  for (const booth of plan.booths) {
    const { shelves, walls, fittings } = booth.layout;
    const banks = shelves.map(shelf => walls.find(w => w.turn === shelf.turn && Math.abs(w.x - shelf.x) < w.width/2));
    if (booth.room.id === "studyseed") banks.push(fittings.find(f => f.height < 1));
    assert.ok(banks.length);
    for (const { x, z, turn, depth } of banks) {
      const c = Math.cos(turn), s = Math.sin(turn);
      const at = (u, v) => boothPoint(booth, x + u*c - v*s, z + u*s + v*c);
      const pose = { ...at(0, depth/2 + 1.4), yaw: booth.angle + turn };
      assertWalkable(pose);
      moveVisitor(plan, pose, .42, 6);
      assertWalkable(pose);
      assert.ok(distance(pose, at(.42, depth/2 + clearance)) < tolerance);
    }
  }
});

test("front posts block a long forward stride and taps inside any fixture end safely", () => {
  for (const booth of plan.booths) {
    for (const post of booth.layout.posts.filter(p => p.z > 0)) {
      const pose = { ...boothPoint(booth, post.x, post.z + post.radius + 1.5), yaw: booth.angle };
      assertWalkable(pose);
      moveVisitor(plan, pose, 0, 8);
      assertWalkable(pose);
      assert.ok(distance(pose, boothPoint(booth, post.x, post.z + post.radius + clearance)) < tolerance);
    }
    for (const { x, z } of [...booth.layout.blocks, ...booth.layout.posts]) {
      const target = boothPoint(booth, x, z);
      const end = checkPath(start, target).at(-1);
      assert.ok(distance(end, target) >= clearance - tolerance);
    }
  }
});

test("walking and tap routes respect both planted standards at the threshold", () => {
  for (const { x, z, radius } of plan.standards) {
    const pose = { x, z: z+2, yaw: 0 };
    assert.ok(checkPath(pose, { x, z: z-2 }).length > 1);
    moveVisitor(plan, pose, 0, 4);
    assert.ok(Math.abs(pose.z - z - radius - clearance) < tolerance);
  }
});

test("outer pictures and handset faces are framed at entry on phones and desktops", () => {
  for (const aspect of [390/844, 375/812, 399/725, 3/4, 1, 4/3, 16/9, 2.3]) {
    const camera = new PerspectiveCamera(fieldOfView(aspect), aspect, .045, 78);
    for (const bay of plan.booths) {
      const pose = arrival(plan, bay.id, aspect);
      camera.position.set(pose.x, 1.58, pose.z);
      camera.rotation.set(pose.pitch, -pose.yaw, 0, "YXZ");
      camera.updateMatrixWorld();
      function isFramed(x,z,y) {
        const point = boothPoint(bay,x,z);
        const p = new Vector3(point.x,y,point.z).project(camera);
        assert.ok(Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1 && p.z > 0 && p.z < 1,
          bay.id + " at " + aspect + " projected to " + p.toArray());
      }
      const { shelves, cabinet, cabinetZ } = bay.layout;
      for (const end of [-1,1]) {
        for (const { x,z,turn,width } of shelves) {
          const dx = end * (width/2 - .11);
          isFramed(x + dx*Math.cos(turn) - .21*Math.sin(turn),
            z + dx*Math.sin(turn) + .21*Math.cos(turn), .81);
        }
        isFramed(cabinet.x - bay.side*.216 + end*.441, cabinetZ+.39, 1.03);
      }
    }
  }
});
