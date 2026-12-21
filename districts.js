import * as T from "three";
import { box, bar, ball, cyl, group, V, lit } from "./art";
import { label } from "./world";
export const districts = [
  {
    radius: 25,
    start: [0, 21],
    sites: [
      [0, 1],
      [-16, 5],
      [15, -6],
    ],
    bots: [
      [-21, -20],
      [20, -20],
      [-21, 0],
      [20, 0],
      [0, -9],
      [19, 20],
      [-19, 20],
      [0, -22],
    ],
    spots: [
      [-12, 14],
      [14, 16],
      [0, 12],
      [-11, 0],
      [10, 0],
      [-11, -16],
      [10, -16],
      [22, 10],
      [-22, -10],
      [0, -20],
    ],
    tone: "#c29c70",
  },
  {
    radius: 26,
    start: [0, 22],
    sites: [
      [0, -2],
      [-16, -10],
      [16, 10],
    ],
    bots: [
      [0, -23],
      [22, 19],
      [-22, -19],
      [22, 0],
      [-22, 0],
      [0, -8],
      [-18, 20],
      [18, -20],
    ],
    spots: [
      [-20, 12],
      [20, -12],
      [0, 13],
      [-6, 0],
      [6, 0],
      [-10, -19],
      [10, 19],
      [23, 6],
      [-23, -6],
      [0, -19],
    ],
    tone: "#bd9163",
  },
];
export function district(id, s, trim, house, block, solid, rand) {
  const port = id === 4,
    wood = 0x624333,
    iron = 0x343c3c,
    stone = 0xe2bd8e,
    tile = port ? 0x2b6673 : 0x8b4137;
  // Offset residential blocks leave two outer routes and an open practice lane.
  const rows = port
    ? [
        [7, 10, 6, 9, 5],
        [15, -3, 7, 7, 7],
        [6, -14, 5, 7, 4],
        [16, 16, 5, 5, 5],
        [13, -15, 4, 5, 6],
      ]
    : [
        [8, 10, 7, 7, 6],
        [17, -12, 6, 8, 7],
        [6, -5, 5, 5, 4],
        [17, 10, 4, 5, 5],
        [6, -17, 5, 6, 6],
      ];
  for (const side of [-1, 1]) {
    for (const [X, Z, w, d, h] of rows) {
      const x = X * side,
        z = Z * side;
      house(x, z, w, d, h, Math.floor(rand() * 4));
      const p = group(trim, x, 0, z);
      for (let a = -w / 2 + 0.3; a < w / 2; a += 0.72)
        box(p, stone, a, h + 0.21, d / 2 - 0.1, 0.38, 0.42, 0.36);
      for (let i = -2; i <= 2; i++) {
        box(p, wood, i * w * 0.16, h - 0.76, d / 2 + 0.14, 0.145, 0.18, 0.59);
        box(
          p,
          tile,
          i * w * 0.16,
          h - 0.44,
          d / 2 + 0.03,
          w * 0.15,
          0.09,
          0.06,
        );
      }
      for (let j = 0; j < 3; j++)
        cyl(
          p,
          0xb9754c,
          w * 0.3 - j * 0.37,
          h + 0.28,
          0,
          0.135,
          0.224,
          0.56,
          10,
        );
    }
    // Spice counters or harbour fish stands with slatted boxes and fabric awnings.
    const x = side * (port ? 16 : 15),
      z = side * (port ? -9 : 1),
      q = block(x, z, 3.8, 1.72, 1.02, wood);
    for (let j = -1; j <= 1; j++) {
      box(q, 0xa16d45, j * 1.18, 1.11, 0, 1.11, 0.17, 1.32);
      for (let k = 0; k < 24; k++)
        ball(
          q,
          port ? 0xa1b4b9 : [0xae4932, 0xe09a32, 0x758043][j + 1],
          j * 1.18 + ((k % 6) - 2.5) * 0.16,
          1.24 + rand() * 0.08,
          (Math.floor(k / 6) - 1.5) * 0.28,
          0.083,
          0.086,
          0.13,
          0,
        );
    }
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        box(q, wood, 1.79 * a, 1.8, 0.72 * b, 0.105, 2.08, 0.105);
    for (let j = -5; j <= 5; j++) {
      box(
        q,
        j % 2 ? tile : 0xffdfa2,
        j * 0.38,
        2.86,
        0,
        0.38,
        0.08,
        2.19,
      ).rotation.x = 0.12;
      box(q, j % 2 ? tile : 0xffdfa2, j * 0.38, 2.59, 1.06, 0.38, 0.27, 0.07);
    }
    solid(x, z, 4.2, 2.2, 2.95, 2.44);
    label(
      s,
      port ? "PIER  06" : "SAFFRON",
      x,
      0.62,
      z + 0.875,
      3,
      0.54,
      0,
      "#f8dfaa",
    );
    for (let j = 0; j < 4; j++) {
      const a = side * (port ? 20 : 12),
        b = side * (port ? 9 : -7) + j * 1.53;
      const pile = block(a, b, 1.55, 1.5, 0.8 + j * 0.31, 0xa27853);
      for (let k = 0; k < 4; k++)
        box(pile, wood, 0, ((0.8 + j * 0.31) * k) / 4, 0.76, 1.55, 0.044, 0.06);
    }
  }
  // Clay planters and palms at the corners of the plaza.
  for (const side of [-1, 1]) {
    const x = side * (port ? 3.1 : 3.45),
      z = side * (port ? 7 : 4.6);
    const palm = group(trim, x, 0, z);
    solid(x, z, 0.9, 0.9, 0.72);
    solid(x, z, 0.32, 0.32, 5, 0.72);
    cyl(palm, 0xb35838, 0, 0.36, 0, 0.51, 0.36, 0.72, 12);
    for (let j = 0; j < 16; j++)
      cyl(
        palm,
        j % 2 ? 0x735031 : 0x916640,
        0,
        0.74 + j * 0.27,
        0,
        0.142,
        0.18,
        0.3,
        8,
      );
    for (let j = 0; j < 14; j++) {
      const leaf = group(palm, 0, 4.91, 0);
      leaf.rotation.y = j * 2.4;
      leaf.rotation.x = -0.21 * (j % 4);
      for (let k = 0; k < 8; k++)
        box(
          leaf,
          [0x4c6533, 0x627341, 0x728347][j % 3],
          0,
          k * 0.083 - k * k * 0.019,
          0.115 + k * 0.23,
          0.37 * Math.sin((k + 1) * 0.36),
          0.055,
          0.27,
        ).rotation.x = k * 0.155 - 0.36;
    }
    const front = group(
      trim,
      side * (port ? 7 : 8),
      0,
      side * 10 + (port ? 4.5 : 3.5),
    );
    for (let j = -6; j <= 6; j++) {
      box(
        front,
        j % 2 ? tile : 0xffdfa8,
        j * 0.39,
        3.72,
        0.69,
        0.39,
        0.09,
        1.52,
      ).rotation.x = 0.3;
      box(
        front,
        j % 2 ? tile : 0xffdfa8,
        j * 0.39,
        3.35,
        1.4,
        0.39,
        0.31,
        0.06,
      );
    }
    for (const a of [-1, 1])
      bar(
        front,
        wood,
        new V(a * 2.22, 2.91, 0),
        new V(a * 2.22, 3.52, 1.35),
        0.054,
      );
  }
  if (port) {
    // Harbour beacon on a masonry pier. A dry dock separates the two long halls.
    house(0, -14, 5, 5, 3.4, 1);
    solid(0, -14, 4, 4, 17, 3.4);
    const p = group(trim, 0, 0, -14);
    for (let i = 0; i < 5; i++)
      cyl(
        p,
        i % 2 ? 0x984337 : 0xf4dbac,
        0,
        4.4 + i * 2,
        0,
        1.93 - i * 0.15,
        2.08 - i * 0.15,
        2.02,
        24,
      );
    cyl(p, iron, 0, 13.52, 0, 2, 2, 0.3, 24);
    cyl(p, lit(0xffda85), 0, 14.6, 0, 1.1, 1.1, 1.9, 16);
    cyl(p, tile, 0, 16, 0, 0.15, 1.7, 1.25, 20);
    for (let i = 0; i < 16; i++) {
      let a = (i * Math.PI) / 8;
      for (const r of [1.15, 1.92])
        cyl(
          p,
          iron,
          r * Math.sin(a),
          r > 1.5 ? 14 : 14.6,
          r * Math.cos(a),
          0.047,
          0.047,
          r > 1.5 ? 1 : 2,
          6,
        );
    }
    for (const side of [-1, 1]) {
      const boat = group(trim, side * 9, 0, side * -6);
      solid(side * 9, side * -6, 2.7, 5, 1.26);
      for (let j = 0; j < 6; j++)
        box(
          boat,
          j === 4 ? tile : 0x955933,
          0,
          0.12 + j * 0.21,
          0,
          1.56 + j * 0.22,
          0.2,
          4 + j * 0.21,
          0.09,
        );
      for (let j = -2; j <= 2; j++)
        box(boat, wood, 0, 1.29, j * 0.82, 2.56, 0.07, 0.19);
      for (let j = 0; j < 6; j++) {
        const mast = group(trim, side * (12 + j * 2), 0, -28 - (j % 2) * 3);
        cyl(mast, wood, 0, 6, 0, 0.08, 0.17, 12 + j, 8);
        bar(mast, wood, new V(-2, 9, 0), new V(2, 9, 0), 0.094);
        box(mast, j % 2 ? tile : stone, 0, 7, 0, 3.8, 3, 0.05);
      }
    }
  } else {
    // Twin gate towers and a covered bridge over the bazaar.
    for (const side of [-1, 1]) {
      const x = 3.6 * side;
      house(x, -12, 3.1, 3.1, 10, 0);
      solid(x, -12, 3, 3, 14, 10);
      cyl(trim, tile, x, 10.75, -12, 1.51, 1.51, 1.5, 16);
      ball(trim, 0x55817a, x, 11.52, -12, 1.6, 1.8, 1.6, 2);
      cyl(trim, 0xad8847, x, 13.42, -12, 0.025, 0.14, 1.8, 8);
    }
    solid(0, -12, 4.2, 2.6, 7.8, 4.9);
    box(trim, stone, 0, 6.35, -12, 4.2, 2.6, 2.6);
    for (let i = -3; i <= 3; i++)
      box(trim, tile, i * 0.55, 6.4, -10.68, 0.35, 1.32, 0.1);
    for (let i = -1; i <= 1; i++) {
      const z = i * 5;
      bar(trim, iron, new V(-9, 6, z), new V(9, 6, z), 0.024);
      for (let j = -5; j <= 5; j++) {
        if (Math.abs(j) < 2) continue;
        let x = j * 1.5;
        box(
          trim,
          [tile, 0xd5ac66, 0x375454][(j + 6) % 3],
          x,
          5.28 + 0.1 * Math.abs(j),
          z,
          1.27,
          1.46,
          0.035,
        ).rotation.z = j * 0.04;
        box(
          trim,
          stone,
          x,
          4.71 + 0.1 * Math.abs(j),
          z + 0.023,
          1.23,
          0.074,
          0.02,
        );
      }
    }
  }
}

// Preserve the merged draw calls. Use small, independently bounded index
// buffers for bullet queries so a miss skips entire blocks of detail.
export function districtHits(trim) {
  const cells = new T.Group();
  for (const mesh of trim.children) {
    const p = mesh.geometry.getAttribute("position"),
      groups = new Map();
    for (let i = 0; i < p.count; i += 3) {
      const key =
        Math.floor(p.getX(i) / 6) +
        ":" +
        Math.floor(p.getZ(i) / 6) +
        ":" +
        Math.floor(p.getY(i) / 4);
      if (!groups.has(key)) groups.set(key, { box: new T.Box3(), indices: [] });
      const group = groups.get(key);
      for (let j = i; j < i + 3; j++) {
        group.indices.push(j);
        group.box.expandByPoint(new V().fromBufferAttribute(p, j));
      }
    }
    for (const { box, indices } of groups.values()) {
      const g = new T.BufferGeometry();
      g.setAttribute("position", p);
      g.setIndex(indices);
      g.boundingBox = box;
      g.boundingSphere = box.getBoundingSphere(new T.Sphere());
      cells.add(new T.Mesh(g, mesh.material));
    }
  }
  return cells;
}
