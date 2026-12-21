import * as T from "three";
import { group, cyl, ball, box, ring, V } from "./art";

// Throwables: kind 0 frag, 1 flashbang, 2 smoke.
export const throwKinds = ["Frag grenade", "Flashbang", "Smoke grenade"];
const PULL = 0.42, // reach for the pin and pull it
  THROW = 0.46, // wind up, release and follow through
  RELEASE = 0.16; // when in the throw the grenade leaves the hand
export const throwTiming = { PULL, THROW, RELEASE };

// A grenade model; the pin ring is returned so the hand can pull it away.
export function grenade(kind, parent) {
  const o = group(parent);
  let pin;
  if (kind === 0) {
    ball(o, 0x4a5034, 0, 0, 0, 0.042, 0.05, 0.042);
    for (let i = 0; i < 3; i++)
      ring(o, 0x3c4229, 0, -0.025 + i * 0.025, 0, 0.0435, 0.004).rotation.x =
        Math.PI / 2;
    cyl(o, 0x80857f, 0, 0.056, 0, 0.016, 0.016, 0.026, 10);
    box(o, 0x6d726c, 0.018, 0.03, 0, 0.008, 0.07, 0.022).rotation.z = -0.2;
  } else {
    const body = kind === 1 ? 0x7d8482 : 0x56604c;
    cyl(o, body, 0, 0, 0, 0.032, 0.032, 0.11, 14);
    cyl(o, kind === 1 ? 0x2d2f30 : 0xc4c6b4, 0, 0.022, 0, 0.0325, 0.0325, 0.016, 14);
    if (kind === 1)
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        cyl(o, 0x2d2f30, Math.cos(a) * 0.031, -0.02, Math.sin(a) * 0.031, 0.006, 0.006, 0.002, 6).rotation.z = Math.PI / 2;
      }
    cyl(o, 0x80857f, 0, 0.065, 0, 0.014, 0.014, 0.022, 10);
    box(o, 0x6d726c, 0.02, 0.04, 0, 0.008, 0.06, 0.02).rotation.z = -0.15;
  }
  pin = group(o, -0.024, 0.07, 0);
  ring(pin, 0xb7b9b3, 0, 0, 0, 0.016, 0.003);
  return { o, pin };
}

const ease = (t) => t * t * (3 - 2 * t),
  seg = (t, a, b) => ease(T.MathUtils.clamp((t - a) / (b - a), 0, 1)),
  path = (t, points) => {
    // Smooth piecewise path through [time, x, y, z] keys.
    for (let i = 1; i < points.length; i++) {
      const [t1, ...b] = points[i];
      if (t <= t1 || i === points.length - 1) {
        const [t0, ...a] = points[i - 1],
          k = seg(t, t0, t1);
        return new V(...a).lerp(new V(...b), k);
      }
    }
  };

// First-person hands for throwing. Call every frame with the throw state;
// returns how far the gun should be lowered (0 to 1).
export function throwView(front, glove) {
  const root = group(front),
    right = group(root),
    left = group(root);
  glove(right);
  glove(left);
  const held = [0, 1, 2].map((k) => {
    const g = grenade(k, right);
    g.o.position.set(0.0, 0.11, 0.02);
    g.o.visible = false;
    return g;
  });
  root.visible = false;
  let show = 0,
    kind = 0;
  return (state, dt) => {
    if (state) kind = state.kind;
    const want = state ? 1 : 0;
    show = T.MathUtils.lerp(show, want, 1 - Math.exp(-dt * 14));
    root.visible = show > 0.02;
    if (!root.visible) return show;
    const t = state?.t ?? 1,
      phase = state?.phase ?? "done",
      drop = (1 - show) * 0.5;
    held.forEach((g, i) => (g.o.visible = i === kind));
    const g = held[kind];
    let r, l, rr, lr;
    if (phase === "pull") {
      // Grenade comes up in the right hand; the left hand takes the pin.
      const p = t / PULL;
      r = path(p, [
        [0, 0.24, -0.5, -0.5],
        [0.35, 0.17, -0.24, -0.58],
        [1, 0.18, -0.24, -0.58],
      ]);
      l = path(p, [
        [0, -0.22, -0.5, -0.5],
        [0.4, 0.1, -0.15, -0.56],
        [0.62, 0.1, -0.15, -0.56],
        [1, -0.2, -0.2, -0.5],
      ]);
      rr = [0.2, -0.3, 0.1];
      lr = [0.3, 0.6, -1.1 + 0.4 * seg(p, 0.6, 1)];
      const pulled = seg(p, 0.6, 0.85);
      g.pin.visible = true;
      g.pin.position.set(-0.024 - 0.5 * pulled, 0.07 + 0.1 * pulled, 0);
      g.pin.visible = p < 0.95;
    } else if (phase === "hold") {
      // Cocked back, off hand out front to aim.
      const bob = Math.sin(t * 3) * 0.006;
      r = new V(0.3, -0.13 + bob, -0.52);
      l = new V(-0.2, -0.17 - bob, -0.56);
      rr = [-0.5, -0.4, 0.3];
      lr = [0.5, 0.3, -1.3];
      g.pin.visible = false;
    } else {
      // Overarm throw: forward, release, follow through and down.
      const p = phase === "throw" ? t / THROW : 1;
      r = path(p, [
        [0, 0.3, -0.13, -0.52],
        [RELEASE / THROW, 0.08, -0.02, -0.72],
        [1, -0.06, -0.48, -0.6],
      ]);
      l = path(p, [
        [0, -0.2, -0.17, -0.56],
        [1, -0.26, -0.5, -0.42],
      ]);
      const k = seg(p, 0, 1);
      rr = [-0.5 + 1.3 * k, -0.4 + 0.3 * k, 0.3 - 0.4 * k];
      lr = [0.5, 0.3, -1.3 + 0.4 * k];
      g.o.visible = p < RELEASE / THROW;
      g.pin.visible = false;
    }
    right.position.copy(r).y -= drop;
    left.position.copy(l).y -= drop;
    right.rotation.set(...rr);
    left.rotation.set(...lr);
    return show;
  };
}

// Predicted flight path, matching the projectile update in the game.
export function arcPoints(from, velocity, trace, life, gravity, out) {
  const p = from.clone(),
    v = velocity.clone(),
    steps = out.length / 3 - 1,
    dt = life / steps;
  let count = 0;
  out[0] = p.x;
  out[1] = p.y;
  out[2] = p.z;
  count = 1;
  for (let i = 0; i < steps; i++) {
    const n = v.length() * dt,
      d = v.clone().normalize(),
      a = trace(p, d, n);
    p.addScaledVector(d, a);
    out[count * 3] = p.x;
    out[count * 3 + 1] = p.y;
    out[count * 3 + 2] = p.z;
    count++;
    if (a < n) return { count, end: p, hit: true };
    v.y -= gravity * dt;
  }
  return { count, end: p, hit: false };
}
