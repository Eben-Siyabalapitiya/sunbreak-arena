import { metal, project } from "./surface";
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import packData from "./assets/guns/pack7.glb";
import extraData from "./assets/guns/extra.glb";
export const PI = Math.PI,
  V = T.Vector3,
  ink = 0x232529,
  carbon = 0x424344,
  black = 0x121417,
  white = 0xf5fbff,
  ice = 0xa9bdd4,
  red = 0xff4922,
  cyan = 0x26faff;
// Real-world finishes: body, trim, and a dim accent instead of bright glow.
export const skins = [
  ["Graphite", 0x3a3d3f, 0x2b2d2f, 0x5a5d60],
  ["Olive Drab", 0x3d4232, 0x2a2c26, 0x55594a],
  ["Desert Tan", 0x6b604c, 0x3a3833, 0x6e6656],
  ["Slate", 0x2f3a40, 0x22282c, 0x4c5a62],
  ["Bronze", 0x262626, 0x6d5f48, 0x7a6a4e],
];
// name, type, magazine, fire delay, damage, reload, zoom, spread, pellets
export const kit = [
  ["KR-21", "Assault rifle", 30, 0.092, 26, 1.4, 1.48, 0.014, 1],
  ["Vanta-9", "Submachine gun", 30, 0.064, 19, 1.2, 1.3, 0.024, 1],
  ["Whisper", "Suppressed marksman", 20, 0.16, 42, 1.6, 2, 0.009, 1],
  ["Warden", "Marksman rifle", 10, 0.5, 95, 1.85, 3.4, 0.005, 1],
  ["Comet", "RPG · blast radius", 3, 0.76, 118, 2, 1.3, 0.008, 1],
  ["Tanto", "Quick blade", 0, 0.31, 56, 0, 1.08, 0, 1],
  ["Cyclone", "Spiral blade", 0, 0.44, 82, 0, 1.08, 0, 1],
  ["Falcon", "Field blade", 0, 0.38, 69, 0, 1.08, 0, 1],
  ["Hawk", "Heavy axe", 0, 0.67, 128, 0, 1.08, 0, 1],
  ["Bastion", "Shield · frontal guard", 0, 0.64, 74, 0, 1.06, 0, 1],
  ["Tempest", "Pump shotgun", 7, 0.72, 15, 1.9, 1.25, 0.075, 9],
  ["KV-47", "Assault rifle", 30, 0.1, 31, 1.55, 1.45, 0.017, 1],
  ["Strider", "Assault rifle", 30, 0.094, 27, 1.5, 1.5, 0.013, 1],
  ["Hornet", "Submachine gun", 30, 0.075, 21, 1.25, 1.3, 0.02, 1],
  ["Vex", "Submachine gun", 25, 0.055, 17, 1.3, 1.25, 0.025, 1],
  ["Pike", "Submachine gun", 50, 0.067, 18, 1.85, 1.3, 0.022, 1],
  ["Gorgon", "Light machine gun", 100, 0.082, 25, 3.3, 1.4, 0.022, 1],
  ["Titan .50", "Anti-materiel sniper", 5, 0.95, 150, 2.5, 4.5, 0.004, 1],
  ["Raptor .44", "Heavy pistol", 7, 0.33, 48, 1.3, 1.2, 0.012, 1],
];
// Which gunshot sample each weapon plays.
export const voice = (id) =>
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 0, 0, 1, 1, 1, 0, 3, 2][id];
export const isBlade = (id) => kit[id][2] === 0;
// Where the hands sit on each real gun: support hand z and height change,
// pistol grip z and height (game units, measured from the model profiles).
// Support-hand z and the pistol grip's centre (z, y), read off each model.
export const holds = [
  [-0.36, 0, -0.012, -0.115],
  [-0.27, 0, 0.078, -0.14],
  [-0.34, 0, -0.062, -0.105],
  [-0.36, 0, 0.002, -0.12],
  [-0.17, 0, 0.026, -0.14],
];
holds[10] = [-0.38, 0, 0.045, -0.06];
holds.push(
  [-0.36, 0, 0, -0.125],
  [-0.34, 0, 0.034, -0.125],
  [-0.3, 0, -0.005, -0.12],
  [-0.24, 0, 0.026, -0.045],
  [-0.115, 0, -0.012, -0.07],
  [-0.4, 0, -0.022, -0.115],
  [-0.42, 0, 0.025, -0.12],
  [-0.03, 0, -0.012, -0.095],
);
// Moving and removable pieces of each model, as z and y ranges: the magazine
// comes out on reload, the pump slides, and built-in scopes or grips that
// would collide with fitted optics and hands come off.
const pieces = {
  0: { mag: [-0.25, -0.13, -0.23, -0.055] },
  1: { mag: [-0.15, -0.055, -0.36, -0.09] },
  2: { mag: [-0.312, -0.198, -0.172, -0.035] },
  3: { mag: [-0.235, -0.1, -0.2, -0.078], cut: [[-0.37, -0.29, -0.17, -0.02], [-0.4, 0.09, 0.015, 0.2, 0.06]] },
  4: { cut: [[-0.38, -0.03, -0.02, 0.135, 0.07]] },
  10: { pump: [-0.51, -0.24, -0.07, 0.002] },
  11: { mag: [-0.29, -0.12, -0.25, -0.02] },
  12: { mag: [-0.2, -0.09, -0.245, -0.065] },
  13: { mag: [-0.265, -0.148, -0.265, -0.01] },
  14: { mag: [-0.185, -0.05, -0.3, -0.12] },
  15: { mag: [-0.18, 0.16, 0.008, 0.05] },
  16: { mag: [-0.32, -0.16, -0.215, -0.04] },
  18: {},
  17: { mag: [-0.275, -0.085, -0.21, -0.02], cut: [[-0.43, 0.07, 0.025, 0.14, 0.05]] },
};
// These had a scope moulded on and no iron sights of their own.
export const noIrons = new Set([3, 4, 17]);
// Rail heights where a wide iron-sight base would fool the measurement.
// Eye height through flip-up iron sights that stand well above the rail.
const ironLine = { 1: 0.089, 12: 0.1, 13: 0.062, 14: 0.093 };
const rails = { 1: 0.041, 3: 0.046, 12: 0.062, 14: 0.063 };
export const optics = [
  ["Reflex", 1.25],
  ["Halo", 1.5],
  ["Delta", 1.8],
  ["Prism", 2.5],
  ["Ranger", 3.4],
  ["Horizon", 5],
  // Last: no optic, just the gun's own iron sights.
  ["Iron sights", 1.1],
];
export const IRON = 6;
export const factory = [1, 0, 2, 4, 0, 0, 0, 0, 0, 0, 6, 0, 1, 0, 0, 0, 1, 5, 6];
const mats = new Map(),
  geos = new Map();
