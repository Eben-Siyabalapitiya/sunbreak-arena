import { supportHand } from "./glove";
import * as T from "three";
import {
  V,
  contour,
  box,
  group,
  cyl,
  ball,
  bar,
  bake,
  ink,
  carbon,
  black,
  lit,
  PI,
  kit,
  isBlade,
  holds,
  pulse,
} from "./art";
import { cloth, ripstop } from "./surface";
const { smoothstep, lerp } = T.MathUtils;
function curve(t, frames) {
  for (let i = 1; i < frames.length; i++) {
    const [start, a] = frames[i - 1],
      [end, b] = frames[i];
    if (t <= end) return lerp(a, b, smoothstep(t, start, end));
  }
  return frames.at(-1)[1];
}
function stamp(p, text, x, y, z, w, h) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#e7e2cddc";
  ctx.font = "bold 80px monospace";
  ctx.fillText(text, 4, 89, 503);
  const t = new T.CanvasTexture(c);
  t.anisotropy = 8;
  t.colorSpace = T.SRGBColorSpace;
  const m = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }),
  );
  m.position.set(x, y, z);
  m.rotation.y = -PI / 2;
  p.add(m);
}
export function rig(m, id, skin) {
  const [, base, trim, light] = skin;
  const pack = group(m),
    socket = group(m),
    glove = group(m),
    fingers = [];
  const arm = group(m);
  // Real gun models carry their own magazine, so the fictional pack stays hidden.
  pack.visible = socket.visible = false;
  const fabric = 0x4d4b40,
    rubber = 0x27292a;
  // A flexible sleeve runs from a camera-relative elbow to the moving wrist.
  cyl(arm, fabric, 0, 0.5, 0, 0.071, 0.102, 1, 32);
  for (let j = 0; j < 11; j++) {
    const r = 0.104 - j * 0.0022;
    const fold = cyl(
      arm,
      fabric,
      0,
      0.048 + j * 0.071,
      0,
      r - 0.013,
      r,
      0.095,
      24,
    );
    fold.rotation.set(0.13 * Math.sin(j * 2), 0, 0.117 * Math.cos(j));
  }
  cyl(arm, rubber, 0, 0.819, 0, 0.081, 0.09, 0.155, 24);
  cyl(arm, 0x2b2921, 0, 0.859, 0, 0.086, 0.089, 0.074, 24);
  cyl(arm, rubber, 0, 0.927, 0, 0.063, 0.076, 0.159, 24);
  for (let v of [0.829, 0.886])
    cyl(arm, trim, 0, v, 0, 0.087, 0.087, 0.008, 24);
  for (let i = 0; i < 24; i++) {
    const a = (i * PI) / 12;
    box(
      arm,
      ink,
      0.089 * Math.sin(a),
      0.858,
      0.089 * Math.cos(a),
      0.012,
      0.04,
      0.006,
      0.002,
    ).rotation.y = a;
  }
  bake(arm, false, ripstop);
  const leather = 0x292a27,
    suede = 0x3e3e34;
  const thumb = supportHand(glove, fingers);
  // The fictional flux pack is a separate rigid body with its own contact animation.
  socket.position.set(-0.102, -0.009, -0.202);
  box(socket, black, 0, 0, 0, 0.023, 0.147, 0.289, 0.01);
  for (let i = -2; i <= 2; i++)
    box(socket, trim, -0.015, 0, 0.043 * i, 0.007, 0.076, 0.017, 0.003);
  bake(socket);
  box(pack, ink, 0, 0, 0, 0.092, 0.139, 0.269, 0.015);
  box(pack, base, -0.039, 0.002, 0, 0.034, 0.123, 0.218, 0.011);
  box(pack, black, -0.057, 0.021, 0, 0.005, 0.057, 0.183, 0.003);
  for (let i = 0; i < 6; i++)
    box(
      pack,
      lit(light),
      -0.061,
      0.021,
      0.027 * (i - 2.5),
      0.005,
      0.031,
      0.013,
    ).rotation.x = 0.21;
  for (let s of [-1, 1]) {
    box(pack, trim, 0, 0, s * 0.119, 0.097, 0.142, 0.017, 0.004);
    for (let j of [-1, 1])
      cyl(
        pack,
        carbon,
        -0.049,
        j * 0.047,
        s * 0.12,
        0.007,
        0.007,
        0.008,
        6,
      ).rotation.z = PI / 2;
  }
  bake(pack);
  const led = pack.children[1];
  stamp(pack, "FLUX / 0" + (id + 1), -0.058, -0.032, 0, 0.144, 0.034);
  const hold = holds[id],
    right = group(m, 0.005, hold[3] - 0.02, hold[2]);
  ball(right, leather, 0.029, -0.014, 0.017, 0.061, 0.095, 0.077, 3);
  for (let i = 0; i < 4; i++) {
    const y = 0.058 - i * 0.042;
    contour(
      right,
      leather,
      [
        [0.044, y, -0.01, 0.017],
        [0.018, y, -0.061, 0.021],
        [-0.036, y, -0.077, 0.021],
        [-0.076, y, -0.065, 0.021],
        [-0.094, y, -0.028, 0.019],
        [-0.089, y, 0.006, 0.008],
      ],
      18,
      10,
    );
    box(right, suede, -0.094, y, -0.037, 0.023, 0.034, 0.042, 0.009);
  }
  contour(
    right,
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
  bake(right, false, cloth);
  const sleeve = group(m);
  cyl(sleeve, fabric, 0, 0.49, 0, 0.073, 0.112, 1, 18);
  for (let j = 0; j < 3; j++)
    cyl(
      sleeve,
      j === 1 ? trim : rubber,
      0,
      0.84 + j * 0.045,
      0,
      0.085,
      0.085,
      0.044,
      20,
    );
  bake(sleeve, false, ripstop);
  m.userData.parts = { arm, glove, fingers, thumb, pack, led, sleeve, right };
}
// Weapons follow their pose on a spring, like most shooters: switching
// raises the new weapon from below, shots kick it back and it settles.
function settle(m, ctx) {
  const u = m.userData,
    now = ctx.time,
    dt = Math.min(1 / 30, Math.max(0, now - (u.t ?? now))),
    target = [
      m.position.x,
      m.position.y,
      m.position.z,
      m.rotation.x,
      m.rotation.y,
      m.rotation.z,
    ];
  if (u.t === undefined || now - u.t > 0.1) {
    u.s = target.slice();
    u.s[1] -= 0.34;
    u.s[3] -= 0.75;
    u.s[5] -= 0.35;
    u.v = [0, 0, 0, 0, 0, 0];
    u.kick = ctx.kick;
  }
  u.t = now;
  if (!isBlade(ctx.id) && ctx.kick > (u.kick ?? 0) + 0.3) {
    const [, , , , power, , , , pellets] = kit[ctx.id],
      p = Math.min(2.4, Math.max(0.5, (power * pellets) / 32)) *
        (1 - 0.45 * ctx.ads);
    u.v[1] += 0.2 * p;
    u.v[2] += 1.15 * p;
    u.v[3] += 4.4 * p;
    u.v[4] += (Math.random() - 0.5) * 1.4 * p;
    u.v[5] += (Math.random() - 0.5) * 2.2 * p;
  }
  u.kick = ctx.kick;
  // Aiming stiffens the spring so the sights settle quickly.
  const k = isBlade(ctx.id) ? 1300 : lerp(240, 720, ctx.ads),
    c = 2 * Math.sqrt(k) * 0.8;
  for (let i = 0; i < 6; i++) {
    u.v[i] += (k * (target[i] - u.s[i]) - c * u.v[i]) * dt;
    u.s[i] += u.v[i] * dt;
  }
  m.position.set(u.s[0], u.s[1], u.s[2]);
  m.rotation.set(u.s[3], u.s[4], u.s[5]);
}
function along(t, keys) {
  for (let i = 1; i < keys.length; i++)
    if (t <= keys[i][0]) {
      const [t0, a] = keys[i - 1],
        [t1, b] = keys[i];
      return a.clone().lerp(b, smoothstep(t, t0, t1));
    }
  return keys.at(-1)[1].clone();
}
// The pieces of a gun that move by themselves. Guns whose ammunition is not
// visible on the model get a magazine, shell or rocket to hold instead.
function looseParts(m, id) {
  const u = m.userData;
  if (u.loose || !u.grip) return u.loose || {};
  const [, , gripZ, gripY] = holds[id],
    loose = { mag: m.getObjectByName("mag"), pump: m.getObjectByName("pump") };
  if (id === 18) {
    loose.mag = group(m, 0, gripY - 0.012, gripZ + 0.004);
    box(loose.mag, 0x25272a, 0, 0, 0, 0.022, 0.115, 0.044, 0.003);
    box(loose.mag, 0x17181a, 0, -0.058, 0, 0.027, 0.01, 0.052, 0.002);
    box(loose.mag, 0xb08a46, 0, 0.06, -0.004, 0.012, 0.01, 0.03, 0.004);
    loose.mag.rotation.x = -0.2;
    loose.spare = true;
  }
  if (id === 4) {
    const rocket = pulse();
    if (rocket) {
      loose.mag = group(m, 0, 0, -0.78);
      loose.mag.add(rocket);
      loose.spare = true;
    }
  }
  if (id === 10) {
    loose.shell = group(m);
    cyl(loose.shell, 0x8e2b22, 0, 0, -0.012, 0.0105, 0.0105, 0.05, 12).rotation.x = PI / 2;
    cyl(loose.shell, 0xb08a46, 0, 0, 0.02, 0.0112, 0.0112, 0.016, 12).rotation.x = PI / 2;
    loose.shell.visible = false;
  }
  loose.home = loose.mag?.position.clone();
  return (u.loose = loose);
}
export function animate(m, ctx) {
  const {
    id,
    reload,
    ads,
    swap,
    kick,
    phase,
    speed,
    air,
    impact,
    lean,
    sway,
    vertical,
    sprint,
    dashing,
    time,
    inspect,
  } = ctx;
  const r = reload ? 1 - reload / kit[id][5] : 0;
  const ready = 1 - ads;
  const lift = curve(r, [
    [0, 0],
    [0.16, 1],
    [0.27, 0.93],
    [0.49, 1.06],
    [0.73, 1],
    [0.79, 0.92],
    [0.84, 1],
    [1, 0],
  ]);
  const grab = curve(r, [
    [0, 0],
    [0.08, 0],
    [0.23, 1],
    [0.81, 1],
    [0.97, 0],
  ]);
  const pull = curve(r, [
    [0, 0],
    [0.24, 0],
    [0.36, 0.7],
    [0.48, 1],
    [0.58, 1],
    [0.69, 0.59],
    [0.759, 0],
  ]);
  const drop = curve(r, [
    [0, 0],
    [0.35, 0],
    [0.495, 1],
    [0.54, 1],
    [0.69, 0],
  ]);
  const twist = curve(r, [
    [0, 0],
    [0.245, 0],
    [0.4, 1],
    [0.64, 0.74],
    [0.755, 0],
  ]);
  const click = curve(r, [
    [0, 0],
    [0.726, 0],
    [0.767, 1],
    [0.821, 0],
  ]);
  const walk = Math.sin(phase) * speed,
    step = Math.cos(phase * 2) * speed;
  const breathe = Math.sin(time * 2.28) * 0.004;
  const dip =
    sprint * (0.044 + step * 0.022) +
    impact * 0.11 +
    air * 0.008 +
    dashing * 0.089;
  const up = vertical * 0.012;
  const bob = (0.033 * ctx.crouch + step * 0.014 + breathe - dip - up) * ready;
  const drift =
    (sprint * walk * 0.047 + sway + walk * 0.024 - lean * 0.026) * ready,
    rise = (ctx.swayY || 0) * ready;
  const roll =
    (sprint * (0.24 + walk * 0.093) +
      walk * 0.025 -
      lean * 0.089 +
      dashing * 0.29 +
      air * 0.23 +
      impact * 0.11) *
    ready;
  if (isBlade(id)) {
    const slash = Math.sin(kick * PI);
    if (id === 9) {
      // Carried off to the left so you can see past it; aiming raises it
      // to the middle as a guard.
      m.position.set(
        -0.42 + 0.36 * ads + drift,
        -0.47 + 0.15 * ads + bob - 0.05 * sprint,
        -1.05 + 0.05 * ads - 0.22 * slash,
      );
      m.rotation.set(
        -0.04 + 0.1 * slash,
        0.42 - 0.38 * ads,
        roll * 0.5 + 0.05 - 0.05 * ads,
      );
      settle(m, ctx);
      return;
    }
    const u = m.userData;
    if (kick > (u.swing ?? 0) + 0.3) u.side = -(u.side || -1);
    u.swing = kick;
    const t = kick > 0 ? 1 - kick : 1,
      side = u.side || 1,
      wind = curve(t, [
        [0, 0],
        [0.18, 1],
        [0.3, 0],
      ]),
      strike = curve(t, [
        [0, 0],
        [0.18, 0],
        [0.42, 1],
        [0.62, 1],
        [1, 0],
      ]);
    m.position.set(
      0.34 - ads * 0.084 + drift - inspect * 0.13 +
        side * (0.09 * wind - 0.3 * strike) + (side < 0 ? 0.12 * strike : 0),
      -0.214 + bob + rise + inspect * 0.046 + 0.06 * wind - 0.07 * strike,
      -0.698 + 0.06 * wind - 0.2 * strike,
    );
    m.rotation.set(
      -0.52 - sprint * 0.16 - ads * 0.12 - air * 0.13 + 0.25 * wind - 0.5 * strike,
      -0.53 + inspect * 1.16 + side * 0.3 * strike,
      0.38 + roll + inspect * 0.28 + side * (0.45 * wind - 0.85 * strike),
    );
    settle(m, ctx);
    return;
  }
  const show = lift + inspect;
  m.position.set(
    0.308 * ready + drift + show * 0.037 + pull * 0.026 + click * 0.036,
    lerp(
      -0.285,
      m.userData.sightY != null
        ? -m.userData.sightY
        : ctx.scoped
          ? -0.24
          : -0.204,
      ads,
    ) +
      bob +
      rise +
      lift * 0.182 +
      inspect * 0.194 -
      kick * 0.013 +
      click * 0.023,
    // Held close at the hip so the gun reads big, like most shooters.
    -0.683 +
      ready * 0.075 +
      ads * 0.196 +
      kick * 0.06 -
      0.161 * show +
      0.067 * air +
      impact * 0.063,
  );
  m.rotation.set(
    0.048 * ready -
      sprint * (0.127 + step * 0.043) +
      kick * 0.056 +
      lift * 0.07 +
      up * 0.8 -
      air * 0.16 +
      impact * 0.081 +
      rise * 2.2 +
      click * 0.051 -
      inspect * 0.009,
    0.132 * ready +
      sprint * (0.53 + walk * 0.071) +
      lift * 0.16 +
      inspect * 0.941 +
      pull * 0.061 +
      drift * 0.41,
    -0.035 * ready -
      lift * 0.42 +
      roll -
      0 -
      pull * 0.12 +
      inspect * (0.21 + Math.sin(time * 3) * 0.27),
  );
  // Pistols sit higher and more central at the hip.
  if (id === 18) {
    m.position.x -= 0.07 * ready;
    m.position.y += 0.115 * ready;
    m.position.z += 0.04 * ready;
  }
  // Deep stocks would fill the view when aiming; hold those further out.
  m.position.z -= ({ 12: 0.09, 13: 0.14 }[id] || 0) * ads;
  settle(m, ctx);
  const { arm, glove, fingers, thumb, pack, led } = m.userData.parts;
  led.visible = !(r > 0.083 && r < 0.523);
  pack.position.set(
    -0.151 - 0.39 * pull + 0.22 * drop,
    -0.01 - 0.77 * drop - 0.154 * pull,
    -0.201 + 0.159 * pull,
  );
  pack.rotation.set(-twist * 0.27, twist * 0.26, twist * 0.59);
  const grip = new V(0.052, 0.019, 0)
    .applyQuaternion(pack.quaternion)
    .add(pack.position);
  // The support hand's reload path, in the gun's own space: to the magazine,
  // down out of view with it, back up with a fresh one, seat it and return.
  // The shotgun feeds shells into its loading port, then racks the pump.
  const [holdZ, , gripZ, gripY] = holds[id];
  const holdY = m.userData.grip?.support[0] ?? -0.04;
  const rest = new V(0, holdY, holdZ);
  let hand = rest;
  const u = m.userData,
    loose = looseParts(m, id),
    at = (x, y, z) => new V(x, y, z);
  // Shots work the shotgun's pump a moment later, hand and all.
  if (kick > (u.pumpKick ?? 0) + 0.3) u.pumpAt = time;
  u.pumpKick = kick;
  let rack = curve(time - (u.pumpAt ?? -9), [[0, 0], [0.16, 0], [0.29, 1], [0.33, 1], [0.5, 0]]);
  let held = 0,
    out = null;
  if (r > 0 && id === 10) {
    // Shells go in one at a time from below, then the pump is racked.
    const port = at(0, -0.075, -0.13),
      low = at(-0.05, -0.24, -0.05),
      keys = [[0, rest], [0.08, low]];
    for (let i = 0; i < 4; i++)
      keys.push([0.16 + i * 0.17, port], [0.19 + i * 0.17, port], [0.25 + i * 0.17, low]);
    keys.splice(-1, 1, [0.8, rest]);
    hand = along(r, keys);
    held = curve(r, [[0, 0], [0.08, 1], [0.7, 1], [0.8, 0]]);
    rack = Math.max(rack, curve(r, [[0, 0], [0.83, 0], [0.88, 1], [0.9, 1], [0.96, 0]]));
    const beat = (r - 0.08) / 0.17;
    if (loose.shell) {
      loose.shell.visible = beat > 0 && r < 0.7 && beat % 1 < 0.6;
      loose.shell.position.copy(hand).add(at(0.01, 0.028, -0.03));
    }
  } else if (r > 0) {
    // Grab the magazine, pull it clear, bring a fresh one up, seat it.
    const box = u.grip?.mag,
      grab =
        id === 18
          ? at(0, gripY - 0.075, gripZ + 0.02)
          : id === 4
            ? at(0, -0.02, -1.0)
            : box
              ? at((box.min.x + box.max.x) / 2, id === 15 ? box.max.y : lerp(box.min.y, box.max.y, 0.38), (box.min.z + box.max.z) / 2)
              : at(0, gripY, gripZ - 0.12),
      clear = id === 15 ? at(-0.05, 0.1, 0.02) : id === 4 ? at(0, 0, -0.16) : at(-0.01, -0.13, 0.03),
      away = id === 15 ? at(-0.3, -0.1, 0.1) : id === 4 ? at(-0.2, -0.3, 0.1) : at(-0.12, -0.36, 0.1);
    out = along(r, [
      [0, at(0, 0, 0)],
      [0.16, at(0, 0, 0)],
      [0.27, clear],
      [0.38, away],
      [0.46, away],
      [0.57, clear],
      [0.67, at(0, id === 15 ? 0.006 : -0.012, 0)],
      [0.7, at(0, id === 15 ? 0.006 : -0.012, 0)],
      [0.73, at(0, 0, 0)],
      [1, at(0, 0, 0)],
    ]);
    held = curve(r, [[0, 0], [0.14, 1], [0.76, 1], [0.92, 0]]);
    hand = rest.clone().lerp(grab.clone().add(out), held);
  }
  if (loose.pump) {
    loose.pump.position.z = 0.085 * rack;
    if (rack) hand = hand.clone().add(at(0, 0, 0.085 * rack * (1 - held)));
  }
  if (loose.mag) {
    loose.mag.position.copy(loose.home);
    if (out) loose.mag.position.add(out);
    // Spares that live out of sight only show while they are in the hand.
    if (loose.spare) loose.mag.visible = r > (id === 4 ? 0.4 : 0.16) && r < 0.735;
  }
    flex = Math.sin(held * PI);
  glove.position.copy(hand);
  // The real arms follow the same path: offset from rest, and how open.
  m.userData.handAt = hand;
  m.userData.held = held;
  glove.rotation.set(0.35 * held, 0.1 * held, -0.25 * held);
  for (const [j, [seg, tip]] of fingers.entries()) {
    const opening = Math.max(0, Math.sin(Math.PI * held ** (1 + j * 0.14)));
    seg.rotation.z = -0.041 - opening * 0.38 + held * 0.38;
    seg.rotation.y = 0.031 * (j - 1.5) + opening * (1.5 - j) * 0.088;
    tip.rotation.z = held * 0.476 - opening * 0.94 + 0.022 * j;
  }
  thumb.rotation.x = 0.12 * flex;
  thumb.rotation.z = 0.32 * flex - 0.14 * held;
  const sleeve = m.userData.parts.sleeve;
  const start = new V(0.415, -0.528, -0.162)
    .sub(m.position)
    .applyQuaternion(m.quaternion.clone().invert());
  const axis = m.userData.parts.right.position
    .clone()
    .add(new V(0.063, -0.047, 0.063))
    .sub(start);
  sleeve.position.copy(start);
  sleeve.scale.y = axis.length();
  sleeve.quaternion.setFromUnitVectors(new V(0, 1, 0), axis.normalize());
  const wrist = new V(-0.162, -0.162, 0.091)
    .applyQuaternion(glove.quaternion)
    .add(glove.position);
  const elbow = new V(-0.32, -0.48, -0.206)
    .sub(m.position)
    .applyQuaternion(m.quaternion.clone().invert());
  const span = wrist.sub(elbow);
  arm.position.copy(elbow);
  arm.scale.y = span.length() * 1.049;
  arm.quaternion.setFromUnitVectors(new V(0, 1, 0), span.normalize());
}

// Curl the fingers around the shared grip axis, with the thumb across the index finger.
export function bladeGlove(m, skin) {
  const palm = group(m, 0, -0.018, 0);
  palm.scale.setScalar(0.9);
  m.userData.fist = palm;
  ball(palm, ink, 0.033, -0.021, 0.001, 0.067, 0.108, 0.084, 3);
  for (let i = 0; i < 4; i++) {
    const y = [-0.073, -0.029, 0.019, 0.068][i],
      width = [0.021, 0.024, 0.025, 0.024][i],
      x = [-0.055, -0.063, -0.067, -0.062][i];
    contour(
      palm,
      0x302f2c,
      [
        [0.057, y - 0.01, 0.012, width],
        [0.025, y, 0.055, width * 1.13],
        [-0.018, y + 0.003, 0.058, width * 1.08],
        [x, y, 0.034, width],
        [x - 0.006, y, -0.013, width * 0.96],
        [-0.044, y, -0.046, width * 0.87],
        [-0.008, y, -0.055, width * 0.73],
        [0.003, y, -0.051, 0.004],
      ],
      22,
      14,
    );
    contour(
      palm,
      0x1d1d1c,
      [
        [x - 0.019, y, 0.014, 0.003],
        [x - 0.012, y, 0.047, width * 0.7],
        [-0.03, y + 0.002, 0.073, width * 0.82],
        [0.003, y, 0.078, width * 0.61],
        [0.018, y, 0.07, 0.002],
      ],
      12,
      10,
    );
    contour(
      palm,
      0x524d42,
      [
        [x - 0.013, y - 0.011, 0.051, 0.001],
        [x - 0.009, y, 0.057, 0.0017],
        [x - 0.013, y + 0.011, 0.051, 0.001],
      ],
      6,
      6,
    );
  }
  contour(
    palm,
    0x383733,
    [
      [0.063, -0.055, 0.025, 0.018],
      [0.059, -0.008, 0.063, 0.034],
      [0.039, 0.045, 0.075, 0.034],
      [0.009, 0.079, 0.075, 0.029],
      [-0.028, 0.083, 0.069, 0.025],
      [-0.053, 0.059, 0.065, 0.021],
      [-0.058, 0.048, 0.06, 0.005],
    ],
    20,
    14,
  );
  contour(palm, ink, [
    [0.049, 0.019, 0.093, 0.006],
    [0.033, 0.056, 0.103, 0.014],
    [0.008, 0.08, 0.099, 0.005],
  ]);
  const cuff = group(palm, 0.018, -0.101, 0.028);
  cuff.rotation.x = -0.53;
  cyl(cuff, 0x423f38, 0, -0.148, 0, 0.081, 0.116, 0.339, 24);
  for (let j = 0; j < 5; j++)
    cyl(
      cuff,
      j === 2 ? skin[2] : ink,
      0,
      -0.04 - j * 0.02,
      0,
      0.088,
      0.092,
      0.019,
      24,
    );
  box(cuff, carbon, -0.085, -0.078, 0.026, 0.061, 0.081, 0.112, 0.017);
  box(cuff, ink, -0.11, -0.078, 0.026, 0.02, 0.062, 0.087, 0.008);
  bake(palm, false, cloth);
}
