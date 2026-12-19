import { boothPlan } from "./booth-plan.js";
export { moveVisitor } from "./booth-navigation.js";
export const exhibitionAnchor = room => "exhibition-" + room.slug;
export const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
export const BAY_WIDTH = 11.6;
const PITCH = 10.1;
const themes = {
  leafia: "#184736", widgetgame: "#222d41", loadnote: "#763b20",
  studyseed: "#643130", yolkaboo: "#632b1a",
};

function bearing(angle) {
  return { angle, nx: Math.sin(angle), nz: -Math.cos(angle) };
}

// Two banks of islands face the main walk. Each end of a cross aisle is
// open, including the route round the outside to the rear of the booths.
export function createFloorPlan(rooms) {
  const rows = Math.floor(rooms.length / 2);
  const extra = Math.max(0, rows - 2);
  const count = 10 + extra * 3 + extra % 2;
  const radius = BAY_WIDTH / (2 * Math.tan(Math.PI / count));
  const walls = Array.from({ length: count }, (_, index) => {
    const b = bearing(index * 2 * Math.PI / count);
    const id = index === 0 ? "exhibition-courtyard" : index === count / 2 ? "entrance" : "arcade-" + index;
    return { ...b, id, index, x: radius * b.nx, z: radius * b.nz };
  });
  const front = 3.14 + extra * PITCH / 2;
  const booths = rooms.map((room, index) => {
    const row = Math.floor(index / 2);
    const last = row === rows;
    const side = index % 2 ? 1 : -1;
    const b = bearing(last ? 0 : side * (row ? 1.08 : .64));
    return {
      ...b, room, index, side, layout: boothPlan(room.id, side), id: exhibitionAnchor(room), color: themes[room.id] ?? "#334738",
      x: last ? 0 : side * (row ? 9.45 : 6.45),
      z: last ? -10.68 - extra * PITCH / 2 : front - row * PITCH,
    };
  });
  const bays = [...booths, walls[0], walls[count / 2]];
  const startZ = front + 12.94;
  const standards = [-1, 1].map(side => ({ x: side*4.97, z: startZ-5.61, radius: .53 }));
  return { walls, booths, bays, standards, radius, limit: radius - 1.14, startZ };
}

export const mapCoordinate = (plan, value) => 50 + value * 41 / plan.radius;

// Retain enough horizontal angle to include the end prints on tall phones.
export const fieldOfView = aspect => Math.max(clamp(77 / aspect, 58, 76),
  Math.min(90, Math.atan(.458 / aspect) * 360 / Math.PI));

export function boothPoint(bay, x, z) {
  return { x: bay.x - bay.nz * x - bay.nx * z, z: bay.z + bay.nx * x - bay.nz * z };
}

// Frame the pavilion silhouette on arrival. Narrow screens need more
// space to see both the sign and the phone, with the aisle still behind.
export function arrival(plan, id, aspect) {
  const bay = plan.bays.find(item => item.id === id);
  if (!bay || id === "entrance") {
    const narrow = aspect < .88;
    return { x: 0, z: plan.startZ - .38,
      yaw: narrow ? .251 : 0, pitch: narrow ? .213 : .139 };
  }
  if (!bay.room) {
    const distance = Math.min(5.1, plan.radius + Math.min(...plan.booths.map(item => item.z)) - 3.01);
    return { ...boothPoint(bay, 0, distance), yaw: bay.angle, pitch: .065 };
  }
  const halfFov = fieldOfView(aspect) * Math.PI / 360;
  const { halfWidth, view, tilt, cabinet } = bay.layout;
  const portrait = clamp((.91 - aspect) / .45, 0, 1);
  const width = halfWidth / (aspect * Math.tan(halfFov));
  const distance = Math.min(Math.max(view, width + 1.17), 8.3 + portrait * 1.93);
  // Enter a little to the cabinet side to reveal the depth of the cases.
  // At phone width use the full aisle to keep the outer prints in view.
  const offset = cabinet.x * (.53 - portrait * .32);
  const pan = -Math.atan2(offset, distance) * (1-.46*portrait);
  return {
    ...boothPoint(bay, offset, distance), yaw: bay.angle + pan,
    pitch: tilt * (1 - .79 * portrait),
  };
}

// A visitor in an aisle may face empty space. Only show an app's actions
// when close to that pavilion, or looking through its actual footprint.
export function wallAhead(plan, pose) {
  let current = null, best = 8.7;
  for (const bay of plan.booths) {
    const dx = pose.x - bay.x, dz = pose.z - bay.z;
    const x = -bay.nz * dx + bay.nx * dz;
    const z = -bay.nx * dx - bay.nz * dz;
    const { halfWidth, halfDepth } = bay.layout;
    if (Math.abs(x) < halfWidth && Math.abs(z) < halfDepth) return bay;
    const a = pose.yaw - bay.angle;
    const side = Math.sin(a), forward = -Math.cos(a);
    const axis = (p, d, half) => {
      if (Math.abs(d) < 1e-7) return Math.abs(p) <= half ? [-Infinity, Infinity] : [Infinity, -Infinity];
      const u = (-half - p) / d, v = (half - p) / d;
      return [Math.min(u, v), Math.max(u, v)];
    };
    const across = axis(x, side, halfWidth), depth = axis(z, forward, halfDepth);
    const entry = Math.max(0, across[0], depth[0]);
    if (entry <= Math.min(across[1], depth[1]) && entry < best) {
      current = bay;
      best = entry;
    }
  }
  if (current) return current;
  for (const bay of plan.bays.slice(-2)) {
    // Show the return link or garden message only while looking at the
    // opening. Facing a specimen beside the doorway should leave it clear.
    const distance = Math.abs(bay.z - pose.z);
    const forward = Math.cos(pose.yaw - bay.angle);
    if (distance >= 7 || forward < .54) continue;
    const atWall = pose.x + distance * Math.sin(pose.yaw) / forward;
    if (Math.abs(atWall) < 3) return bay;
  }
  return null;
}