export function mat(c) {
  if (c.isMaterial) return c;
  if (!mats.has(c))
    mats.set(
      c,
      new T.MeshStandardMaterial({
        color: c,
        roughness: 0.65,
        metalness: 0.09,
      }),
    );
  return mats.get(c);
}
export function lit(c) {
  let k = "l" + c;
  if (!mats.has(k)) mats.set(k, new T.MeshBasicMaterial({ color: c }));
  return mats.get(k);
}
export function group(p, x = 0, y = 0, z = 0) {
  let o = new T.Group();
  o.position.set(x, y, z);
  p?.add(o);
  return o;
}
export function mesh(p, g, c, x, y, z) {
  let m = new T.Mesh(g, mat(c));
  m.position.set(x, y, z);
  p.add(m);
  return m;
}
function geo(k, f) {
  if (!geos.has(k)) geos.set(k, f());
  return geos.get(k);
}
export function box(p, c, x, y, z, a, b, d, r = 0) {
  if (r)
    return mesh(
      p,
      geo([a, b, d, r].join(), () => new RoundedBoxGeometry(a, b, d, 1, r)),
      c,
      x,
      y,
      z,
    );
  let m = mesh(
    p,
    geo("box", () => new T.BoxGeometry()),
    c,
    x,
    y,
    z,
  );
  m.scale.set(a, b, d);
  return m;
}
export function cyl(p, c, x, y, z, a, b, h, n = 12) {
  let m = mesh(
    p,
    geo("c" + [n, a / b], () => new T.CylinderGeometry(a / b, 1, 1, n)),
    c,
    x,
    y,
    z,
  );
  m.scale.set(b, h, b);
  return m;
}
export function ball(p, c, x, y, z, a, b, d, n = 1) {
  let m = mesh(
    p,
    geo("s" + n, () => new T.IcosahedronGeometry(1, n)),
    c,
    x,
    y,
    z,
  );
  m.scale.set(a, b, d);
  return m;
}
export function tube(p, c, x, y, z, r, h, n = 12) {
  let o = cyl(p, c, x, y, z, r, r, h, n);
  o.rotation.x = PI / 2;
  return o;
}
export function bar(p, c, a, b, r) {
  let d = b.clone().sub(a),
    v = a.clone().add(b).multiplyScalar(0.5),
    o = cyl(p, c, v.x, v.y, v.z, r, r, d.length(), 6);
  o.quaternion.setFromUnitVectors(new V(0, 1, 0), d.normalize());
  return o;
}
export function ring(p, c, x, y, z, r, w) {
  return mesh(p, new T.TorusGeometry(r, w, 6, 64), c, x, y, z);
}
const batches = [
  new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.68,
    metalness: 0.085,
  }),
  new T.MeshBasicMaterial({ vertexColors: true }),
];
export function bake(p, shadow = false, surface = metal) {
  p.updateWorldMatrix(true, true);
  const inv = p.matrixWorld.clone().invert(),
    lists = [[], []];
  p.traverse((o) => {
    if (!o.isMesh || o.material.map) return;
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    let n = g.attributes.position.count,
      colors = new Float32Array(n * 3),
      c = o.material.color;
    for (let i = 0; i < n; i++) c.toArray(colors, i * 3);
    g.setAttribute("color", new T.BufferAttribute(colors, 3));
    project(g);
    lists[+!!o.material.isMeshBasicMaterial].push(g);
  });
  p.clear();
  lists.forEach((l, i) => {
    if (l.length) {
      let o = mesh(p, mergeGeometries(l), i ? batches[i] : surface, 0, 0, 0);
      o.castShadow = shadow && !i;
      o.receiveShadow = true;
    }
  });
  return p;
}
// Real gun models: "Weapon Pack of 10/100 Part 7" by OBUR Games (CC BY 4.0).
const modelNames = [
  "Korean_K2",
  "ARP-9",
  "VSS_Vintorez",
  "HK_G28",
  "MK_153_SMAW",
  "Kabar_Tanto",
  "M48_Cyclone",
  "M48_Falcon",
  "SOG_HAWK",
  "Riot_Shield",
  "MK_153_SMAW_Rocket",
];
let models = null;
// Mute the packs' bright palette toward real gunmetal and furniture.
function tone(scene) {
  scene.traverse((m) => {
    const t = m.material?.map;
    if (!t || t.userData.toned) return;
    t.userData.toned = true;
    const c = document.createElement("canvas");
    c.width = t.image.width;
    c.height = t.image.height;
    const x = c.getContext("2d");
    x.filter = "saturate(0.3) brightness(0.72)";
    x.drawImage(t.image, 0, 0);
    t.image = c;
    t.needsUpdate = true;
  });
}
const pending = [];
new GLTFLoader().parse(
  packData.buffer.slice(
    packData.byteOffset,
    packData.byteOffset + packData.byteLength,
  ),
  "",
  (gltf) => {
    tone(gltf.scene);
    models = modelNames.map((n, i) => {
      const o = fitModel(gltf.scene.getObjectByName(n), i < 5 ? i : -1);
      if (i < 5 || i === 10) return o;
      const frame = new T.Group();
      frame.add(o);
      o.rotation.x = i === 8 ? 0 : Math.PI / 2;
      if (i === 9) o.rotation.y = Math.PI / 2;
      const bounds = new T.Box3().setFromObject(frame, true);
      const size = bounds.getSize(new V()),
        // The shield lies flat in the pack, so size it by its longest side.
        scale =
          [0.65, 0.72, 0.64, 0.82, 1.1][i - 5] /
          (i === 9 ? Math.max(size.x, size.y, size.z) : size.y);
      o.position.copy(bounds.getCenter(new V())).multiplyScalar(-1);
      // Center the actual handle in the fist. The curved blade has an
      // asymmetric finger ring and a tip offset well below its grip.
      o.position.y += [0.19, 0.205, 0.115, 0.205, 0][i - 5] / scale;
      if (i === 7) o.position.z -= 0.102 / scale;
      if (i === 8) o.position.z -= 0.015 / scale;
      if (i !== 9) frame.rotation.y = i === 7 ? -0.72 : -0.52;
      // Stand the shield up, handle toward the holder.
      if (i === 9) frame.rotation.x = PI / 2;
      frame.scale.setScalar(scale);
      return frame;
    });
    if (extras) pending.splice(0).forEach((f) => f());
  },
  (e) => console.error("Gun models failed to load", e),
);
// More real guns: "Weapon Pack of 10/100" Parts 1, 2, 3, 6 and 8 by OBUR Games
// (CC BY 4.0). Kit id: node name, real length in game units, stock end z.
const extraNames = {
  10: ["Remington870", 1.27, 0.343],
  11: ["AK-47", 1.06, 0.343],
  12: ["FN_SCAR_L", 1.07, 0.343],
  13: ["HK_MP5", 0.82, 0.343],
  14: ["KrissVector", 0.74, 0.343],
  15: ["FN_P90", 0.6, 0.343],
  16: ["PKM", 1.25, 0.343],
  17: ["Barret_M82A1", 1.73, 0.42],
  18: ["Desert_Eagle", 0.33, 0.05],
};
let extras = null;
new GLTFLoader().parse(
  extraData.buffer.slice(
    extraData.byteOffset,
    extraData.byteOffset + extraData.byteLength,
  ),
  "",
  (gltf) => {
    tone(gltf.scene);
    extras = {};
    for (const [id, [n, length, rear]] of Object.entries(extraNames))
      extras[id] = fitModel(gltf.scene.getObjectByName(n), +id, length, rear);
    if (models) pending.splice(0).forEach((f) => f());
  },
  (e) => console.error("Extra gun models failed to load", e),
);
// The pack's guns point along +x with the magazine toward -z; the game's guns
// point along -z with +y up, the stock ending at z = 0.343 and the bore at y = 0.
// Sorts a model's triangles into its loose parts by connected surface, so the
// magazine and pump become separate pieces that can move.
function carve(holder, id) {
  const rules = pieces[id];
  if (!rules) return;
  const v = new V(),
    up = new Map(),
    root = (k) => {
      while (up.get(k) !== k) {
        up.set(k, up.get(up.get(k)));
        k = up.get(k);
      }
      return k;
    },
    list = [];
  holder.updateMatrixWorld(true);
  holder.traverse((m) => m.isMesh && list.push(m));
  const work = list.map((m) => {
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    g.applyMatrix4(m.matrixWorld);
    const p = g.attributes.position,
      keys = [];
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const k = Math.round(v.x * 4000) + "," + Math.round(v.y * 4000) + "," + Math.round(v.z * 4000);
      if (!up.has(k)) up.set(k, k);
      keys.push(k);
      if (i % 3) {
        const a = root(keys[i - 1]),
          b = root(k);
        if (a !== b) up.set(b, a);
      }
    }
    return { m, g, keys };
  });
  const bounds = new Map();
  for (const { g, keys } of work)
    keys.forEach((k, i) => {
      const r = root(k);
      if (!bounds.has(r)) bounds.set(r, new T.Box3());
      bounds.get(r).expandByPoint(v.fromBufferAttribute(g.attributes.position, i));
    });
  const inside = (b, [z0, z1, y0, y1, reach = -9]) =>
    b.min.z > z0 && b.max.z < z1 && b.min.y > y0 && b.max.y < y1 && b.max.y > reach;
  const kind = new Map();
  for (const [r, b] of bounds)
    kind.set(
      r,
      rules.cut?.some((c) => inside(b, c))
        ? "cut"
        : rules.mag && inside(b, rules.mag)
          ? "mag"
          : rules.pump && inside(b, rules.pump)
            ? "pump"
            : "body",
    );
  holder.clear();
  for (const name of ["body", "mag", "pump"]) {
    const part = new T.Group();
    part.name = name;
    for (const { m, g, keys } of work) {
      const pick = [];
      for (let i = 0; i < keys.length; i += 3)
        if (kind.get(root(keys[i])) === name) pick.push(i, i + 1, i + 2);
      if (!pick.length) continue;
      const out = new T.BufferGeometry();
      for (const [key, a] of Object.entries(g.attributes)) {
        const n = a.itemSize,
          data = new Float32Array(pick.length * n);
        pick.forEach((i, j) => {
          for (let c = 0; c < n; c++) data[j * n + c] = a.getComponent(i, c);
        });
        out.setAttribute(key, new T.BufferAttribute(data, n));
      }
      const o = new T.Mesh(out, m.material);
      o.userData.shared = true;
      o.castShadow = m.castShadow;
      part.add(o);
    }
    if (part.children.length) holder.add(part);
  }
}
function fitModel(node, id, length, rear = 0.343) {
  const holder = new T.Group(),
    inner = node.clone();
  inner.position.set(0, 0, 0);
  inner.quaternion.identity();
  inner.scale.set(1, 1, 1);
  holder.add(inner);
  let s = 1.18 / 40.85;
  if (length) {
    const size = new T.Box3().setFromObject(inner, true).getSize(new V());
    s = length / size.x;
  }
  inner.applyMatrix4(
    new T.Matrix4()
      .makeBasis(new V(0, 0, -1), new V(-1, 0, 0), new V(0, 1, 0))
      .multiply(new T.Matrix4().makeScale(s, s, s)),
  );
  holder.updateMatrixWorld(true);
  const box = new T.Box3().setFromObject(holder, true),
    v = new V();
  let lo = Infinity,
    hi = -Infinity,
    left = Infinity,
    right = -Infinity;
  holder.traverse((m) => {
    if (!m.isMesh) return;
    m.userData.shared = true;
    const p = m.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld);
      if (v.z < box.min.z + 0.04) {
        lo = Math.min(lo, v.y);
        hi = Math.max(hi, v.y);
        left = Math.min(left, v.x);
        right = Math.max(right, v.x);
      }
    }
  });
  inner.position.add(new V(-(left + right) / 2, -(lo + hi) / 2, rear - box.max.z));
  holder.updateMatrixWorld(true);
  carve(holder, id);
  // The rail is the top of the receiver's wide body along the back of the
  // gun. Iron-sight posts are narrow, so they don't count.
  const NZ = 12,
    NY = 60,
    width = Array.from({ length: NZ }, () => new Float32Array(NY));
  holder.traverse((m) => {
    if (!m.isMesh) return;
    const p = m.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld);
      const bz = Math.floor((v.z + 0.22) / 0.02),
        by = Math.floor(v.y / 0.004);
      if (bz >= 0 && bz < NZ && by >= 0 && by < NY)
        width[bz][by] = Math.max(width[bz][by], Math.abs(v.x));
    }
  });
  const tops = width.map((w) => {
    for (let y = NY - 1; y >= 0; y--) if (w[y] > 0.016) return (y + 1) * 0.004;
    return -Infinity;
  });
  const top = rails[id] ?? Math.max(...tops.filter(isFinite), 0.02);
  holder.userData.rail = Math.min(0.13, top);
  // Mount over the flattest stretch near the middle of the receiver.
  let best = 7;
  for (let b = 0; b < NZ; b++)
    if (Math.abs(tops[b] - top) < 0.013 && Math.abs(b - 7) < Math.abs(best - 7)) best = b;
  holder.userData.railZ = -0.22 + (best + 0.5) * 0.02;
  return holder;
}
export function pulse() {
  return models?.[10].clone();
}
export function gun(id, skin, detail = true, optic = factory[id], finish = -1) {
  if (extraNames[id]) {
    const o = group(),
      add = () => extras && dress(o, id, extras[id], skin, optic, finish, detail);
    extras ? add() : pending.push(add);
    return o;
  }
  if (id < modelNames.length) {
    const o = group(),
      add = () => dress(o, id, models[id], skin, optic, finish, detail);
    models ? add() : pending.push(add);
    return o;
  }
  const [, a, b, h] = skin,
    l = lit(h),
    o = group(),
    r = detail ? 0.009 : 0;
  const B = (...args) => box(o, ...args),
    C = (...args) => tube(o, ...args);
  if (isBlade(id)) {
    cyl(o, black, 0, 0, 0, 0.042, 0.042, 0.36);
    for (let j = -3; j <= 3; j++)
      cyl(o, j === -3 ? b : carbon, 0, j * 0.052, 0, 0.045, 0.045, 0.025);
    B(a, 0, 0.19, 0, 0.09, 0.06, 0.25, r);
    B(b, 0, 0.23, 0, 0.06, 0.028, 0.2);
    for (let i of [-1, 1]) {
      B(ink, 0, 0.182, 0.098 * i, 0.104, 0.079, 0.056, 0.013).rotation.x =
        -i * 0.41;
      B(l, 0, 0.19, 0.122 * i, 0.076, 0.026, 0.019, 0.006);
      cyl(o, ink, i * 0.046, 0.173, 0, 0.039, 0.039, 0.028, 8).rotation.z =
        PI / 2;
      cyl(o, l, i * 0.063, 0.173, 0, 0.018, 0.018, 0.008, 8).rotation.z =
        PI / 2;
    }
    if (id !== 4) {
      // Three different edged silhouettes cut from a faceted light field.
      const outlines =
        id === 9
          ? [
              [
                [-0.059, 0.22],
                [-0.108, 0.36],
                [-0.11, 0.49],
                [-0.043, 0.66],
                [0.106, 0.726],
                [0.006, 0.536],
                [0.044, 0.322],
                [0.052, 0.22],
              ],
            ]
          : id === 10
            ? [-1, 1].map((i) => [
                [i * 0.011, 0.22],
                [i * 0.082, 0.22],
                [i * 0.114, 0.496],
                [i * 0.058, 0.787],
                [i * 0.024, 0.473],
              ])
            : [
                [
                  [-0.096, 0.22],
                  [-0.1, 0.637],
                  [-0.043, 0.784],
                  [0.008, 0.906],
                  [0.071, 0.738],
                  [0.093, 0.252],
                ],
              ];
      for (let pts of outlines) {
        const shape = new T.Shape(pts.map(([u, v]) => new T.Vector2(u, v)));
        const m = mesh(
          o,
          new T.ExtrudeGeometry(shape, {
            depth: 0.019,
            bevelSize: 0.006,
            bevelThickness: 0.005,
            bevelSegments: 2,
          }),
          id === 9 ? b : a,
          -0.0095,
          0,
          0,
        );
        m.rotation.y = PI / 2;
        pts.forEach(([u, v], j) => {
          const [x, y] = pts[(j + 1) % pts.length];
          bar(o, j < 3 ? l : ink, new V(0, v, -u), new V(0, y, -x), 0.008);
        });
      }
      if (id === 9) ring(o, b, 0, -0.208, 0, 0.066, 0.014).rotation.y = PI / 2;
      if (id === 11) {
        bar(o, l, new V(0, 0.23, 0), new V(0, 0.743, 0), 0.018);
        for (let j = 0; j < 4; j++)
          B(ink, 0, 0.33 + j * 0.072, 0, 0.041, 0.026, 0.16).rotation.x = 0.5;
      }
      return bake(o);
    }
    let s = new T.Shape();
    s.moveTo(-0.083, 0.22);
    s.lineTo(-0.06, 0.61);
    s.lineTo(0.085, 0.87);
    s.lineTo(0.06, 0.23);
    let m = mesh(
      o,
      new T.ExtrudeGeometry(s, { depth: 0.028, bevelEnabled: false }),
      ink,
      -0.014,
      0,
      0,
    );
    m.rotation.y = PI / 2;
    bar(o, l, new V(0, 0.22, 0.083), new V(0, 0.61, 0.06), 0.013);
    bar(o, l, new V(0, 0.61, 0.06), new V(0, 0.87, -0.085), 0.013);
    for (let j = 0; j < 4; j++)
      B(b, 0, 0.281 + j * 0.035, 0, 0.035, 0.016, 0.096).rotation.x = -0.4;
    bar(o, a, new V(0, 0.233, -0.063), new V(0, 0.758, -0.078), 0.021);
    bar(o, b, new V(0, 0.402, -0.037), new V(0, 0.69, -0.052), 0.019);
    bar(o, l, new V(0, 0.404, -0.003), new V(0, 0.59, -0.011), 0.016);
    for (let j = 0; j < 4; j++)
      B(carbon, 0, 0.289 + j * 0.046, -0.08, 0.05, 0.024, 0.028).rotation.x =
        -0.4;
    return bake(o);
  }
  const end = [-0.84, -0.57, -0.75, -1.13, 0, -0.639, -0.92, -0.79, -1.21][id],
    fat = id === 2 || id === 6 ? 1.24 : 1;
  B(black, 0, -0.022, -0.23, 0.162, 0.182, 0.61, r);
  B(carbon, 0, -0.03, 0.176, 0.132, 0.12, 0.32, r);
  B(a, 0, -0.04, 0.247, 0.176, 0.206, 0.18, r);
  B(ink, 0, -0.04, 0.343, 0.17, 0.21, 0.034, r);
  B(ink, 0, -0.154, 0.018, 0.1, 0.262, 0.115, r).rotation.x = -0.24;
  B(a, 0, 0.004, -0.193, 0.188, 0.174, 0.474, r);
  B(ink, 0, 0.093, -0.22, 0.135, 0.039, 0.445, r);
  for (let j = 0; j < 8; j++)
    B(carbon, 0, 0.116, -0.405 + j * 0.041, 0.123, 0.015, 0.021);
  C(black, 0, 0, (end - 0.35) / 2, 0.077, -0.35 - end);
  B(
    id === 3 ? ink : b,
    0,
    0,
    (end - 0.36) / 2,
    0.17 * fat,
    0.17 * fat,
    -end - 0.17,
    r,
  );
  C(carbon, 0, 0, end - 0.065, 0.092 * fat, 0.19);
  C(b, 0, 0, end - 0.144, 0.096 * fat, 0.036);
  C(black, 0, 0, end - 0.17, 0.078 * fat, 0.03);
  C(l, 0, 0, end - 0.188, 0.048, 0.008);
  if (id === 2) C(ink, 0, -0.126, -0.63, 0.063, 0.56);
  for (let i of [-1, 1]) {
    B(ink, i * 0.095, -0.008, -0.154, 0.021, 0.116, 0.26, r);
    B(b, i * 0.107, -0.005, -0.185, 0.011, 0.083, 0.093).rotation.x = -0.34;
    B(l, i * 0.109, 0.008, -0.081, 0.012, 0.018, 0.058);
    for (let j = 0; j < 4; j++)
      B(
        ink,
        i * 0.087 * fat,
        0.012,
        end + 0.056 + j * 0.059,
        0.017,
        0.09,
        0.026,
      ).rotation.x = -0.3;
    for (let j = 0; j < 3; j++)
      B(
        a,
        i * 0.098,
        -0.025,
        -0.344 - j * 0.036,
        0.01,
        0.076,
        0.018,
      ).rotation.x = -0.37;
    if (detail)
      for (let z of [-0.39, 0.015, 0.24])
        cyl(o, carbon, i * 0.094, 0.05, z, 0.011, 0.011, 0.013, 6).rotation.z =
          PI / 2;
  }
  if (detail) {
    // Recessed energy display, segmented shell and luminous inlays.
    B(ink, 0, 0.018, 0.047, 0.148, 0.095, 0.046, 0.011);
    B(carbon, 0, 0.021, 0.071, 0.126, 0.073, 0.009, 0.004);
    B(black, 0, 0.021, 0.076, 0.108, 0.057, 0.007, 0.003);
    for (let j = -2; j <= 2; j++)
      B(l, j * 0.018, 0.022, 0.081, 0.011, 0.03, 0.003).rotation.z = -0.17;
    B(b, 0, 0.068, 0.027, 0.156, 0.014, 0.066, 0.004);
    for (let i of [-1, 1]) {
      B(b, i * 0.083, 0.046, -0.031, 0.029, 0.041, 0.119, 0.009);
      B(ink, i * 0.058, 0.087, -0.086, 0.016, 0.014, 0.235, 0.005);
      for (let j = 0; j < 3; j++)
        B(ice, i * 0.06, 0.094, -0.117 - j * 0.027, 0.021, 0.008, 0.01);
      B(carbon, i * 0.097, 0.033, -0.259, 0.016, 0.035, 0.151, 0.006);
      B(l, i * 0.105, 0.033, -0.267, 0.007, 0.011, 0.095);
      B(carbon, i * 0.093, -0.044, 0.248, 0.021, 0.159, 0.118, 0.009);
      for (let j = 0; j < 4; j++)
        B(ink, i * 0.104, -0.084 + j * 0.028, 0.248, 0.008, 0.014, 0.075);
      for (let j = 0; j < 5; j++)
        B(
          carbon,
          i * 0.048,
          -0.124 - j * 0.023,
          0.011 + j * 0.006,
          0.016,
          0.012,
          0.092,
        );
      B(black, i * 0.076, 0.075, end + 0.104, 0.051, 0.05, 0.249, 0.013);
      B(l, i * 0.079, 0.101, end + 0.095, 0.013, 0.004, 0.177);
    }
    for (let j = 0; j < 3; j++)
      C(ink, 0, 0, end - 0.028 * j - 0.026, 0.095 * fat, 0.012);
  }
  if (id === 1) {
    B(b, 0, 0.104, -0.412, 0.151, 0.062, 0.226, 0.015);
    for (let j = 0; j < 4; j++)
      B(ink, 0, 0.133, -0.483 + j * 0.041, 0.124, 0.015, 0.021);
  }
  if (id === 2)
    for (let i of [-1, 1]) {
      C(carbon, i * 0.118, -0.068, -0.57, 0.065, 0.459);
      for (let j = 0; j < 3; j++)
        C(a, i * 0.118, -0.068, -0.645 + j * 0.089, 0.072, 0.055);
      C(l, i * 0.118, -0.068, -0.337, 0.049, 0.01);
    }
  if (id === 5) {
    for (let s of [-1, 1]) {
      C(a, s * 0.089, 0.011, -0.586, 0.049, 0.35);
      C(l, s * 0.089, 0.011, -0.704, 0.057, 0.034);
      for (let j = 0; j < 4; j++)
        B(
          ink,
          s * 0.131,
          0.012,
          -0.49 - j * 0.05,
          0.018,
          0.084,
          0.021,
          0.004,
        ).rotation.x = 0.38;
    }
    B(b, 0, -0.106, -0.039, 0.174, 0.041, 0.269, 0.013);
  }
  if (id === 6) {
    for (let i = 0; i < 6; i++)
      C(i === 2 ? l : carbon, 0, 0, end + 0.039 + i * 0.073, 0.145, 0.035, 8);
    B(a, 0, -0.109, -0.68, 0.222, 0.089, 0.495, 0.022);
    for (let s of [-1, 1])
      B(a, s * 0.11, 0, -0.155, 0.053, 0.192, 0.265, 0.021);
  }
  if (id === 7) {
    for (let j = 0; j < 3; j++) {
      let a0 = (j * PI * 2) / 3 + 0.44;
      let x = Math.cos(a0) * 0.128,
        y = Math.sin(a0) * 0.128;
      C(ink, x, y, -0.72, 0.052, 0.478);
      C(b, x, y, -0.794, 0.059, 0.191);
      C(l, x, y, -0.939, 0.051, 0.028);
    }
  }
  if (id === 8) {
    for (let j of [-1, 1]) {
      B(ink, j * 0.101, 0.006, -0.876, 0.058, 0.135, 0.849, 0.017);
      B(l, j * 0.133, 0, -0.843, 0.007, 0.023, 0.654);
      for (let i = 0; i < 6; i++)
        B(b, j * 0.106, 0.003, -1.167 + i * 0.127, 0.058, 0.164, 0.026, 0.004);
    }
    C(a, 0, 0, end - 0.067, 0.141, 0.099, 8);
  }
  if (id === 3) {
    for (let j = 0; j < 8; j++)
      C(carbon, 0, 0, end + 0.043 + j * 0.046, 0.118, 0.014);
  }
  sight(o, optic, skin, detail);
  return bake(o);
}

