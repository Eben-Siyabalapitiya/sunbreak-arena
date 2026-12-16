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
  ],
  limit = 21;
const sand = 0xffedcf,
  teal = 0x148190,
  clay = 0xe1633c,
  gold = 0xffba32,
  stone = 0x697e96;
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
  p.add(new T.HemisphereLight(0xfffaff, 0xa2b3d5, 1.88));
  const d = new T.DirectionalLight(0xffedd0, 2.18);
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
    let rim = new T.DirectionalLight(0x87faff, 3);
    rim.position.set(2, 1, -2);
    p.add(rim);
  }
  return d;
}
export function arena(s) {
  s.fog = new T.FogExp2(0xb3e6ff, 0.014);
  light(s, true);
  let sky = mesh(
    s,
    new T.SphereGeometry(225, 36, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader:
        "varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec3 v;void main(){
 vec3 d=normalize(v);float f=smoothstep(-.05,.54,d.y);
 vec3 c=mix(vec3(.58,.87,1.),vec3(.018,.37,.86),pow(f,.52));
 float g=max(dot(d,normalize(vec3(-.54,.46,-.74))),0.);
 gl_FragColor=vec4(c+vec3(1.,.8,.5)*(.54*pow(g,16.)+4.*pow(g,600.)),1.);
 #include <colorspace_fragment>
 }`,
    }),
    0,
    0,
    0,
  );
  sky.renderOrder = -10;
  let far = group(s);
  box(far, 0x1498bd, 0, -4.5, 0, 300, 1, 300);
  for (let j = 0; j < 42; j++) {
    let k = j * 2.4,
      x = Math.cos(k),
      z = Math.sin(k),
      r = 52 + rand() * 51,
      h = 6 + rand() * 17;
    let o = cyl(far, 0x638ba6, x * r, -6, z * r, 4, 10, h * 2, 7);
    o.rotation.z = rand() * 0.4;
    if (j % 2 === 0)
      for (let i = 0; i < 6; i++)
        ball(
          far,
          lit(0xfffdf7),
          x * 112 + i * 4,
          16 + rand() * 7 + h,
          z * 112,
          6 + rand() * 10,
          2 + rand() * 6,
          10,
          1,
        );
    if (j % 5 === 0) {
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
  for (let j = 0; j < 100; j++)
    box(
      far,
      lit(0x9bf9ff),
      rand() * 135 - 68,
      -3.97,
      rand() * 135 - 68,
      rand() * 10,
      0.01,
      0.12,
    );
  bake(far);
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
  bake(base);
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
    for (let j = 0; j < 8; j++)
      ball(
        p,
        j % 2 ? 0x478f63 : 0x77ae48,
        w * 0.29 + rand(),
        h + 0.21,
        d * 0.53,
        0.45,
        0.3 + rand() * 0.6,
        0.48,
        0,
      );
  }
  function crate(x, z, w, d, h, c) {
    wall(x, z, w, d, h);
    let p = group(geo, x, 0, z);
    box(p, c, 0, h / 2, 0, w, h, d, 0.08);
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
      for (let j = -1; j <= 1; j++)
        box(
          q,
          white,
          j * 0.185,
          h * 0.49,
          v / 2 + 0.046,
          0.104,
          0.37,
          0.034,
        ).rotation.z = -0.46;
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
    tower(i * 8, -i * 7, 6, 7, 6.6, i > 0 ? clay : teal, i > 0 ? "02" : "01");
    tower(i * 17, -i * 16, 7, 6, 8.3, i > 0 ? teal : clay, "S");
    tower(i * 7, i * 17.6, 6, 5, 5.3, i > 0 ? teal : clay, "03");
    crate(i * 3.9, i * 2.3, 2.6, 2.5, 2.36, teal);
    crate(i * 10.2, i * 2, 3.4, 2.4, 1.27, gold);
    crate(i * 17.6, i * 1, 3.4, 3.8, 2.62, clay);
    crate(i * 16.8, i * 13, 3.4, 2.5, 2.1, teal);
    crate(i * 2, -i * 12, 2.5, 2.6, 1.37, clay);
    crate(i * 11.2, i * 10.2, 2.25, 2.6, 2.06, gold);
    for (let j = 0; j < 8; j++) {
      let p = group(props, i * (22.8 + rand() * 1.8), -2, j * 6 - 21);
      p.rotation.z = rand() * 0.24 - 0.12;
      let h = rand() * 5 + 5;
      cyl(p, 0x976257, 0, h / 2, 0, 0.14, 0.32, h, 8);
      for (let k = 0; k < 11; k++) {
        let q = group(p, 0, h, 0);
        q.rotation.y = k * 2.4;
        q.rotation.x = rand() * 0.64 - 0.46;
        for (let u = 0; u < 4; u++)
          ball(
            q,
            [0x2d9574, 0x6bc24d, 0x208067][k % 3],
            0,
            u * 0.53 - u * u * 0.19,
            u * 0.81 + 0.52,
            0.39,
            0.128,
            0.79,
            0,
          ).rotation.x = -0.57 + u * 0.355;
      }
    }
    for (let j = 0; j < 18; j++) {
      let v = (k) =>
        new V(
          i * (8 + k / 2),
          7.74 + (1.68 * k) / 18 - Math.sin((PI * k) / 18) * 2,
          -i * (7 + k / 2),
        );
      bar(props, ink, v(j), v(j + 1), 0.034);
      let pt = v(j);
      cyl(
        props,
        j % 2 ? gold : teal,
        pt.x,
        pt.y - 0.275,
        pt.z,
        0.35,
        0.01,
        0.55,
        3,
      );
    }
    let arch = group(geo, 0, 0, i * 21.65);
    for (let x of [-3.8, 3.8]) {
      box(arch, white, x, 3, 0, 0.74, 6, 1.26);
      box(arch, clay, x, 4, 0, 0.78, 1.63, 1.3);
    }
    box(arch, teal, 0, 5.6, 0, 9, 1.47, 1.26);
    box(arch, white, 0, 6.4, 0, 9.42, 0.24, 1.47);
    label(s, "SOL", 0, 5.62, i * 20.995, 3, 1.55, i === 1 ? PI : 0);
    let q = group(props, 0, 6.6, i * 22);
    ring(q, gold, 0, 2.12, 0, 1.88, 0.18);
    ring(q, lit(0xffffaa), 0, 2.12, 0, 1.62, 0.045);
    for (let j = 0; j < 5; j++)
      box(
        q,
        clay,
        0,
        1.43 + j * 0.313,
        0,
        2.72 - Math.abs(2 - j) * 0.27,
        0.24,
        0.16,
      );
  }
  bake(geo, true);
  bake(props, true);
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
