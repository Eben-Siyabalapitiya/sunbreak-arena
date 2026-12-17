import { slab, road } from "./surface";
import * as T from "three";
import {
  box,
  ball,
  group,
  mesh,
  lit,
  cyl,
  bar,
  bake,
  ring,
  PI,
  V,
  white,
  ink,
  carbon,
  ice,
  red,
  cyan,
} from "./art";
export const rotors = [],
  walls = [],
  zones = [
    [0, 0],
    [-14, -8],
    [14, 8],
  ];
const sand = 0xc4bbaa,
  teal = 0x516569,
  clay = 0x7a5a4a,
  gold = 0x8c7a5a,
  stone = 0x676966;
let seed = 123;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export function shade() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  let ctx = c.getContext("2d"),
    g = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  g.addColorStop(0, "#0b133bc0");
  g.addColorStop(0.58, "#0b133b45");
  g.addColorStop(1, "#0b133b00");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new T.MeshBasicMaterial({
    map: new T.CanvasTexture(c),
    transparent: true,
    depthWrite: false,
  });
}
export const shadow = shade();
export function blob(p, x, z, a, b, y = 0.017) {
  let o = mesh(p, new T.PlaneGeometry(a, b), shadow, x, y, z);
  o.rotation.x = -PI / 2;
  return o;
}
export function label(p, s, x, y, z, w, h, angle = 0, col = "#fff") {
  let c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  let ctx = c.getContext("2d");
  ctx.font = "italic 900 192px Arial";
  ctx.fillStyle = col;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(s, 256, 136, 486);
  let t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  let o = mesh(
    p,
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }),
    x,
    y,
    z,
  );
  o.rotation.y = angle;
  return o;
}
export function light(p, sun = false) {
  p.add(new T.HemisphereLight(0xd5e7ff, 0xaf9c84, sun ? 0.89 : 0.51));
  const d = new T.DirectionalLight(0xffe5be, sun ? 3.25 : 2.55);
  d.position.set(-20, 32, -15);
  p.add(d);
  if (sun) {
    d.castShadow = true;
    d.shadow.mapSize.set(2048, 2048);
    Object.assign(d.shadow.camera, {
      left: -31,
      right: 31,
      top: 31,
      bottom: -31,
      near: 0.1,
      far: 91,
    });
    d.shadow.camera.updateProjectionMatrix();
    d.shadow.normalBias = 0.024;
    d.shadow.bias = -0.00018;
  } else {
    d.position.set(-3, 5, 3);
    let rim = new T.DirectionalLight(0xb9d9ff, 2.28);
    rim.position.set(2, 1, -2);
    p.add(rim);
  }
  return d;
}
export const arenas = [
  "Sol Station",
  "Breakwater",
  "Frostline",
  "Sunken Court",
  "Night Circuit",
];
export function arena(s, id = 0) {
  seed = 123 + id * 79;
  if (id >= 3) return district(s, id === 4);
  const [sand, teal, clay, gold, stone] = [
    [0xc4bbaa, 0x516569, 0x7a5a4a, 0x8c7a5a, 0x676966],
    [0xc99772, 0x204354, 0xa3391c, 0xf19c22, 0x574541],
    [0xd1e1ef, 0x215783, 0x16767f, 0xe05016, 0x536981],
  ][id];
  s.fog = new T.FogExp2(0xc4c8ca, 0.019);
  const sun = light(s, true);
  if (id) {
    sun.color.set(id === 1 ? 0xffba7a : 0xc1deff);
    sun.intensity = id === 1 ? 3.6 : 2.95;
    s.fog = new T.FogExp2(
      id === 1 ? 0xeeb88f : 0xc3e8ff,
      id === 1 ? 0.024 : 0.031,
    );
  }

  let far = group(s);
  box(far, 0x1498bd, 0, -4.5, 0, 300, 1, 300);
  for (let j = 0; j < 42; j++) {
    let k = j * 2.4,
      x = Math.cos(k),
      z = Math.sin(k),
      r = 52 + rand() * 51,
      h = 6 + rand() * 17;
    if (j % 5 === 0) {
      h = 7;
      let p = group(far, x * r, h, z * r);
      cyl(p, white, 0, 4, 0, 0.47, 1, 24);
      ball(p, teal, 0, 16, 0, 1, 1, 1);
      let rotor = group(s, x * r, h + 16, z * r);
      for (let m = 0; m < 3; m++) {
        let a = group(rotor);
        a.rotation.z = (2 * PI * m) / 3 + j;
        cyl(a, white, 0, 6, 0, 0.13, 0.76, 12, 5);
        cyl(a, clay, 0, 11, 0, 0.2, 0.24, 0.74, 5);
      }
      rotors.push(bake(rotor));
    }
  }
  bake(far, false, slab);
  let geo = group(s),
    base = group(s),
    props = group(s);
  box(base, 0xd5c8b5, 0, -2.53, 0, 44, 5, 44);
  for (let i = -7; i < 7; i++)
    for (let j = -7; j < 7; j++) {
      let lane = Math.abs(i + 0.5) <= 1.5 || Math.abs(j + 0.5) <= 1.5;
      if (lane && rand() > 0.48) {
        let p = group(base, i * 3 + 1.5, 0, j * 3 + 1.5);
        for (let x of [-1.34, 1.34])
          for (let z of [-1.34, 1.34])
            box(p, 0x889dae, x, 0.002, z, 0.107, 0.004, 0.052);
        for (let k = -1; k <= 1; k++)
          box(p, stone, k * 0.12, 0.002, 1.334, 0.058, 0.004, 0.146);
      }
      box(
        base,
        lane
          ? rand() < 0.5
            ? 0xc1cbd2
            : 0xc8d1d8
          : rand() < 0.5
            ? 0xe3dace
            : 0xeae1d6,
        i * 3 + 1.5,
        -0.051,
        j * 3 + 1.5,
        2.982,
        0.102,
        2.982,
      );
    }
  for (let a = 0; a < 4; a++) {
    let p = group(base);
    p.rotation.y = (a * PI) / 2;
    for (let x of [-2.8, 2.8]) {
      box(p, white, x, 0.004, -12, 0.081, 0.006, 16);
      for (let j = 0; j < 14; j++)
        box(p, gold, x * 0.94, 0.005, -5 - j * 1.07, 0.12, 0.007, 0.55);
    }
    for (let i = 0; i < 3; i++)
      for (let d of [-1, 1])
        box(
          p,
          white,
          0.35 * d,
          0.007,
          -13 + i * 0.62,
          0.86,
          0.008,
          0.196,
        ).rotation.y = -d * 0.5;
    box(p, stone, 0, 0.003, -20.61, 42, 0.008, 0.74);
    let q = group(geo);
    q.rotation.y = (a * PI) / 2;
    box(q, sand, 0, 0.41, -21.45, 43, 0.85, 0.86);
    box(q, teal, 0, 0.877, -21.45, 43, 0.13, 0.93);
    for (let j = -20; j <= 20; j += 4) {
      box(q, ink, j, 1, -21.4, 0.083, 0.93, 0.1);
      box(q, gold, j, 1.42, -21.4, 0.123, 0.124, 0.14);
    }
    box(q, carbon, 0, 1.44, -21.4, 43, 0.056, 0.075);
  }
  bake(base, false, road);
  function wall(x, z, w, d, h) {
    walls.push({
      x,
      z,
      w,
      d,
      h,
      x1: x - w / 2,
      x2: x + w / 2,
      z1: z - d / 2,
      z2: z + d / 2,
    });
    blob(s, x, z, w * 1.55 + 1, d * 1.55 + 1);
  }
  function tower(x, z, w, d, h, c, num) {
    wall(x, z, w, d, h);
    let p = group(geo, x, 0, z);
    box(p, sand, 0, h / 2, 0, w, h, d);
    box(p, c, 0, h * 0.275, 0, w + 0.03, h * 0.55, d + 0.03);
    box(p, stone, 0, 0.17, 0, w + 0.056, 0.34, d + 0.056);
    box(p, ink, 0, h - 0.55, 0, w + 0.084, 0.77, d + 0.084);
    box(p, white, 0, h - 0.02, 0, w + 0.36, 0.33, d + 0.36);
    for (let a = 0; a < 4; a++) {
      let q = group(p),
        u = a % 2 ? d : w,
        v = a % 2 ? w : d;
      q.rotation.y = (a * PI) / 2;
      box(q, c, -u * 0.27, h * 0.57, v / 2 + 0.044, u * 0.31, h * 0.71, 0.09);
      box(q, gold, -u * 0.27, h * 0.9, v / 2 + 0.103, u * 0.32, 0.15, 0.055);
      for (let i = 0; i < 5; i++)
        box(
          q,
          0x396078,
          -u * 0.45 + u * i * 0.2,
          h - 0.568,
          v / 2 + 0.05,
          u * 0.18,
          0.51,
          0.05,
        );
      // Service runs and brackets follow the exterior corner.
      const conduit = -u * 0.436;
      for (let i = 0; i < 2; i++) {
        const px = conduit + i * 0.139;
        cyl(
          q,
          i ? stone : carbon,
          px,
          h * 0.427,
          v * 0.5 + 0.092,
          0.046,
          0.046,
          h * 0.84,
          9,
        );
        for (let j = 0; j < 5; j++)
          cyl(
            q,
            i ? carbon : stone,
            px,
            (j + 0.37) * h * 0.176,
            v * 0.5 + 0.092,
            0.058,
            0.058,
            0.088,
            9,
          );
      }
      for (let j = 0; j < 3; j++)
        box(
          q,
          ink,
          conduit + 0.066,
          (j + 0.37) * h * 0.29,
          v * 0.5 + 0.089,
          0.286,
          0.046,
          0.134,
        );
      box(
        q,
        carbon,
        conduit + 0.055,
        1.42,
        v * 0.5 + 0.105,
        0.317,
        0.52,
        0.207,
      );
      box(q, stone, conduit + 0.055, 1.43, v * 0.5 + 0.212, 0.265, 0.46, 0.018);
      box(q, gold, conduit + 0.055, 1.48, v * 0.5 + 0.224, 0.16, 0.057, 0.012);
      for (let j = 0; j < 4; j++)
        box(
          q,
          ink,
          conduit + 0.055,
          1.32 + 0.024 * j,
          v * 0.5 + 0.224,
          0.134,
          0.012,
          0.01,
        );
      box(q, ink, u * 0.18, 1.33, v / 2 + 0.025, u * 0.33, 2.64, 0.11);
      box(q, stone, u * 0.18, 1.23, v / 2 + 0.081, u * 0.29, 2.45, 0.04);
      for (let j = 0; j < 9; j++)
        box(
          q,
          carbon,
          u * 0.18,
          0.31 + j * 0.239,
          v / 2 + 0.11,
          u * 0.29,
          0.033,
          0.02,
        );
      for (let j of [-1, 1]) {
        box(
          q,
          stone,
          j * (u * 0.5 - 0.14),
          h * 0.42,
          v / 2 + 0.037,
          0.12,
          h * 0.84,
          0.124,
        );
        box(
          q,
          gold,
          j * (u * 0.5 - 0.14),
          0.84,
          v / 2 + 0.106,
          0.133,
          0.39,
          0.04,
        );
      }
      for (let j = 0; j < 3; j++)
        box(
          q,
          sand,
          -u * 0.266 + j * 0.164 - 0.164,
          0.837,
          v / 2 + 0.103,
          0.102,
          0.414,
          0.021,
        ).rotation.z = -0.37;
      box(q, ice, u * 0.213, 3.174, v / 2 + 0.036, u * 0.292, 0.695, 0.106);
      for (let j = 0; j < 5; j++)
        box(
          q,
          carbon,
          u * 0.213,
          2.966 + j * 0.102,
          v / 2 + 0.088,
          u * 0.254,
          0.054,
          0.076,
        );
      box(
        q,
        lit(0x9bffff),
        u * 0.18,
        2.54,
        v / 2 + 0.091,
        u * 0.205,
        0.053,
        0.06,
      );
    }
    for (let i of [-1, 1])
      for (let j of [-1, 1]) {
        let k = group(p, i * (w / 2 - 0.4), h + 0.04, j * (d / 2 - 0.38));
        box(k, ink, 0, 0.149, 0, 0.19, 0.34, 0.19);
        box(k, lit(0xff9942), 0, 0.337, 0, 0.192, 0.093, 0.192);
      }
    let a = z > 0 ? PI : 0;
    label(
      s,
      num,
      x - Math.cos(a) * w * 0.27,
      h * 0.674,
      z + Math.cos(a) * (d / 2 + 0.11),
      2.88,
      1.85,
      a,
    );
    box(p, white, 0.33, h + 0.57, 0, w * 0.56, 1.1, d * 0.62);
    box(p, c, 0.33, h + 1.1, 0, w * 0.59, 0.13, d * 0.65);
    cyl(p, carbon, -1, h + 1, 0.7, 0.038, 0.085, 4);
    for (let i = 0; i < 3; i++) {
      const z = d * 0.36 + i * 0.05;
      box(p, carbon, 0, h + 0.21 + i * 0.27, z, w * 0.93, 0.048, 0.049);
      for (let j of [-1, 0, 1])
        box(p, carbon, j * w * 0.45, h + 0.44, z, 0.062, 0.93, 0.062);
    }
    for (let i = 0; i < 9; i++)
      box(
        p,
        ink,
        0.33,
        h + 0.18 + i * 0.093,
        d * 0.31 + 0.01,
        w * 0.46,
        0.051,
        0.08,
      );
  }
  // One atlas and one draw for all cargo decals. Keep wear on the paint,
  // leaving the engineering labels readable at arm's length.
  const sheet = document.createElement("canvas");
  sheet.width = 1024;
  sheet.height = 1024;
  const paint = sheet.getContext("2d");
  for (let row = 0; row < 4; row++) {
    paint.save();
    paint.translate(0, row * 256);
    paint.fillStyle = "#191f22";
    paint.fillRect(4, 10, 1016, 236);
    paint.fillStyle = ["#d7d5c1", "#eab356", "#d7d5c1", "#b8c7c8"][row];
    paint.fillRect(17, 22, 298, 212);
    paint.fillRect(330, 22, 675, 49);
    paint.fillStyle = "#191f22";
    paint.font = "900 165px Arial";
    paint.fillText(["A7", "B2", "F1", "S4"][row], 41, 184);
    paint.font = "bold 35px monospace";
    paint.fillText("SOL  /  TRANSPORT     " + (317 + row * 13) + "-K", 344, 58);
    paint.fillStyle = "#d2d2c4";
    paint.font = "bold 63px Arial";
    paint.fillText(
      ["POWER MODULE", "HYDRAULICS", "SOLAR ARRAY", "SERVICE UNIT"][row],
      335,
      150,
      640,
    );
    for (let x = 340; x < 797; x += 5 + Math.floor(rand() * 9))
      paint.fillRect(x, 173, 1 + rand() * 6, 50);
    for (let j = 0; j < 5; j++) {
      paint.beginPath();
      let x = 826 + j * 34;
      paint.moveTo(x, 225);
      paint.lineTo(x + 24, 169);
      paint.lineTo(x + 44, 169);
      paint.lineTo(x + 20, 225);
      paint.fill();
    }
    paint.globalCompositeOperation = "destination-out";
    for (let j = 0; j < 1100; j++)
      paint.fillRect(rand() * 1024, rand() * 256, rand() * 6, rand() * 4);
    paint.restore();
  }
  const atlas = new T.CanvasTexture(sheet);
  atlas.colorSpace = T.SRGBColorSpace;
  atlas.anisotropy = 8;
  const tags = [],
    texcoords = [];
  const tag = (q, x, y, z, row, width) => {
    q.updateWorldMatrix(true, false);
    for (const [u, v] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [1, 1],
      [0, 1],
      [0, 0],
    ]) {
      tags.push(
        ...new V(x + (u - 0.5) * width, y + (v - 0.5) * width * 0.25, z)
          .applyMatrix4(q.matrixWorld)
          .toArray(),
      );
      texcoords.push(u, (3 - row + v) / 4);
    }
  };
  function crate(x, z, w, d, h, c) {
    wall(x, z, w, d, h);
    let p = group(geo, x, 0, z);
    box(p, c, 0, h / 2, 0, w, h, d, 0.021);
    for (let sign of [-1, 1]) {
      box(
        p,
        carbon,
        0,
        h / 2 + sign * (h / 2 - 0.111),
        0,
        w + 0.03,
        0.172,
        d + 0.03,
      );
      for (let i of [-1, 1]) {
        box(
          p,
          ink,
          sign * (w / 2 - 0.093),
          h / 2,
          i * (d / 2 - 0.093),
          0.213,
          h,
          0.213,
        );
        box(
          p,
          gold,
          sign * (w / 2 - 0.093),
          h - 0.34,
          i * (d / 2 - 0.093),
          0.221,
          0.135,
          0.221,
        );
      }
    }
    for (let a = 0; a < 4; a++) {
      let q = group(p),
        u = a % 2 ? d : w,
        v = a % 2 ? w : d;
      q.rotation.y = (a * PI) / 2;
      box(q, carbon, 0, h * 0.48, v / 2, u - 0.55, h * 0.65, 0.022);
      box(q, c, 0, h * 0.48, v / 2 + 0.021, u - 0.68, h * 0.57, 0.029);
      const face = v * 0.5 + 0.048;
      for (let j = -3; j <= 3; j++) {
        const cx = (j * (u - 0.9)) / 7;
        box(q, ink, cx, 0.485 * h, face - 0.011, 0.08, 0.493 * h, 0.017);
        box(q, c, cx + 0.018, 0.485 * h, face, 0.079, 0.49 * h, 0.021);
      }
      const width = Math.min(1.04, u * 0.39);
      box(
        q,
        carbon,
        0,
        h * 0.488,
        face + 0.022,
        width + 0.069,
        width * 0.25 + 0.069,
        0.041,
      );
      tag(
        q,
        0,
        h * 0.488,
        face + 0.044,
        (Math.floor(Math.abs(z)) + a) % 4,
        width,
      );
      for (let side of [-1, 1]) {
        box(
          q,
          stone,
          side * (u * 0.5 - 0.413),
          h - 0.23,
          face + 0.004,
          0.155,
          0.29,
          0.053,
        );
        box(
          q,
          ink,
          side * (u * 0.5 - 0.413),
          h - 0.21,
          face + 0.033,
          0.089,
          0.124,
          0.027,
        );
        box(
          q,
          gold,
          side * (u * 0.5 - 0.413),
          h - 0.25,
          face + 0.048,
          0.061,
          0.025,
          0.012,
        );
      }
      box(q, ice, 0, h - 0.18, v / 2 + 0.021, 0.5, 0.07, 0.03);
      for (let i of [-1, 1]) {
        box(
          q,
          ink,
          i * (u / 2 - 0.28),
          h / 2,
          v / 2 + 0.028,
          0.064,
          h * 0.76,
          0.024,
        );
        for (let j of [-1, 1])
          box(
            q,
            stone,
            i * (u / 2 - 0.18),
            h / 2 + j * (h / 2 - 0.118),
            v / 2 + 0.039,
            0.298,
            0.125,
            0.04,
          );
      }
      box(q, white, -u * 0.279, h * 0.676, v / 2 + 0.051, 0.217, 0.086, 0.015);
      box(q, ink, -u * 0.279, h * 0.626, v / 2 + 0.051, 0.214, 0.022, 0.019);
    }
  }
  for (let i of [-1, 1]) {
    if (!id) {
      tower(i * 8, -i * 7, 6, 7, 6.6, i > 0 ? clay : teal, i > 0 ? "02" : "01");
      tower(i * 17, -i * 16, 7, 6, 8.3, i > 0 ? teal : clay, "S");
      tower(i * 7, i * 17.6, 6, 5, 5.3, i > 0 ? teal : clay, "03");
      crate(i * 3.9, i * 2.3, 2.6, 2.5, 2.36, teal);
      crate(i * 10.2, i * 2, 3.4, 2.4, 1.27, gold);
      crate(i * 17.6, i * 1, 3.4, 3.8, 2.62, clay);
      crate(i * 16.8, i * 13, 3.4, 2.5, 2.1, teal);
      crate(i * 2, -i * 12, 2.5, 2.6, 1.37, clay);
      crate(i * 11.2, i * 10.2, 2.25, 2.6, 2.06, gold);
    } else if (id === 1) {
      // Two long warehouses with a gantry crossing the loading yard.
      tower(i * 9, -i * 7, 4.2, 10, 6.2, teal, "B");
      tower(i * 18, i * 13, 5, 7, 4.8, clay, "D");
      tower(i * 6, i * 17.5, 5, 5, 5.2, clay, "7");
      crate(i * 4.6, i * 3, 3, 2.5, 2.4, teal);
      crate(i * 10, i * 7, 6, 2.5, 2.7, clay);
      crate(i * 17, -i * 2, 5, 2.2, 2.3, gold);
      crate(i * 16, -i * 14, 3.2, 4, 2.6, teal);
      crate(i * 2.9, -i * 7.8, 2.7, 3, 1.15, gold);
      const crane = group(geo, i * 9, 6.2, -i * 7);
      for (let a of [-1, 1])
        for (let b of [-1, 1]) box(crane, gold, a * 1.1, 2, b, 0.25, 4, 0.25);
      box(crane, gold, -i * 6, 4, 0, 18, 0.72, 1.9);
      box(crane, ink, -i * 6, 3.6, 0, 18, 0.14, 1.4);
      for (let j = 0; j < 23; j++)
        box(
          crane,
          carbon,
          -i * 6 - 8 + j * 0.72,
          4,
          0,
          0.22,
          0.72,
          1.93,
        ).rotation.z = 0.32;
      for (let a of [-1, 1])
        box(crane, ink, -i * 9, 2, a * 0.58, 0.05, 3.2, 0.05);
      box(crane, clay, -i * 9, 0.34, 0, 2.4, 0.63, 1.6);
    } else {
      // Central relay courtyard, four isolated labs and stepped perimeter.
      tower(i * 8, i * 9, 5, 5, 6, teal, "N");
      tower(i * 16, -i * 15, 5, 6, 8, clay, "F");
      tower(i * 17, i * 2, 5, 6, 5, teal, "9");
      crate(i * 4.6, -i * 1.5, 2.1, 5, 2.6, clay);
      crate(i * 8, -i * 6, 3.4, 3, 1.3, gold);
      crate(i * 11, i * 3, 2.4, 3.3, 2.1, teal);
      crate(i * 6, i * 16, 5, 3, 2.2, teal);
      crate(i * 16, i * 13, 5, 3, 1.2, gold);
      crate(i * 2.9, -i * 13, 2.6, 4, 2.4, clay);
      for (const [x, z, h] of [
        [8, 9, 6],
        [16, -15, 8],
      ]) {
        const dome = group(geo, i * x, h, i * z);
        cyl(dome, carbon, 0, 0.36, 0, 2, 2.1, 0.72, 20);
        ball(dome, ice, 0, 0.78, 0, 2.08, 2.08, 2.08, 2);
        cyl(dome, gold, 0, 0.95, 0, 2.1, 2.1, 0.18, 24);
        cyl(dome, ink, 0, 3, 0, 0.055, 0.1, 2, 8);
        ball(dome, red, 0, 4, 0, 0.13, 0.13, 0.13);
      }
    }
    // Paired loading platforms, one jump per elevation change.
    const deck = (x, z, w, d, h) => {
      wall(x, z, w, d, h);
      const p = group(geo, x, 0, z);
      box(p, carbon, 0, h * 0.48, 0, w - 0.12, h * 0.96, d - 0.12);
      for (let j = -3; j <= 3; j++) {
        box(p, 0x373f43, j * 0.245, h * 0.408, 0, 0.202, h * 0.659, d - 0.116);
        box(p, ink, j * 0.245, h * 0.41, 0, 0.126, h * 0.481, d - 0.091);
      }
      for (let k of [-1, 1])
        box(p, stone, k * w * 0.438, h * 0.46, 0, 0.129, h * 0.888, d - 0.042);
      box(p, stone, 0, h - 0.089, 0, w, 0.174, d);
      for (let side of [-1, 1]) {
        box(p, gold, 0, h - 0.103, side * (d * 0.5 + 0.001), w, 0.105, 0.018);
        box(p, gold, side * (w * 0.5 + 0.001), h - 0.103, 0, 0.018, 0.105, d);
        for (let j = -1; j <= 1; j++) {
          box(
            p,
            white,
            j * 0.214,
            h * 0.52,
            side * (d / 2 - 0.049),
            0.112,
            0.26,
            0.022,
          ).rotation.z = 0.54;
          box(
            p,
            ink,
            side * (w * 0.5 - 0.035),
            h * 0.47,
            j * d * 0.33,
            0.069,
            h * 0.91,
            0.13,
          );
        }
        for (let j = 0; j < 5; j++) {
          box(
            p,
            ink,
            (j - 2) * 0.33,
            h + 0.003,
            side * (d * 0.5 - 0.11),
            0.174,
            0.01,
            0.151,
          ).rotation.y = 0.52;
        }
      }
      for (let k = -3; k <= 3; k++)
        box(p, ink, k * 0.225, h + 0.003, 0, 0.034, 0.008, d * 0.53);
    };
    if (id) {
      const x = id === 1 ? 13.2 : 3.85;
      for (let j = 0; j < 3; j++)
        deck(
          i * x,
          i * (id === 1 ? 14.4 - j * 2.42 : 12.55 - j * 2.46),
          2.18,
          2.31,
          0.95 + j * 0.97,
        );
      deck(i * 13.5, -i * 2.6, 2, 2, 1.1);
      deck(i * 13.5, -i * 0.35, 2, 2, 2.05);
    } else {
      deck(i * 2.72, i * 12.64, 2.22, 2.3, 0.88);
      deck(i * 3.66, i * 9.56, 2.34, 2.77, 1.94);
      deck(i * 3.91, i * 6.39, 2.22, 2.46, 2.91);
      deck(i * 13.93, i * 2.03, 2.05, 2.13, 1.86);
      deck(i * 17.5, i * 4.37, 2.47, 1.84, 1.01);
      for (let j = 0; j < 18; j++) {
        let v = (k) =>
          new V(
            i * (8 + k / 2),
            7.74 + (1.68 * k) / 18 - Math.sin((PI * k) / 18) * 2,
            -i * (7 + k / 2),
          );
        bar(props, ink, v(j), v(j + 1), 0.034);
        bar(
          props,
          ink,
          v(j).add(new V(0, -0.3, 0.21)),
          v(j + 1).add(new V(0, -0.3, 0.21)),
          0.017,
        );
      }
    }
    let arch = group(geo, 0, 0, i * 21.65);
    for (let x of [-3.8, 3.8]) {
      box(arch, white, x, 3, 0, 0.74, 6, 1.26);
      box(arch, clay, x, 4, 0, 0.78, 1.63, 1.3);
    }
    box(arch, teal, 0, 5.6, 0, 9, 1.47, 1.26);
    box(arch, white, 0, 6.4, 0, 9.42, 0.24, 1.47);
    label(
      s,
      ["SOL", "BAY", "ICE"][id],
      0,
      5.62,
      i * 20.995,
      3,
      1.55,
      i === 1 ? PI : 0,
    );
  }
  const markings = new T.BufferGeometry();
  markings.setAttribute("position", new T.Float32BufferAttribute(tags, 3));
  markings.setAttribute("uv", new T.Float32BufferAttribute(texcoords, 2));
  markings.computeVertexNormals();
  const stickers = new T.Mesh(
    markings,
    new T.MeshStandardMaterial({ map: atlas, alphaTest: 0.4, roughness: 0.66 }),
  );
  stickers.receiveShadow = true;
  s.add(stickers);
  bake(geo, true, slab);
  bake(props, true, slab);
  for (let [i, [x, z]] of zones.entries()) {
    let p = group(s, x, 0.021, z);
    for (let r of [2.91, 3.09])
      ring(p, white, 0, 0, 0, r, 0.036).rotation.x = PI / 2;
    for (let j = 0; j < 16; j++) {
      let q = group(p);
      q.rotation.y = (j * PI) / 8;
      box(q, teal, 0, 0, 3, 0.26, 0.016, 0.114);
    }
    bake(p);
  }
}