// An open tube along the gun, so you can look through it.
function hollow(o, c, y, z, inner, outer, h) {
  const p = (r, k) => new T.Vector2(r, k * h);
  const m = mesh(
    o,
    new T.LatheGeometry([p(inner, 0.5), p(inner, -0.5), p(outer, -0.5), p(outer, 0.5), p(inner, 0.5)].reverse(), 28),
    c,
    0,
    y,
    z,
  );
  m.rotation.x = PI / 2;
  return m;
}
// Optic models shared by the old guns and the real ones.
function sight(o, optic, skin, detail) {
  const [, a, b, h] = skin,
    l = lit(h),
    r = detail ? 0.009 : 0;
  const B = (...args) => box(o, ...args),
    C = (...args) => tube(o, ...args);
  if (optic >= 3) {
    B(ink, 0, 0.145, -0.15, 0.1, 0.08, 0.26);
    C(carbon, 0, 0.24, -0.16, 0.094, 0.47);
    for (let z of [-0.385, 0.052]) {
      C(a, 0, 0.24, z, 0.119, 0.121);
      C(b, 0, 0.24, z + 0.059, 0.117, 0.016);
    }
    C(black, 0, 0.24, 0.126, 0.108, 0.026);
    C(ink, 0, 0.24, 0.14, 0.081, 0.005);
    for (let i = 0; i < optic - 2; i++)
      C(i % 2 ? ink : b, 0, 0.24, -0.12 - i * 0.042, 0.106, 0.021);
    cyl(o, ink, 0, 0.34, -0.17, 0.055, 0.055, 0.064);
  } else if (optic === 1) {
    B(ink, 0, 0.132, -0.054, 0.169, 0.055, 0.114, 0.009);
    for (let j = 0; j < 3; j++)
      ring(o, j === 1 ? b : ink, 0, 0.21, -0.057 - j * 0.019, 0.081, 0.013);
    for (let i of [-1, 1]) B(l, i * 0.085, 0.21, -0.043, 0.012, 0.017, 0.006);
  } else if (optic === 2) {
    // Delta: a compact tube red dot with flip caps and an adjuster knob.
    B(ink, 0, 0.135, -0.05, 0.09, 0.05, 0.12, r);
    hollow(o, a, 0.2, -0.05, 0.054, 0.062, 0.15);
    for (const z of [-0.13, 0.03]) hollow(o, b, 0.2, z, 0.052, 0.067, 0.022);
    B(ink, 0.068, 0.2, -0.05, 0.03, 0.036, 0.036, 0.006);
    B(ink, 0, 0.27, -0.05, 0.036, 0.024, 0.036, 0.006);
  } else {
    B(ink, 0, 0.135, -0.052, 0.165, 0.046, 0.108, r);
    for (let s of [-1, 1]) {
      B(ink, s * 0.075, 0.201, -0.052, 0.022, 0.128, 0.072, r).rotation.z =
        s * 0.11;
      B(b, s * 0.068, 0.26, -0.052, 0.04, 0.037, 0.074, r);
      B(l, s * 0.057, 0.134, 0.004, 0.018, 0.012, 0.006);
    }
    B(carbon, 0, 0.273, -0.052, 0.132, 0.015, 0.064, r);
    if (detail) {
      for (let i of [-1, 1]) {
        B(
          carbon,
          i * 0.079,
          0.196,
          -0.061,
          0.021,
          0.087,
          0.049,
          0.005,
        ).rotation.z = i * 0.11;
        B(l, i * 0.071, 0.233, -0.012, 0.009, 0.041, 0.004).rotation.z =
          i * 0.11;
        tube(o, ink, i * 0.067, 0.26, -0.015, 0.014, 0.013, 8);
        tube(o, ice, i * 0.067, 0.26, -0.007, 0.007, 0.004, 6);
        B(carbon, i * 0.075, 0.147, -0.042, 0.029, 0.055, 0.092, 0.007);
      }
      for (let j = -2; j <= 2; j++)
        B(ink, j * 0.021, 0.283, -0.052, 0.013, 0.008, 0.057);
    }
  }
}
// Weapons that keep their own sights and take no optic.
const ownSights = new Set();
// With an optic on, iron-sight posts fold flat: anything standing up from the
// top of the receiver along the centre line is pressed down to the rail.
function flatOf(base) {
  if (base.userData.flat) return base.userData.flat;
  const flat = base.clone(),
    rail = base.userData.rail ?? 0.08,
    v = new V(),
    inv = new T.Matrix4();
  flat.updateMatrixWorld(true);
  flat.traverse((m) => {
    if (!m.isMesh) return;
    m.geometry = m.geometry.clone();
    const p = m.geometry.attributes.position;
    inv.copy(m.matrixWorld).invert();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld);
      if (v.y > rail + 0.006 && Math.abs(v.x) < 0.03) {
        v.y = rail + 0.006;
        v.applyMatrix4(inv);
        p.setXYZ(i, v.x, v.y, v.z);
      }
    }
    p.needsUpdate = true;
    m.geometry.computeVertexNormals();
  });
  return (base.userData.flat = flat);
}
const finishMats = new Map();
// A finish repaints the model: its own shading and wear stay, but light parts
// take the body colour, dark parts the trim, with a soft camo break-up on the
// field finishes. Tinting alone vanished on guns that are nearly black.
const camo = [0, 1, 1, 0.9, 0],
  // body, dark parts, camo patches
  coats = [
    [0x565b60, 0x212325, 0x212325],
    [0x515e36, 0x1c2017, 0x323c20],
    [0x9c855c, 0x453b2a, 0x74603c],
    [0x4b606e, 0x1b2329, 0x2c3e49],
    [0x80603a, 0x2a2420, 0x2a2420],
  ];
