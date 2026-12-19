import assert from "node:assert/strict";
import test from "node:test";
import { access } from "node:fs/promises";
import { arrival, boothPoint, createFloorPlan, moveVisitor, wallAhead } from "../app/museum/gallery-path.js";
import { galleryFor } from "../app/museum/museum.js";

const ids = ["leafia", "widgetgame", "loadnote", "studyseed", "yolkaboo"];
const profiles = Object.fromEntries(ids.map(id => [id, {
  slug: id === "widgetgame" ? "widgetplay" : id,
  name: id,
  previewStatus: id === "studyseed" ? "In development" : null,
}]));

for (const lang of ["ja", "en"]) {
  test(lang + " exhibits have five or six different frames, with localized labels", async () => {
    const rooms = galleryFor(lang, profiles);
    for (const room of rooms) {
      if (room.previewStatus) {
        assert.equal(room.frames.length, 0);
        continue;
      }
      assert.ok([5, 6].includes(room.frames.length), room.name);
      assert.equal(new Set(room.frames.map(f => f.image)).size, room.frames.length);
      for (const frame of room.frames) {
        assert.ok(frame.description && frame.title && frame.caption);
        assert.equal(/[ぁ-んァ-ヶ一-龯]/.test(frame.description), lang === "ja");
        await access(new URL("../public/assets/museum/" + frame.image, import.meta.url));
      }
    }
  });
}

for (const count of [5, 6, 12]) {
  const plan = createFloorPlan(Array.from({ length: count }, (_, i) => ({ slug: String(i) })));
  test("the central aisle and the perimeter are clear for " + count + " exhibits", () => {
    assert.equal(wallAhead(plan, arrival(plan, "exhibition", 1.78)), null);
    assert.equal(plan.booths.length, count);
    for (const booth of plan.booths) {
      for (const x of [-4, 4]) for (const z of [-2.1, 2.1]) {
        const p = boothPoint(booth, x, z);
        assert.ok(plan.walls.every(w => p.x * w.nx + p.z * w.nz < plan.radius - 2));
      }
    }
  });
  test("direct links land facing the requested destination with " + count + " exhibits", () => {
    for (const bay of plan.bays.filter(b => b.room || b.id === "exhibition-courtyard")) {
      for (const aspect of [.46, .91, 1, 1.78, 2.3]) {
        const pose = arrival(plan, bay.id, aspect);
        assert.equal(wallAhead(plan, pose), bay);
        assert.ok(plan.walls.every(b => pose.x * b.nx + pose.z * b.nz <= plan.limit));
      }
    }
  });
  test("sideways and forward movement stop at all walls for " + count + " exhibits", () => {
    const pose = { x: 0, z: 0, yaw: 0 };
    moveVisitor(plan, pose, 2, 3);
    assert.equal(pose.x, 2);
    assert.equal(pose.z, -3);
    for (let i = 0; i < 1200; ++i) {
      pose.yaw += .018;
      moveVisitor(plan, pose, .05, .39);
      assert.ok(plan.walls.every(b => pose.x * b.nx + pose.z * b.nz <= plan.limit + 1e-7));
    }
  });
}
