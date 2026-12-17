import assert from "node:assert/strict";
import test from "node:test";
import { projectIcon } from "../app/museum/renderEntrance.js";

for (const [width, height, capacity] of [[1672, 941, 5], [390, 844, 3]]) {
  function projections(count, position) {
    return Array.from({ length: count }, (_, index) => projectIcon(index, position, width, height, count));
  }

  test(`turntable keeps settled icons separated at ${width}×${height} as the collection grows`, () => {
    const reference = projections(5, 0).filter(icon => icon.visible).sort((a, b) => a.x - b.x);
    for (const count of [3, 5, 6, 12, 40]) {
      for (let position = 0; position < count; position++) {
        const icons = projections(count, position);
        const visible = icons.filter(icon => icon.visible).sort((a, b) => a.x - b.x);
        assert.equal(visible.length, Math.min(count, capacity));
        if (count >= 5) assert.deepEqual(visible, reference);
        assert.equal(icons[position].x, width / 2);
        assert.ok(icons[position].visible && icons[position].scale >= 44);
        let rightEdge = 0;
        for (const icon of visible) {
          assert.ok(icon.x - icon.scale / 2 >= rightEdge);
          rightEdge = icon.x + icon.scale / 2;
        }
        assert.ok(rightEdge <= width);
      }
    }
  });

  test(`rotation wraps and retires off-stage icons at ${width}×${height}`, () => {
    const count = 12;
    for (const position of [-1, -.75, -.5, -.25, 0, .25, .5, .75, 1]) {
      const icons = projections(count, position);
      assert.deepEqual(icons, projections(count, position + count));
      assert.ok(icons.filter(icon => icon.visible).length <= capacity);
    }
    const departing = count - Math.floor(capacity / 2);
    assert.ok(projections(count, 0)[departing].visible);
    assert.equal(projections(count, .5)[departing].visible, false);
    assert.equal(projections(count, 1)[departing].scale, 0);
    assert.ok(projections(count, .25)[0].x < width / 2);
    assert.ok(projections(count, -.25)[0].x > width / 2);
  });
}