function finishModel(root, finish, patterned) {
  const [main, trim, patch] = coats[finish];
  root.traverse((m) => {
    if (!m.isMesh) return;
    const key = m.material.uuid + "/" + finish + patterned;
    if (!finishMats.has(key)) {
      const mat = m.material.clone();
      mat.metalness = finish === 0 || finish === 4 ? 0.45 : 0.12;
      mat.roughness = finish === 0 || finish === 4 ? 0.42 : 0.68;
      mat.metalnessMap = mat.roughnessMap = null;
      const u = {
        paintA: { value: new T.Color(main) },
        paintB: { value: new T.Color(trim) },
        paintC: { value: new T.Color(patch) },
        camoAmount: { value: patterned ? camo[finish] : 0 },
      };
      mat.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, u);
        s.vertexShader = s.vertexShader
          .replace("#include <common>", "#include <common>\nvarying vec3 vPaint;")
          .replace("#include <begin_vertex>", "#include <begin_vertex>\nvPaint = position;");
        s.fragmentShader = s.fragmentShader
          .replace(
            "#include <common>",
            `#include <common>
varying vec3 vPaint;
uniform vec3 paintA, paintB, paintC;
uniform float camoAmount;
float blotch(vec3 p) {
  return sin(p.x * 1.3 + 2.1 * sin(p.z * 0.9 + p.y)) + sin(p.y * 1.7 + 1.6 * sin(p.z * 1.4)) + sin(p.z * 1.1 + 1.9 * sin(p.y * 1.2 - p.x));
}`,
          )
          .replace(
            "#include <map_fragment>",
            `#include <map_fragment>
{
  float l = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
  float body = smoothstep(0.006, 0.03, l);
  vec3 coat = mix(paintB, paintA, body);
  float spot = blotch(vPaint * 26.0);
  coat = mix(coat, paintC * (0.55 + 0.45 * body), camoAmount * smoothstep(0.55, 0.62, spot));
  coat = mix(coat, paintB * 0.8, camoAmount * smoothstep(0.85, 0.92, blotch(vPaint * 21.0 + 4.0)));
  diffuseColor.rgb = coat * (0.75 + 0.6 * smoothstep(0.0, 0.25, l));
}`,
          );
      };
      mat.customProgramCacheKey = () => "finish";
      finishMats.set(key, mat);
    }
    m.material = finishMats.get(key);
  });
}
// Where hands go, read from the model itself (gun units): the underside of
// the body all along the gun, and the grip's half-width and centre line.
function gripOf(base, id) {
  if (base.userData.grip !== undefined) return base.userData.grip;
  const hold = holds[id];
  if (!hold) return (base.userData.grip = null);
  const [sz, , gz, gy] = hold,
    v = new V(),
    under = {},
    mag = new T.Box3();
  let lo = Infinity,
    hi = -Infinity;
  base.updateMatrixWorld(true);
  base.traverse((m) => {
    if (!m.isMesh) return;
    const p = m.geometry.attributes.position,
      loose = m.parent.name === "mag",
      // Long flat faces have few vertices, so sample along the edges too.
      a = new V(),
      b = new V();
    for (let i = 0; i < p.count; i++) {
      a.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld);
      if (loose) mag.expandByPoint(a);
      b.fromBufferAttribute(p, i % 3 === 2 ? i - 2 : Math.min(i + 1, p.count - 1)).applyMatrix4(m.matrixWorld);
      const n = Math.min(40, Math.ceil(a.distanceTo(b) / 0.015));
      for (let k = 0; k <= n; k++) {
        v.lerpVectors(a, b, n ? k / n : 0);
        if (!loose && Math.abs(v.x) < 0.07 && v.y < 0.06 && v.y > -0.1) {
          const s = Math.round(v.z / 0.03);
          under[s] = Math.min(under[s] ?? 9, v.y);
        }
        if (Math.abs(v.z - gz) < 0.02 && Math.abs(v.y - gy) < 0.025) {
          lo = Math.min(lo, v.x);
          hi = Math.max(hi, v.x);
        }
      }
    }
  });
  const below = (z) => {
    const s = Math.round(z / 0.03);
    return under[s] ?? under[s + 1] ?? under[s - 1] ?? -0.03;
  };
  if (!isFinite(lo)) (lo = -0.02), (hi = 0.02);
  return (base.userData.grip = {
    support: [id === 18 ? gy : id === 15 ? -0.07 : below(sz), sz],
    below,
    trigger: [gy, gz],
    x: (lo + hi) / 2,
    half: Math.min(0.03, (hi - lo) / 2),
    mag: mag.isEmpty() ? null : mag,
    // A pistol is held in both hands around the one grip.
    pistol: id === 18,
    // Compact guns whose front grip is held in a fist, not cupped.
    fist: id === 15 || id === 18,
  });
}
function dress(o, id, base, skin, optic, finish, detail) {
  o.userData.grip = gripOf(base, id);
  const mounted = !isBlade(id) && !ownSights.has(id) && optic >= 0 && optic !== IRON;
  const model = (mounted ? flatOf(base) : base).clone();
  if (finish >= 0) finishModel(model, finish, !isBlade(id));
  o.add(model);
  const rail = base.userData.rail ?? 0.08;
  // Aiming lines the eye up with the iron sights or the optic centre.
  o.userData.sightY = ironLine[id] ?? rail + 0.012;
  if (!mounted) return;
  // Sights wear the gun's own dark matte tones, or the chosen finish, so they
  // read as part of the weapon rather than a bolt-on.
  const tone = (c) => new T.Color(c).multiplyScalar(0.55).getHex(),
    matte =
      finish >= 0
        ? ["", ...skins[finish].slice(1).map(tone)]
        : ["", 0x26282a, 0x1c1d1f, 0x2e3134];
  const s = group(o),
    k = optic >= 3 ? 0.34 : 0.45,
    z = base.userData.railZ ?? -0.05;
  sight(s, optic, matte, detail);
  s.scale.setScalar(k);
  // The old mounts start 0.11 above the bore; sit them on this rail.
  s.position.set(0, rail - 0.11 * k, z);
  // A low rail section under the mount, so it seats on the receiver.
  box(o, ink, 0, rail + 0.004, z - (optic >= 3 ? 0.06 : 0.02) * k, 0.046, 0.016, optic >= 3 ? 0.16 : 0.1, 0.004);
  o.userData.sightY =
    rail + (optic >= 3 ? 0.13 : optic === 1 ? 0.1 : optic === 2 ? 0.09 : 0.12) * k;
  bake(s);
}

