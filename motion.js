import * as T from "three";
import {
  V,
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
} from "./art";
import { cloth } from "./surface";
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
  const fabric = 0x4d4b40,
    rubber = 0x27292a;
  // A flexible sleeve runs from a camera-relative elbow to the moving wrist.
  cyl(arm, fabric, 0, 0.5, 0, 0.079, 0.115, 1, 24);
  for (let j = 0; j < 10; j++) {
    const r = 0.119 - j * 0.004;
    cyl(
      arm,
      j === 8 ? ink : fabric,
      0,
      0.071 + j * 0.085,
      0,
      r - 0.007,
      r,
      0.077,
      16,
    ).rotation.z = 0.089 * Math.sin(j * 4);
  }
  cyl(arm, rubber, 0, 0.897, 0, 0.091, 0.101, 0.143, 24);
  for (let j = 0; j < 3; j++)
    cyl(
      arm,
      j === 0 ? trim : carbon,
      0,
      0.852 + j * 0.052,
      0,
      0.099,
      0.099,
      0.013,
      24,
    );
  bake(arm, false, cloth);
  ball(glove, rubber, 0, 0, 0, 0.076, 0.088, 0.136, 3);
  box(glove, fabric, -0.046, 0.009, 0, 0.064, 0.109, 0.192, 0.025);
  box(glove, ink, -0.073, 0.011, 0, 0.027, 0.081, 0.136, 0.012);
  for (let j = -2; j <= 2; j++)
    box(
      glove,
      carbon,
      -0.087,
      0.007,
      j * 0.023,
      0.006,
      0.04,
      0.009,
      0.002,
    ).rotation.x = -0.29;
  for (let j = 0; j < 2; j++)
    bar(
      glove,
      0x777168,
      new V(-0.071, 0.047, -0.072),
      new V(-0.074, 0.043, 0.072),
      0.002,
    );
  ball(glove, rubber, 0.035, -0.063, 0.012, 0.084, 0.053, 0.119, 2);
  bake(glove, false, cloth);
  // Four jointed knuckles and an opposing thumb.
  for (let j = 0; j < 4; j++) {
    const f = group(glove, -0.016, 0.045, (j - 1.5) * 0.051);
    const length = [0.086, 0.092, 0.084, 0.064][j];
    box(f, rubber, 0, length / 2, 0, 0.051, length + 0.031, 0.049, 0.019);
    box(f, fabric, -0.021, length * 0.55, 0, 0.02, length * 0.7, 0.04, 0.008);
    ball(f, rubber, 0.006, length, 0, 0.03, 0.026, 0.026);
    bake(f, false, cloth);
    let tip = group(f, 0, length, 0);
    box(tip, rubber, 0.031, 0.003, 0, 0.092, 0.046, 0.046, 0.02);
    box(tip, carbon, 0.027, 0.023, 0, 0.038, 0.011, 0.04, 0.005);
    box(tip, rubber, 0.079, -0.012, 0, 0.044, 0.052, 0.041, 0.016).rotation.z =
      0.4;
    bake(tip, false, cloth);
    fingers.push([f, tip]);
  }
  const thumb = group(glove, 0.022, -0.045, 0.086);
  box(
    thumb,
    rubber,
    0.024,
    0.04,
    0.015,
    0.082,
    0.147,
    0.063,
    0.029,
  ).rotation.z = -0.42;
  box(
    thumb,
    fabric,
    0.047,
    0.098,
    -0.013,
    0.063,
    0.056,
    0.103,
    0.023,
  ).rotation.y = -0.45;
  bake(thumb, false, cloth);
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
  stamp(
    m,
    "SB  //  " + kit[id][0].toUpperCase(),
    -0.095,
    0.067,
    -0.173,
    0.211,
    0.029,
  );
  m.userData.parts = { arm, glove, fingers, thumb, pack, led };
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
    swap * 1.4 +
    dashing * 0.089;
  const up = vertical * 0.012;
  const bob = (step * 0.014 + breathe - dip - up) * ready;
  const drift =
    (sprint * walk * 0.047 + sway + walk * 0.024 - lean * 0.026) * ready;
  const roll =
    (sprint * (0.24 + walk * 0.093) +
      walk * 0.025 -
      lean * 0.089 +
      dashing * 0.29 +
      air * 0.23 +
      impact * 0.11) *
    ready;
  if (id === 4) {
    const slash = Math.sin(kick * PI);
    m.position.set(
      0.344 - ads * 0.126 - slash * 0.47 + drift - inspect * 0.196,
      -0.241 + bob - slash * 0.051 + inspect * 0.039,
      -0.724 - slash * 0.16,
    );
    m.rotation.set(
      -0.43 - sprint * 0.55 - ads * 0.37 - slash * 0.6 - air * 0.45,
      -1.12 + inspect * 1.76,
      0.29 + slash * 1.4 + roll + inspect * 0.84,
    );
    return;
  }
  const show = lift + inspect;
  m.position.set(
    0.308 * ready + drift + show * 0.037 + pull * 0.026 + click * 0.036,
    lerp(-0.317, id === 3 ? -0.24 : -0.204, ads) +
      bob +
      lift * 0.182 +
      inspect * 0.194 -
      kick * 0.013 +
      click * 0.023,
    -0.683 +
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
      click * 0.051 -
      inspect * 0.009,
    0.132 * ready +
      sprint * (0.53 + walk * 0.071) +
      lift * 0.397 +
      inspect * 0.941 +
      pull * 0.061 +
      drift * 0.41,
    -0.035 * ready -
      lift * 0.63 +
      roll -
      swap * 2 -
      pull * 0.12 +
      inspect * (0.21 + Math.sin(time * 3) * 0.27),
  );
  const { arm, glove, fingers, thumb, pack, led } = m.userData.parts;
  led.visible = !(r > 0.083 && r < 0.523);
  pack.position.set(
    -0.151 - 0.39 * pull + 0.22 * drop,
    -0.01 - 0.77 * drop - 0.154 * pull,
    -0.201 + 0.159 * pull,
  );
  pack.rotation.set(-twist * 0.27, twist * 0.26, twist * 0.59);
  const grip = new V(-0.112, -0.05, 0)
    .applyQuaternion(pack.quaternion)
    .add(pack.position);
  glove.position.set(-0.163, -0.068, -0.501).lerp(grip, grab);
  glove.position.x -= 0.084 * Math.sin(grab * PI);
  glove.position.y -= 0.068 * Math.sin(grab * PI);
  glove.rotation.set(
    lerp(0.14, pack.rotation.x, grab),
    lerp(-0.185, pack.rotation.y, grab),
    lerp(0.102, pack.rotation.z, grab),
  );
  const flex = Math.sin(grab * PI);
  for (const [j, [f, tip]] of fingers.entries()) {
    f.rotation.z = -0.135 + flex * (0.45 + 0.042 * j);
    tip.rotation.z = -0.28 + flex * 0.91;
  }
  thumb.rotation.x = 0.09 + flex * 0.73;
  const wrist = new V(0.013, -0.036, 0.069)
    .applyQuaternion(glove.quaternion)
    .add(glove.position);
  const elbow = new V(-0.32, -0.544, -0.28)
    .sub(m.position)
    .applyQuaternion(m.quaternion.clone().invert());
  const span = wrist.sub(elbow);
  arm.position.copy(elbow);
  arm.scale.y = span.length() * 1.06;
  arm.quaternion.setFromUnitVectors(new V(0, 1, 0), span.normalize());
}

