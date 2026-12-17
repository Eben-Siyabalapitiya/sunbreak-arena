import { swatches } from "./outfit";
import * as T from "three";
import { FaceLandmarker, PoseLandmarker } from "@mediapipe/tasks-vision";

// Only the static, versioned engine is requested. The file, texture and
// landmarks stay in this document. Never serialize these with preferences.
let engine;
async function expand(base64) {
  const bytes = Uint8Array.from(atob(base64), (ch) => ch.charCodeAt(0));
  return new Response(
    new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip")),
  ).blob();
}
async function loadModel(body = false) {
  if (!window.pilotModel)
    await new Promise((resolve, reject) => {
      const el = document.createElement("script");
      el.src = "./portrait-data.js";
      el.onload = resolve;
      el.onerror = reject;
      document.head.append(el);
    });
  if (body && !window.pilotPose)
    await new Promise((resolve, reject) => {
      const el = document.createElement("script");
      el.src = "./body-data.js";
      el.onload = resolve;
      el.onerror = reject;
      document.head.append(el);
    });
  const [js, wasm, model] = await Promise.all(
    window.pilotModel.map((v, i) =>
      expand(i === 2 && body ? window.pilotPose : v),
    ),
  );
  const wasmLoaderPath = URL.createObjectURL(
    new Blob([js], { type: "text/javascript" }),
  );
  const wasmBinaryPath = URL.createObjectURL(
    new Blob([wasm], { type: "application/wasm" }),
  );
  try {
    return await (body ? PoseLandmarker : FaceLandmarker).createFromOptions(
      { wasmLoaderPath, wasmBinaryPath },
      {
        baseOptions: {
          modelAssetBuffer: new Uint8Array(await model.arrayBuffer()),
          delegate: "CPU",
        },
        runningMode: "IMAGE",
        ...(body
          ? { numPoses: 2, outputSegmentationMasks: true }
          : { numFaces: 2 }),
      },
    );
  } finally {
    URL.revokeObjectURL(wasmLoaderPath);
    URL.revokeObjectURL(wasmBinaryPath);
  }
}
function canvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}
async function decode(file) {
  if (
    !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    file.size > 20 * 1024 * 1024
  )
    throw Error("Choose a PNG, JPG or WebP under 20 MB.");
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) throw Error("Couldn’t read that image. Try another photo.");
  const fit = Math.min(1, 1800 / Math.max(bitmap.width, bitmap.height));
  const source = canvas(
    Math.max(1, Math.round(bitmap.width * fit)),
    Math.max(1, Math.round(bitmap.height * fit)),
  );
  source.getContext("2d").drawImage(bitmap, 0, 0, source.width, source.height);
  bitmap.close();
  return source;
}
export async function fitPhoto(file) {
  const source = await decode(file);
  if (!engine)
    engine = loadModel().catch(() => {
      engine = null;
      throw Error(
        "Photo fitting could not start. Try current Chrome or Edge with WebAssembly enabled.",
      );
    });
  const detector = await engine;
  let faces;
  try {
    faces = detector.detect(source).faceLandmarks;
  } finally {
    detector.close();
    engine = null;
  }
  if (faces.length !== 1)
    throw Error(
      faces.length
        ? "Use a picture with just one person."
        : "No face found. Try a closer, evenly lit front view.",
    );
  const f = faces[0].slice(0, 468);
  const { width: w, height: h } = source;
  const pts = f.map((v) => new T.Vector3(v.x * w, -v.y * h, -v.z * w));
  const side = pts[454].clone().sub(pts[234]).normalize();
  const up = pts[10].clone().sub(pts[152]).normalize();
  const forward = side.clone().cross(up).normalize();
  if (forward.z < 0.76)
    throw Error("Try looking straight at the camera for a better fit.");
  up.crossVectors(forward, side).normalize();
  const mid = pts[234].clone().lerp(pts[454], 0.5);
  const rel = pts.map((p) => p.clone().sub(mid));
  const span = pts[454].distanceTo(pts[234]);
  const xScale = 0.206 / span;
  const chin = rel[152].dot(up);
  const eyes = (rel[33].dot(up) + rel[263].dot(up)) * 0.5;
  const coords = rel.map((v) => {
    const eyeOffset = v.dot(up) - eyes;
    const y = 0.009 + eyeOffset * (0.139 / (eyes - chin));
    return new T.Vector3(
      v.dot(side) * xScale,
      Math.min(0.097, y),
      v.dot(forward) * xScale,
    );
  });
  // Fit the bridge in front of the lining and nest the back edges into the hood.
  const depth = 0.122 / Math.max(0.07, coords[1].z);
  const left = Math.min(...f.map((q) => q.x)) * w,
    top = Math.min(...f.map((q) => q.y)) * h;
  const sw = Math.max(...f.map((q) => q.x)) * w - left,
    sh = Math.max(...f.map((q) => q.y)) * h - top;
  const img = canvas(
    Math.min(1024, Math.ceil(sw)),
    Math.min(1280, Math.ceil(sh)),
  );
  img
    .getContext("2d")
    .drawImage(source, left, top, sw, sh, 0, 0, img.width, img.height);
  source.width = source.height = 1;
  const tex = new T.CanvasTexture(img);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 8;
  const vs = [],
    uv = [],
    ids = [],
    pulse = [],
    color = [];
  const eyelids = [
    [
      33, 246, 161, 160, 159, 158, 157, 173, 133, 155, 154, 153, 145, 144, 163,
      7,
    ],
    [
      362, 398, 384, 385, 386, 387, 388, 466, 263, 249, 390, 373, 374, 380, 381,
      382,
    ],
  ];
  const blink = new Map();
  for (const ring of eyelids)
    for (let i = 1; i < 8; i++) {
      const a = ring[i],
        b = ring[16 - i],
        mid = coords[a].clone().lerp(coords[b], 0.77);
      blink.set(a, mid);
      blink.set(b, mid);
    }
  coords.forEach((v, i) => {
    const { x, y } = v;
    const z = v.z - 0.061 * T.MathUtils.smoothstep(y, 0.055, 0.097);
    vs.push(x, y, z * depth);
    pulse.push(x, blink.get(i)?.y ?? y, z * depth);
    uv.push((f[i].x * w - left) / sw, 1 - (f[i].y * h - top) / sh);
    const shadow =
      1 -
      0.48 * T.MathUtils.smoothstep(Math.abs(x), 0.077, 0.106) -
      0.42 * T.MathUtils.smoothstep(y, 0.036, 0.078);
    color.push(shadow, shadow, shadow);
  });
  function tri(a, b, c) {
    const u = coords[b].clone().sub(coords[a]),
      v = coords[c].clone().sub(coords[a]);
    if (u.cross(v).z < 0) ids.push(a, c, b);
    else ids.push(a, b, c);
  }
  const edges = FaceLandmarker.FACE_LANDMARKS_TESSELATION;
  for (let i = 0; i < edges.length; i += 3)
    tri(edges[i].start, edges[i + 1].start, edges[i + 2].start);
  for (const ring of [
    ...eyelids,
    [
      78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308, 324, 318, 402, 317, 14,
      87, 178, 88, 95,
    ],
  ]) {
    const n = ring.length;
    for (let i = 0; i < n / 2; i++) {
      if (i) tri(ring[i], ring[i + 1], ring[n - i]);
      if (i < n / 2 - 1) tri(ring[i + 1], ring[n - i - 1], ring[(n - i) % n]);
    }
  }
  return makeFace(tex, vs, color, uv, pulse, ids);
}
export function makeFace(tex, vs, color, uv, pulse, ids) {
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(vs, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(color, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.morphAttributes.position = [new T.Float32BufferAttribute(pulse, 3)];
  g.setIndex(ids);
  g.computeVertexNormals();
  const material = new T.MeshStandardMaterial({
    map: tex,
    vertexColors: true,
    roughness: 0.84,
    metalness: 0,
    side: T.DoubleSide,
    envMapIntensity: 0.28,
    color: 0xc5c1bf,
    emissiveMap: tex,
    emissive: 0x717171,
  });
  const face = new T.Mesh(g, material);
  face.position.z = 0.049;
  return face;
}
export function wearPhoto(head, face) {
  const { hood, mask } = head.userData.helmet;
  hood.scale.z = face ? 0.72 : 1;
  hood.position.z = face ? -0.017 : 0;
  mask.visible = !face;
  if (face) head.add(face);
}
export function disposePhoto(face) {
  if (!face) return;
  face.removeFromParent();
  face.geometry.dispose();
  const image = face.material.map.image;
  image.width = image.height = 1;
  face.material.map.dispose();
  face.material.dispose();
}

export async function fitBody(file) {
  const source = await decode(file);
  const detector = await loadModel(true).catch(() => {
    throw Error("Couldn’t start the body model. Try Chrome or Edge.");
  });
  let result, shape, head, outfit;
  try {
    result = detector.detect(source);
    if (result.landmarks.length > 1)
      throw Error("Choose a picture with just one person.");
    const p = result.landmarks[0],
      mask = result.segmentationMasks?.[0];
    if (
      !p ||
      !mask ||
      [0, 11, 12, 23, 24, 25, 26, 27, 28].some(
        (i) =>
          p[i].visibility < 0.5 ||
          p[i].y < 0 ||
          p[i].y > 1 ||
          p[i].x < 0 ||
          p[i].x > 1,
      )
    )
      throw Error(
        "Show one standing person from head to shoes, facing the camera.",
      );
    const { width: w, height: h } = source;
    const pt = (i) => ({ x: p[i].x * w, y: p[i].y * h });
    const mid = (i) => ({
      x: (pt(i).x + pt(i + 1).x) / 2,
      y: (pt(i).y + pt(i + 1).y) / 2,
    });
    const shoulders = mid(11),
      hip = mid(23),
      ankles = mid(27),
      span = ankles.y - shoulders.y;
    const shoulderWidth = Math.abs(pt(11).x - pt(12).x);
    if (
      span < h * 0.36 ||
      hip.y <= shoulders.y ||
      ankles.y <= hip.y ||
      shoulderWidth < span * 0.14 ||
      Math.abs(shoulders.x - hip.x) > 0.16 * span
    )
      throw Error(
        "Try standing upright, facing forward, with your arms slightly out.",
      );
    const data = mask.getAsFloat32Array();
    function widthAt(x, y) {
      const row = Math.floor((y * mask.height) / h) * mask.width;
      const c = Math.floor((x * mask.width) / w);
      let a = c,
        b = c;
      while (a > 0 && data[row + a] > 0.52) a--;
      while (b < mask.width - 1 && data[row + b] > 0.52) b++;
      return ((b - a) * w) / mask.width / span;
    }
    const sample = (a, b, t) =>
      widthAt(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
    const median = (arr) =>
      arr.sort((a, b) => a - b)[Math.floor(arr.length / 2)];
    const core = median(
      [0.42, 0.5, 0.58, 0.65, 0.72].map((t) => sample(shoulders, hip, t)),
    );
    const legs = [23, 24]
      .flatMap((i) =>
        [0.33, 0.43, 0.53, 0.63].map((t) => sample(pt(i), pt(i + 2), t)),
      )
      .filter((v) => v > 0.045 && v < 0.17);
    const clamp = (x, l, r) => Math.min(r, Math.max(l, x));
    const shoulder = shoulderWidth / span / 0.27;
    // Relax silhouette measurements toward joint spacing if sleeves touch the waist.
    const torso = core - 0.088 * T.MathUtils.smoothstep(core, 0.28, 0.448);
    const waist = clamp((0.78 * torso) / 0.247 + 0.22 * shoulder, 0.73, 1.43);
    shape = {
      shoulders: clamp(shoulder * 0.78 + 0.22 * waist, 0.78, 1.32),
      waist,
      limbs: clamp(
        legs.length >= 3 ? (0.66 * median(legs)) / 0.101 + 0.34 * waist : waist,
        0.73,
        1.38,
      ),
      stride: clamp((ankles.y - hip.y) / span / 0.613, 0.9, 1.09),
    };
    outfit = swatches(source, mask, data, pt, mid, span, shape);
    const nose = pt(0),
      size = span * 0.318;
    const crop = canvas(512, 512);
    crop
      .getContext("2d")
      .drawImage(
        source,
        nose.x - size / 2,
        nose.y - size * 0.54,
        size,
        size,
        0,
        0,
        512,
        512,
      );
    head = await new Promise((done) => crop.toBlob(done));
  } finally {
    result?.close();
    detector.close();
    source.width = source.height = 1;
  }
  let face = null;
  if (head)
    try {
      face = await fitPhoto(head);
    } catch {}
  return { shape, face, outfit };
}
