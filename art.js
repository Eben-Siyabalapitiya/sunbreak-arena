import { metal, project } from "./surface";
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
export const PI = Math.PI,
  V = T.Vector3,
  ink = 0x232529,
  carbon = 0x424344,
  black = 0x121417,
  white = 0xf5fbff,
  ice = 0xa9bdd4,
  red = 0xff4922,
  cyan = 0x26faff;
export const skins = [
  ["Graphite", 0x475052, 0x796f56, 0xffb553],
  ["Circuit", 0x18243b, 0x515d43, 0xe0ff96],
  ["Orchid", 0x4a3742, 0x966261, 0x5cffff],
  ["Abyss", 0x233138, 0x51727d, 0xffb942],
  ["Gilded", 0x232323, 0xb4986d, 0xffec66],
];
export const kit = [
  ["Kestrel", "Pulse rifle", 30, 0.092, 26, 1.4, 1.48, 0.014, 1],
  ["Jolt", "Rapid repeater", 42, 0.059, 18, 1.15, 1.3, 0.026, 1],
  ["Comet", "Scatter cannon", 8, 0.58, 20, 1.65, 1.25, 0.094, 10],
  ["Meridian", "Prism scope", 6, 0.94, 135, 1.85, 3.4, 0.005, 1],
  ["Talon", "Arc blade", 0, 0.36, 115, 0, 1.12, 0, 1],
  ["Vortex", "Twin stream", 52, 0.069, 16, 1.69, 1.3, 0.024, 1],
  ["Solstice", "Heavy pulse", 16, 0.214, 56, 1.55, 2.5, 0.012, 1],
  ["Echo", "Split beam", 24, 0.186, 19, 1.48, 1.7, 0.031, 3],
  ["Aurora", "Vector lance", 10, 0.455, 88, 1.73, 5, 0.007, 1],
  ["Crescent", "Hook blade", 0, 0.225, 68, 0, 1.1, 0, 1],
  ["Orbit", "Split blade", 0, 0.28, 86, 0, 1.1, 0, 1],
  ["Obsidian", "Prism blade", 0, 0.46, 149, 0, 1.12, 0, 1],
];
export const isBlade = (id) => kit[id][2] === 0;
export const keysForKit = [
  "1",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "0",
  "−",
  "=",
];
export const optics = [
  ["Reflex", 1.25],
  ["Halo", 1.5],
  ["Delta", 1.8],
  ["Prism", 2.5],
  ["Ranger", 3.4],
  ["Horizon", 5],
];
export const factory = [1, 0, 0, 4, 0, 0, 3, 2, 5, 0, 0, 0];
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
export function gun(id, skin, detail = true, optic = factory[id]) {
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
  return bake(o);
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
