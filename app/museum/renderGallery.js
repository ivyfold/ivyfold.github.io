import * as THREE from "three";
import { lightRotunda, photographicView, shadowBooth } from "./daylight.js";
import { asset } from "./museum.js";
import { arrival, fieldOfView, mapCoordinate, wallAhead } from "./gallery-path.js";
import { buildHall } from "./hall.js";
import { materials, batchArchitecture } from "./architecture.js";
import { createExhibit } from "./exhibits.js";
import { walkControls } from "./walking.js";

export function renderGallery({ canvas, stick, marker, plan, copy, events }) {
  const compact = window.matchMedia("(pointer: coarse), (max-width: 720px)").matches;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  } catch {
    events.unavailable();
    return null;
  }
  const camera = new THREE.PerspectiveCamera(56, 1, .045, plan.radius * 3 + 22);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#2e1e17");
  const hdr = renderer.extensions.has("EXT_color_buffer_float");
  const sun = lightRotunda(scene, renderer, plan.radius, compact);
  const view = photographicView(renderer, camera, hdr, compact);
  const surfaces = new THREE.Group();
  scene.add(surfaces);
  let viewpoint = "exhibition";
  const pose = arrival(plan, viewpoint, 1);
  const ray = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const loaded = new Map();
  const displays = [];
  const loading = new THREE.LoadingManager();
  const loader = new THREE.TextureLoader(loading);
  let destroyed = false;
  let prepared = false;
  let frame = 0;
  let current = null;

  function invalidate() {
    if (prepared && !destroyed && !frame) frame = requestAnimationFrame(paint);
  }

  function texture(file, maxWidth = 1800) {
    if (loaded.has(file)) return loaded.get(file);
    if (compact) {
      const cap = file.includes("icon") ? 512 : maxWidth > 1800 ? 1536 : 1024;
      maxWidth = Math.min(maxWidth, cap);
    }
    const map = loader.load(asset(file), item => {
      if (destroyed) return;
      const image = item.image;
      if (image.width > maxWidth) {
        // Keep full resolution for the dialog and bound GPU memory on the wall.
        const thumbnail = document.createElement("canvas");
        thumbnail.width = maxWidth;
        thumbnail.height = Math.round(image.height * maxWidth / image.width);
        const ctx = thumbnail.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(image, 0, 0, thumbnail.width, thumbnail.height);
        item.image = thumbnail;
        item.needsUpdate = true;
      }
    });
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    loaded.set(file, map);
    return map;
  }
  loading.onLoad = () => {
    if (destroyed) return;
    prepared = true;
    renderer.shadowMap.needsUpdate = true;
    m.finishMetal();
    displays.forEach(display => display.update());
    invalidate();
  };
  const m = materials(texture);
  m.displayWidth = compact ? 384 : 512;
  const { floor } = buildHall(scene, surfaces, plan, m, texture, copy, hdr);
  const obstacles = plan.standards.map(({x,z}) => ({
    inverse: new THREE.Matrix4().makeTranslation(-x,0,-z),
    solid: new THREE.Box3(new THREE.Vector3(-.47, 0, -.47),new THREE.Vector3(.47, .99, .47)),
  }));
  for (const booth of plan.booths) {
    const island = new THREE.Group();
    island.position.set(booth.x, 0, booth.z);
    island.rotation.y = -booth.angle;
    surfaces.add(island);
    displays.push(createExhibit(island, m, texture, booth));
    shadowBooth(island);
    // Test the solids, not the glass. A picture on the far side of
    // a different booth must never be selectable through its partition.
    island.updateMatrixWorld();
    const { blocks, walls, cabinet } = booth.layout;
    for (const shape of blocks) {
      const { x, z, turn, height, width, depth } = shape;
      const local = new THREE.Matrix4().makeRotationY(-turn).setPosition(x, 0, z);
      // Recess the pick barrier behind the frames and the phone display.
      const front = shape === cabinet ? -.07 : depth/2 - (walls.includes(shape) ? .17 : 0);
      obstacles.push({
        inverse: local.premultiply(island.matrixWorld).invert(),
        solid: new THREE.Box3(new THREE.Vector3(-width/2, 0, -depth/2),
          new THREE.Vector3(width/2, height, front)),
      });
    }
  }
  batchArchitecture(surfaces);
  const targets = [];
  surfaces.traverse(object => { if (object.userData.target) targets.push(object); });

  const probe = new THREE.Ray(), contact = new THREE.Vector3();
  function pick(clientX, clientY) {
    const bounds = canvas.getBoundingClientRect();
    pointer.set((clientX - bounds.left) * 2 / bounds.width - 1, 1 - (clientY - bounds.top) * 2 / bounds.height);
    ray.setFromCamera(pointer, camera);
    const hit = ray.intersectObjects(targets, false)[0];
    const ground = ray.intersectObject(floor, false)[0];
    const distance = hit?.distance ?? ground?.distance;
    if (distance == null) return null;
    for (const { inverse, solid } of obstacles) {
      probe.copy(ray.ray).applyMatrix4(inverse);
      if (probe.intersectBox(solid, contact) && probe.origin.distanceTo(contact) < distance - .02) return null;
    }
    if (hit) return hit.object.userData.target;
    const { x, z } = ground.point;
    return plan.walls.every(w => x * w.nx + z * w.nz < plan.radius - .2) ? { floor: { x, z } } : null;
  }
  const walk = walkControls(canvas, stick, pose, plan, {
    invalidate() { viewpoint = null; invalidate(); },
    pick, inspect: events.inspect,
    hover(point) { canvas.dataset.hit = point ? point.floor ? "floor" : "art" : ""; },
  });

  let shown = false;
  function paint(time) {
    frame = 0;
    if (destroyed) return;
    if (walk.update(time)) invalidate();
    camera.position.set(pose.x, 1.58, pose.z);
    camera.rotation.set(pose.pitch, -pose.yaw, 0, "YXZ");
    view.draw(scene);
    if (!shown) {
      shown = true;
      events.ready();
    }
    const bay = wallAhead(plan, pose);
    if (current !== bay) {
      current = bay;
      events.facing(bay);
    }
    marker.style.left = mapCoordinate(plan, pose.x) + "%";
    marker.style.top = mapCoordinate(plan, pose.z) + "%";
    marker.style.transform = "translate(-50%, -50%) rotate(" + pose.yaw + "rad)";
  }

  function fit() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const pixelBudget = compact ? 1330000 : 2260000;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(pixelBudget / (w * h))));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = fieldOfView(camera.aspect);
    if (viewpoint) Object.assign(pose,arrival(plan,viewpoint,camera.aspect));
    camera.updateProjectionMatrix();
    view.resize();
    invalidate();
  }

  const observer = new ResizeObserver(fit);
  observer.observe(canvas);
  canvas.addEventListener("webglcontextlost", events.unavailable);
  fit();
  return {
    visit(id) {
      walk.stop();
      viewpoint = id;
      Object.assign(pose, arrival(plan, id, camera.aspect));
      canvas.dataset.hit = "";
      invalidate();
    },
    dispose() {
      destroyed = true;
      walk.dispose();
      observer.disconnect();
      cancelAnimationFrame(frame);
      canvas.removeEventListener("webglcontextlost", events.unavailable);
      const resources = new Set(loaded.values());
      scene.traverse(object => {
        if (object.geometry) resources.add(object.geometry);
        if (object.isInstancedMesh) resources.add(object);
        if (object.material && !object.isReflector) {
          resources.add(object.material);
          if (object.material.map) resources.add(object.material.map);
          if (object.material.envMap) resources.add(object.material.envMap);
        }
      });
      view.dispose();
      floor.dispose?.();
      sun.shadow.dispose();
      resources.forEach(resource => resource.dispose());
      renderer.dispose();
    },
  };
}
