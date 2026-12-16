import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
export const PI = Math.PI,
  V = T.Vector3,
  ink = 0x18223a,
  carbon = 0x303d56,
  black = 0x0c1326,
  white = 0xf5fbff,
  ice = 0xa9bdd4,
  red = 0xff4922,
  cyan = 0x26faff;
export const skins = [
  ["Solar", white, red, cyan],
  ["Circuit", 0x18243b, 0xc1ff35, 0xcaff39],
  ["Orchid", 0x6433b7, 0xff5795, 0x5cffff],
  ["Abyss", 0x103454, 0x19d4d0, 0xffb942],
  ["Gilded", 0x202439, 0xffb52b, 0xffec66],
];
export const kit = [
  ["Kestrel", "Pulse rifle", 30, 0.092, 26, 1.4, 1.48, 0.014, 1],
  ["Jolt", "Rapid repeater", 42, 0.059, 18, 1.15, 1.3, 0.026, 1],
  ["Comet", "Scatter cannon", 8, 0.58, 20, 1.65, 1.25, 0.094, 10],
  ["Meridian", "Prism scope", 6, 0.94, 135, 1.85, 3.4, 0.005, 1],
  ["Talon", "Arc blade", 0, 0.36, 115, 0, 1.12, 0, 1],
];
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
export function bake(p, shadow = false) {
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
    g.deleteAttribute("uv");
    lists[+!!o.material.isMeshBasicMaterial].push(g);
  });
  p.clear();
  lists.forEach((l, i) => {
    if (l.length) {
      let o = mesh(p, mergeGeometries(l), batches[i], 0, 0, 0);
      o.castShadow = shadow && !i;
      o.receiveShadow = true;
    }
  });
  return p;
}
export function gun(id, skin, detail = true) {
  const [, a, b, h] = skin,
    l = lit(h),
    o = group(),
    r = detail ? 0.023 : 0;
  const B = (...args) => box(o, ...args),
    C = (...args) => tube(o, ...args);
  if (id === 4) {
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
  const end = [-0.84, -0.57, -0.75, -1.13][id],
    fat = id === 2 ? 1.24 : 1;
  B(black, 0, -0.022, -0.23, 0.162, 0.182, 0.61, r);
  B(carbon, 0, -0.03, 0.176, 0.132, 0.12, 0.32, r);
  B(a, 0, -0.04, 0.247, 0.176, 0.206, 0.18, r);
  B(ink, 0, -0.04, 0.343, 0.17, 0.21, 0.034, r);
  B(ink, 0, -0.154, 0.018, 0.1, 0.262, 0.115, r).rotation.x = -0.24;
  B(a, 0, 0.004, -0.193, 0.188, 0.174, 0.474, r);
  B(ink, 0, 0.093, -0.22, 0.135, 0.039, 0.445, r);
  for (let j = 0; j < 8; j++)
    B(carbon, 0, 0.116, -0.405 + j * 0.041, 0.123, 0.015, 0.021);
  B(id === 1 ? b : ink, 0, -0.17, -0.269, 0.129, 0.278, 0.159, r).rotation.x =
    0.19;
  B(b, 0, -0.298, -0.296, 0.136, 0.052, 0.178, r).rotation.x = 0.19;
  C(black, 0, 0, (end - 0.35) / 2, 0.077, 0.35 - end);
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
      for (let j = 0; j < 4; j++)
        B(
          carbon,
          i * 0.068,
          -0.174 - j * 0.023,
          -0.275 - j * 0.004,
          0.01,
          0.011,
          0.112,
        ).rotation.x = 0.19;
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
  if (id === 3) {
    for (let j = 0; j < 8; j++)
      C(carbon, 0, 0, end + 0.043 + j * 0.046, 0.118, 0.014);
    B(ink, 0, 0.145, -0.15, 0.1, 0.08, 0.26);
    C(carbon, 0, 0.24, -0.16, 0.094, 0.47);
    for (let z of [-0.385, 0.052]) {
      C(a, 0, 0.24, z, 0.119, 0.121);
      C(b, 0, 0.24, z + 0.059, 0.117, 0.016);
    }
    C(black, 0, 0.24, 0.126, 0.108, 0.026);
    C(l, 0, 0.24, 0.14, 0.081, 0.005);
    cyl(o, ink, 0, 0.34, -0.17, 0.055, 0.055, 0.064);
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
export function pilot(parent, skin, hero = false, type = 0) {
  let [, a, b, h] = skin,
    l = lit(h),
    root = group(parent),
    body = group(root, 0, 1.08),
    head = group(body, 0, 0.569, 0.038),
    legs = [],
    arms = [];
  const B = (...v) => box(...v),
    r = hero ? 0.03 : 0.016;
  B(body, black, 0, 0.035, 0, 0.435, 0.518, 0.31, 0.066);
  B(body, carbon, 0, 0.207, -0.148, 0.513, 0.405, 0.337, 0.07);
  B(body, a, 0, 0.21, 0.031, 0.61, 0.3, 0.39, 0.07).rotation.x = 0.13;
  B(body, ink, 0, 0.24, 0.225, 0.182, 0.222, 0.036, r).rotation.z = PI / 4;
  B(body, b, 0, 0.24, 0.253, 0.111, 0.111, 0.023, 0.014).rotation.z = PI / 4;
  B(body, l, 0, 0.24, 0.27, 0.057, 0.057, 0.016, 0.01).rotation.z = PI / 4;
  for (let j = 0; j < 3; j++)
    B(
      body,
      j === 2 ? ink : carbon,
      0,
      0.032 - 0.087 * j,
      0.091,
      0.32,
      0.071,
      0.19,
      r,
    );
  B(body, ink, 0, -0.168, 0, 0.49, 0.116, 0.36, r);
  B(body, ice, 0, -0.166, 0.192, 0.163, 0.098, 0.05, 0.01);
  for (let j = 0; j < 3; j++)
    cyl(
      body,
      b,
      0,
      0.35 + j * 0.034,
      0.019,
      0.263 - j * 0.023,
      0.26 - j * 0.023,
      0.079,
      12,
    ).rotation.z = -0.095 + j * 0.099;
  for (let i of [-1, 1]) {
    B(body, a, 0.205 * i, 0.236, 0.165, 0.2, 0.228, 0.134, 0.035).rotation.z =
      -i * 0.19;
    for (let j = 0; j < 3; j++)
      B(
        body,
        i === 1 ? ink : b,
        i * (0.149 + j * 0.038),
        0.229,
        0.237,
        0.018,
        0.072,
        0.009,
      ).rotation.z = -0.4;
    B(body, ink, 0.19 * i, -0.176, 0.193, 0.114, 0.14, 0.075, 0.012);
    B(body, b, 0.19 * i, -0.165, 0.236, 0.079, 0.022, 0.013);
    B(body, carbon, 0.179 * i, 0.346, -0.228, 0.159, 0.325, 0.161, r);
    B(body, b, 0.179 * i, 0.449, -0.228, 0.164, 0.053, 0.172, 0.014);
    let leg = group(root, i * 0.145, 0.886, 0);
    legs.push(leg);
    B(leg, ink, 0, -0.376, 0, 0.207, 0.75, 0.225, 0.043);
    B(leg, a, i * 0.018, -0.203, 0.014, 0.222, 0.313, 0.261, 0.042);
    B(leg, carbon, 0, -0.284, 0.016, 0.25, 0.067, 0.267, 0.016);
    B(leg, b, 0, -0.417, 0.115, 0.175, 0.175, 0.077, r);
    B(leg, a, 0, -0.597, 0, 0.196, 0.248, 0.25, r);
    B(leg, ink, 0, -0.783, 0.048, 0.232, 0.2, 0.376, r);
    B(leg, carbon, 0, -0.736, 0.159, 0.233, 0.089, 0.182, r);
    bake(leg);
    let arm = group(body, i * 0.364, 0.255, 0);
    arms.push(arm);
    ball(arm, black, 0, -0.025, 0, 0.144, 0.14, 0.14);
    B(arm, ink, 0, -0.194, 0, 0.196, 0.352, 0.196, 0.04);
    B(arm, a, i * 0.023, -0.035, 0, 0.252, 0.231, 0.318, 0.052).rotation.z =
      i * 0.21;
    B(arm, b, i * 0.047, -0.118, 0, 0.243, 0.06, 0.309, 0.021).rotation.z =
      i * 0.21;
    B(arm, carbon, 0, -0.256, 0, 0.19, 0.141, 0.22, r);
    B(arm, black, 0, -0.355, 0.142, 0.17, 0.176, 0.421, r);
    B(arm, a, 0, -0.351, 0.169, 0.207, 0.202, 0.242, r);
    B(arm, b, 0, -0.351, 0.27, 0.213, 0.209, 0.064, 0.015);
    B(arm, ink, 0, -0.35, 0.433, 0.16, 0.186, 0.19, r);
    for (let j = 0; j < 4; j++)
      B(
        arm,
        j === 0 ? b : carbon,
        0,
        -0.416 + j * 0.046,
        0.503,
        0.161,
        0.041,
        0.077,
        0.014,
      );
    for (let j = -1; j <= 1; j++)
      B(
        arm,
        ink,
        i * 0.156,
        -0.021,
        j * 0.047,
        0.012,
        0.074,
        0.023,
      ).rotation.x = 0.25;
    bake(arm);
  }
  B(head, ink, 0, 0.018, 0, 0.436, 0.423, 0.416, 0.105);
  B(head, a, 0, 0.11, -0.037, 0.468, 0.293, 0.442, 0.09);
  B(head, black, 0, 0.024, 0.124, 0.445, 0.232, 0.275, 0.084);
  B(head, carbon, 0, -0.106, 0.116, 0.321, 0.179, 0.251, 0.056);
  B(head, ink, 0, -0.105, 0.241, 0.153, 0.175, 0.061, 0.022);
  B(head, a, 0, -0.16, 0.193, 0.229, 0.085, 0.154, 0.025);
  for (let i of [-1, 1]) {
    B(head, a, i * 0.17, -0.084, 0.139, 0.108, 0.169, 0.186, 0.03).rotation.z =
      -i * 0.44;
    B(head, b, i * 0.16, -0.097, 0.224, 0.047, 0.124, 0.027, 0.013).rotation.z =
      -i * 0.44;
    B(head, a, i * 0.121, 0.163, 0.122, 0.226, 0.116, 0.279, 0.038).rotation.z =
      i * 0.174;
    B(
      head,
      carbon,
      i * 0.113,
      0.107,
      0.219,
      0.202,
      0.043,
      0.093,
      0.013,
    ).rotation.z = i * 0.174;
    B(head, l, i * 0.094, 0.036, 0.264, 0.149, 0.041, 0.022, 0.009).rotation.z =
      i * 0.192;
    B(head, l, i * 0.17, 0.052, 0.245, 0.042, 0.041, 0.026, 0.008).rotation.y =
      i * 0.48;
    for (let j = 0; j < 3; j++)
      B(
        head,
        j === 0 ? l : carbon,
        i * 0.036,
        -0.063 - j * 0.029,
        0.276,
        0.027,
        0.014,
        0.009,
      );
    for (let [x, c, r] of [
      [0.216, ink, 0.129],
      [0.248, b, 0.104],
      [0.262, carbon, 0.071],
      [0.27, l, 0.04],
    ])
      cyl(head, c, i * x, 0.023, -0.05, r, r, 0.039, 10).rotation.z = PI / 2;
    if (i === 1 || type === 1) {
      B(
        head,
        ink,
        i * 0.229,
        0.174,
        -0.088,
        0.055,
        0.34,
        0.064,
        0.012,
      ).rotation.x = -0.27;
      B(
        head,
        b,
        i * 0.229,
        0.335,
        -0.133,
        0.055,
        0.127,
        0.064,
        0.012,
      ).rotation.x = -0.27;
    }
    if (hero)
      for (let j = 0; j < 3; j++)
        B(
          head,
          carbon,
          i * 0.126,
          0.245,
          -0.088 + j * 0.046,
          0.063,
          0.014,
          0.018,
          0.005,
        );
  }
  B(head, b, 0, 0.225, 0.022, 0.074, 0.067, 0.381, 0.013);
  B(head, b, 0, 0.177, 0.234, 0.077, 0.097, 0.09, 0.014).rotation.x = -0.356;
  B(head, l, 0, 0.18, 0.278, 0.042, 0.013, 0.014);
  bake(head);
  body.remove(head, ...arms);
  bake(body);
  body.add(head, ...arms);
  let g = gun(type, skin, hero);
  g.scale.setScalar(hero ? 0.79 : 0.68);
  if (hero) {
    arms[1].rotation.set(-1.05, 0.245, 0.19);
    arms[0].rotation.x = 0.32;
    arms[1].add(g);
    g.position.set(0, -0.235, 0.426);
    g.rotation.set(0.08, PI, 0);
    head.rotation.set(-0.045, -0.21, 0.035);
    let scarf = group(body, -0.19, 0.38, -0.124);
    for (let j = 0; j < 2; j++) {
      let m = B(
        scarf,
        b,
        -0.32,
        0.064 - j * 0.131,
        -0.114,
        0.77,
        0.113,
        0.031,
        0.012,
      );
      m.rotation.z = 0.08 - j * 0.3;
      m.rotation.y = -0.31;
    }
  } else {
    body.add(g);
    g.position.set(-0.124, 0.225, 0.515);
    g.rotation.y = PI;
    arms[0].rotation.set(-0.53, 0.374, -0.19);
    arms[1].rotation.set(-0.5, -0.65, 0.31);
  }
  return { root, body, head, arms, legs, g };
}
export function hand(parent, skin) {
  let o = group(parent);
  bar(o, ink, new V(-0.127, -0.09, -0.497), new V(-0.31, -0.344, 0.027), 0.079);
  for (let i = 0; i < 4; i++) {
    let m = tube(
      o,
      [carbon, skin[1], skin[2], ink][i],
      -0.193 - i * 0.027,
      -0.18 - i * 0.037,
      -0.313 + i * 0.078,
      0.097,
      0.084,
    );
    m.rotation.set(0.415, -0.31, 0);
  }
  box(o, ink, -0.091, -0.079, -0.49, 0.109, 0.166, 0.224, 0.035);
  for (let j = 0; j < 4; j++) {
    box(
      o,
      carbon,
      -0.114,
      -0.009,
      -0.574 + j * 0.052,
      0.064,
      0.113,
      0.049,
      0.018,
    ).rotation.z = -0.23;
    box(
      o,
      skin[1],
      -0.14,
      -0.007,
      -0.574 + j * 0.052,
      0.032,
      0.053,
      0.042,
      0.012,
    ).rotation.z = -0.23;
  }
  box(o, black, -0.136, -0.064, -0.42, 0.089, 0.081, 0.164, 0.028).rotation.x =
    0.61;
  return bake(o);
}
