import { exhibitCount } from "./museum.js";

const exhibitSpacing = 13.05;

export const start = 1.65;
export const courtyardStart = start + (exhibitCount - 1) * exhibitSpacing + 15.95;
export const finish = courtyardStart + 3.94;

// Keep longer galleries within a semicircle without changing the spacing between exhibits.
const pathLength = finish + .36;
const radius = Math.max(27, pathLength / Math.PI);

export const path = {
  length: pathLength,
  sample(distance) {
    const angle = distance / radius;
    return {
      x: radius * (1 - Math.cos(angle)), z: -radius * Math.sin(angle),
      dx: Math.sin(angle), dz: -Math.cos(angle),
    };
  },
};

export const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
export const distanceLabel = (value) => String(value.toFixed(3));
export const exhibitionAnchor = (room) => "exhibition-" + room.slug;

export function createRooms(gallery) {
  return gallery.map((room, i) => {
    const startAt = start + i * exhibitSpacing;
    const phone = startAt + 3.50;
    return {
      ...room, phoneAt: phone, startAt,
      frames: room.frames.map((frame, j) => ({ ...frame, at: phone + 5.82 + j * 1.22 })),
    };
  });
}

export function place(distance, across) {
  const p = path.sample(distance);
  const rx = -p.dz;
  const rz = p.dx;
  return { ...p, rx, rz, x: p.x + across * rx, z: p.z + across * rz };
}

export function currentRoom(rooms, distance) {
  return rooms.findLast((room) => room.startAt <= distance) ?? rooms[0];
}
