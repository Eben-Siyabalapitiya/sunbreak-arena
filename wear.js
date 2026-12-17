import * as T from "three";
import { group, box, ball, cyl, lit } from "./art";
const pi = Math.PI;
export function gradeAt(id, x, z) {
  const a =
    Math.sin(x * 0.82 + id) * Math.sin(z * 0.59) + Math.cos(x * 0.47 + z * 0.6);
  return [0.016, 0.023, 0.004][id] * (2 + a);
}
export function weather(s, trim, id, R, walls, plan, solid, rand) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1024;
  const c = canvas.getContext("2d");
  c.scale(512 / R, 512 / R);
  c.translate(R, R);
  function stain(x, z, r, opacity) {
    const g = c.createRadialGradient(x, z, 0, x, z, r);
    g.addColorStop(0, "rgba(25,18,14," + opacity + ")");
    g.addColorStop(1, "rgba(25,18,14,0)");
    c.fillStyle = g;
    c.fillRect(x - r, z - r, r * 2, r * 2);
  }
  for (let i = 0; i < 370; i++) {
    const x = (rand() * 2 - 1) * R,
      z = (rand() * 2 - 1) * R;
    stain(x, z, 0.2 + rand() * 2, 0.08 + rand() * 0.18);
    if (i % 4) continue;
    c.save();
    c.translate(x, z);
    c.rotate(rand() * 6);
    c.beginPath();
    c.moveTo(0, 0);
    for (let j = 0; j < 15; j++) {
      const y = rand() * 0.27;
      c.lineTo(j * 0.14, y);
      if (rand() < 0.15) {
        c.lineTo(j * 0.14 + 0.09, -0.16);
        c.lineTo(j * 0.14 - 0.06, -0.39);
        c.moveTo(j * 0.14, y);
      }
    }
    c.strokeStyle = "rgba(23,20,16,.55)";
    c.lineWidth = 0.017 + rand() * 0.027;
    c.stroke();
    c.restore();
  }
  for (let i = -80; i < 80; i++)
    for (const d of [-1, 1]) {
      c.save();
      c.translate(-1.1 + d * 0.68 + Math.sin(i * 0.041) * 1.08, i * 0.24);
      c.rotate(0.32 * Math.cos(i * 0.041) + d * 0.32);
      c.fillStyle = "rgba(22,20,17," + rand() * 0.24 + ")";
      c.fillRect(-0.11, 0, 0.22, 0.082);
      c.restore();
    }
  const poster = document.createElement("canvas");
  poster.width = 256;
  poster.height = 384;
  const p = poster.getContext("2d");
  p.fillStyle = "#c8bea5";
  p.fillRect(0, 0, 256, 384);
  p.fillStyle = ["#924331", "#224361", "#4d343d"][id];
  p.fillRect(11, 12, 234, 255);
  p.fillRect(11, 342, 234, 22);
  p.fillStyle = "#dfd4ac";
  p.beginPath();
  p.arc(128, 106, 74, 0, 2 * pi);
  p.fill();
  p.fillStyle = "#282d2c";
  for (let j = 0; j < 11; j++)
    p.fillRect(12 + j * 21, 189 - rand() * 74, 20, 78);
  p.textAlign = "center";
  p.font = "900 39px Arial";
  p.fillText(["SOUK 12", "PIER 08", "METRO"][id], 128, 319);
  for (let i = 0; i < 1800; i++) {
    p.fillStyle = rand() > 0.5 ? "#2817123a" : "#fff6db50";
    p.fillRect(rand() * 256, rand() * 384, rand() * 6, rand() * 3);
  }
  const paper = new T.CanvasTexture(poster);
  paper.colorSpace = T.SRGBColorSpace;
  const mat = new T.MeshStandardMaterial({ map: paper, roughness: 0.95 }),
    geo = new T.PlaneGeometry(0.71, 1.02);
  let posters = 0;
  for (const w of walls) {
    if (w.low || w.h < 2 || w.w < 3 || w.w > 16) continue;
    const side = w.z > 0 ? -1 : 1,
      z = w.z + side * (w.d / 2 + 0.12);
    if (posters++ < 12) {
      const m = new T.Mesh(geo, mat);
      s.add(m);
      m.position.set(w.x - w.w * 0.32, 1.55, z);
      m.rotation.y = side > 0 ? 0 : pi;
      m.rotateZ((rand() - 0.5) * 0.15);
      m.receiveShadow = true;
    }
    for (let k = 0; k < 10; k++) {
      const x = w.x + (rand() - 0.5) * w.w;
      stain(x, z, 0.8 + rand(), 0.32);
      box(
        trim,
        [0xc4b59a, 0x524b41, 0x897861, 0x3b4040][k % 4],
        x,
        0.058,
        z + side * rand() * 0.64,
        0.1 + rand() * 0.17,
        0.022 + rand() * 0.075,
        0.13,
      ).rotation.y = rand() * 6;
    }
  }
  const cover = [
    plan.start,
    ...plan.sites,
    ...plan.bots,
    ...plan.spots,
    [0, 0],
    [-2, 6],
    [2, 4],
    [-3, 10],
    [1, 8],
  ];
  function place(w, d, x, z) {
    for (let i = 0; i < 500; i++) {
      const a = i ? Math.round((rand() - 0.5) * (2 * R - w - 4)) : x,
        b = i ? Math.round((rand() - 0.5) * (2 * R - d - 4)) : z;
      if (
        Math.abs(a) < w / 2 + 1.4 ||
        walls.some(
          (o) =>
            !o.low &&
            Math.abs(o.x - a) < (o.w + w) / 2 + 1.28 &&
            Math.abs(o.z - b) < (o.d + d) / 2 + 1.28,
        ) ||
        cover.some(
          ([u, v]) =>
            Math.abs(a - u) < w / 2 + 1.9 && Math.abs(b - v) < d / 2 + 1.9,
        )
      )
        continue;
      stain(a, b, 3, 0.49);
      return group(trim, a, 0.035, b);
    }
    throw Error("No free location for cover");
  }
  const truck = place(1.92, 3.9, -4, 12),
    { x, z } = truck.position;
  const color = [0xab8861, 0x9e6536, 0x43555e][id],
    steel = 0x3b4244;
  solid(x, z, 1.92, 3.9, 0.97);
  solid(x, z + 0.49, 1.88, 1.72, 1.97, 0.97);
  box(truck, color, 0, 0.64, 0, 1.84, 0.62, 3.84, 0.06);
  box(truck, 0x243238, 0, 1.4, 0.49, 1.74, 0.89, 1.62, 0.1);
  box(truck, color, 0, 1.86, 0.49, 1.88, 0.13, 1.73, 0.045);
  for (const side of [-1, 1]) {
    box(truck, color, 0.87 * side, 1.14, -1.18, 0.09, 0.41, 1.45);
    box(truck, steel, 0, 0.49, 1.92 * side, 1.94, 0.15, 0.1);
    box(truck, lit(0xffe1b2), 0.69 * side, 0.8, 1.922, 0.35, 0.16, 0.04);
    for (const j of [-1, 1]) {
      box(truck, color, 0.855 * side, 1.39, 0.49 + j * 0.76, 0.094, 0.93, 0.09);
      cyl(
        truck,
        0x191b1d,
        side * 0.86,
        0.38,
        j * 1.26,
        0.395,
        0.395,
        0.26,
        16,
      ).rotation.z = pi / 2;
      cyl(
        truck,
        steel,
        side * 1.001,
        0.38,
        j * 1.26,
        0.211,
        0.211,
        0.04,
        12,
      ).rotation.z = pi / 2;
    }
  }
  for (let j = -4; j <= 4; j++)
    box(truck, steel, j * 0.085, 0.76, 1.924, 0.055, 0.29, 0.03);
  for (let i = 0; i < 3; i++) {
    const obj = place(2.85, 0.72, 3.9, 10 + i * 3);
    if (i !== 1) {
      solid(obj.position.x, obj.position.z, 2.85, 0.72, 0.88);
      for (let k = 0; k < 4; k++)
        for (let j = 0; j < 4; j++) {
          const bag = box(
            obj,
            k % 2 ? 0x807558 : 0x94876a,
            (j - 1.5) * 0.67 + ((k % 2) - 0.5) * 0.17,
            k * 0.207 + 0.107,
            0,
            0.72,
            0.249,
            0.65,
            0.1,
          );
          bag.rotation.y = rand() * 0.12 - 0.06;
          bag.rotation.z = (rand() - 0.5) * 0.085;
        }
    } else {
      for (let j = -2; j <= 2; j++) {
        const h = [1.48, 1.13, 0.55, 0.76, 1.31][j + 2];
        solid(obj.position.x + j * 0.56, obj.position.z, 0.56, 0.64, h);
        box(obj, 0x796f61, j * 0.56, h * 0.5, 0, 0.56, h, 0.64);
        for (let k = 0; k < 6; k++)
          ball(
            obj,
            0x938979,
            j * 0.56 + rand() * 0.4 - 0.2,
            h - 0.018,
            rand() * 0.4 - 0.2,
            0.14,
            rand() * 0.14,
            0.13,
            0,
          );
      }
    }
  }
  return canvas;
}
export function terrain(base, s, id, R, canvas) {
  const geo = new T.PlaneGeometry(R * 2, R * 2, 96, 96);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++)
    pos.setY(i, gradeAt(id, pos.getX(i), pos.getZ(i)));
  geo.computeVertexNormals();
  const floor = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({ color: 0xffffff }),
  );
  base.add(floor);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  const dirt = new T.Mesh(
    geo,
    new T.MeshBasicMaterial({
      map: texture,
      transparent: true,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      depthWrite: false,
    }),
  );
  s.add(dirt);
}
