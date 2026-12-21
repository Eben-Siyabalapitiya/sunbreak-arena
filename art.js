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
export const holds = [
  [-0.4, 0.044, 0.03, -0.12],
  [-0.28, 0.004, 0.11, -0.17],
  [-0.36, 0.044, -0.03, -0.12],
  [-0.42, 0.004, 0.03, -0.12],
  [-0.45, -0.01, 0.02, -0.16],
];
holds[10] = [-0.46, 0.006, 0.04, -0.13];
holds.push(
  [-0.33, 0.03, 0.06, -0.12],
  [-0.36, 0.04, 0.04, -0.12],
  [-0.24, 0, 0.12, -0.15],
  [-0.2, -0.01, 0.12, -0.16],
  [-0.16, -0.02, 0.05, -0.13],
  [-0.42, 0, 0.04, -0.13],
  [-0.35, 0.02, -0.09, -0.12],
  [-0.05, -0.03, -0.03, -0.1],
);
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
      const o = fitModel(gltf.scene.getObjectByName(n));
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
  17: ["Barret_M82A1", 1.73, 0.62],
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
      extras[id] = fitModel(gltf.scene.getObjectByName(n), length, rear);
    if (models) pending.splice(0).forEach((f) => f());
  },
  (e) => console.error("Extra gun models failed to load", e),
);
// The pack's guns point along +x with the magazine toward -z; the game's guns
// point along -z with +y up, the stock ending at z = 0.343 and the bore at y = 0.
function fitModel(node, length, rear = 0.343) {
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
    hi = -Infinity;
  holder.traverse((m) => {
    if (!m.isMesh) return;
    m.userData.shared = true;
    const p = m.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld);
      if (v.z < box.min.z + 0.04) {
        lo = Math.min(lo, v.y);
        hi = Math.max(hi, v.y);
      }
    }
  });
  inner.position.add(new V(0, -(lo + hi) / 2, rear - box.max.z));
  holder.updateMatrixWorld(true);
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
  const top = Math.max(...tops.filter(isFinite), 0.02);
  holder.userData.rail = Math.min(0.13, top);
  // Mount over the flattest stretch near the middle of the receiver.
  let best = 7;
  for (let b = 0; b < NZ; b++)
    if (tops[b] >= top - 0.012 && Math.abs(b - 7) < Math.abs(best - 7)) best = b;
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
    C(a, 0, 0.2, -0.05, 0.062, 0.15);
    for (const z of [-0.13, 0.03]) C(b, 0, 0.2, z, 0.067, 0.022);
    C(black, 0, 0.2, 0.042, 0.05, 0.006);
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
// Weapons that keep their own sights: launcher and the Titan's scope.
const ownSights = new Set([4, 17]);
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
// A finish tints the real model's textured materials toward the camo colour.
function finishModel(root, finish) {
  const tone = new T.Color(skins[finish][1]).multiplyScalar(2.5);
  root.traverse((m) => {
    if (!m.isMesh) return;
    const key = m.material.uuid + "/" + finish;
    if (!finishMats.has(key)) {
      const mat = m.material.clone();
      mat.color.copy(new T.Color(1, 1, 1).lerp(tone, 0.75));
      finishMats.set(key, mat);
    }
    m.material = finishMats.get(key);
  });
}
// The handguard's underside at the support hand and the pistol grip's
// half-width, read from the model itself (gun units).
function gripOf(base, id) {
  if (base.userData.grip !== undefined) return base.userData.grip;
  const hold = holds[id];
  if (!hold) return (base.userData.grip = null);
  const [sz, , gz, gy] = hold,
    v = new V();
  let under = Infinity,
    half = 0;
  base.updateMatrixWorld(true);
  base.traverse((m) => {
    if (!m.isMesh) return;
    const p = m.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld);
      if (Math.abs(v.z - sz) < 0.03 && Math.abs(v.x) < 0.06 && v.y > -0.09 && v.y < 0.06)
        under = Math.min(under, v.y);
      if (Math.abs(v.z - gz) < 0.025 && Math.abs(v.y - gy) < 0.03)
        half = Math.max(half, Math.abs(v.x));
    }
  });
  return (base.userData.grip = {
    support: [isFinite(under) ? under : -0.03, sz],
    trigger: [gy, gz],
    half: half || 0.02,
  });
}
function dress(o, id, base, skin, optic, finish, detail) {
  o.userData.grip = gripOf(base, id);
  const mounted = !isBlade(id) && !ownSights.has(id) && optic >= 0 && optic !== IRON;
  const model = (mounted ? flatOf(base) : base).clone();
  if (finish >= 0) finishModel(model, finish);
  o.add(model);
  const rail = base.userData.rail ?? 0.08;
  // Aiming lines the eye up with the iron sights or the optic centre.
  o.userData.sightY = id === 4 ? undefined : rail + 0.012;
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