// Right-hand glove and flexible cuff for Talon.
export function bladeGlove(m, skin) {
  const palm = group(m);
  ball(palm, ink, 0.011, -0.011, 0.001, 0.091, 0.122, 0.082, 3);
  for (let i = 0; i < 4; i++) {
    const y = -0.078 + i * 0.051,
      z = 0.053 - 0.004 * Math.abs(2 - i);
    box(palm, 0x30302d, -0.027, y, z, 0.123, 0.05, 0.064, 0.022);
    box(palm, 0x3f403a, -0.077, y, z - 0.038, 0.053, 0.05, 0.084, 0.019);
    box(palm, 0x5b5549, -0.086, y, z - 0.002, 0.034, 0.033, 0.044, 0.01);
    box(palm, ink, -0.021, y, z + 0.033, 0.034, 0.04, 0.008, 0.003);
  }
  box(palm, ink, 0.035, 0.053, 0.062, 0.069, 0.117, 0.063, 0.025).rotation.z =
    0.41;
  box(palm, 0x48483c, 0.013, 0.089, 0.071, 0.075, 0.053, 0.06, 0.019);
  const cuff = group(palm, 0.018, -0.101, 0.028);
  cuff.rotation.x = -0.568;
  cyl(cuff, 0x423f38, 0, -0.148, 0, 0.081, 0.116, 0.339, 24);
  for (let j = 0; j < 5; j++)
    cyl(
      cuff,
      j === 2 ? skin[2] : ink,
      0,
      -0.04 - j * 0.02,
      0,
      0.102,
      0.104,
      0.019,
      24,
    );
  box(cuff, carbon, -0.085, -0.078, 0.026, 0.061, 0.081, 0.112, 0.017);
  box(cuff, ink, -0.11, -0.078, 0.026, 0.02, 0.062, 0.087, 0.008);
  bake(palm, false, cloth);
}
