// Collision and tap navigation use the same clearance, in metres. Cache the
// expanded footprints in world space while the floor plan is mounted.
const clearance = .28;
const epsilon = 1e-7;
const layouts = new WeakMap();

function layout(plan) {
  if (layouts.has(plan)) return layouts.get(plan);
  const obstacles = [];
  const corners = [];
  const foyer = { x: 0, z: 0, angle: 0, layout: { blocks: [], posts: plan.standards } };
  for (const booth of [...plan.booths, foyer]) {
    const c = Math.cos(booth.angle), s = Math.sin(booth.angle);
    const world = ([x, z]) => ({ x: booth.x + c * x - s * z, z: booth.z + s * x + c * z });
    function polygon(points) {
      const ring = points.map(world);
      corners.push(...ring);
      obstacles.push(ring.map((a, i) => {
        const b = ring[(i + 1) % ring.length];
        const length = Math.hypot(b.x - a.x, b.z - a.z);
        const nx = (b.z - a.z) / length, nz = (a.x - b.x) / length;
        return { nx, nz, limit: nx * a.x + nz * a.z };
      }));
    }
    for (const { x, z, width, depth, turn } of booth.layout.blocks) {
      const w = width / 2 + clearance, d = depth / 2 + clearance;
      const a = Math.cos(turn), b = Math.sin(turn);
      polygon([[-w,-d], [w,-d], [w,d], [-w,d]].map(([u,v]) => [x+a*u-b*v, z+b*u+a*v]));
    }
    for (const { x, z, radius } of booth.layout.posts) {
      const r = (radius + clearance) / Math.cos(Math.PI / 8);
      polygon(Array.from({ length: 8 }, (_, i) => [
        x + r * Math.cos((i + .5) * Math.PI / 4),
        z + r * Math.sin((i + .5) * Math.PI / 4),
      ]));
    }
  }
  const walls = plan.walls.map(({ nx, nz }) => ({ nx, nz, limit: plan.limit }));
  const free = p => walls.every(w => offset(w, p) <= epsilon) &&
    obstacles.every(shape => shape.some(f => offset(f, p) >= -epsilon));
  // Vertices of the inset regular polygon are possible destinations for
  // taps beyond two adjacent walls. They are never needed as waypoints.
  const boundary = walls.map((wall, i) => {
    const other = walls[(i + 1) % walls.length];
    const scale = plan.limit / (1 + wall.nx * other.nx + wall.nz * other.nz);
    return { x: scale * (wall.nx + other.nx), z: scale * (wall.nz + other.nz) };
  });
  const result = { walls, obstacles, corners: corners.filter(free), boundary: boundary.filter(free), free };
  layouts.set(plan, result);
  return result;
}

const offset = (f, p) => f.nx * p.x + f.nz * p.z - f.limit;
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// Clip a complete motion segment against the faces of each convex solid.
// Tangent segments are allowed, including walking around an exact corner.
function sweep(nav, p, dx, dz) {
  let time = 1, face;
  for (const wall of nav.walls) {
    const speed = wall.nx * dx + wall.nz * dz;
    if (speed > epsilon && offset(wall, p) + speed * time > epsilon) {
      time = Math.max(0, -offset(wall, p) / speed);
      face = wall;
    }
  }
  nextShape: for (const shape of nav.obstacles) {
    let entry = -Infinity, exit = time, normal;
    for (const f of shape) {
      const speed = f.nx * dx + f.nz * dz;
      const signed = offset(f, p);
      const d = Math.abs(signed) < epsilon ? 0 : signed;
      if (Math.abs(speed) <= epsilon) {
        if (d >= -epsilon) continue nextShape;
      } else if (speed < 0) {
        const t = -d / speed;
        if (t > entry) {
          entry = t;
          normal = f;
        }
      } else exit = Math.min(exit, -d / speed);
      if (entry >= exit - epsilon) continue nextShape;
    }
    if (entry >= -epsilon && exit > epsilon) {
      time = Math.max(0, entry);
      face = normal;
    }
  }
  return { face, time };
}

export function moveVisitor(plan, pose, side, forward) {
  const nav = layout(plan);
  const sin = Math.sin(pose.yaw), cos = Math.cos(pose.yaw);
  let dx = side * cos + forward * sin, dz = side * sin - forward * cos;
  // Consume the unobstructed distance and slide the remainder along the face.
  for (let pass = 0; pass < 4; ++pass) {
    const { face, time } = sweep(nav, pose, dx, dz);
    pose.x += dx * time;
    pose.z += dz * time;
    if (!face) break;
    const normal = face.nx * dx + face.nz * dz;
    dx = (dx - normal * face.nx) * (1 - time);
    dz = (dz - normal * face.nz) * (1 - time);
  }
}

// Floor taps near the skirting or the plinth can land inside the clearance.
// Find the closest accessible point on a face or at a corner.
function destination(nav, target) {
  if (nav.free(target)) return target;
  const candidates = [...nav.corners, ...nav.boundary];
  for (const face of nav.walls.concat(...nav.obstacles)) {
    const d = offset(face, target);
    const p = { x: target.x - face.nx * d, z: target.z - face.nz * d };
    if (nav.free(p)) candidates.push(p);
  }
  return candidates.sort((a, b) => distance(a, target) - distance(b, target))[0];
}

export function routeTo(plan, start, target) {
  const nav = layout(plan);
  const end = destination(nav, target);
  if (!end || distance(start, end) < epsilon) return [];
  const visible = (a, b) => !sweep(nav, a, b.x - a.x, b.z - a.z).face;
  if (visible(start, end)) return [end];

  // A* over visible corners: a shortest path bends only at exposed vertices.
  const unvisited = new Set([start, ...nav.corners, end]);
  const previous = new Map(), cost = new Map([[start, 0]]);
  while (unvisited.size) {
    let current, best = Infinity;
    for (const p of unvisited) {
      if (!cost.has(p)) continue;
      const estimate = cost.get(p) + distance(p, end);
      if (estimate < best) {
        best = estimate;
        current = p;
      }
    }
    if (!current) break;
    if (current === end) {
      const path = [];
      for (let p = end; p !== start; p = previous.get(p)) path.push(p);
      return path.reverse();
    }
    unvisited.delete(current);
    for (const p of unvisited) {
      const length = cost.get(current) + distance(current, p);
      if (length < (cost.get(p) ?? Infinity) && visible(current, p)) {
        previous.set(p, current);
        cost.set(p, length);
      }
    }
  }
  return [];
}
