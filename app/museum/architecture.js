import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export function mesh(parent, geom, mat, x, y, z) {
  const object = new THREE.Mesh(geom, mat);
  object.position.set(x, y, z);
  parent.add(object);
  return object;
}

export function box(parent, material, x, y, z, w, h, d) {
  return mesh(parent, new THREE.BoxGeometry(w, h, d), material, x, y, z);
}

// Map an existing photograph into a recess in the building. Only the selected
// part of the material is visible, even when viewed from the side.
export function panel(parent, material, x, y, z, width, height, crop) {
  const geometry = new THREE.PlaneGeometry(width, height);
  if (crop) {
    const [u, v, w, h] = crop;
    const uv = geometry.attributes.uv;
    for (let i = 0; i < uv.count; ++i) {
      uv.setXY(i, u + uv.getX(i) * w, 1 - v - (1 - uv.getY(i)) * h);
    }
  }
  return mesh(parent, geometry, material, x, y, z);
}

export function painted(width, height, paint) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (context) paint(context, width, height);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

export function unlit(map, options) {
  return new THREE.MeshBasicMaterial({ map, ...options });
}

export function inscription(text, gold = false) {
  const map = painted(504, 86, (ctx) => {
    const w = 768, h = 130;
    ctx.scale(504/w,86/h);
    const metal = ctx.createLinearGradient(0, 0, w, h);
    ["#915626", "#f4da98", "#d69e53", "#ffefc1", "#af7131"].forEach((c, i) => metal.addColorStop(i / 4, c));
    ctx.fillStyle = gold ? "#1c241f" : metal;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = gold ? "#ddbc81" : "#744020";
    ctx.lineWidth = 3;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = gold ? "#ffe1af" : "#251407";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = gold ? '500 88px Georgia, "Yu Mincho", serif' : '600 76px "Hiragino Kaku Gothic ProN", sans-serif';
    ctx.fillText(text, w / 2, h / 2 + 5, w - 54);
  });
  return unlit(map);
}

export function materials(texture) {
  const joinery = texture("victorian-joinery.webp");
  const arcade = texture("victorian-arcade.webp", 2048);
  // A warm panorama in the curved metal and varnish. Re-use the hall
  // photograph so these thin highlights survive even at phone resolution.
  const hall = texture("rotunda-hall.webp");
  const envMap = painted(512,256, () => {});
  envMap.mapping = THREE.EquirectangularReflectionMapping;
  const polish = { envMap, combine: THREE.AddOperation };
  const brass = new THREE.MeshPhongMaterial({
    map: joinery, color: "#fff0de", specular: "#ffe1aa", shininess: 66, ...polish, reflectivity: .26,
    emissive: "#6f3f0b", emissiveIntensity: .33,
  });
  brass.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace("#include <map_fragment>",
      "diffuseColor *= texture2D(map, vec2(vMapUv.x, .012 + .47 * vMapUv.y)) * 1.53;");
  };
  const glow = painted(128, 128, ctx => {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "#fff1c8");
    g.addColorStop(.14, "#ffa64f7a");
    g.addColorStop(.46, "#ff942f35");
    g.addColorStop(1, "#e5792200");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  });
  const shadow = painted(128,128, (ctx, w, h) => {
    const fade = ctx.createRadialGradient(64,64,3,64,64,64);
    fade.addColorStop(0, "#080401fa");
    fade.addColorStop(.47, "#060301cc");
    fade.addColorStop(1, "#06030100");
    ctx.fillStyle = fade;
    ctx.fillRect(0,0,w,h);
  });
  return {
    shade: unlit(shadow, { transparent: true, depthWrite: false }),
    dark: new THREE.MeshLambertMaterial({ color: "#2c1c15" }),
    iron: new THREE.MeshPhongMaterial({ color: "#22302d", specular: "#858d7e", shininess: 24, ...polish, reflectivity: .036 }),
    gold: new THREE.MeshPhongMaterial({color: "#b07b40", specular: "#fff2c2", shininess: 57, ...polish, reflectivity: .36 }),
    gilt: brass,
    panels: new THREE.MeshPhongMaterial({ map: joinery, color: "#e7d1b5", specular: "#966d4a", shininess: 41, ...polish, reflectivity: .048 }),
    glass: cabinetGlass(arcade),
    wood: new THREE.MeshPhongMaterial({ map: texture("prop-console-walnut.webp"), color: "#f7b993", shininess: 32, specular: "#7e4823" }),
    marble: new THREE.MeshPhongMaterial({ map: texture("plinth-limestone.webp"), color: "#fff1e5", specular: "#635344", shininess: 26 }),
    light: unlit(null, { color: new THREE.Color(3.24,2.2,1.21) }),
    halo: unlit(glow, { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .72 }),
    finishMetal() {
      if (!hall.image?.width) return;
      envMap.image.getContext("2d")?.drawImage(hall.image,0,0,512,256);
      envMap.needsUpdate = true;
    },
  };
}

