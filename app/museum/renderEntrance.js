import * as THREE from "three";
import { asset } from "./museum.js";

// Project a fixed span of the turntable. New exhibits enter behind the
// outermost visible plinth instead of reducing the space between all icons.
export function projectIcon(index, position, width, height, iconCount) {
  const offset = index - position;
  const slot = offset - Math.round(offset / iconCount) * iconCount;
  const distance = Math.abs(slot);
  const portrait = width <= .8 * height;
  const compact = width < 1.2 * height || iconCount < 5;
  const limit = Math.min(compact ? 1.5 : 2.5, iconCount / 2);
  const reveal = iconCount < 3 ? 1 : 1 - THREE.MathUtils.smoothstep(distance, limit - .5, limit);
  const angle = slot * (compact ? 1 : .555);
  const size = compact ? Math.min(.368 * width, .305 * height) : Math.min(.188 * width, .324 * height);
  const depth = 1 / (1 + (compact ? .93 : .62) * distance ** 2 / (1 + .43 * distance ** 2));
  return {
    x: width * (.5 + Math.sin(angle) * (compact ? .395 : .365)),
    y: height * ((portrait ? .716 : .74) - (1 - depth) * (compact ? .123 : .16)),
    scale: size * depth * reveal,
    visible: reveal > .01,
    depth,
    yaw: -Math.sin(angle) * .36,
  };
}

// The same bands of reflected hall light run across the polished rim and foot.
function brassMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d");
  const bands = ctx.createLinearGradient(0, 0, 256, 0);
  const stops = [
    [0, "#512605"], [.08, "#b5762e"], [.13, "#ffda87"], [.19, "#5a2d06"],
    [.26, "#8a5322"], [.33, "#efbe70"], [.365, "#fff8e1"], [.39, "#d38f3f"],
    [.45, "#814412"], [.57, "#ac6626"], [.63, "#f8b44f"], [.65, "#fffbe3"],
    [.68, "#d18a39"], [.77, "#522609"], [.88, "#bb7931"], [.92, "#ffdf9c"], [1, "#633110"],
  ];
  for (const [at, color] of stops) bands.addColorStop(at, color);
  ctx.fillStyle = bands;
  ctx.fillRect(0, 0, 256, 256);
  const sky = ctx.createLinearGradient(0, 0, 0, 256);
  sky.addColorStop(0, "#ffda8899");
  sky.addColorStop(.22, "#fff1cbd9");
  sky.addColorStop(.45, "#fbb34c00");
  sky.addColorStop(.56, "#361b081f");
  sky.addColorStop(.75, "#190c04c9");
  sky.addColorStop(1, "#eda8537a");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 256, 256);
  const matcap = new THREE.CanvasTexture(canvas);
  matcap.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshMatcapMaterial({ matcap, toneMapped: false });
}

function tileShape() {
  const edge = .5;
  const radius = .177;
  const corner = edge - radius;
  const shape = new THREE.Shape();
  shape.moveTo(-corner, -edge);
  shape.lineTo(corner, -edge);
  shape.quadraticCurveTo(edge, -edge, edge, -corner);
  shape.lineTo(edge, corner);
  shape.quadraticCurveTo(edge, edge, corner, edge);
  shape.lineTo(-corner, edge);
  shape.quadraticCurveTo(-edge, edge, -edge, corner);
  shape.lineTo(-edge, -corner);
  shape.quadraticCurveTo(-edge, -edge, -corner, -edge);
  return shape;
}

function tileFace(shape) {
  const geometry = new THREE.ShapeGeometry(shape, 20);
  const xyz = geometry.getAttribute("position");
  const uv = geometry.getAttribute("uv");
  for (let i = 0; i < xyz.count; i += 1) uv.setXY(i, xyz.getX(i) + .5, xyz.getY(i) + .5);
  return geometry;
}

function floorShadowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d");
  const fill = ctx.createRadialGradient(119, 125, 9, 130, 128, 125);
  fill.addColorStop(0, "#281407e3");
  fill.addColorStop(.62, "#3420139c");
  fill.addColorStop(1, "#3b201400");
  ctx.fillStyle = fill;
  ctx.fillRect(0, 0, 256, 256);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

