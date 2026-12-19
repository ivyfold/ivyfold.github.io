import * as THREE from "three";

const X = new THREE.Vector3(1, 0, 0);
const Y = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);
const ivory = new THREE.Color("#fff0d9");
const iron = new THREE.Color("#473e38");
const cavity = new THREE.Color("#48382a");

// Small pores in the bone and patches of discolouration from preservation.
// The same, mipmapped strip of grain is reused on the entire specimen.
function patina() {
  const size = 128;
  const pixels = new Uint8Array(size * size * 4);
  let seed = 321;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  // Interpolate a few scales of mineral staining on periodic grids.
  // Specimen-wide grain stays continuous across the skull's sutures.
  const lattice = new Float32Array(size * size).map(() => random() - .5);
  function grain(x, y, frequency) {
    const u = x * frequency / size, v = y * frequency / size;
    const i = Math.floor(u), j = Math.floor(v);
    const left = i, right = (i + 1) % frequency;
    const top = j * size, bottom = (j + 1) % frequency * size;
    const t = THREE.MathUtils.smoothstep(u - i, 0, 1);
    return THREE.MathUtils.lerp(
      THREE.MathUtils.lerp(lattice[top+left], lattice[top+right], t),
      THREE.MathUtils.lerp(lattice[bottom+left], lattice[bottom+right], t),
      THREE.MathUtils.smoothstep(v - j, 0, 1)
    );
  }
  for (let i = 0; i < pixels.length; i += 4) {
    const x = i / 4 % size, y = Math.floor(i / (4 * size));
    const mineral = grain(x, y, 5) * 78 + grain(x, y, 16) * 49 + grain(x, y, 31) * 38;
    const channel = 1 - THREE.MathUtils.smoothstep(Math.abs(grain(x, y, 8)), .01, .085);
    const pore = Math.max(0, 30 + mineral + channel * 24 + 24 * random() + 107 * random() ** 16);
    pixels[i] = 255 - pore * .8;
    pixels[i + 1] = 255 - pore * .93;
    pixels[i + 2] = Math.max(0, 255 - pore * 1.19);
    pixels[i + 3] = 255;
  }
  const texture = new THREE.DataTexture(pixels, size, size);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

// All the bones and their mounting wires share one indexed mesh. A section
// specifies its centre and two radii, the first along the projected axis.
function boneMesh() {
  const positions = [], colors = [], indices = [], uvs = [];
  function bone(sections, axis = Y, sides = 8, color = ivory) {
    const points = sections.map(([x, y, z]) => new THREE.Vector3(x, y, z));
    const last = points.length - 1;
    const base = positions.length / 3;
    const boneShade = 1 + .075 * Math.sin(14 * points[0].x + 9 * points[0].y);
    for (let i = 0; i <= last; i++) {
      const [, , , a, b = a] = sections[i];
      const tangent = new THREE.Vector3().subVectors(points[Math.min(last, i + 1)], points[Math.max(0, i - 1)]).normalize();
      const across = new THREE.Vector3().crossVectors(tangent, axis).normalize();
      const along = new THREE.Vector3().crossVectors(across, tangent);
      const joint = i === 0 || i === last;
      for (let j = 0; j < sides; j++) {
        const angle = j * 2 * Math.PI / sides;
        const ca = Math.cos(angle), sa = Math.sin(angle);
        const ripple = color === iron ? 1 :
          1 + .08 * Math.sin(3 * angle + 5 * points[i].x + .43 * i)
            + .046 * Math.sin(2 * angle - points[i].y * 13);
        const p = points[i].clone().addScaledVector(along, a * ca * ripple)
          .addScaledVector(across, b * sa * ripple);
        positions.push(p.x, p.y, p.z);
        uvs.push(1.8 * p.x + 1.37 * p.z, 2.4 * p.y - .85 * p.z);
        // Bake the softer contact shadows into the joints, the inside of the
        // rib cage and the underside of the skull, including in reflections.
        const inward = Math.max(0, -Math.sign(p.z) * (ca * along.z + sa * across.z));
        const under = Math.max(0, -(ca * along.y + sa * across.y));
        const occlusion = p.x > -1 && p.x < 5.5 ? inward * .57 : 0;
        // The specimen is stationary, so bake the broad light shafts and
        // soft shadows of the skylight ribs into its vertex colours.
        const window = Math.abs(Math.sin(1.95*p.x + .67*p.y - .86*p.z));
        const light = .46 + .92 * THREE.MathUtils.smoothstep(window, .14, .79);
        const mottling = 1 + .092 * Math.sin(9 * p.x + 14 * p.y) * Math.sin(8 * p.z + 21 * p.x);
        const shade = light * boneShade * mottling * (1 - occlusion) * (1 - under * .24) * (joint ? .51 : 1);
        colors.push(color.r * shade, color.g * shade * (joint ? .88 : 1), color.b * shade * (joint ? .76 : 1));
        if (i === last) continue;
        const u = base + i * sides + j, v = base + i * sides + (j + 1) % sides;
        indices.push(u, v, u + sides, v, v + sides, u + sides);
      }
    }
    const end = base + last * sides;
    for (let j = 1; j < sides - 1; j++) {
      indices.push(base, base + j + 1, base + j, end, end + j, end + j + 1);
    }
  }

  function finish() {
    const geometry = new THREE.BufferGeometry();
    geometry.setIndex(indices);
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geometry.computeVertexNormals();
    const grain = patina();
    return new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
      vertexColors: true, roughness: .83, map: grain, bumpMap: grain, bumpScale: .022,
    }));
  }
  return { bone, finish };
}

