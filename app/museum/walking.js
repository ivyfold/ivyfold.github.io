import { clamp } from "./gallery-path.js";
import { moveVisitor, routeTo } from "./booth-navigation.js";

const controls = new Set(["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]);
const blocked = () => document.hidden || !!document.querySelector("dialog[open]");

export function walkControls(canvas, stick, pose, plan, { invalidate, pick, inspect, hover }) {
  const abort = new AbortController();
  const pressed = new Set();
  let drag, thumb;
  let route = [];
  let sx = 0, sy = 0;
  let last = 0;

  function listen(target, name, handler, options) {
    target.addEventListener(name, handler, { signal: abort.signal, ...options });
  }

  function release() {
    thumb = null;
    sx = sy = 0;
    stick.style.removeProperty("--dx");
    stick.style.removeProperty("--dy");
  }

  function stop() {
    pressed.clear();
    drag = null;
    route = [];
    delete canvas.dataset.panning;
    release();
    last = 0;
  }

  function update(time) {
    if (blocked()) {
      stop();
      return false;
    }
    const dt = last ? clamp((time - last) / 1000, 0, .06) : .016;
    const down = (...codes) => Number(codes.some(key => pressed.has(key)));
    const turn = down("ArrowRight") - down("ArrowLeft");
    const side = down("KeyD") - down("KeyA") + sx;
    const forward = down("KeyW", "ArrowUp") - down("KeyS", "ArrowDown") - sy;
    pose.yaw += turn * dt * 1.85;
    let step = 3.55 * dt;
    if (route.length) {
      // Do not cut corners when a frame spans several short path segments.
      while (route.length && step > 0) {
        const goal = route[0];
        const x = goal.x - pose.x, z = goal.z - pose.z;
        const remaining = Math.hypot(x, z);
        if (remaining > step) {
          pose.x += x * step / remaining;
          pose.z += z * step / remaining;
          break;
        }
        pose.x = goal.x;
        pose.z = goal.z;
        route.shift();
        step -= remaining;
      }
    } else if (side || forward) {
      const scale = step / Math.max(1, Math.hypot(side, forward));
      moveVisitor(plan, pose, side * scale, forward * scale);
    }
    last = route.length || side || forward || turn ? time : 0;
    return last > 0;
  }

  function use(point) {
    if (!point) return;
    stop();
    if (point.floor) {
      route = routeTo(plan, pose, point.floor);
      invalidate();
    } else if (point.entrance) {
      window.location.hash = "entrance";
    } else inspect(point);
  }

  listen(window, "keydown", e => {
    if (blocked() || e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
    if (e.code === "Escape") stop();
    if (!controls.has(e.code)) return;
    e.preventDefault();
    route = [];
    pressed.add(e.code);
    invalidate();
  });
  listen(window, "keyup", e => pressed.delete(e.code));
  listen(window, "blur", stop);
  listen(document, "visibilitychange", stop);
  listen(document, "focusin", e => { if (e.target.closest("dialog")) stop(); });
  listen(canvas, "wheel", e => {
    if (e.ctrlKey || blocked()) return;
    e.preventDefault();
    route = [];
    const scale = e.deltaMode ? .12 : .005;
    moveVisitor(plan, pose, clamp(e.deltaX * scale, -1, 1), clamp(e.deltaY * scale, -1, 1));
    invalidate();
  }, { passive: false });
  listen(canvas, "pointerdown", e => {
    if (e.button !== 0 || drag || blocked()) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw: pose.yaw, pitch: pose.pitch };
    route = [];
    canvas.setPointerCapture(e.pointerId);
  });
  listen(canvas, "pointermove", e => {
    if (!drag) {
      if (e.pointerType === "mouse") hover(pick(e.clientX, e.clientY));
      return;
    }
    if (drag.id !== e.pointerId || blocked()) return;
    const x = e.clientX - drag.x, y = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(x, y) < 5) return;
    drag.moved = true;
    canvas.dataset.panning = "true";
    const gain = Math.PI / Math.min(870, Math.max(395, canvas.clientWidth * .75));
    pose.yaw = drag.yaw - gain * x;
    pose.pitch = clamp(drag.pitch + gain * y * .68, -1.12, 1.38);
    invalidate();
  });
  listen(canvas, "pointerup", e => {
    if (drag?.id !== e.pointerId) return;
    const tap = !drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6;
    drag = null;
    delete canvas.dataset.panning;
    if (tap && !blocked()) use(pick(e.clientX, e.clientY));
  });
  listen(canvas, "lostpointercapture", e => {
    if (drag?.id === e.pointerId) {
      drag = null;
      delete canvas.dataset.panning;
    }
  });

  function steer(e) {
    if (e.pointerId !== thumb) return;
    const rect = stick.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2, y = e.clientY - rect.top - rect.height / 2;
    const reach = rect.width * .31;
    const distance = Math.max(reach, Math.hypot(x, y));
    sx = x / distance;
    sy = y / distance;
    stick.style.setProperty("--dx", sx * reach + "px");
    stick.style.setProperty("--dy", sy * reach + "px");
    invalidate();
  }
  listen(stick, "pointerdown", e => {
    if (thumb != null || blocked()) return;
    thumb = e.pointerId;
    stick.setPointerCapture(e.pointerId);
    route = [];
    steer(e);
  });
  listen(stick, "pointermove", steer);
  for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) {
    listen(stick, name, e => { if (thumb === e.pointerId) release(); });
  }

  return { update, stop, dispose() { abort.abort(); stop(); } };
}