// All joinery, stonework and lamps are fixed. Batch their opaque geometry
// by material, leaving only clickable objects separate for hit testing.
export function batchArchitecture(group) {
  group.updateMatrixWorld(true);
  const batches = new Map();
  group.traverse(object => {
    if (!object.isMesh || object.isInstancedMesh || (object.material.transparent && object.material.blending !== THREE.AdditiveBlending) || object.userData.target) return;
    const key = object.material.id*2 + Number(object.castShadow);
    const batch = batches.get(key) ?? [];
    batch.push(object);
    batches.set(key, batch);
  });
  for (const batch of batches.values()) {
    const { material, castShadow, receiveShadow } = batch[0];
    if (batch.length < 2) continue;
    const indexed = batch.some(object => object.geometry.index);
    const parts = batch.map(object => {
      const source = object.geometry;
      // Instanced details such as the book covers can share their source.
      const geometry = source.clone();
      // Keep shared vertices on the vault, foliage and mouldings. Only
      // non-indexed geometry in a mixed batch needs a sequential index.
      if (indexed && !geometry.index) {
        geometry.setIndex(Array.from({ length: geometry.attributes.position.count }, (_, i) => i));
      }
      geometry.applyMatrix4(object.matrixWorld);
      object.removeFromParent();
      return geometry;
    });
    const merged = mesh(group, mergeGeometries(parts), material, 0, 0, 0);
    merged.castShadow = castShadow;
    merged.receiveShadow = receiveShadow;
    parts.forEach(part => part.dispose());
  }
}

// Repeated architectural details are modelled once at the origin. Compound
// the rigid placements with any unmerged local transforms (e.g. the glass).
export function repeatDetail(group, prototype, placements) {
  if (!placements.length) return;
  batchArchitecture(prototype);
  prototype.updateMatrixWorld(true);
  const model = new THREE.Matrix4();
  prototype.traverse(part => {
    if (!part.isMesh) return;
    const row = new THREE.InstancedMesh(part.geometry, part.material, placements.length);
    placements.forEach((transform,i) => {
      row.setMatrixAt(i, model.multiplyMatrices(transform, part.matrixWorld));
    });
    group.add(row);
  });
}

// A reflection of the upper arcade in the display glass. Evaluate the
// reflection direction in the pane's local frame, so it moves independently
// of the exhibits and intensifies at grazing angles. No extra scene pass.
function cabinetGlass(arcade) {
  return new THREE.ShaderMaterial({
    depthWrite: false, transparent: true,
    uniforms: { facade: { value: arcade } },
    vertexShader: `
      varying vec2 p;
      varying vec3 eye;
      void main() {
        p = uv;
        mat4 pane = modelMatrix;
        #ifdef USE_INSTANCING
          pane *= instanceMatrix;
        #endif
        vec4 surface = pane * vec4(position, 1.);
        eye = (cameraPosition - surface.xyz) * mat3(pane);
        gl_Position = projectionMatrix * viewMatrix * surface;
      }`,
    fragmentShader: `
      uniform sampler2D facade;
      varying vec2 p;
      varying vec3 eye;
      void main() {
        vec3 d = normalize(eye);
        float incidence = pow(1.-abs(d.z), 3.);
        vec2 a = vec2(.5 - .51 * d.x, .25 - .76 * d.y);
        vec3 image = texture2D(facade, clamp(a, .005, .995), .85).rgb;
        vec2 edge = min(p, 1.-p);
        float glint = (1. - smoothstep(0.,.005,min(edge.x,edge.y))) * .24;
        float lamp = 1. - smoothstep(.0,.19,abs(d.x + .23*d.y - .47));
        vec3 light = vec3(.058,.08,.09) + image * .87 + glint + lamp*.06;
        gl_FragColor = vec4(light, .032 + incidence*.182 + glint + .018*lamp);
        #include <colorspace_fragment>
      }`,
  });
}

export function walnut(parent, m, x, y, z, w, h) {
  return panel(parent, m.panels, x, y, z, w, h, [.002,.002,.996,.493]);
}