// Smooth tapered shapes for gloves, seams and anatomical folds. The moving
// frame keeps the cross sections continuous around a bent joint.
export function contour(parent, c, points, steps = 14, sides = 10) {
  const line = new T.CatmullRomCurve3(
    points.map((v) => new V(...v.slice(0, 3))),
  );
  const frames = line.computeFrenetFrames(steps, false);
  const vs = [],
    idx = [];
  for (let j = 0; j <= steps; j++) {
    const t = j / steps,
      p = line.getPointAt(t),
      f = line.getUtoTmapping(t) * (points.length - 1),
      a = Math.floor(f),
      b = Math.min(points.length - 1, a + 1);
    const radius = T.MathUtils.lerp(points[a][3], points[b][3], f - a);
    for (let k = 0; k < sides; k++) {
      const angle = (2 * PI * k) / sides;
      const v = p
        .clone()
        .addScaledVector(frames.normals[j], radius * Math.cos(angle))
        .addScaledVector(frames.binormals[j], radius * Math.sin(angle));
      vs.push(v.x, v.y, v.z);
      const i = j * sides + k,
        n = j * sides + ((k + 1) % sides);
      if (j) idx.push(i - sides, n - sides, i, i, n - sides, n);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(vs, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return mesh(parent, g, c, 0, 0, 0);
}
