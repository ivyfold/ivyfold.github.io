import test from "node:test";
import assert from "node:assert/strict";
import { makeCloud, stride } from "../app/signal/point-cloud.js";
const goal = sign => Float32Array.from({length: 512*stride}, (_,i)=>
  i%4 === 3 ? .75 : sign*.4*Math.sin(i*.74));

test("Light particles disperse, settle at exact target, and can replay",()=>{
  const cloud=makeCloud(512);
  const leaf=goal(1);
  cloud.target(leaf);
  cloud.update(1);
  assert.deepEqual(cloud.current,leaf);
  cloud.target(leaf);
  cloud.update(.5);
  assert.notDeepEqual(cloud.current,leaf);
  assert.ok(cloud.current.every(Number.isFinite));
  cloud.update(1);
  assert.deepEqual(cloud.current,leaf);
});

test("Reversing a transition preserves visible positions and brightness",()=>{
  const cloud=makeCloud(512);
  const b=goal(-1);
  cloud.target(goal(1));
  cloud.update(.52);
  const half=cloud.current.slice();
  cloud.target(b);
  cloud.update(0);
  assert.deepEqual(cloud.current,half);
  cloud.update(.6);
  assert.notDeepEqual(cloud.current,half);
  assert.notDeepEqual(cloud.current,b);
  cloud.update(1.13);
  assert.deepEqual(cloud.current,b);
});
