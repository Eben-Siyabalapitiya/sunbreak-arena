import * as T from "three";
import { box, bar, group, lit, bake, V, ring } from "./art";
import { districtHits } from "./districts";

export const court = {
  radius: 18,
  start: [0, 15],
  sites: [
    [0, 0],
    [-13, 4],
    [13, -4],
  ],
  bots: [
    [-14, -14],
    [14, -14],
    [0, -14],
    [-15, -3],
    [15, 3],
    [-14, 14],
    [14, 14],
    [0, 14],
  ],
  spots: [
    [-15, 9],
    [15, -9],
    [0, 10],
    [0, -10],
    [7, 0],
    [-7, 0],
    [-8, -5],
    [8, 5],
    [-3, -14],
    [3, 14],
  ],
  tone: "#829cb3",
};
export function prism(s, sun, solid, label) {
  const shell = group(s),
    court = group(s),
    navy = 0x172333,
    slate = 0x35475c,
    pearl = 0xe4ebec,
    cyan = 0x007dcf,
    red = 0xf33e28,
    white = lit(0xf4ffff),
    gold = lit(0xffcf52),
    pi = Math.PI;
  sun.position.set(-11, 32, 13);
  sun.intensity = 3.3;
  sun.color.set(0xfff7e7);
  const fill = s.children.find((o) => o.isHemisphereLight);
  fill.color.set(0xe0f3ff);
  fill.groundColor.set(0x8394a9);
  fill.intensity = 1.34;
  s.fog = new T.FogExp2(0xb4ccdf, 0.008);
  const part = (...a) => box(court, ...a),
    outer = (...a) => box(shell, ...a);
  // Porcelain running surface with lane ticks, rubber expansion joints and center circle.
  outer(0x768596, 0, -0.13, 0, 36, 0.24, 36);
  for (let x = -17; x < 18; x += 2)
    for (let z = -17; z < 18; z += 2)
      outer(
        x * x + z * z < 37 ? 0x647483 : Math.abs(x) > 12 ? 0x94a3b1 : 0xb0bcc5,
        x,
        -0.045,
        z,
        1.983,
        0.09,
        1.983,
      );
  for (const r of [3.3, 5.85])
    ring(shell, pearl, 0, 0.005, 0, r, 0.05).rotation.x = pi / 2;
  for (let i = 0; i < 48; i++) {
    const a = (i * pi) / 24;
    outer(
      i % 6 ? pearl : navy,
      Math.sin(a) * 5.52,
      0.009,
      Math.cos(a) * 5.52,
      0.065,
      0.014,
      i % 6 ? 0.18 : 0.48,
    ).rotation.y = a;
  }
  function pod(x, z, w, d, h, col, base = 0) {
    solid(x, z, w, d, h, base);
    const H = h - base;
    part(navy, x, base + H / 2, z, w, H, d, 0.048);
    part(col, x, base + H * 0.55, z, w + 0.025, H * 0.79, d + 0.025, 0.065);
    part(pearl, x, h - 0.071, z, w + 0.042, 0.136, d + 0.042, 0.034);
    for (const k of [-1, 1]) {
      part(
        white,
        x,
        h - 0.238,
        z + k * (d / 2 + 0.022),
        w * 0.68,
        0.033,
        0.022,
      );
      for (const j of [-1, 1])
        part(
          navy,
          x + j * (w / 2 - 0.12),
          base + H * 0.29,
          z + k * (d / 2 + 0.02),
          0.043,
          H * 0.49,
          0.032,
        );
    }
  }
  for (const sign of [-1, 1]) {
    const col = sign < 0 ? red : cyan,
      lamp = lit(sign < 0 ? 0xff563a : 0x40dfff);
    for (let axis = 0; axis < 2; axis++) {
      const p = group(shell);
      p.rotation.y = (sign === 1 ? pi : 0) + (axis * pi) / 2;
      const wall = (c, x, y, z, w, h, d) => box(p, c, x, y, z, w, h, d);
      solid(
        axis ? sign * 18.2 : 0,
        axis ? 0 : sign * 18.2,
        axis ? 0.4 : 36,
        axis ? 36 : 0.4,
        14,
      );
      wall(navy, 0, 6, -18.33, 36, 12, 0.65);
      wall(slate, 0, 13.86, -17.44, 36, 1.05, 1.22);
      wall(navy, 0, 15.22, -17.38, 36, 0.32, 0.72);
      for (let j = -4; j <= 4; j++) {
        const paint = axis ? (j * sign < 0 ? red : cyan) : col;
        wall(j % 2 ? 0xd3dce2 : pearl, j * 4, 2.5, -18, 3.96, 5, 0.09);
        wall(paint, j * 4, 2.53, -17.93, 3.96, 1.22, 0.06);
        wall(paint, j * 4, 6.82, -18, 3.94, 3.42, 0.19);
        for (let k = 0; k < 5; k++)
          wall(slate, j * 4 - 1.38 + 0.69 * k, 9.82, -17.93, 0.14, 2.31, 0.17);
      }
      for (const h of [4.92, 8.58, 11.56])
        wall(white, 0, h, -17.81, 36, 0.09, 0.21);
      for (let j = -3; j <= 3; j++) {
        wall(navy, j * 5, 6.88, -17.78, 0.27, 3.51, 0.35);
        wall(slate, j * 5, 11.9, -17.17, 0.27, 6.45, 1.52);
      }
      for (let j = -3; j <= 3; j++)
        if (j) {
          wall(white, j * 5.1, 11.38, -16, 0.99, 0.09, 3.8);
          wall(navy, j * 5.1, 11.66, -16, 1.32, 0.43, 4);
        }
    }
    for (const k of [-1, 1])
      label(
        s,
        sign < 0 ? "01" : "02",
        k * 7.5,
        6.84,
        17.66 * sign,
        3.8,
        2.83,
        sign < 0 ? 0 : pi,
        "#ffffff",
      );
    for (const k of [-1, 1]) {
      label(
        s,
        k < 0 ? "NORTH" : "SOUTH",
        17.65 * sign,
        6.84,
        k * 7.5,
        4.35,
        1.07,
        (-sign * pi) / 2,
        "#ffffff",
      );
      outer(col, sign * 11, 0.012, k * 10, 0.12, 0.02, 14);
      for (let j = 0; j < 6; j++)
        outer(
          navy,
          sign * 11.39,
          0.012,
          k * (11 + j * 0.52),
          0.44,
          0.018,
          0.14,
        ).rotation.y = -sign * k * 0.55;
    }
    // Offset spawn screens, inside elbow and a side gallery reached in two jumps.
    pod(sign * 4.9, sign * 11, 3.55, 2.48, 3.73, col);
    pod(-sign * 6.7, sign * 8, 4.26, 2.16, 2.16, pearl);
    pod(sign * 4.45, sign * 2.65, 2.65, 4.7, 3.42, col);
    pod(-sign * 4.32, sign * 3.28, 2.43, 1.87, 1.16, pearl);
    pod(sign * 12, sign * 10.4, 3.7, 2.3, 1.3, col);
    pod(sign * 12, sign * 8, 3.7, 2.45, 2.55, pearl);
    pod(sign * 12, sign * 2, 3.7, 9.55, 2.55, col, 2.19);
    pod(sign * 11.12, sign * 2.52, 1.8, 3.26, 3.53, slate, 2.55);
    pod(sign * 12, -sign * 8.85, 2.4, 4.75, 4.58, col);
    for (const j of [-2, 0, 2])
      part(lamp, sign * 12, 2.17, sign * 2 + j, 2.96, 0.036, 0.12);
    for (let j = 0; j < 3; j++)
      part(
        navy,
        sign * 4.45 + 0.34 * j,
        1.32,
        sign * 5.03,
        0.135,
        0.8,
        0.04,
      ).rotation.z = -0.45;
    for (const k of [-1, 1]) {
      outer(slate, k * 7, 13, sign * 8.8, 1, 1, 17.6);
      outer(white, k * 7, 12.46, sign * 8, 0.46, 0.08, 16.8);
    }
  }
  // Route markers and recessed kick plates at the two approaches.
  for (const sign of [-1, 1]) {
    const col = sign > 0 ? cyan : red;
    for (let i = 0; i < 5; i++) {
      for (const side of [-1, 1])
        outer(
          col,
          0.32 * side,
          0.013,
          sign * (8 + i * 0.7),
          0.76,
          0.02,
          0.135,
        ).rotation.y = -side * sign * 0.48;
    }
    for (const [x, z, w, d, h] of [
      [4.9, 11, 3.55, 2.48, 3.73],
      [4.45, 2.65, 2.65, 4.7, 3.42],
      [12, -8.85, 2.4, 4.75, 4.58],
    ]) {
      for (const side of [-1, 1]) {
        const Z = z * sign + side * (d / 2 + 0.038);
        part(slate, x * sign, 0.48, Z, w * 0.84, 0.18, 0.026);
        for (let j = 0; j < 7; j++)
          part(
            navy,
            x * sign + w * 0.26 - j * 0.092,
            h - 0.64,
            Z,
            0.046,
            0.19,
            0.029,
          );
        part(navy, x * sign - w * 0.34, h * 0.5, Z, 0.02, h * 0.69, 0.018);
      }
    }
    for (const k of [-1, 1]) {
      outer(navy, sign * 17.25, 13.3, k * 7, 1.54, 1.53, 0.42);
      outer(slate, sign * 7, 11.92, k * 16.99, 1.47, 2.5, 1.65);
    }
  }
  // Floating faceted timing sculpture. The open space underneath is playable.
  const rig = group(shell, 0, 7.56, 0);
  for (let j = 0; j < 3; j++) {
    const frame = group(rig);
    frame.rotation.y = (j * pi) / 3;
    frame.rotation.z = pi / 4;
    for (const k of [-1, 1]) {
      box(frame, navy, 2.32 * k, 0, 0, 0.34, 4.94, 0.32);
      box(frame, j === 0 ? gold : white, 2.32 * k, 0, 0.17, 0.18, 4.75, 0.032);
      box(frame, j === 0 ? gold : white, 2.32 * k, 0, -0.17, 0.18, 4.75, 0.032);
      box(frame, navy, 0, k * 2.32, 0, 4.46, 0.34, 0.32);
      for (const side of [-1, 1])
        box(
          frame,
          j === 0 ? gold : white,
          0,
          k * 2.32,
          0.17 * side,
          4.54,
          0.18,
          0.038,
        );
    }
  }
  for (let i = 0; i < 4; i++) {
    const a = (i * pi) / 2;
    bar(
      shell,
      navy,
      new V(0, 10.82, 0),
      new V(11 * Math.sin(a), 14, 11 * Math.cos(a)),
      0.055,
    );
  }
  for (let i = -3; i <= 3; i++) {
    outer(slate, 0, 14, i * 5, 36, 0.54, 0.41);
    outer(navy, 0, 15.2, i * 5, 36, 0.13, 0.13);
    for (let j = -3; j < 4; j++)
      bar(
        shell,
        navy,
        new V(j * 5, 13.7, i * 5),
        new V((j + 1) * 5, 15.2, i * 5),
        0.074,
      );
  }
  bake(
    shell,
    true,
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.61 }),
  );
  bake(
    court,
    true,
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.46,
      metalness: 0.12,
    }),
  );
  s.userData.originalDetail = court;
  s.userData.details = districtHits(court);
}
