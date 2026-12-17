import * as T from "three";

// Resample garment panels along the pose, discarding background and unused pixels.
export function swatches(source, mask, data, pt, mid, span, shape) {
  const w = source.width,
    h = source.height;
  const pixels = source.getContext("2d").getImageData(0, 0, w, h).data;
  const clamp = (v, max) => Math.max(0, Math.min(max - 1, Math.round(v)));
  const index = (x, y) => 4 * (clamp(x, w) + w * clamp(y, h));
  const inside = (x, y) =>
    data[
      clamp((x * mask.width) / w, mask.width) +
        mask.width * clamp((y * mask.height) / h, mask.height)
    ] > 0.56;
  const sample = (x, y, r = 2) => {
    const rgb = [[], [], []];
    for (let i = -r; i <= r; i++)
      for (let j = -r; j <= r; j++) {
        const k = index(x + i, y + j);
        for (let c = 0; c < 3; c++) rgb[c].push(pixels[k + c]);
      }
    return rgb.map((a) => a.sort((a, b) => a - b)[Math.floor(a.length / 2)]);
  };
  const hex = ([r, g, b]) => r * 65536 + g * 256 + b;
  const nose = pt(0);
  const skin = sample(nose.x + 0.023 * span, nose.y + 0.007 * span).map((v) =>
    Math.round(v * 0.82),
  );
  let top = nose.y;
  while (top > 1 && inside(nose.x, top) && nose.y - top < span * 0.15) top--;
  const hair = sample(nose.x, top + 0.015 * span);
  const outfit = { skin: hex(skin), hair: hex(hair), panels: {} };
  function panel(name, a, b, r, from = 0, to = 1, N = 128) {
    const canvas = document.createElement("canvas");
    canvas.width = N;
    canvas.height = N * 2;
    const ctx = canvas.getContext("2d");
    const img = ctx.createImageData(N, N * 2);
    const dx = b.x - a.x,
      dy = b.y - a.y,
      len = Math.hypot(dx, dy) || 1;
    const ux = dy / len,
      uy = -dx / len;
    for (let j = 0; j < N * 2; j++) {
      const t = from + ((to - from) * j) / (N * 2 - 1),
        x = a.x + t * dx,
        y = a.y + t * dy;
      const limits = [-1, 1].map((sign) => {
        let k = 0;
        while (k < span * r && inside(x + sign * ux * k, y + sign * uy * k))
          k++;
        return Math.max(0, k - 2);
      });
      for (let i = 0; i < N; i++) {
        const f = (2 * i) / (N - 1) - 1,
          d = f * limits[+(f > 0)];
        const k = index(x + d * ux, y + d * uy),
          o = 4 * (j * N + i);
        for (let c = 0; c < 3; c++) img.data[o + c] = pixels[k + c];
        img.data[o + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    outfit.panels[name] = canvas;
  }
  panel("shirt", mid(11), mid(23), 0.115 * shape.waist, 0.089, 0.962, 256);
  panel("belt", mid(11), mid(23), 0.112 * shape.waist, 1.015, 1.186);
  for (const s of [-1, 1]) {
    const i = pt(11).x < pt(12).x ? +(s > 0) : +(s < 0);
    for (const [name, start, r, from, to] of [
      ["upper", 11, 0.043, 0, 1],
      ["fore", 13, 0.033, 0, 0.94],
      ["thigh", 23, 0.053, 0.045, 1],
      ["shin", 25, 0.043, 0, 0.965],
    ]) {
      panel(
        name + s,
        pt(start + i),
        pt(start + 2 + i),
        r * shape.limbs,
        from,
        to,
      );
    }
    const ankle = pt(27 + i);
    panel(
      "shoe" + s,
      ankle,
      { x: pt(31 + i).x, y: ankle.y + 0.045 * span },
      0.039,
      0.18,
      0.86,
      64,
    );
  }
  return outfit;
}
export const casual = { skin: 0xb67956, hair: 0x30231c, panels: {} };
function fabric(outfit, id, fallback) {
  const panel = outfit.panels[id];
  if (!panel)
    return new T.MeshStandardMaterial({ color: fallback, roughness: 0.86 });
  const tex = new T.CanvasTexture(panel);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return new T.MeshStandardMaterial({
    map: tex,
    color: 0xcfcac5,
    emissiveMap: tex,
    emissive: 0x626262,
    roughness: 0.89,
    metalness: 0,
    side: T.DoubleSide,
  });
}
// Elliptical fabric sections. Each ring has a garment-specific texture row.
// Back panels repeat a narrow strip from the side instead of duplicating logos.
function garment(parent, mat, rows, wrinkle = 0) {
  const vs = [],
    uv = [],
    indices = [],
    n = 52;
  for (const [j, [y, x, z, t, offset = 0]] of rows.entries()) {
    for (let i = 0; i <= n; i++) {
      const a = (2 * Math.PI * i) / n - Math.PI / 2,
        s = Math.sin(a),
        c = Math.cos(a);
      const fold =
        1 +
        wrinkle * (Math.sin(18 * t + 4 * s) + 0.53 * Math.sin(36 * t + 6 * a));
      vs.push(s * x * fold, y, z * c * fold + offset);
      uv.push(c >= 0 ? 0.5 + 0.49 * s : 0.95 + 0.035 * s, 1 - t);
      const k = j * (n + 1) + i;
      if (i && j) indices.push(k - n - 2, k - n - 1, k, k - n - 2, k, k - 1);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(vs, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  const mesh = new T.Mesh(g, mat);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
function hide(p) {
  for (const child of p.children) child.visible = false;
}
function round(p, color, x, y, z, a, b, c) {
  const obj = new T.Mesh(
    new T.SphereGeometry(1, 36, 24),
    new T.MeshStandardMaterial({ color, roughness: 0.86 }),
  );
  obj.scale.set(a, b, c);
  obj.position.set(x, y, z);
  p.add(obj);
  return obj;
}
function segment(p, m, len, r, profile) {
  hide(p);
  const rows = profile.map((v, j) => {
    const t = j / (profile.length - 1);
    return [len * (1.19 * t - 1.09), r * v, r * v, 1 - t];
  });
  garment(p, m, rows, 0.021);
}
export function outfitRig(e, o, face) {
  const { body, head } = e;
  if (!e.local) {
    hide(head);
    const skin = o.skin,
      hair = o.hair;
    round(body, skin, 0, 0.496, 0.026, 0.065, 0.109, 0.068);
    round(head, skin, 0, 0.006, 0.002, 0.105, 0.14, 0.117);
    round(head, skin, 0, -0.062, 0.045, 0.089, 0.07, 0.083);
    for (let i of [-1, 1])
      round(head, skin, i * 0.103, -0.016, 0.026, 0.018, 0.034, 0.021);
    round(head, hair, 0, 0.083, -0.021, 0.117, 0.085, 0.142);
    round(head, hair, 0, 0.028, -0.044, 0.115, 0.119, 0.099);
    for (let j = -4; j <= 4; j++) {
      const u = j / 4;
      round(
        head,
        hair,
        u * 0.085,
        0.103 - 0.034 * u * u + 0.005 * Math.sin(j),
        0.096 - 0.047 * u * u,
        0.033,
        0.037,
        0.036,
      );
    }
    if (face) {
      face.visible = true;
      head.add(face);
    } else {
      for (let i of [-1, 1]) {
        round(head, 0xf0e5da, 0.044 * i, 0.008, 0.11, 0.021, 0.009, 0.007);
        round(head, 0x251d1d, 0.044 * i, 0.008, 0.116, 0.008, 0.009, 0.004);
        round(head, hair, 0.045 * i, 0.029, 0.108, 0.026, 0.005, 0.006);
      }
      round(head, skin, 0, -0.023, 0.118, 0.014, 0.022, 0.024);
      round(head, 0x703d34, 0, -0.066, 0.127, 0.026, 0.003, 0.004);
    }
    const jacket = body.getObjectByName("jacket");
    hide(jacket);
    e.shirt = garment(
      jacket,
      fabric(o, "shirt", 0x406379),
      [
        [-0.022, 0.177, 0.124, 1],
        [-0.019, 0.184, 0.126, 0.99],
        [0.009, 0.183, 0.13, 0.951],
        [0.066, 0.169, 0.127, 0.83],
        [0.096, 0.167, 0.12, 0.79],
        [0.15, 0.159, 0.117, 0.69],
        [0.208, 0.164, 0.122, 0.56],
        [0.27, 0.179, 0.13, 0.43],
        [0.337, 0.2, 0.139, 0.28],
        [0.405, 0.218, 0.121, 0.125],
        [0.43, 0.192, 0.109, 0.064],
        [0.458, 0.123, 0.091, 0.018],
        [0.468, 0.077, 0.082, 0],
        [0.452, 0.06, 0.068, 0],
      ],
      0.017,
    );
    garment(jacket, fabric(o, "shirt", 0x406379), [
      [0.446, 0.098, 0.097, 0.12, 0.013],
      [0.46, 0.095, 0.094, 0.117, 0.013],
      [0.469, 0.087, 0.088, 0.113, 0.013],
      [0.47, 0.064, 0.073, 0.11, 0.013],
    ]);
    e.pants = garment(jacket, fabric(o, "belt", 0x303945), [
      [-0.133, 0.038, 0.05, 0.55],
      [-0.105, 0.14, 0.094, 0.53],
      [-0.06, 0.167, 0.121, 0.62],
      [0.009, 0.167, 0.112, 0.19],
      [0.04, 0.13, 0.098, 0],
    ]);
    for (const { s, upper, fore, fist } of e.arms) {
      segment(
        upper,
        fabric(o, "upper" + s, 0x406379),
        0.316,
        0.072,
        [0.1, 0.83, 0.9, 0.94, 0.98, 0.98, 1, 1, 0.99, 0.89, 0.12],
      );
      segment(
        fore,
        fabric(o, "fore" + s, skin),
        0.284,
        0.059,
        [0.12, 0.66, 0.68, 0.71, 0.76, 0.83, 0.94, 1, 0.97, 0.83, 0.18],
      );
      const elbow = o.panels["fore" + s];
      const pixel = elbow?.getContext("2d").getImageData(64, 26, 1, 1).data;
      round(
        fore,
        pixel ? pixel[0] * 65536 + pixel[1] * 256 + pixel[2] : skin,
        0,
        0,
        0,
        0.049,
        0.058,
        0.05,
      );
      fist.scale.set(0.86, 0.94, 0.93);
      for (const child of fist.children) {
        child.material = new T.MeshStandardMaterial({
          color: skin,
          roughness: 0.87,
        });
      }
    }
  }
  for (const { s, thigh, shin, boot } of e.legs) {
    segment(
      thigh,
      fabric(o, "thigh" + s, 0x303945),
      0.445,
      0.1,
      [0.24, 0.77, 0.8, 0.85, 0.89, 0.965, 0.99, 1, 1, 0.95, 0.78, 0.16],
    );
    segment(
      shin,
      fabric(o, "shin" + s, 0x303945),
      0.445,
      0.079,
      [0.25, 0.8, 0.83, 0.79, 0.84, 0.94, 0.99, 1, 0.976, 0.949, 0.91, 0.37],
    );
    const knee = o.panels["shin" + s]
      ?.getContext("2d")
      .getImageData(64, 22, 1, 1).data;
    round(
      shin,
      knee ? knee[0] * 65536 + knee[1] * 256 + knee[2] : 0x303945,
      0,
      0,
      0,
      0.067,
      0.078,
      0.069,
    );
    hide(boot);
    garment(boot, fabric(o, "shoe" + s, 0x333435), [
      [-0.083, 0.063, 0.133, 1, 0.037],
      [-0.069, 0.074, 0.146, 0.91, 0.042],
      [-0.028, 0.074, 0.144, 0.65, 0.042],
      [-0.005, 0.069, 0.114, 0.45, 0.017],
      [0.024, 0.066, 0.087, 0.21, -0.007],
      [0.049, 0.061, 0.073, 0.05, -0.013],
      [0.057, 0.031, 0.044, 0],
    ]);
    for (let j = 0; j < 4; j++) {
      const lace = new T.Mesh(
        new T.BoxGeometry(0.092, 0.006, 0.008),
        new T.MeshStandardMaterial({ color: 0x938e86 }),
      );
      lace.position.set(0, 0.028 - j * 0.012, 0.067 + j * 0.017);
      lace.rotation.y = j % 2 ? 0.14 : -0.14;
      boot.add(lace);
    }
    garment(boot, new T.MeshStandardMaterial({ color: 0x343436 }), [
      [-0.1, 0.067, 0.135, 1, 0.042],
      [-0.094, 0.076, 0.15, 0.5, 0.042],
      [-0.07, 0.074, 0.147, 0, 0.042],
    ]);
  }
}
export function outfitArms(g, o) {
  const parts = g.userData.parts;
  if (!parts) return;
  for (const [arm, s] of [
    [parts.arm, -1],
    [parts.sleeve, 1],
  ]) {
    hide(arm);
    garment(arm, fabric(o, "fore" + s, o.skin), [
      [0, 0.095, 0.095, 0],
      [0.23, 0.093, 0.093, 0.23],
      [0.51, 0.083, 0.083, 0.51],
      [0.81, 0.069, 0.069, 0.81],
      [1.02, 0.059, 0.059, 1],
    ]);
  }
}
