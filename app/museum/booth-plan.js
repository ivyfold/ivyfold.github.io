// All distances in the booth's own floor plane. The public aisle is +Z.
// The drawing, walk limits, pick ray and contact shadows share these dimensions.
const block = (x, z, width, depth, turn = 0, height = 3.32) => ({ x, z, width, depth, turn, height });
const post = (x, z, radius) => ({ x, z, radius });
const wall = (x, width, z = -1.77, turn = 0) =>
  block(x + .055 * Math.sin(turn), z - .055 * Math.cos(turn), width, .55, turn);
const shelf = (x, width, z = -1.77, turn = 0) => ({ x, width, z, turn });

export function boothPlan(id, side) {
  let cabinetX = side * 2.53, cabinetZ = 0;
  let walls = [wall(0, 7.8)];
  let shelves = [shelf(-side * 1.31, 5.03)];
  let fittings = [];
  let posts = [];
  let halfWidth = 4.08, halfDepth = 2.42, corner = .1;
  let view = 6.65, tilt = .099;
  switch (id) {
    case "leafia":
      halfWidth = 4.54;
      halfDepth = 2.86;
      corner = .9;
      view = 7.95;
      tilt = .154;
      walls = [wall(.125, 8.05)];
      shelves = [shelf(1.46, 5.32)];
      for (const sign of [-1,1]) posts.push(post(sign*4.08, 2.36, .36), post(sign*4.08, -1.87, .14));
      break;
    case "widgetgame":
      halfWidth = 4.27;
      halfDepth = 2.23;
      view = 6.25;
      tilt = .117;
      fittings = [block(-4.04,-.97,.26,2.26), block(3.99,-.575,.26,3.05)];
      break;
    case "studyseed":
      cabinetX = 1.62;
      halfWidth = 3.17;
      halfDepth = 2.27;
      view = 6.85;
      tilt = .142;
      walls = [wall(0, 6.16)];
      shelves = [];
      fittings = [block(-1.39,-1.48,3.36,.58), block(-2.83,-.245,.48,3.05),
        block(-1.26,-.73,1.84,.86,0,.95)];
      posts = [post(2.92,1.18,.12)];
      break;
    case "loadnote":
      cabinetX = -2.77;
      cabinetZ = .72;
      halfWidth = 4.56;
      halfDepth = 2.55;
      corner = .31;
      view = 7.29;
      tilt = .092;
      // The barbell rack projects beyond the bound pages.
      shelves = [shelf(1.58, 5.51)];
      walls = [wall(1.58,5.65), wall(-2.74,3.03)];
      fittings = [block(-4.16,.08,.14,2.99), block(-1.38,.08,.14,2.99)];
      break;
    case "yolkaboo":
      cabinetX = -.505;
      cabinetZ = -.37;
      halfWidth = 4.55;
      halfDepth = 2.95;
      corner = 2.92;
      view = 7.31;
      tilt = .142;
      // Two wings of the starting grid turn in towards the podium.
      shelves = [shelf(-2.91, 2.11, -1.105, -.35), shelf(2.414, 3.15, -1.032, .30)];
      walls = [wall(cabinetX,2.71,-2.14), ...shelves.map(s => wall(s.x,s.width,s.z,s.turn))];
      posts = [post(-3.99,.5,.145),post(3.99,.5,.145)];
      break;
  }
  const cabinet = block(cabinetX, cabinetZ-.385, 2.64, 2.67);
  return { cabinet, cabinetZ, walls, shelves, posts, fittings, halfWidth, halfDepth, corner, view, tilt,
    blocks: [...walls, cabinet, ...fittings] };
}