export function renderEntrance(canvas, apps, onFallback) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
  } catch {
    onFallback();
    return null;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 9000);
  const ray = new THREE.Raycaster();
  const cursor = new THREE.Vector2();
  let width = 0;
  let height = 0;
  let position = 0;
  let pending = 0;
  let destroyed = false;
  let painted = false;
  const loader = new THREE.TextureLoader();
  function texture(filename) {
    const map = loader.load(asset(filename), requestPaint);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = Math.min(12, renderer.capabilities.getMaxAnisotropy());
    return map;
  }

  const brass = brassMaterial();
  const shape = tileShape();
  const frame = new THREE.ExtrudeGeometry(shape, {
    depth: .085, bevelEnabled: true, bevelThickness: .022, bevelSize: .022, bevelSegments: 5, curveSegments: 20,
  });
  const face = tileFace(shape);
  const plinth = new THREE.LatheGeometry([
    [0, 0], [.5, 0], [.522, .004], [.525, .01], [.525, .065],
    [.523, .071], [.518, .075], [.502, .08], [0, .08],
  ].map(([radius, height]) => new THREE.Vector2(radius, height)), 96);
  const shadowGeometry = new THREE.PlaneGeometry(1.65, .185);
  const shadowMap = floorShadowTexture();
  const displays = apps.map(app => {
    const shadow = new THREE.MeshBasicMaterial({
      map: shadowMap, transparent: true, depthWrite: false, toneMapped: false, opacity: .82,
    });
    const group = new THREE.Group();
    const object = new THREE.Group();
    const showsIcon = !app.previewStatus || Boolean(app.entranceIcon);
    const art = new THREE.MeshBasicMaterial({
      color: showsIcon ? "#fff8eb" : "#b78c64",
      map: showsIcon ? texture(app.entranceIcon) : null,
      toneMapped: false,
    });
    const base = new THREE.Mesh(plinth, brass);
    base.rotation.x = .102;
    base.scale.z = .91;
    const support = new THREE.Mesh(shadowGeometry, shadow);
    support.position.set(.075, -.014, -.56);
    const contact = new THREE.Mesh(shadowGeometry, shadow);
    contact.position.set(0, -.035, -.55);
    contact.scale.set(.77, .61, 1);
    contact.renderOrder = -1;
    support.renderOrder = -1;
    const shell = new THREE.Mesh(frame, brass);
    shell.position.z = -.0425;
    const artwork = new THREE.Mesh(face, art);
    artwork.position.z = .065;
    shell.userData.appId = artwork.userData.appId = app.id;
    object.add(shell, artwork);
    object.position.y = .595;
    group.add(base, object, support, contact);
    scene.add(group);
    return { group, object };
  });
  const targets = [];

  function paint() {
    pending = 0;
    if (destroyed || !width || !height) return;
    targets.length = 0;
    displays.forEach(({ group, object }, index) => {
      const pose = projectIcon(index, position, width, height, apps.length);
      group.visible = pose.visible;
      if (!pose.visible) return;
      targets.push(...object.children);
      group.position.set(pose.x - width / 2, height / 2 - pose.y + pose.scale * .049, pose.depth * width);
      group.scale.setScalar(pose.scale);
      object.rotation.y = pose.yaw;
    });
    renderer.render(scene, camera);
    painted = true;
  }

  function requestPaint() {
    if (!pending && !destroyed) pending = requestAnimationFrame(paint);
  }

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    painted = false;
    if (!width || !height) return;
    camera.left = -width / 2;
    camera.right = width / 2;
    camera.top = height / 2;
    camera.bottom = -height / 2;
    camera.position.z = Math.max(3200, width * 3);
    camera.far = Math.max(9000, width * 8);
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    requestPaint();
  }

  const size = new ResizeObserver(resize);
  size.observe(canvas);
  canvas.addEventListener("webglcontextlost", onFallback);
  resize();

  return {
    setPosition(next) {
      position = next;
      requestPaint();
    },
    pick(clientX, clientY) {
      if (!painted || destroyed) return;
      const bounds = canvas.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      cursor.set((clientX - bounds.left) / bounds.width * 2 - 1,
        1 - (clientY - bounds.top) / bounds.height * 2);
      if (Math.abs(cursor.x) > 1 || Math.abs(cursor.y) > 1) return;
      ray.setFromCamera(cursor, camera);
      return ray.intersectObjects(targets, false)[0]?.object.userData.appId;
    },
    dispose() {
      destroyed = true;
      cancelAnimationFrame(pending);
      size.disconnect();
      canvas.removeEventListener("webglcontextlost", onFallback);
      const resources = new Set();
      scene.traverse(object => {
        if (object.geometry) resources.add(object.geometry);
        if (object.material) {
          resources.add(object.material);
          if (object.material.map) resources.add(object.material.map);
        }
      });
      brass.matcap.dispose();
      resources.forEach(resource => resource.dispose());
      renderer.dispose();
    },
  };
}