function spine(x) {
  const tail = Math.max(0, -x / 6.5);
  return { y: .54 - .023 * (x + .7) ** 2 + .27 * tail ** 8, z: .95 * tail ** 3 };
}

function backbone(bone) {
  // Short, closely spaced neck vertebrae, broad lumbar spines and a
  // progressively finer tail with chevrons along its underside.
  const armature = [];
  for (const [count, from, to] of [[7, 3.05, 2.54], [13, 2.54, 0], [11, 0, -2.6], [25, -2.6, -6.5]]) {
    const spacing = (from - to) / count;
    for (let i = 0; i < count; i++) {
      const x = from - (i + .5) * spacing;
      const { y, z } = spine(x);
      const size = 1 - .81 * Math.max(0, (-x - 2.25) / 4.25) ** 1.5;
      const r = .158 * size, width = .46 * spacing;
      const height = (.29 + .35 * Math.exp(-.27 * (x + 1.48) ** 2)) * size;
      const rake = r * (.56 + .55 * Math.sin(x * .72));
      armature.push([x, y, z, r * .45]);
      bone([[x - width, y, z, r * .89], [x - width * .8, y, z, r],
        [x, y, z, .78 * r], [x + width * .8, y, z, r], [x + width, y, z, r * .89]]);
      bone([[x, y + r * .56, z, r * .48, width], [x, y + height * .48, z, r * .24, width * .57],
        [x - rake, y + height * .92, z, r * .19, width * .73],
        [x - rake, y + height, z, r * .24, width * .55]], Z, 7);
      if (x > -3.8) {
        const span = size * (.25 + .24 * Math.exp(-.32 * x * x));
        for (const s of [-1, 1]) {
          bone([[x, y + r * .25, z + s * r * .62, r * .44, width],
            [x - width * .34, y + r * .11, z + s * span * .7, r * .21, width * .6],
            [x - width * .46, y + r * .28, z + s * span, r * .29, width * .83]], Y, 6);
          // Paired articular processes flank the neural canal.
          bone([[x - width, y + r * 1.32, z + s * r * .43, .26 * r],
            [x, y + r * 1.09, z + s * r * .57, .36 * r],
            [x + width, y + r * .93, z + s * r * .57, .23 * r]], Y, 6);
        }
      }
      if (x < -2.35) {
        const drop = Math.min(2.7, 1 + (-x - 2.35) * 2.6);
        bone([[x, y - r * .7, z, r * .52], [x - r * .3, y - r * drop * .66, z, r * .25],
          [x - r, y - r * drop, z, r * .19]], X, 6);
      }
    }
  }
  bone(armature, Y, 6, iron);
}

