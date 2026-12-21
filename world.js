import {court,prism} from "./prism";
import {districts,district,districtHits} from "./districts";
import { terrain, weather } from "./wear";
import { surface } from "./surface";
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
export const walls = [],
  zones = [];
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
    d.shadow.mapSize.set(1024, 1024);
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

export const arenas = ["Dustline", "Frostport", "Blackout","Saffron Gate","Saltwatch","Prism Court"];
export const plans = [
  {
    radius: 22,
    start: [0, 18],
    sites: [
      [0, 0],
      [-15, 6],
      [14, -8],
    ],
    bots: [
      [-10, -19],
      [11, -18],
      [-18, -4],
      [17, 3],
      [2, -6],
      [-3, 19],
      [17, 17],
      [0, -19],
    ],
    spots: [
      [-18, 15],
      [10, 17],
      [-5, 6],
      [10, -4],
      [-14, -12],
      [17, -16],
      [0, -6],
      [4, 12],
      [-10, -2],
      [-3, -18],
    ],
    tone: "#bc9466",
  },
  {
    radius: 28,
    start: [0, 24],
    sites: [
      [0, -2],
      [18, 12],
      [-17, -10],
    ],
    bots: [
      [0, -24],
      [-19, 22],
      [19, -21],
      [-25, -2],
      [12, 4],
      [-12, -5],
      [24, 0],
      [5, 23],
    ],
    spots: [
      [-24, 24],
      [24, -24],
      [-13, 0],
      [12, 1],
      [-3, 10],
      [3, -11],
      [-24, -18],
      [19, 22],
      [2, -22],
      [14, -15],
    ],
    tone: "#89a4b8",
  },
  {
    radius: 20,
    start: [0, 17],
    sites: [
      [0, 1],
      [12, 8],
      [-13, -8],
    ],
    bots: [
      [-15, 16],
      [13, -16],
      [0, -18],
      [-18, 4],
      [16, 2],
      [2, -7],
      [-9, 1],
      [14, 11],
    ],
    spots: [
      [-14, 15],
      [14, -14],
      [0, -5],
      [-4, 9],
      [9, -8],
      [-11, 1],
      [-17, -16],
      [17, 4],
      [9, 15],
      [-2, -17],
    ],
    tone: "#938da2",
  },
];
plans.push(...districts,court);
export function arena(s, index) {
 const id=index>=3?0:index;
  seed = 1221 + index;
  const R = plans[index].radius,
    base = group(s),
    mass = group(s),
    trim = group(s),
    far = group(s);
  const sun = light(s, true);
  sun.position.set(
    ...[
      [10, 39, -12],
      [-28, 12, 14],
      [8, 20, 4],
    ][id],
  );
  sun.color.set([0xffe3b3, 0x759fe4, 0x94b3d4][id]);
  sun.intensity = [4.0, 1.62, 0][id];
  sun.castShadow = id !== 2;
  sun.shadow.autoUpdate = false;
  sun.shadow.needsUpdate = true;
  const hemi = s.children.find((c) => c.isHemisphereLight);
  hemi.intensity = [0.85, 0.82, 0.19][id];
  hemi.color.set([0xfff6dd, 0x97bbeb, 0x86a1cb][id]);
  s.fog = new T.FogExp2(
    [0xe6c49c, 0x7d92af, 0x142035][id],
    [0.013, 0.025, 0.021][id],
  );
  const ground = surface(
    2 * id,
    [0.2, 0.21, 0.19][id],
    [0.62, 0.6, 0.44][id],
    [0.97, 0.88, 0.31][id],
    [0.01, 0.04, 0.52][id],
    [1.08, 1.25, 1.11][id],
  );
  const stone = surface(
    2 * id + 1,
    [0.17, 0.27, 0.25][id],
    [1.05, 0.73, 0.64][id],
    [0.94, 0.79, 0.78][id],
    [0.01, 0.37, 0.13][id],
    [1.6, 2.5, 1.48][id],
  );
  const B = (...args) => box(trim, ...args);
  function solid(x, z, w, d, h, low = 0) {
    walls.push({
      x,
      z,
      w,
      d,
      h,
      low,
      x1: x - w / 2,
      x2: x + w / 2,
      z1: z - d / 2,
      z2: z + d / 2,
    });
  }
  if(index===5)return prism(s,sun,solid,label);
  function block(x, z, w, d, h, c) {
    solid(x, z, w, d, h);
    box(mass, c, x, h / 2, z, w, h, d);
    return group(trim, x, 0, z);
  }

  for (const i of [-1, 1]) {
    const h = [3.6, 1.65, 1.22][id],
      c = [0xefce9b, 0x686e77, 0x393f46][id];
    block(i * (R + 0.17), 0, 0.34, 2 * R + 0.65, h, c);
    block(0, i * (R + 0.17), 2 * R, 0.34, h, c);
    B(ink, i * (R + 0.17), h, 0, 0.38, 0.064, 2 * R);
    B(ink, 0, h, i * (R + 0.17), 2 * R, 0.064, 0.38);
  }
  if (id === 0) {
    const plaster = 0xffdfac,
      ochre = 0xd6a373,
      wood = 0x563e2b,
      patina = 0x42675e;
    function house(x, z, w, d, h, k) {
      const p = block(
        x,
        z,
        w,
        d,
        h,
        [plaster, ochre, 0xe3be93, 0xf8dfbd][k % 4],
      );
      box(p, 0xa47550, 0, 0.32, 0, w + 0.045, 0.64, d + 0.045);
      for (const y of [h - 0.62, h - 0.23, h])
        box(
          p,
          y === h ? 0xe1bf89 : 0xb7855e,
          0,
          y,
          0,
          w + 0.22,
          0.14,
          d + 0.22,
        );
      for (let j = 0; j < 4; j++) {
        const a = group(p);
        a.rotation.y = (PI / 2) * j;
        const span = j % 2 ? d : w,
          edge = (j % 2 ? w : d) / 2;
        for (let n = 0; n < Math.floor(span); n++)
          box(
            a,
            wood,
            n - (Math.floor(span) - 1) / 2,
            h - 0.47,
            edge,
            0.12,
            0.13,
            0.56,
          );
        const door = group(a, 0, 0, edge + 0.018);
        box(door, wood, 0, 1.24, 0, 1.66, 2.48, 0.04);
        for (let l = -3; l <= 3; l++)
          box(
            door,
            k % 2 ? 0x476059 : 0x624530,
            l * 0.208,
            1.18,
            0.04,
            0.196,
            2.35,
            0.05,
          );
        for (let l = 0; l <= 12; l++) {
          let t = (l * PI) / 12;
          box(
            door,
            0xdeb482,
            Math.cos(t) * 0.94,
            2.39 + Math.sin(t) * 0.94,
            0.03,
            0.26,
            0.32,
            0.19,
          ).rotation.z = t;
        }
        for (const side of [-1, 1]) {
          box(door, 0xd7ab78, side * 0.94, 1.21, 0, 0.25, 2.43, 0.23);
          box(door, ink, side * 0.36, 1.13, 0.09, 0.1, 0.2, 0.045);
        }
        if (h > 5)
          for (let l of [-1, 1]) {
            const win = group(a, l * span * 0.26, h - 1.86, edge + 0.015);
            box(win, 0x30251e, 0, 0, 0, 1.28, 1.45, 0.05);
            for (let m = -3; m <= 3; m++)
              box(win, wood, m * 0.165, 0, 0.04, 0.055, 1.45, 0.055);
            box(win, 0xeac394, 0, -0.77, 0.05, 1.53, 0.16, 0.39);
            for (let m of [-1, 1])
              box(win, patina, m * 0.85, 0, 0, 0.42, 1.5, 0.092);
          }
      }
    }
    if(index>=3)district(index,s,trim,house,block,solid,rand);else {
    house(1, -12, 8, 7, 6.9, 0);
    for (let k = -2; k <= 2; k++) {
      const q = group(trim, 1 + k * 1.37, 4.38, -8.44);
      box(q, patina, 0, 0, 0, 1.3, 0.72, 0.15);
      box(q, 0xd5b576, 0, 0, 0.085, 0.32, 0.32, 0.03).rotation.z = PI / 4;
    }
    const dome = group(trim, 1, 6.93, -12);
    cyl(dome, 0xe4c297, 0, 0.84, 0, 3.33, 3.46, 1.68, 40);
    for (const y of [0.19, 1.39, 1.62])
      cyl(dome, patina, 0, y, 0, 3.54, 3.54, 0.14, 48);
    for (let j = 0; j < 32; j++) {
      const q = group(dome);
      q.rotation.y = (j * PI) / 16;
      box(q, wood, 0, 0.86, 3.4, 0.25, 0.76, 0.09);
    }
    solid(1, -12, 6.9, 6.9, 9.6, 6.9);
    const profile = [
      [3.46, 1.7],
      [3.75, 2.54],
      [3.66, 3.24],
      [3.24, 4.17],
      [2.66, 4.85],
      [1.67, 5.52],
      [0.58, 6.14],
      [0.06, 6.6],
    ];
    for (let j = 1; j < profile.length; j++) {
      const [b, y] = profile[j - 1],
        [a, t] = profile[j];
      cyl(dome, 0x407571, 0, (y + t) / 2, 0, a, b, t - y, 56);
      for (let k = 0; k < 28; k++) {
        const ang = (k * PI) / 14;
        const v = (r, h) => new V(r * Math.sin(ang), h, r * Math.cos(ang));
        bar(dome, 0x99a68a, v(b, y), v(a, t), 0.045);
      }
    }
    cyl(dome, 0xbc9146, 0, 7.47, 0, 0.024, 0.099, 2, 12);
    for (let j = 0; j < 3; j++)
      ball(
        dome,
        0xd9ac62,
        0,
        6.7 + 0.44 * j,
        0,
        0.27 - 0.06 * j,
        0.26 - 0.06 * j,
        0.27 - 0.06 * j,
      );
    ring(dome, 0xf2c17d, 0, 8.52, 0, 0.39, 0.058);
    for (const i of [-1, 1]) {
      house(9 * i, 10 * i, 6, 8, 6.4, i + 1);
      house(18 * i, 11 * i, 5, 5, 5.25, i + 2);
      house(16 * i, -2 * i, 7, 6, 7.4, i + 1);
      house(8 * i, -17 * i, 4, 6, 4.6, i + 1);
      house(4 * i, 3 * i, 3.4, 4, 4.3, 1);
      for (let j = 0; j < 2; j++) {
        const q = block(
          i * (j ? 16 : 7),
          i * (j ? -10 : -3),
          4,
          1.8,
          1.13,
          ochre,
        );
        solid(i * (j ? 16 : 7), i * (j ? -10 : -3), 4.18, 2.36, 2.87, 2.45);
        box(q, wood, 0, 0.57, 0, 4.05, 1.14, 1.84);
        for (let m = -5; m <= 5; m++) {
          box(
            q,
            m % 2 ? 0x843c2e : 0xe4c59b,
            m * 0.38,
            2.69,
            0,
            0.38,
            0.12,
            2.34,
          ).rotation.x = 0.14;
          box(
            q,
            m % 2 ? 0x843c2e : 0xe4c59b,
            m * 0.38,
            2.37,
            1.14,
            0.38,
            0.29,
            0.08,
          );
        }
        for (let a of [-1, 1])
          for (let b of [-1, 1]) {
            box(q, wood, a * 1.91, 1.33, b * 0.79, 0.12, 2.66, 0.12);
            solid(
              i * (j ? 16 : 7) + a * 1.91,
              i * (j ? -10 : -3) + b * 0.79,
              0.12,
              0.12,
              2.74,
            );
          }
        for (let m = -4; m <= 4; m++)
          for (let n = -1; n <= 1; n++)
            ball(
              q,
              m < 0 ? 0xb46830 : 0x70804b,
              m * 0.387,
              1.25,
              n * 0.38,
              0.19,
              0.16,
              0.2,
              0,
            );
      }
      for (let j = 0; j < 2; j++)
        block(i * (13.6 + j * 1.87), i * 17, 1.8, 2.1, 1 + j, 0xf6d9b5);
      for (let j = -4; j <= 4; j++) {
        let h = 4 + rand() * 6;
        box(far, j % 2 ? ochre : plaster, j * 6, h / 2, i * 26, 5.8, h, 6);
        box(far, ochre, i * 27, h * 0.4, j * 6, 6, h * 0.8, 5.9);
      }
      for (let j = 0; j < 18; j++) {
        let x = j * 2 - 18;
        bar(
          trim,
          ink,
          new V(x, 7 + 0.006 * x * x, i * 6),
          new V(x + 2, 7 + 0.006 * (x + 2) ** 2, i * 6),
          0.026,
        );
        if (j % 2 && Math.abs(x) > 3)
          box(
            trim,
            j % 3 ? 0x875642 : 0xab976c,
            x,
            6.58 + 0.006 * x * x,
            i * 6,
            1.1,
            0.91,
            0.038,
          ).rotation.z = 0.1;
      }
    }
  }

  }
  if (id === 1) {
    const snow = 0xe2ebf3,
      iron = 0x404956;
    function cargo(x, z, axis, count, k) {
      const p = group(trim, x, 0, z);
      p.rotation.y = axis ? PI / 2 : 0;
      solid(x, z, axis ? 10 : 3.35, axis ? 3.35 : 10, count * 3.24 + 0.08);
      for (let j = 0; j < count; j++) {
        const t = group(p, 0, j * 3.24, 0),
          c = [0x984e3b, 0x37586e, 0x797c70, 0xb39d6d, 0x485e60][(k + j) % 5];
        const q = group(mass, x, j * 3.24, z);
        q.rotation.y = p.rotation.y;
        box(q, c, 0, 1.62, 0, 3.21, 3.24, 9.94);
        for (let a of [-1, 1]) {
          for (let i = -12; i <= 12; i++)
            box(t, c, a * 1.61, 1.61, i * 0.393, 0.105, 2.95, 0.19);
          for (let y of [0.08, 3.16])
            box(t, iron, 1.61 * a, y, 0, 0.13, 0.16, 10);
          for (let b of [-1, 1]) {
            box(t, c, b * 0.79, 1.61, a * 4.975, 1.5, 3.03, 0.05);
            for (let y of [0.33, 1.52, 2.79])
              box(t, iron, b * 0.79, y, a * 5, 1.47, 0.07, 0.05);
            for (let v of [0.42, 1.17])
              cyl(t, 0x939a9b, b * v, 1.62, a * 5.049, 0.038, 0.038, 2.97, 6);
            box(t, iron, b * 1.59, 1.62, a * 4.93, 0.12, 3.24, 0.15);
            box(t, 0xebe2c9, b * 0.85, 2.32, a * 5.024, 0.46, 0.26, 0.04);
            for (let y of [0.3, 2.86])
              box(t, 0xcea959, b * 1.45, y, a * 5.02, 0.16, 0.32, 0.046);
          }
        }
      }
      box(p, snow, 0, count * 3.24, 0, 3.42, 0.16, 10.08);
      for (let j of [-1, 1]) {
        for (let k = 0; k < 5; k++)
          ball(
            p,
            snow,
            1.62 * j,
            0.015,
            k * 1.85 - 3.8,
            0.17 + 0.22 * rand(),
            0.095 + 0.15 * rand(),
            1.15,
            1,
          );
        for (let k = 0; k < 10; k++)
          box(
            p,
            snow,
            1.66 * j,
            count * 3.24 - 0.05,
            k - 4.5,
            0.05,
            0.08 + rand() * 0.24,
            0.99,
          );
      }
    }
    for (const i of [-1, 1]) {
      cargo(i * 6, i * 12, false, 2, i + 1);
      cargo(i * 7, -i * 7, false, 1, 3);
      cargo(i * 14, i * 17, true, 1, 2);
      cargo(i * 17, i * 4, false, 2, 0);
      cargo(i * 20, -i * 16, true, 2, 1);
      cargo(i * 10, -i * 21, true, 1, 0);
      cargo(i * 24, i * 11, false, 1, 4);
      for (let j = 0; j < 3; j++) {
        const x = i * (10 + j * 2.2),
          q = block(x, i * 13, 2.1, 2.6, (j + 1) * 1.02, 0x67615a);
        for (let h = 0.2; h < (j + 1) * 1.02; h += 0.34)
          box(q, iron, 0, h, 0, 2.13, 0.06, 2.62);
        box(q, snow, 0, (j + 1) * 1.02, 0, 2.14, 0.07, 2.63);
      }
      for (let n = -2; n <= 2; n++) {
        const mast = group(far, i * 30, 0, n * 13);
        cyl(mast, iron, 0, 5, 0, 0.095, 0.25, 10);
        box(mast, iron, 0, 10, 0, 0.5, 1.2, 2.7);
        for (let j = -2; j <= 2; j++)
          box(mast, lit(0xffdfac), -i * 0.26, 10, j * 0.49, 0.06, 0.78, 0.38);
      }
      for (let j = -3; j <= 3; j++)
        box(far, iron, j * 11, 2.4, 34 * i, 10, 4.8, 7);
    }
    function crane(x, z, angle, scale) {
      const p = group(trim, x, 0, z);
      p.scale.setScalar(scale);
      p.rotation.y = angle;
      const ochre = 0xbd7e39;
      for (let a of [-1, 1])
        for (let b of [-1, 1]) {
          bar(
            p,
            ochre,
            new V(a * 4, 0, b * 3),
            new V(a * 1.5, 11, b * 1.5),
            0.63,
          );
          box(p, iron, a * 4, 0.55, b * 3, 1.3, 1.1, 2);
          bar(
            p,
            ochre,
            new V(a * 1.5, 11, b * 1.5),
            new V(a * 0.25, 20, b * 0.28),
            0.33,
          );
        }
      box(p, ochre, 0, 11, 0, 6, 1, 5);
      box(p, iron, 0, 12.3, 0, 4, 1.9, 4);
      box(p, ochre, 2, 12.1, 2, 2.2, 2.31, 2);
      box(p, 0x212f3a, 2, 12.52, 2, 2.27, 1.03, 2.12);
      const arm = group(p, 0, 13.3, 0);
      arm.rotation.z = 0.17;
      for (const b of [-1, 1]) {
        for (let h of [0, 1.8]) box(arm, ochre, 7, h, b * 0.88, 31, 0.25, 0.22);
        for (let n = -4; n <= 10; n++)
          bar(
            arm,
            ochre,
            new V(n * 2, n % 2 ? 1.8 : 0, b * 0.88),
            new V(n * 2 + 2, n % 2 ? 0 : 1.8, b * 0.88),
            0.14,
          );
        bar(p, iron, new V(0, 20, 0), new V(22, 17, b * 0.88), 0.077);
        bar(p, iron, new V(0, 20, 0), new V(-8, 12, b * 0.88), 0.09);
        box(p, iron, 19, 11.6, b * 0.39, 0.044, 9.7, 0.044);
      }
      box(p, ochre, 19, 6.68, 0, 0.91, 1, 1.2);
      ring(p, iron, 19, 5.99, 0, 0.43, 0.11);
      box(p, iron, -6, 12, 0, 4, 3, 2.4);
      ball(p, lit(0xff5f3b), 0, 20.1, 0, 0.22, 0.22, 0.22);
    }
    crane(-5, -18, 0.15, 1);
    label(s, "06", -5.9, 12.26, -15.58, 1.76, 1.24, 0.15, "#eadcc1");
    for (const i of [-1, 1])
      for (const j of [-1, 1]) {
        const x = -5 + 3.95 * i + 0.45 * j,
          z = -18 - 0.6 * i + 2.97 * j;
        solid(x, z, 1.62, 2.29, 1.1);
        solid(x - 0.44 * i, z - 0.26 * j, 1.98, 1.98, 5.3);
      }
    crane(34, 9, PI * 0.76, 0.72);
  }
  if (id === 2) {
    const steel = 0x424e59,
      glass = 0x162638,
      warm = lit(0xffd7a0),
      cool = lit(0x9bc8df);
    function glow(x, y, z, color, power, r) {
      const light = new T.PointLight(color, power, r);
      light.position.set(x, y, z);
      s.add(light);
    }
    function room(x, z, w, d, h, n) {
      const p = block(x, z, w, d, h, 0x929897);
      for (const i of [-1, 1]) {
        box(p, glass, i * (w / 2 + 0.01), 1.9, 0, 0.045, 1.72, d * 0.68);
        for (let k = -5; k <= 5; k++)
          box(
            p,
            steel,
            i * (w / 2 + 0.053),
            1.92 + k * 0.144,
            0,
            0.08,
            0.06,
            d * 0.69,
          );
        box(
          p,
          n % 2 ? warm : cool,
          i * (w / 2 + 0.094),
          2.94,
          0,
          0.14,
          0.071,
          d * 0.56,
        );
        box(p, steel, 0, h - 0.07, 0, w + 0.08, 0.14, d + 0.08);
        box(p, glass, 0, 1.4, i * (d / 2 + 0.02), 1.81, 2.8, 0.05);
        for (let j = -4; j <= 4; j++)
          box(
            p,
            steel,
            0,
            1.1 + j * 0.22,
            i * (d / 2 + 0.06),
            1.71,
            0.083,
            0.046,
          );
        box(
          p,
          n % 2 ? cool : warm,
          0,
          2.9,
          i * (d / 2 + 0.07),
          1.7,
          0.064,
          0.09,
        );
        for (const a of [-1, 1])
          cyl(
            p,
            steel,
            i * (w / 2 - 0.12),
            h / 2,
            a * (d / 2 + 0.07),
            0.068,
            0.068,
            h,
            7,
          );
      }
    }
    function ac(x, z, w = 3.2, d = 2.2, h = 1.41) {
      const p = block(x, z, w, d, h, 0x8d989c);
      box(p, steel, 0, 0.18, 0, w + 0.05, 0.36, d + 0.04);
      for (let i of [-1, 1]) {
        for (let j = 0; j < 9; j++)
          box(
            p,
            glass,
            0,
            0.43 + j * 0.092,
            i * (d / 2 + 0.011),
            w * 0.89,
            0.045,
            0.035,
          );
        cyl(p, glass, i * w * 0.24, h, 0, 0.64, 0.64, 0.05, 18);
        for (let j = 0; j < 4; j++)
          ring(
            p,
            steel,
            i * w * 0.24,
            h + 0.04,
            0,
            0.21 + 0.13 * j,
            0.018,
          ).rotation.x = PI / 2;
        for (let j = 0; j < 3; j++)
          box(
            p,
            steel,
            i * w * 0.24,
            h + 0.052,
            0,
            1.27,
            0.02,
            0.034,
          ).rotation.y = (j * PI) / 3;
      }
    }
    function step(x, z, w, d, h, c) {
      const q = block(x, z, w, d, h, c);
      box(q, steel, 0, h - 0.09, 0, w + 0.06, 0.18, d + 0.06);
      for (let a of [-1, 1]) {
        box(q, glass, 0, h / 2, a * (d / 2 + 0.01), w * 0.86, h * 0.68, 0.03);
        for (let l = -3; l <= 3; l++)
          box(
            q,
            steel,
            l * w * 0.11,
            h / 2,
            a * (d / 2 + 0.05),
            0.06,
            h * 0.73,
            0.08,
          );
        for (let b of [-1, 1])
          box(
            q,
            0xb19869,
            b * w * 0.37,
            h - 0.11,
            a * (d / 2 + 0.06),
            w * 0.2,
            0.053,
            0.02,
          );
      }
    }
    for (let i of [-1, 1]) {
      room(i * 7, i * 9, 6, 6, 3.84, i + 1);
      room(i * 14, -i * 4, 6, 5, 5, 1);
      room(i * 6, -i * 13, 5, 6, 4.3, 2);
      ac(i * 4, i * 2);
      ac(i * 15, i * 13);
      ac(i * 10, -i * 10);
      for (let k = 0; k < 3; k++) {
        step(i * (6 + k * 2), i * 13.2, 1.95, 2.32, 1.2 * (k + 1), 0x68727a);
        step(i * (4 + k * 2.35), -i * 5, 2.28, 2.16, 1.27 * (k + 1), 0x68727a);
      }
      for (let k = 0; k < 2; k++)
        step(
          i * (9.6 + k * 2.2),
          -i * 14,
          2.08,
          2.3,
          3.18 - k * 1.16,
          0x636f74,
        );
      for (let j = -4; j <= 4; j++) {
        const h = 8 + rand() * 46;
        const city = group(far, j * 7, -9, i * (25 + rand() * 12));
        box(city, 0x141b25, 0, h / 2, 0, 6.6, h, 7);
        for (let l = 1; l < h / 2; l++)
          for (let k = -2; k <= 2; k++)
            if (rand() > 0.55)
              box(
                city,
                lit(rand() < 0.55 ? 0xc7b594 : 0x93a5bf),
                k * 1.17,
                l * 2,
                -i * 3.52,
                0.79,
                0.8,
                0.04,
              );
        box(far, 0x182332, 32 * i, h * 0.5 - 11, j * 7, 9, h, 6.8);
      }
      for (let j of [-1, 1]) {
        const x = i * 11,
          z = j * 15.7;
        solid(x, z, 0.35, 0.35, 6);
        cyl(trim, steel, x, 3, z, 0.078, 0.16, 6);
        B(steel, x - i * 0.72, 6, z, 1.61, 0.16, 0.28);
        B(warm, x - i * 1.3, 5.87, z, 0.91, 0.11, 0.43);
        glow(x - i * 1.3, 5.5, z, 0xffc789, 115, 18);
      }
    }
    const tower = group(trim, -6, 0, -13);
    for (let i of [-1, 1])
      for (let j of [-1, 1]) {
        box(tower, steel, i * 1.63, 6, j * 1.97, 0.25, 12, 0.25);
        bar(
          tower,
          steel,
          new V(i * 1.63, 4.4, j * 1.97),
          new V(-i * 1.63, 11.4, j * 1.97),
          0.094,
        );
        solid(-6 + i * 1.63, -13 + j * 1.97, 0.28, 0.28, 12);
      }
    solid(-6, -13, 6, 6, 19, 12);
    solid(-6, -10.4, 10.8, 0.3, 11, 7.56);
    cyl(tower, 0x715044, 0, 15, 0, 3, 3, 6, 32);
    for (let j = 0; j < 7; j++)
      cyl(tower, steel, 0, 12 + j, 0, 3.06, 3.06, 0.091, 32);
    cyl(tower, steel, 0, 18.8, 0, 0.09, 3.35, 1.6, 32);
    glow(-5, 14, -8, 0xffb27e, 43, 11);
    ball(tower, lit(0xff533c), 0, 19.77, 0, 0.17, 0.17, 0.17);
    box(tower, glass, 0, 9.28, 2.6, 10.8, 3.44, 0.3);
    label(s, "NOCTURNE", -6, 9.34, -10.2, 10.2, 2.76, 0, "#ff8970");
    B(lit(0xff765e), -6, 7.6, -10.23, 10.6, 0.071, 0.1);
    for (const a of [-1, 1]) {
      const p = group(far, a * 16, 8.3, -22);
      box(p, 0x111820, 0, 0, 0, 9, 3.6, 0.2);
      for (const j of [-1, 1]) box(p, steel, j * 3, -6, 0, 0.3, 10, 0.3);
      for (const y of [-1.71, 1.71])
        box(p, lit(a === 1 ? 0xff8450 : 0x72c9e2), 0, y, 0.13, 9, 0.074, 0.06);
      label(
        s,
        a === 1 ? "KAI   07" : "METRO",
        a * 16,
        8.3,
        -21.87,
        8,
        3,
        0,
        a === 1 ? "#ff9568" : "#8bddf4",
      );
    }
    glow(-2, 6, -8, 0xff6149, 125, 19);
    glow(4, 4, 4, 0x82c9ff, 132, 20);
    glow(-6, 3, 10, 0xa7d4ff, 86, 16);
    for (let j = -9; j <= 9; j++) {
      B(steel, 0, 0.004, j * 2, 40, 0.008, 0.017);
      B(steel, j * 2, 0.004, 0, 0.017, 0.009, 40);
    }
  }
  terrain(
    base,
    s,
    id,
    R,
    weather(s, trim, id, R, walls, plans[index], solid, rand),
  );
  bake(base, false, ground);
  bake(mass, true, stone);
  bake(trim, true);
  bake(far);
  s.userData.originalDetail=trim;
  s.userData.details = index>=3?districtHits(trim):trim;
  if (id !== 0) {
    const rain = id === 2,
      pts = [];
    for (let j = 0; j < (rain ? 1500 : 920); j++) {
      const x = (rand() - 0.5) * 2 * R,
        y = rand() * 20,
        z = (rand() - 0.5) * 2 * R;
      pts.push(x, y, z);
      if (rain) pts.push(x + 0.05, y + 0.49, z);
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
    const weather = rain
      ? new T.LineSegments(
          g,
          new T.LineBasicMaterial({
            color: 0xb2c7da,
            transparent: true,
            opacity: 0.21,
            depthWrite: false,
          }),
        )
      : new T.Points(
          g,
          new T.PointsMaterial({
            color: 0xe5ecff,
            transparent: true,
            depthWrite: false,
            opacity: 0.65,
            size: 0.065,
          }),
        );
    weather.frustumCulled = false;
    s.add(weather);
    s.userData.advance = (dt) => {
      const p = g.attributes.position;
      for (let j = 0; j < p.count; j += rain ? 2 : 1) {
        let y = p.getY(j) - dt * (rain ? 19 : 1.5);
        if (y < 0) y += 20;
        p.setY(j, y);
        if (rain) p.setY(j + 1, y + 0.49);
      }
      p.needsUpdate = true;
    };
  }
}
