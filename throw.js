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
// Arms come from armsFor(): the player's own character, posed each frame.
export function throwView(front, armsFor) {
  const root = group(front),
    held = [0, 1, 2].map((k) => {
      const g = grenade(k, root);
      g.o.visible = false;
      // Sized to sit in a real hand.
      g.o.scale.multiplyScalar(0.78);
      return g;
    });
  root.visible = false;
  let show = 0,
    kind = 0,
    arms = null;
  const v = (x, y, z) => new V(x, y, z),
    mix = (a, b, k) => a.clone().lerp(b, k),
    hintR = v(1, -0.8, 0.2),
    hintL = v(-1, -0.8, 0.2),
    // Grenade in the fingers, palm turned in; cocked by the ear; thrown down.
    inR = [v(-0.35, 0.55, -0.75), v(-1, -0.1, 0.25)],
    upR = [v(0.05, 1, 0.15), v(-1, 0.1, -0.35)],
    outR = [v(-0.15, -0.35, -1), v(-0.3, -1, 0.1)],
    pinL = [v(0.55, 0.35, -0.75), v(0.5, -0.8, 0.1)],
    aimL = [v(0.2, 0.75, -0.6), v(0.35, 0.1, -1)];
  return (state, dt) => {
    if (state) kind = state.kind;
    show = T.MathUtils.lerp(show, state ? 1 : 0, 1 - Math.exp(-dt * 14));
    root.visible = show > 0.02;
    if (!root.visible) return show;
    const now = armsFor?.();
    if (now !== arms) {
      arms?.root.removeFromParent();
      arms = now;
      if (arms) front.add(arms.root);
    }
    const t = state?.t ?? 1,
      phase = state?.phase ?? "done",
      drop = v(0, -(1 - show) * 0.5, 0);
    held.forEach((g, i) => (g.o.visible = i === kind));
    const g = held[kind];
    let r, l, rDir, lDir, rCurl, lCurl;
    if (phase === "pull") {
      // Grenade comes up in front; the off hand pinches the pin and pulls.
      const p = t / PULL,
        pulled = seg(p, 0.55, 0.85);
      r = path(p, [
        [0, 0.24, -0.5, -0.45],
        [0.35, 0.09, -0.15, -0.46],
        [1, 0.09, -0.15, -0.46],
      ]);
      l = path(p, [
        [0, -0.26, -0.5, -0.45],
        [0.45, 0.0, -0.06, -0.44],
        [0.6, 0.0, -0.06, -0.44],
        [1, -0.17, -0.12, -0.5],
      ]);
      rDir = inR;
      lDir = pinL;
      rCurl = 0.85;
      lCurl = 0.55;
      g.pin.position.set(-0.024 - 0.4 * pulled, 0.07 + 0.08 * pulled, 0.05 * pulled);
      g.pin.visible = p < 0.9;
    } else if (phase === "hold") {
      const bob = Math.sin(t * 3) * 0.006;
      r = v(0.22, -0.03 + bob, -0.46);
      l = v(-0.2, -0.04 - bob, -0.5);
      rDir = upR;
      lDir = aimL;
      rCurl = 0.85;
      lCurl = 0.15;
      g.pin.visible = false;
    } else {
      const p = phase === "throw" ? t / THROW : 1,
        k = seg(p, 0, 1),
        out = p >= RELEASE / THROW;
      r = path(p, [
        [0, 0.22, -0.03, -0.46],
        [RELEASE / THROW, 0.07, 0.0, -0.5],
        [1, -0.04, -0.42, -0.45],
      ]);
      l = path(p, [
        [0, -0.2, -0.04, -0.5],
        [1, -0.26, -0.45, -0.4],
      ]);
      rDir = [mix(upR[0], outR[0], k), mix(upR[1], outR[1], k)];
      lDir = aimL;
      rCurl = out ? 0.15 : 0.85;
      lCurl = 0.15;
      g.o.visible = !out;
      g.pin.visible = false;
    }
    // A little further out keeps sleeves from filling the screen.
    r.multiplyScalar(1.12).add(drop);
    l.multiplyScalar(1.12).add(drop);
    if (arms) {
      arms.pose("Right", r, rDir[0], rDir[1], rCurl, hintR.clone());
      arms.pose("Left", l, lDir[0], lDir[1], lCurl, hintL.clone());
    }
    // The grenade sits against the palm, wrapped by the fingers.
    const n = rDir[1].clone().normalize();
    g.o.position.copy(r).addScaledVector(n, 0.03).addScaledVector(rDir[0].clone().normalize(), 0.012);
    g.o.rotation.set(0, 0, 0.15);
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
