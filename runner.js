import * as T from "three";
import {
  V,
  contour,
  isBlade,
  box,
  ball,
  cyl,
  bar,
  mesh,
  lit,
  PI,
  bake,
  group,
  gun,
  ink,
  black,
  carbon,
  ice,
} from "./art";
import { cloth, metal, ripstop } from "./surface";
const { sin, cos, abs, sqrt, max, min } = Math,
  up = new V(0, 1, 0),
  down = new V(0, -1, 0);
const suit = 0x54554e,
  straps = 0x282922,
  web = 0x6a634e,
  hem = 0x807765;
// Tailored elliptical cross sections with a shaped front and back.
function shell(p, c, sections, n = 16) {
  const verts = [],
    indices = [];
  sections.forEach(([y, x, z, offset = 0], j) => {
    for (let i = 0; i < n; i++) {
      const a = (i * 2 * PI) / n;
      verts.push(sin(a) * x, y, cos(a) * z + offset);
      const k = j * n + i,
        l = j * n + ((i + 1) % n);
      if (j) indices.push(k - n, l - n, k, k, l - n, l);
    }
  });
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return mesh(p, g, c, 0, 0, 0);
}
function helmet(p, c, b, hero) {
  // Balaclava, smoked goggles and a separate helmet shell.
  const hood = group(p);
  shell(
    hood,
    0x242524,
    [
      [-0.24, 0.079, 0.083],
      [-0.119, 0.078, 0.102, 0.035],
      [-0.101, 0.092, 0.12, 0.023],
      [-0.055, 0.107, 0.125, 0.014],
      [-0.02, 0.109, 0.145, 0.016],
      [0.023, 0.11, 0.119],
      [0.09, 0.104, 0.121],
      [0.14, 0.061, 0.072],
      [0.149, 0, 0],
    ],
    24,
  );
  for (let i = 0; i < 4; i++)
    shell(
      hood,
      i % 2 ? 0x333433 : 0x262825,
      [
        [-0.143 + i * 0.019, 0.071, 0.087, 0.017],
        [-0.131 + i * 0.019, 0.092, 0.113, 0.025],
        [-0.124 + i * 0.019, 0.09, 0.103, 0.027],
      ],
      20,
    );
  for (let i of [-1, 1])
    for (let j = 0; j < 4; j++)
      bar(
        hood,
        0x393a37,
        new V(i * 0.012, -0.047 - 0.014 * j, 0.149 - j * 0.001),
        new V(i * 0.079, -0.058 - 0.017 * j, 0.11),
        0.003,
      );
  bake(hood, false, cloth);
  const hat = group(p),
    mask = group(p);
  p.userData.helmet = { hood, mask };
  const crown = shell(
    hat,
    c,
    [
      [-0.026, 0.124, 0.139, -0.027],
      [0.04, 0.132, 0.156, -0.01],
      [0.076, 0.129, 0.167],
      [0.095, 0.126, 0.157],
      [0.129, 0.112, 0.131],
      [0.156, 0.079, 0.086],
      [0.17, 0.037, 0.05],
      [0.172, 0, 0],
    ],
    28,
  );
  const lower = crown.geometry.attributes.position;
  for (let i = 0; i < 56; i++) {
    const v = i < 28 ? -0.026 : 0.04;
    lower.setY(
      i,
      T.MathUtils.lerp(
        v,
        i < 28 ? 0.061 : 0.068,
        T.MathUtils.smoothstep(lower.getZ(i), 0.018, 0.068),
      ),
    );
  }
  crown.geometry.computeVertexNormals();
  shell(
    hat,
    ink,
    [
      [0.066, 0.13, 0.17],
      [0.077, 0.135, 0.172],
      [0.085, 0.133, 0.163],
    ],
    24,
  );
  box(hat, ink, 0, 0.12, 0.147, 0.068, 0.076, 0.029, 0.008).rotation.x = -0.44;
  box(hat, b, 0, 0.121, 0.164, 0.044, 0.045, 0.016, 0.005).rotation.x = -0.44;
  box(hat, black, 0, 0.119, 0.171, 0.027, 0.022, 0.01, 0.002).rotation.x =
    -0.44;
  for (let i of [-1, 1]) {
    box(
      hat,
      straps,
      i * 0.124,
      0.043,
      -0.014,
      0.031,
      0.044,
      0.173,
      0.008,
    ).rotation.x = -0.19;
    box(hat, black, i * 0.121, -0.019, -0.016, 0.054, 0.126, 0.093, 0.025);
    box(hat, b, i * 0.147, -0.021, -0.016, 0.026, 0.097, 0.081, 0.012);
    for (let j = 0; j < 3; j++)
      box(hat, ink, i * 0.162, -0.037 + j * 0.015, -0.013, 0.006, 0.005, 0.043);
    bar(
      mask,
      ink,
      new V(i * 0.11, 0.079, -0.086),
      new V(i * 0.142, 0.005, -0.036),
      0.008,
    );
    bar(
      mask,
      b,
      new V(i * 0.102, -0.018, 0.049),
      new V(i * 0.05, -0.114, 0.105),
      0.011,
    );
    box(
      mask,
      black,
      i * 0.058,
      0.019,
      0.122,
      0.131,
      0.093,
      0.055,
      0.024,
    ).rotation.y = 0.39 * i;
    bar(
      hat,
      carbon,
      new V(i * 0.014, 0.163, 0.051),
      new V(i * 0.105, 0.099, 0.073),
      0.006,
    );
  }
  bar(mask, ink, new V(-0.144, -0.035, 0), new V(-0.137, -0.087, 0.121), 0.005);
  bar(
    mask,
    ink,
    new V(-0.137, -0.087, 0.121),
    new V(-0.049, -0.085, 0.159),
    0.005,
  );
  box(mask, carbon, -0.041, -0.085, 0.157, 0.052, 0.021, 0.022, 0.008);
  for (let i of [-1, 1]) {
    contour(
      hat,
      ink,
      [
        [i * 0.092, 0.071, 0.108, 0.004],
        [i * 0.109, 0.116, 0.01, 0.006],
        [i * 0.088, 0.102, -0.109, 0.005],
        [i * 0.087, 0.041, -0.148, 0.004],
      ],
      10,
      6,
    );
    for (let k = 0; k < 4; k++)
      box(
        hat,
        b,
        i * 0.136,
        0.051,
        -0.07 + k * 0.023,
        0.013,
        0.022,
        0.016,
        0.004,
      );
    cyl(
      hat,
      carbon,
      i * 0.16,
      -0.019,
      -0.015,
      0.031,
      0.031,
      0.013,
      16,
    ).rotation.z = PI / 2;
    cyl(
      hat,
      ink,
      i * 0.168,
      -0.019,
      -0.015,
      0.022,
      0.022,
      0.007,
      16,
    ).rotation.z = PI / 2;
  }
  bake(mask);
  bake(hat);
  const visor = new T.MeshStandardMaterial({
    color: 0x694827,
    metalness: 0.82,
    roughness: 0.215,
    envMapIntensity: 2.6,
  });
  const lens = new T.Mesh(
    new T.CylinderGeometry(0.154, 0.161, 0.061, 32, 1, true, -0.89, 1.78),
    visor,
  );
  lens.position.set(0, 0.02, 0.011);
  lens.rotation.x = -0.085;
  mask.add(lens);
  for (let y of [-0.014, 0.054]) {
    const edge = new T.Mesh(
      new T.CylinderGeometry(0.161, 0.16, 0.009, 32, 1, true, -0.91, 1.82),
      new T.MeshStandardMaterial({ color: ink }),
    );
    edge.position.set(0, y, 0.011);
    mask.add(edge);
  }
}
function jacket(p, c, b, hero) {
  const torso = group(p);
  torso.name = "jacket";
  ball(torso, 0x464339, 0, 0.476, 0.022, 0.133, 0.083, 0.123, 3);
  shell(
    torso,
    c,
    [
      [-0.124, 0.117, 0.091],
      [-0.058, 0.168, 0.136],
      [0.024, 0.167, 0.124],
      [0.141, 0.164, 0.117],
      [0.271, 0.2, 0.145],
      [0.41, 0.225, 0.135],
      [0.482, 0.182, 0.103],
      [0.51, 0.071, 0.08],
    ],
    24,
  );
  for (let j = 0; j < 5; j++)
    shell(
      torso,
      j % 2 ? 0x474738 : 0x575446,
      [
        [0.441 + j * 0.017, 0.148, 0.135],
        [0.464 + j * 0.017, 0.167 - j * 0.007, 0.149],
        [0.481 + j * 0.017, 0.12, 0.11],
      ],
      24,
    ).rotation.z = 0.08 * sin(j * 6.9);
  shell(
    torso,
    0x414237,
    [
      [0.488, 0.135, 0.13, 0.02],
      [0.547, 0.12, 0.116, 0.02],
      [0.568, 0.088, 0.096, 0.023],
    ],
    24,
  );
  shell(torso, ink, [
    [-0.01, 0.179, 0.135],
    [0.064, 0.176, 0.137],
  ]);
  for (let j = -2; j <= 2; j++) {
    box(
      torso,
      straps,
      j * 0.074,
      0.038,
      0.132 - 0.012 * abs(j),
      0.066,
      0.096,
      0.059,
      0.009,
    );
    box(
      torso,
      web,
      j * 0.074,
      0.057,
      0.164 - 0.012 * abs(j),
      0.058,
      0.026,
      0.012,
      0.004,
    );
  }
  box(torso, web, 0, 0.282, 0.095, 0.34, 0.311, 0.157, 0.046);
  box(torso, suit, 0, 0.309, -0.131, 0.351, 0.341, 0.143, 0.041);
  for (let i of [-1, 1]) {
    box(
      torso,
      straps,
      i * 0.151,
      0.329,
      0.125,
      0.076,
      0.304,
      0.061,
      0.013,
    ).rotation.z = i * 0.186;
    box(
      torso,
      web,
      i * 0.157,
      0.419,
      0.083,
      0.067,
      0.148,
      0.139,
      0.019,
    ).rotation.x = -0.43;
    box(torso, carbon, i * 0.161, 0.407, 0.158, 0.065, 0.056, 0.025, 0.008);
    box(torso, ink, i * 0.161, 0.406, 0.173, 0.041, 0.03, 0.008);
    box(torso, c, i * 0.178, 0.256, -0.097, 0.083, 0.19, 0.124, 0.023);
    box(torso, ink, i * 0.115, 0.288, -0.207, 0.025, 0.3, 0.027, 0.01);
  }
  for (let j = 0; j < 5; j++)
    box(torso, hem, 0, 0.237 + j * 0.039, 0.17, 0.282, 0.021, 0.014, 0.003);
  for (let i = -1; i <= 1; i++) {
    box(torso, suit, i * 0.108, 0.205, 0.174, 0.098, 0.149, 0.069, 0.012);
    box(torso, web, i * 0.108, 0.241, 0.208, 0.093, 0.064, 0.016, 0.005);
    box(torso, straps, i * 0.108, 0.212, 0.217, 0.026, 0.073, 0.006);
    if (hero)
      for (let j of [-1, 1])
        box(
          torso,
          hem,
          i * 0.108 + j * 0.036,
          0.236,
          0.218,
          0.002,
          0.057,
          0.003,
        );
  }
  box(torso, ink, 0, 0.364, 0.18, 0.171, 0.061, 0.019, 0.005);
  for (let j = -1; j <= 1; j++)
    box(torso, b, j * 0.025, 0.364, 0.191, 0.014, 0.029, 0.003).rotation.z =
      -0.38;
  for (let s of [-1, 1]) {
    for (let j = 0; j < 5; j++)
      box(torso, ink, s * 0.159, 0.29 + j * 0.018, 0.162, 0.049, 0.005, 0.012);
    box(torso, ink, s * 0.165, 0.132, 0.117, 0.052, 0.093, 0.067, 0.008);
    box(torso, hem, s * 0.165, 0.156, 0.151, 0.036, 0.021, 0.012);
  }
  contour(
    torso,
    black,
    [
      [-0.16, 0.462, -0.012, 0.007],
      [-0.196, 0.426, 0.104, 0.006],
      [-0.186, 0.365, 0.177, 0.006],
      [-0.173, 0.32, 0.182, 0.006],
      [-0.097, 0.302, 0.168, 0.007],
    ],
    16,
    7,
  );
  bake(torso, false, cloth);
}
function limb(p, length, r, c, upper, arm, side) {
  const obj = group(p),
    fabric = group(obj);
  obj.userData.restLength = length;
  const profile = upper
    ? [
        0.68, 0.77, 0.78, 0.79, 0.83, 0.94, 0.97, 0.99, 1, 0.97, 0.96, 0.87,
        0.64, 0.07,
      ]
    : [
        0.72, 0.69, 0.71, 0.79, 0.89, 0.98, 1, 0.986, 0.915, 0.83, 0.86, 0.82,
        0.63, 0.08,
      ];
  const segments = arm ? 18 : 22;
  const layers = profile.map((w, j) => [
    j < 11 ? length * (j / 11 - 1) - 0.007 : (j - 11) * r * 0.4,
    w * r * (arm ? 0.95 : 0.93),
    w * r * (arm ? 1 : 1.09),
    !arm && !upper ? -Math.sin((j / 13) * PI) * 0.021 : 0,
  ]);
  const garment = shell(fabric, c, layers, segments);
  const pos = garment.geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const a = ((i % segments) * PI * 2) / segments,
      t = Math.floor(i / segments) / 13;
    let f =
      1 +
      0.03 * Math.cos(a * 6 + t * 7) +
      0.044 * Math.sin(t * 47 + Math.cos(a * 3 + side) * 2 + 0.3 * side);
    pos.setXYZ(
      i,
      pos.getX(i) * f,
      pos.getY(i) + r * 0.069 * sin(a * 3.4 + t * 7),
      pos.getZ(i) * f,
    );
  }
  garment.geometry.computeVertexNormals();
  ball(fabric, c, 0, -length + 0.016, 0, r * 0.72, r * 0.69, r * 0.77, 1);
  for (let i = 0; i < 3; i++) {
    const t = 0.32 + i * 0.093;
    contour(
      fabric,
      c,
      [
        [-0.65 * r, -length * t, r * 0.47, 0.002],
        [-0.31 * r, -length * t - 0.013, 0.824 * r, 0.008],
        [0.42 * r, -length * t - 0.024, r * 0.78, 0.006],
        [0.77 * r, -length * t - 0.028, 0.33 * r, 0.001],
      ],
      8,
      5,
    );
  }
  if (upper) {
    cyl(
      fabric,
      arm ? 0xaa4931 : straps,
      0,
      -0.133,
      0,
      r * 1.041,
      r * 1.017,
      arm ? 0.062 : 0.034,
      16,
    );
    box(
      fabric,
      arm ? ink : web,
      side * r * 0.884,
      -0.134,
      0,
      0.048,
      arm ? 0.084 : 0.169,
      r * 1.48,
      0.015,
    );
    box(
      fabric,
      arm ? hem : straps,
      side * (r + 0.01),
      -0.113,
      0,
      0.014,
      0.033,
      r * 1.28,
      0.004,
    );
  } else {
    cyl(fabric, straps, 0, -length + 0.048, 0, r * 0.83, r * 0.82, 0.05, 16);
    if (!arm) {
      for (let h of [-0.039, -0.119])
        cyl(fabric, straps, 0, h, 0, 0.079, 0.082, 0.026, 16);
      box(fabric, ink, 0, -0.04, 0.061, 0.127, 0.167, 0.046, 0.021);
      ball(fabric, 0x58574c, 0, -0.032, 0.076, 0.066, 0.076, 0.036, 2);
      for (let j = -1; j <= 1; j++)
        box(
          fabric,
          carbon,
          0,
          -0.043 + j * 0.026,
          0.108,
          0.062,
          0.009,
          0.007,
          0.003,
        );
    } else {
      cyl(fabric, ink, 0, -length + 0.033, 0, r * 0.95, r * 0.84, 0.066, 18);
      box(
        fabric,
        web,
        side * 0.059,
        -length + 0.035,
        0,
        0.01,
        0.044,
        0.07,
        0.004,
      );
    }
  }
  bake(fabric, false, ripstop);
  return obj;
}
// A restrained cool edge keeps dark clothes legible against shaded buildings.
const suitMaterials = new Map();
function edgeLight(base) {
  if (!suitMaterials.has(base)) {
    const mat = base.clone();
    mat.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
       float edge=pow(1.0-saturate(dot(normal,normalize(vViewPosition))),3.0);
       outgoingLight+=vec3(.091,.121,.15)*edge*smoothstep(-.55,.34,normal.y);
       #include <opaque_fragment>
     `,
      );
    };
    suitMaterials.set(base, mat);
  }
  return suitMaterials.get(base);
}
export function pilot(
  parent,
  skin,
  hero = false,
  type = 0,
  finish = skin,
  optic,
) {
  const [, c, b, h] = skin,
    root = group(parent),
    body = group(root, 0, 0.937),
    head = group(body, 0, 0.632, 0.047);
  head.scale.set(0.905, 0.972, 0.934);
  jacket(body, c, hero ? b : 0xc38350, hero);
  helmet(head, c, b, hero);
  const legs = [],
    arms = [];
  for (let s of [-1, 1]) {
    const thigh = limb(root, 0.445, 0.102, suit, true, false, s);
    const shin = limb(root, 0.445, 0.079, suit, false, false, s);
    const boot = group(root);
    shell(
      boot,
      0x312e28,
      [
        [-0.072, 0.074, 0.15, 0.039],
        [-0.032, 0.073, 0.146, 0.036],
        [-0.016, 0.071, 0.141, 0.032],
        [0.004, 0.067, 0.119, 0.016],
        [0.029, 0.066, 0.084, -0.008],
        [0.043, 0.064, 0.075, -0.014],
      ],
      24,
    );
    box(boot, black, 0, -0.076, 0.037, 0.138, 0.036, 0.281, 0.018);
    box(boot, 0x39382d, 0, 0.025, -0.012, 0.129, 0.133, 0.15, 0.03);
    for (let j = 0; j < 4; j++)
      box(
        boot,
        black,
        0,
        0.071 - j * 0.016,
        0.071 + j * 0.012,
        0.107,
        0.009,
        0.019,
      );
    for (let j = 0; j < 4; j++) {
      const y = 0.085 - j * 0.022,
        z = 0.063 + j * 0.017;
      for (let i of [-1, 1]) {
        bar(
          boot,
          hem,
          new V(i * 0.049, y, z),
          new V(-i * 0.049, y - 0.023, z + 0.022),
          0.0038,
        );
        box(boot, ink, i * 0.054, y, z, 0.026, 0.017, 0.012, 0.004);
      }
    }
    for (let j = 0; j < 7; j++)
      box(
        boot,
        0x22221f,
        0,
        -0.09,
        0.156 - j * 0.038,
        0.14,
        0.024,
        0.023,
        0.004,
      );
    bake(boot, false, cloth);
    legs.push({ thigh, shin, boot, s });
    const upper = limb(body, 0.316, 0.081, c, true, true, s),
      fore = limb(body, 0.284, 0.067, c, false, true, s);
    const fist = group(body);
    ball(fist, ink, s * 0.013, 0, 0, 0.042, 0.064, 0.061, 2);
    for (let j = 0; j < 4; j++) {
      const h = 0.039 - j * 0.026,
        r = 0.0135 - j * 0.00036;
      contour(
        fist,
        0x30312c,
        [
          [s * 0.034, h, -0.016, 0.01],
          [s * 0.035, h, 0.022, r],
          [s * 0.017, h, 0.049, r],
          [-s * 0.022, h, 0.049, r],
          [-s * 0.041, h, 0.033, r],
          [-s * 0.04, h, 0.004, 0.008],
        ],
        10,
        7,
      );
      ball(fist, web, s * 0.037, h, 0.029, 0.012, 0.012, 0.014);
    }
    contour(
      fist,
      ink,
      [
        [s * 0.039, 0.017, -0.013, 0.021],
        [s * 0.027, 0.056, -0.014, 0.019],
        [0, 0.068, 0.003, 0.015],
        [-s * 0.022, 0.054, 0.021, 0.01],
      ],
      9,
      7,
    );
    bake(fist, false, cloth);
    arms.push({ upper, fore, fist, s });
  }
  const g = gun(type, finish, hero, optic);
  g.userData.blade = isBlade(type);
  body.add(g);
  // Real-world size next to the characters: a rifle is about half their height.
  g.scale.setScalar(isBlade(type) ? 0.522 : 0.68);
  const o = {
    body,
    root,
    head,
    legs,
    arms,
    g,
    gait: 0,
    run: 0,
    side: 0,
    fwd: 0,
    flash: 0,
    hero,
  };
  pose(o, 0, 0, 0, 0, 0);
  root.traverse((part) => {
    if (part.isMesh) {
      part.castShadow = true;
      if ([cloth, ripstop, metal].includes(part.material))
        part.material = edgeLight(part.material);
    }
  });
  return o;
}
// Two-link joint solve. The hint selects the bend plane, also during strafes.
function solve(a, b, base, end, hint, L, R) {
  const axis = end.clone().sub(base),
    dist = axis.length();
  axis.normalize();
  const along = (L * L - R * R + dist * dist) / (2 * dist);
  hint.addScaledVector(axis, -hint.dot(axis)).normalize();
  const joint = base
    .clone()
    .addScaledVector(axis, along)
    .addScaledVector(hint, sqrt(max(0, L * L - along * along)));
  for (const [bone, from, to, len] of [
    [a, base, joint, L],
    [b, joint, end, R],
  ]) {
    const dir = to.clone().sub(from);
    bone.position.copy(from);
    bone.scale.y = dir.length() / (bone.userData.restLength || len);
    bone.quaternion.setFromUnitVectors(down, dir.normalize());
  }
}
export function pose(e, dt, time, dx, dz, aim) {
  const { root, body, head, arms, legs, g, hero } = e;
  const a = root.rotation.y,
    v = Math.hypot(dx, dz),
    k = 1 - Math.exp(-dt * 12);
  e.run += (min(1, v / 2.9) - e.run) * k;
  e.side += ((dx * cos(a) - dz * sin(a)) / max(0.1, v) - e.side) * k;
  e.fwd += ((dx * sin(a) + dz * cos(a)) / max(0.1, v) - e.fwd) * k;
  e.gait += (dt * Math.min(v, 4.7) * 2 * PI) / 1.94;
  if (e.local) e.gait = e.phase || 0;
  const p = e.gait,
    run = e.run,
    breath = sin(time * 2.62),
    stride = sin(p) * run;
  const low = e.crouch || 0,
    air = e.air ?? min(1, (root.position.y || 0) * 1.74),
    landing = e.landing || 0;
  const { shoulders = 1, waist = 1, limbs = 1, stride: leg = 1 } = e.fit || {};
  const stance = 0.55 * waist + 0.45 * limbs;
  const hipY =
    0.951 +
    0.85 * (leg - 1) -
    0.382 * low -
    landing * 0.127 +
    breath * 0.005 -
    run * (0.047 + 0.036 * cos(p * 2 - 1.74));
  body.position.set(0.026 * stride, hipY, 0);
  body.rotation.set(
    0.055 +
      0.326 * low +
      0.173 * run +
      0.153 * landing +
      breath * 0.009 -
      e.flash * 1.04,
    e.relaxed ? 0 : hero ? -0.119 : -0.156 + 0.167 * stride,
    -0.078 * e.side * run + 0.037 * stride,
  );
  head.rotation.set(
    -body.rotation.x - aim * 0.67,
    hero ? -0.016 + 0.073 * sin(time * 0.91) : -body.rotation.y,
    0.017 * sin(time * 2.04),
  );
  for (let { s, thigh, shin, boot } of legs) {
    // During stance the foot travels opposite the hip at ground speed.
    const u = (p / (PI * 2) + (s > 0 ? 0.5 : 0)) % 1,
      swing = max(0, (u - 0.38) / 0.62);
    const offset =
      s * 0.102 * low +
      air * s * 0.22 +
      run *
        (1 - air) *
        (u < 0.38
          ? 0.369 - u * 1.94
          : -0.369 * cos(PI * swing) - 0.092 * sin(2 * PI * swing));
    const rise =
      air * (0.201 + 0.1 * s) +
      run * (1 - air) * sin(PI * swing) ** 2 * (0.27 + 0.105 * cos(PI * swing));
    const hip = new V(
      s * 0.094 * stance + body.position.x,
      hipY,
      -s * 0.044 * stride,
    );
    const liftHeel = (s < 0 ? 1 : 0) * low * (1 - run);
    const foot = new V(
      s * (0.138 * stance + 0.065 * low) + e.side * offset * 0.33,
      0.101 + rise + 0.091 * liftHeel,
      e.fwd * offset * (1 - 0.44 * low) +
        s * (0.069 + 0.104 * low) * (1 - run) -
        0.153 * liftHeel,
    );
    solve(
      thigh,
      shin,
      hip,
      foot,
      new V(s * (0.145 + low * 0.165) + e.side * 0.21, 0, 1),
      0.445 * leg,
      0.445 * leg,
    );
    boot.position.copy(foot);
    boot.rotation.set(
      liftHeel * 0.94 +
        air * (0.27 - 0.16 * s) +
        run * sin(PI * swing) ** 1.55 * (0.65 + 0.61 * cos(PI * swing)),
      s * 0.082 + e.side * 0.23,
      0,
    );
  }

  e.carry =
    (e.carry ?? 0) +
    ((e.seen && !e.drill ? 0.24 : 1) * run - (e.carry ?? 0)) * k;
  const sprint = e.carry;
  const bob = run * sin(2 * p) * 0.026 - 0.04 * landing;
  g.position.set(
    -0.09 + 0.043 * stride,
    0.337 - 0.11 * sprint + bob,
    0.242 + 0.025 * stride,
  );
  g.rotation.set(
    0.065 - low * 0.39 + 0.43 * sprint - 0.1 * stride - aim * 0.63,
    PI + 0.076 + 0.157 * stride,
    -0.103 - 0.19 * sprint,
  );
  if (hero) {
    g.position.set(-0.045, 0.292, 0.276);
    g.rotation.set(0.33, PI + 1.37, -0.105);
  }
  if (g.userData.blade) {
    g.position.set(-0.244, 0.259, 0.277);
    g.rotation.set(0.66, -0.69, 0.16);
  }
  for (let { upper, fore, fist, s } of arms) {
    const shoulder = new V(s * 0.213 * shoulders, 0.388, 0);
    let target = new V(s * 0.013, -0.076, s === 1 ? -0.233 : 0.009)
      .applyQuaternion(g.quaternion)
      .add(g.position);
    if (!hero && s > 0)
      target.lerp(
        new V(0.277, 0.123 + 0.122 * stride, 0.141 + 0.326 * stride),
        sprint,
      );
    if (g.userData.blade)
      target =
        s < 0 ? g.position.clone() : new V(0.21, -0.088, 0.19 + 0.12 * stride);
    if (e.relaxed)
      target.set(
        s * (0.14 * shoulders + 0.146 * stance),
        -0.171,
        0.095 + 0.008 * breath,
      );
    fist.position.copy(target);
    fist.rotation.set(
      -0.13 - 0.39 * sprint,
      e.relaxed ? s * 0.15 : hero ? 1.24 : 0.135 * stride,
      s * 0.12,
    );
    solve(
      upper,
      fore,
      shoulder,
      target,
      new V(s * 0.38, -1, -0.36),
      0.316,
      0.284,
    );
  }
  e.animateRig?.(dt, time, aim);
}

export function dress(e, shape) {
  const { shoulders, waist, limbs, stride } = shape;
  e.fit = shape;
  if (e.pants) e.pants.scale.set(waist, 1, 1 + (waist - 1) * 0.76);
  const geo = (e.shirt || e.body.getObjectByName("jacket").children[0])
    .geometry;
  const pos = geo.attributes.position;
  const base = (e.baseJacket ??= pos.array.slice());
  for (let i = 0; i < pos.count; i++) {
    const y = base[i * 3 + 1],
      fade = T.MathUtils.smoothstep(y, 0.085, 0.425);
    const width = waist + (shoulders - waist) * fade;
    pos.setX(i, base[3 * i] * width);
    pos.setZ(i, base[3 * i + 2] * (1 + (width - 1) * 0.76));
  }
  pos.needsUpdate = true;
  geo.computeBoundingSphere();
  for (const { upper, fore } of e.arms) {
    upper.scale.x = upper.scale.z = limbs * 0.68 + shoulders * 0.32;
    fore.scale.x = fore.scale.z = 0.37 + 0.63 * limbs;
  }
  for (const { thigh, shin } of e.legs) {
    thigh.scale.x = thigh.scale.z = limbs;
    shin.scale.x = shin.scale.z = 0.35 + 0.65 * limbs;
  }
}
