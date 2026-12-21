import * as T from "three";
import { group, cyl, ball, box, ring, V, contour, bake } from "./art";
import { cloth, ripstop } from "./surface";

// Same gloves and sleeves as the weapon hands, so throwing looks like the
// same person. The fingers wrap a vertical grip centred near GRIP.
const leather = 0x292a27,
  suede = 0x3e3e34,
  fabric = 0x4d4b40,
  rubber = 0x27292a,
  GRIP = [-0.035, 0, -0.022],
  WRIST = new V(0.03, -0.1, 0.045);
function gripHand(p, tight = 1) {
  const h = group(p),
    k = tight,
    at = (x, z) => [GRIP[0] + (x - GRIP[0]) * k, GRIP[2] + (z - GRIP[2]) * k];
  ball(h, leather, 0.029, -0.014, 0.017, 0.061, 0.095, 0.077, 3);
  for (let i = 0; i < 4; i++) {
    const y = 0.058 - i * 0.042;
    contour(
      h,
      leather,
      [
        [0.044, -0.01, 0.017],
        [0.018, -0.061, 0.021],
        [-0.036, -0.077, 0.021],
        [-0.076, -0.065, 0.021],
        [-0.094, -0.028, 0.019],
        [-0.089, 0.006, 0.008],
      ].map(([x, z, w]) => {
        const [a, b] = at(x, z);
        return [a, y, b, w];
      }),
      18,
      10,
    );
    const [kx, kz] = at(-0.094, -0.037);
    box(h, suede, kx, y, kz, 0.023, 0.034, 0.042, 0.009);
  }
  contour(
    h,
    leather,
    [
      [0.018, -0.047, 0.033, 0.035],
      [-0.009, 0.022, 0.064, 0.032],
      [-0.046, 0.061, 0.068, 0.025],
      [-0.081, 0.078, 0.046, 0.023],
      [-0.093, 0.075, 0.019, 0.017],
    ],
    20,
    12,
  );
  bake(h, false, cloth);
  return h;
}
// A forearm sleeve from a fixed elbow (off screen) to the moving wrist.
function sleeve(p) {
  const o = group(p);
  cyl(o, fabric, 0, 0.49, 0, 0.073, 0.112, 1, 18);
  for (let j = 0; j < 3; j++)
    cyl(o, j === 1 ? 0x3d3b33 : rubber, 0, 0.9 + j * 0.035, 0, 0.083, 0.083, 0.034, 20);
  bake(o, false, ripstop);
  return o;
}
const up = new V(0, 1, 0);
function reachSleeve(o, elbow, wrist) {
  const d = wrist.clone().sub(elbow);
  o.position.copy(elbow);
  o.scale.set(1, d.length() / 0.95, 1);
  o.quaternion.setFromUnitVectors(up, d.normalize());
}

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
export function throwView(front) {
  const root = group(front),
    right = group(root),
    left = group(root),
    rightArm = sleeve(root),
    leftArm = sleeve(root);
  gripHand(right);
  gripHand(left, 0.55);
  // The left hand is the right hand mirrored.
  left.scale.x = -1;
  const held = [0, 1, 2].map((k) => {
    const g = grenade(k, right);
    // Seated high so the top and the pin show above the fingers.
    g.o.position.set(GRIP[0], 0.07, GRIP[2]);
    g.o.visible = false;
    return g;
  });
  root.visible = false;
  const elbowR = new V(0.42, -0.62, -0.08),
    elbowL = new V(-0.42, -0.62, -0.08),
    w = new V();
  let show = 0,
    kind = 0;
  return (state, dt) => {
    if (state) kind = state.kind;
    show = T.MathUtils.lerp(show, state ? 1 : 0, 1 - Math.exp(-dt * 14));
    root.visible = show > 0.02;
    if (!root.visible) return show;
    const t = state?.t ?? 1,
      phase = state?.phase ?? "done",
      drop = (1 - show) * 0.5;
    held.forEach((g, i) => (g.o.visible = i === kind));
    const g = held[kind];
    let r, l, rr, lr;
    if (phase === "pull") {
      // Grenade comes up in front; the left hand pinches the pin and pulls.
      const p = t / PULL,
        pulled = seg(p, 0.55, 0.85);
      r = path(p, [
        [0, 0.24, -0.55, -0.5],
        [0.35, 0.12, -0.14, -0.56],
        [1, 0.13, -0.14, -0.56],
      ]);
      l = path(p, [
        [0, -0.26, -0.55, -0.5],
        [0.45, 0.06, -0.03, -0.47],
        [0.6, 0.06, -0.03, -0.47],
        [1, -0.2, -0.12, -0.52],
      ]);
      rr = [0.35, 0.5 + Math.PI, -0.15];
      lr = [0.1, -0.3, 0.9 - 0.3 * pulled];
      g.pin.position.set(-0.024 - 0.4 * pulled, 0.07 + 0.08 * pulled, 0.05 * pulled);
      g.pin.visible = p < 0.9;
    } else if (phase === "hold") {
      // Cocked back by the shoulder, off hand out front to line up the throw.
      const bob = Math.sin(t * 3) * 0.006;
      r = new V(0.27, -0.08 + bob, -0.6);
      l = new V(-0.2, -0.12 - bob, -0.6);
      rr = [0.3, 0.3 + Math.PI, -0.25];
      // Off hand reaches forward, back of the hand up, to line up the throw.
      lr = [-1.25, 0.25, 0.15];
      g.pin.visible = false;
    } else {
      // Overarm throw: forward, release, follow through and down.
      const p = phase === "throw" ? t / THROW : 1;
      r = path(p, [
        [0, 0.27, -0.08, -0.6],
        [RELEASE / THROW, 0.08, -0.06, -0.72],
        [1, -0.06, -0.5, -0.6],
      ]);
      l = path(p, [
        [0, -0.2, -0.12, -0.6],
        [1, -0.3, -0.5, -0.45],
      ]);
      const k = seg(p, 0, 1);
      rr = [0.3 + 0.8 * k, 0.3 + Math.PI + 0.2 * k, -0.25 + 0.25 * k];
      lr = [-1.25 + 0.6 * k, 0.25, 0.15];
      g.o.visible = p < RELEASE / THROW;
      g.pin.visible = false;
    }
    right.position.copy(r).y -= drop;
    left.position.copy(l).y -= drop;
    right.rotation.set(...rr);
    left.rotation.set(...lr);
    root.updateMatrixWorld(true);
    for (const [hand, arm, elbow] of [
      [right, rightArm, elbowR],
      [left, leftArm, elbowL],
    ]) {
      w.copy(WRIST).applyMatrix4(hand.matrix);
      reachSleeve(arm, elbow.clone().setY(elbow.y - drop), w);
    }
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