function district(s, night) {
  const R = night ? 21 : 28,
    geo = group(s),
    floor = group(s);
  const sun = light(s, true);
  sun.color.set(night ? 0x91acff : 0xffc392);
  sun.intensity = night ? 1.25 : 3.45;
  s.fog = new T.FogExp2(night ? 0x241745 : 0xffc492, night ? 0.026 : 0.019);
  const sky = mesh(
    s,
    new T.SphereGeometry(115, 32, 16),
    new T.MeshBasicMaterial({
      side: T.BackSide,
      color: night ? 0x14112e : 0xffddba,
      fog: false,
    }),
    0,
    0,
    0,
  );
  const neon = [lit(0xff3385), lit(0x40f7ff), lit(0xffb331)];
  const rock = [0xbc663f, 0xc88250, 0xe1a46e, 0xbf7546];
  const tile = night ? 3 : 4;
  for (let x = -7; x < 7; x++)
    for (let z = -7; z < 7; z++) {
      box(
        floor,
        night
          ? (x + z) % 2
            ? 0x34334e
            : 0x2a2943
          : rock[1 + Math.floor(rand() * 2)],
        tile * (x + 0.5),
        -0.16,
        tile * (z + 0.5),
        tile - 0.012,
        0.32,
        tile - 0.012,
      );
    }
  function block(x, z, w, d, h, k = 0) {
    walls.push({
      x,
      z,
      w,
      d,
      h,
      x1: x - w / 2,
      x2: x + w / 2,
      z1: z - d / 2,
      z2: z + d / 2,
    });
    blob(s, x, z, w * 1.6 + 1, d * 1.6 + 1);
    const p = group(geo, x, 0, z);
    if (night) {
      const c = neon[k % 3];
      box(p, 0x292746, 0, h / 2, 0, w, h, d);
      box(p, c, 0, h - 0.16, 0, w + 0.04, 0.075, d + 0.04);
      box(p, 0x625478, 0, h - 0.06, 0, w + 0.12, 0.12, d + 0.12);
      for (const j of [-1, 1]) {
        box(
          p,
          c,
          j * (w / 2 - 0.1),
          h * 0.47,
          d / 2 + 0.011,
          0.045,
          h * 0.8,
          0.025,
        );
        if (h < 3) continue;
        box(p, 0x12132a, 0, 1.52, j * (d / 2 + 0.01), w * 0.85, 2.85, 0.05);
        for (let l = 0; l < 9; l++)
          box(
            p,
            0x54496c,
            0,
            0.2 + l * 0.31,
            j * (d / 2 + 0.051),
            w * 0.82,
            0.035,
            0.035,
          );
        box(p, c, 0, 3.17, j * (d / 2 + 0.08), w * 0.96, 0.13, 0.23);
        label(
          s,
          ["NOVA", "24/7", "KAI"][k % 3],
          x,
          3.92,
          z + j * (d / 2 + 0.05),
          w * 0.86,
          1.13,
          j < 0 ? PI : 0,
        );
        for (let l = 0; l < 5; l++)
          box(
            p,
            0x605679,
            j * (w / 2 + 0.02),
            h / 2,
            (l - 2) * d * 0.19,
            0.06,
            h * 0.96,
            0.1,
          );
      }
    } else {
      const n = Math.ceil(h / 0.78);
      for (let j = 0; j < n; j++) {
        box(
          p,
          rock[(j + k) % 4],
          0,
          ((j + 0.5) * h) / n,
          0,
          w - 0.04,
          h / n - 0.012,
          d - 0.04,
        );
        for (let a of [-1, 1])
          box(
            p,
            0x82442d,
            (j % 2 ? 0.19 : -0.19) * w,
            ((j + 0.5) * h) / n,
            a * (d / 2 - 0.02),
            0.025,
            h / n,
            0.015,
          );
      }
      box(p, 0xf4be7e, 0, h - 0.09, 0, w, 0.18, d);
      if (h > 3) {
        box(p, 0x3c7976, 0, h - 0.46, 0, w + 0.01, 0.27, d + 0.01);
        for (let a of [-1, 1])
          for (let j = -2; j <= 2; j++)
            box(
              p,
              0xfcc565,
              j * w * 0.16,
              h - 0.46,
              a * (d / 2 + 0.012),
              0.13,
              0.13,
              0.03,
            ).rotation.z = PI / 4;
      }
    }
  }
  for (let j = 0; j < 4; j++) {
    const outer = group(geo);
    outer.rotation.y = (j * PI) / 2;
    box(
      outer,
      night ? 0x16142a : 0xb56338,
      0,
      1.25,
      -R - 0.45,
      2 * R + 2,
      2.5,
      1,
    );
    box(
      outer,
      night ? neon[j % 2] : 0xffc589,
      0,
      2.5,
      -R - 0.45,
      2 * R + 2,
      0.13,
      1.14,
    );
    for (let k = -5; k <= 5; k++) {
      const x = k * 6,
        h = 6 + rand() * 23;
      if (night) {
        box(outer, 0x16162f, x, h / 2, -R - 6, 5.6, h, 6);
        for (let a = 0; a < 4; a++)
          for (let l = 4; l < h; l += 1.4)
            if (rand() > 0.42)
              box(
                outer,
                rand() > 0.85 ? neon[j % 2] : lit(0x505791),
                x - 1.9 + a * 1.25,
                l,
                -R - 2.97,
                0.71,
                0.38,
                0.06,
              );
        box(outer, neon[j % 2], x, h, -R - 6, 5.65, 0.12, 6.05);
      } else {
        const mesa = group(outer, x, 0, -R - 10);
        for (let l = 0; l < 5; l++)
          cyl(
            mesa,
            rock[l % 4],
            0,
            (h * (l + 0.5)) / 5,
            0,
            7 - l * 0.65,
            8 - l * 0.65,
            h * 0.21,
            7,
          );
        if (k % 2 === 0) {
          const tree = group(outer, x, 0, -R - 1.8);
          cyl(tree, 0x784731, 0, 3.5, 0, 0.19, 0.37, 7, 9);
          for (let a = 0; a < 10; a++) {
            const leaf = group(tree, 0, 7, 0);
            leaf.rotation.y = a * 2.4;
            ball(
              leaf,
              a % 2 ? 0x3d7642 : 0x729246,
              1.75,
              0.15,
              0,
              2.34,
              0.15,
              0.54,
              1,
            ).rotation.z = rand() * 0.55 - 0.35;
          }
        }
      }
    }
  }
  for (const i of [-1, 1]) {
    if (night) {
      block(i * 8, -i * 8, 6, 6, 5.3, 0);
      block(i * 16, i * 12, 5, 9, 6.2, 1);
      block(i * 6, i * 17, 5, 5, 4.9, 2);
      block(i * 17, -i * 15, 5, 7, 7, 0);
      block(i * 4.8, i * 2.6, 2, 5, 2.4, 1);
      block(i * 11, i * 4, 3, 2, 1.12, 2);
      block(i * 16, -i * 2, 5, 3, 2.5, 0);
      block(i * 3, -i * 10, 2, 3, 1.12, 0);
      for (let k = 0; k < 3; k++)
        block(i * 6, i * (12.5 - k * 2.4), 2.3, 2.2, 1 + k, 1);
      for (let k = 0; k < 3; k++) {
        const z = i * (3 + k * 6);
        for (let j = -10; j <= 10; j++) {
          const y = 6.6 + 0.022 * j * j;
          bar(
            geo,
            ink,
            new V(j * 2, y, z),
            new V((j + 1) * 2, 6.6 + 0.022 * (j + 1) ** 2, z),
            0.022,
          );
          cyl(
            geo,
            neon[(j + 10 + k) % 3],
            j * 2,
            y - 0.42,
            z,
            0.24,
            0.24,
            0.68,
            10,
          );
          cyl(geo, ink, j * 2, y - 0.8, z, 0.17, 0.17, 0.1, 8);
        }
      }
      for (const x of [2.2, 2.45])
        box(floor, neon[i > 0 ? 1 : 0], i * x, 0.008, 0, 0.043, 0.015, 42);
      const glow = new T.PointLight(i > 0 ? 0xff2491 : 0x35caff, 64, 17);
      glow.position.set(5 * i, 3.8, 5 * i);
      s.add(glow);
    } else {
      block(i * 6, -i * 6, 3.7, 4.2, 5.9, 2);
      block(i * 15, -i * 6, 3.7, 4.2, 5.9, 2);
      box(geo, 0xe0a162, i * 10.5, 6.45, -i * 6, 13, 1.2, 4.2);
      box(geo, 0x427d70, i * 10.5, 6.47, -i * 6, 13.1, 0.34, 4.3);
      block(i * 10, i * 8, 4.3, 6, 3.4);
      block(i * 19, i * 14, 4, 10, 4.5);
      block(i * 21, -i * 18, 7, 4, 4.3);
      block(i * 5, i * 22, 6, 5, 3.1);
      block(i * 14, i * 21, 4, 4, 1.3);
      block(i * 4, i * 1, 2.1, 4, 2.5);
      block(i * 22, -i * 1, 4, 6, 2.3);
      block(i * 9, -i * 15, 3, 5, 2.3);
      block(i * 14, -i * 20, 3, 4, 1.23);
      block(i * 3, -i * 12, 2.6, 3, 1.21);
      for (let j = 0; j < 4; j++)
        block(i * (5 + j * 2.65), i * 13, 2.6, 3.3, 0.97 + j * 0.92, j);
      for (let j = -1; j <= 1; j++)
        block(i * 24, i * (13 + j * 5), 2.2, 2.2, 4 + 2 * Math.cos(j * 2), 1);
    }
  }
  bake(floor, false, road);
  bake(geo, true, slab);
  for (const [x, z] of zones)
    ring(s, lit(0xffeb97), x, 0.032, z, 3, 0.033).rotation.x = PI / 2;
}