function chest(bone, side) {
  for (let i = 0; i < 13; i++) {
    const x = 2.54 * (1 - (i + .5) / 13);
    const { y } = spine(x);
    const t = i / 12;
    const span = side * (.67 + .39 * Math.sin(t * Math.PI));
    const length = 1.23 + .68 * Math.sin(t * Math.PI) - .41 * t;
    const sweep = .12 + .98 * t ** 1.18;
    const breadth = 1.12 + .22 * Math.cos(t * Math.PI) + .05 * Math.sin(i * 6.9);
    const sections = [
      [x, y + .033, .118 * side, .085], [x + .009, y + .071, .18 * side, .096, .08],
      [x - .01, y + .066, .235 * side, .057, .041],
    ];
    for (let j = 0; j <= 14; j++) {
      const f = j / 14, angle = f * (2.93 - .72 * t);
      const flare = .026 * (1 - t) * THREE.MathUtils.smoothstep(f, .8, .975);
      const bow = .067 * Math.sin(f * Math.PI * 1.55);
      const width = (.052 - .025 * f + .009 * Math.sin(angle * 3) + flare) * breadth;
      const depth = (.042 - .023 * f + .018 * Math.cos(angle * 2) ** 4) * breadth;
      sections.push([x - sweep * f ** 1.44 + bow, y + .045 - length * (1 - Math.cos(angle)) / 1.9,
        span * (.42 - .2 * f + .68 * Math.sin(angle)), width, depth]);
    }
    bone(sections, X);
  }

  // Scapula, humerus, paired radius and ulna, then four articulated rays.
  const s = side;
  bone([[1.94, -.43, .91 * s, .11, .10], [1.88, -.25, .97 * s, .16, .07],
    [1.68, .08, 1.02 * s, .44, .041], [1.61, .23, .97 * s, .5, .036],
    [1.60, .34, .88 * s, .39, .029], [1.61, .4, .81 * s, .16, .025]], X, 12);
  bone([[1.94, -.39, .97 * s, .077], [1.81, -.16, 1.06 * s, .054], [1.37, .27, .97 * s, .018]], X);
  bone([[1.94, -.37, .97 * s, .064], [2.08, -.17, 1.04 * s, .046],
    [2.09, .062, 1.02 * s, .032], [1.94, .28, .98 * s, .019]], X);
  bone([[1.96, -.4, .93 * s, .145], [1.89, -.56, 1.19 * s, .095], [1.85, -.77, 1.38 * s, .145]], X);
  for (const offset of [-.09, .09]) {
    bone([[1.85 + offset, -.76, 1.39 * s, .076], [1.72 + offset, -.91, 1.56 * s, .048],
      [1.5 + offset, -1.02, 1.74 * s, .085]]);
  }
  for (let i = 0; i < 4; i++) {
    const point = t => [1.35 + i * .098 - t * (.8 - i * .09), -1.05 - .43 * t,
      s * (1.72 + (.30 + .17 * i) * t), .039 - t * .021];
    const count = [4, 7, 7, 5][i];
    for (let j = 0; j < count; j++) {
      const mid = point((j + .46) / 7);
      mid[3] *= .71;
      bone([point(j / 7), mid, point((j + .92) / 7)], Y, 6);
    }
  }
}

function skull(bone) {
  bone([[2.92, .22, 0, .21, .24], [3.12, .18, 0, .43, .51], [3.29, .27, 0, .47, .58],
    [3.47, .24, 0, .40, .53], [3.86, .25, 0, .23, .34], [4.25, .14, 0, .13, .16]], Y, 16);
  bone([[3.31, -.11, 0, .09], [3.78, -.06, 0, .15, .21], [4.17, -.018, 0, .11, .24],
    [4.77, -.076, 0, .064, .18], [5.23, -.11, 0, .039, .12]], Y, 12);
  for (const s of [-1, 1]) {
    bone([[3, .21, .16 * s, .084], [3.16, .37, .38 * s, .146], [3.29, .56, .35 * s, .11],
      [3.44, .69, .11 * s, .035]]);
    bone([[3.1, -.095, .22 * s, .086], [3.24, -.2, .29 * s, .14], [3.45, -.116, .21 * s, .064]]);
    bone([[3.18, -.074, .07 * s, .109], [3.65, -.038, .113 * s, .079],
      [4.07, .052, .17 * s, .07], [4.94, .047, .115 * s, .051], [5.53, -.039, .09 * s, .03]]);
    // The maxillae flatten into two thin shelves. A raised premaxillary
    // edge and a split tip keep the rostrum open when seen from below.
    bone([[3.49, .36, .28 * s, .165, .24], [3.93, .29, .43 * s, .149, .31],
      [4.18, .174, .43 * s, .115, .298], [4.47, .133, .419 * s, .098, .279],
      [4.96, .075, .36 * s, .069, .249], [5.26, .039, .303 * s, .061, .208],
      [5.62, -.017, .23 * s, .048, .159], [6.19, -.141, .127 * s, .041, .077],
      [6.61, -.305, .047 * s, .021, .029]], Y, 12);
    bone([[3.94, .208, .665 * s, .041], [4.25, .107, .703 * s, .056],
      [4.62, .047, .633 * s, .029], [5.09, -.007, .543 * s, .034],
      [5.63, -.076, .366 * s, .016], [6.18, -.163, .181 * s, .018]]);
    bone([[3.42, .53, .127 * s, .079], [3.79, .42, .193 * s, .095],
      [4.22, .31, .181 * s, .068], [4.51, .239, .15 * s, .061],
      [4.96, .169, .127 * s, .047], [5.73, .018, .079 * s, .024],
      [6.33, -.195, .046 * s, .016]]);
    // Supraoccipital crest and the stepped temporal fossae behind each orbit.
    bone([[3.07, .28, .31 * s, .06], [3.16, .49, .43 * s, .102, .052],
      [3.37, .66, .32 * s, .078, .045], [3.58, .63, .142 * s, .042, .047],
      [3.97, .387, .082 * s, .026]], Z);
    bone([[3.16, .21, .5 * s, .033], [3.3, .32, .547 * s, .119, .052],
      [3.47, .336, .51 * s, .077, .049], [3.57, .388, .425 * s, .018]], Y, 8, cavity);
    // The cheek arches leave the eye socket open when viewed from below.
    bone([[3.14, .06, .35 * s, .21], [3.32, .12, .73 * s, .18], [3.47, .28, .86 * s, .131],
      [3.67, .32, .92 * s, .089], [3.9, .28, .89 * s, .122], [4.22, .14, .58 * s, .1]]);
    bone([[3.28, .03, .67 * s, .115], [3.42, -.034, .87 * s, .068],
      [3.57, -.077, .94 * s, .046], [3.8, -.067, .919 * s, .037],
      [3.94, .018, .89 * s, .069], [4.14, .15, .66 * s, .082]]);
    // Recess only the inner rim. No solid dark eyeball inside the socket.
    bone([[3.36, .087, .76 * s, .036], [3.49, .15, .79 * s, .069, .057],
      [3.67, .208, .816 * s, .068, .049], [3.8, .166, .828 * s, .049],
      [3.99, .061, .733 * s, .041]], Y, 8, cavity);
    bone([[3.42, .355, .47 * s, .084], [3.71, .372, .59 * s, .105, .161],
      [3.93, .26, .624 * s, .142, .178], [4.16, .14, .628 * s, .049, .059]], Y, 10);
    bone([[3.4, .38, .43 * s, .087], [3.54, .39, .62 * s, .109], [3.61, .37, .89 * s, .047]], X);
    // Bowed mandibles are suspended slightly apart from the upper jaw.
    bone([[3.12, -.08, .57 * s, .126], [3.23, -.16, .68 * s, .168, .144],
      [3.38, -.226, .756 * s, .169, .114], [3.56, -.254, .827 * s, .14, .089],
      [3.71, -.318, .868 * s, .122, .078], [3.94, -.356, .91 * s, .102, .067],
      [4.4, -.46, .949 * s, .09, .074], [4.89, -.535, .896 * s, .081, .053],
      [5.28, -.577, .795 * s, .084, .057], [5.68, -.611, .647 * s, .08, .05],
      [6.09, -.597, .406 * s, .067, .048], [6.36, -.559, .197 * s, .052, .036],
      [6.53, -.531, .037 * s, .044, .034]], Y, 12);
    bone([[3.27, -.211, .8 * s, .054], [3.36, -.339, .803 * s, .069],
      [3.58, -.37, .843 * s, .053], [3.85, -.384, .878 * s, .028]], Z);
    bone([[3.67, -.305, .851 * s, .062], [3.85, -.252, .849 * s, .048],
      [3.921, -.184, .85 * s, .017]], Z);
    bone([[3.61, -.29, .87 * s, .112], [3.57, -.192, .895 * s, .068],
      [3.48, -.122, .892 * s, .021]], X);
  }
}

export function createWhale() {
  const group = new THREE.Group();
  group.name = "Suspended baleen whale";
  const { bone, finish } = boneMesh();
  backbone(bone);
  chest(bone, -1);
  chest(bone, 1);
  skull(bone);
  // Each hanging wire ties into a short, two-sided sling. Extend the top
  // through the glass canopy so it meets the roof from every viewing angle.
  for (const x of [-5.2, -2, 1.3, 3.63]) {
    const { y, z } = spine(x);
    const span = x > 3 ? .71 : x < -4 ? .046 : .112;
    for (const side of [-1, 1]) {
      bone([[x, y, z + span * side, .008], [x, y + 1.12, z, .008]], X, 5, iron);
    }
    bone([[x, y + 1.12, z, .011], [x, 9.23, z, .011]], X, 5, iron);
    bone([[x, y + 1.08, z, .024], [x, y + 1.16, z, .024]], X, 7, iron);
  }
  group.add(finish());
  return group;
}
