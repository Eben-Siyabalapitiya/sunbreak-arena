import * as T from "three";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import diff0 from "./assets/arenas/sand_02_diff_1k.jpg";
import nor_gl0 from "./assets/arenas/sand_02_nor_gl_1k.jpg";
import rough0 from "./assets/arenas/sand_02_rough_1k.jpg";
import diff1 from "./assets/arenas/large_sandstone_blocks_diff_1k.jpg";
import nor_gl1 from "./assets/arenas/large_sandstone_blocks_nor_gl_1k.jpg";
import rough1 from "./assets/arenas/large_sandstone_blocks_rough_1k.jpg";
import diff2 from "./assets/arenas/snow_02_diff_1k.jpg";
import nor_gl2 from "./assets/arenas/snow_02_nor_gl_1k.jpg";
import rough2 from "./assets/arenas/snow_02_rough_1k.jpg";
import diff3 from "./assets/arenas/metal_plate_02_diff_1k.jpg";
import nor_gl3 from "./assets/arenas/metal_plate_02_nor_gl_1k.jpg";
import rough3 from "./assets/arenas/metal_plate_02_rough_1k.jpg";
import diff4 from "./assets/arenas/concrete_floor_02_diff_1k.jpg";
import nor_gl4 from "./assets/arenas/concrete_floor_02_nor_gl_1k.jpg";
import rough4 from "./assets/arenas/concrete_floor_02_rough_1k.jpg";
import diff5 from "./assets/arenas/grey_plaster_diff_1k.jpg";
import nor_gl5 from "./assets/arenas/grey_plaster_nor_gl_1k.jpg";
import rough5 from "./assets/arenas/grey_plaster_rough_1k.jpg";
import dome0 from "./assets/arenas/hausdorf_clear_sky_1k.hdr";
import dome1 from "./assets/arenas/qwantani_dusk_2_puresky_1k.hdr";
import dome2 from "./assets/arenas/rooftop_night_1k.hdr";
const loader = new T.TextureLoader();
function tiled(src, scale = 1) {
  const tex = loader.load(src);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.anisotropy = 8;
  tex.repeat.setScalar(scale);
  return tex;
}
function finish(diff, nor, scale, strength, roughness, metalness, gain) {
  const map = tiled(diff, scale);
  const m = new T.MeshStandardMaterial({
    vertexColors: true,
    map,
    normalMap: tiled(nor, scale),
    normalScale: new T.Vector2(strength, strength),
    roughness,
    metalness,
  });
  m.color.setScalar(gain);
  return m;
}
export const metal = brushed(),
  cloth = weave();
const textures = [
  [diff0, nor_gl0, rough0],
  [diff1, nor_gl1, rough1],
  [diff2, nor_gl2, rough2],
  [diff3, nor_gl3, rough3],
  [diff4, nor_gl4, rough4],
  [diff5, nor_gl5, rough5],
];
export function surface(i, scale, strength, roughness, metalness, gain) {
  const [color, norm, rough] = textures[i],
    m = finish(color, norm, scale, strength, roughness, metalness, gain);
  m.roughnessMap = tiled(rough, scale);
  return m;
}
const skies = [];
export function environment(renderer, map, front, lobby, id) {
  if (!skies[id]) {
    const { data, width, height } = new HDRLoader().parse(
      [dome0, dome1, dome2][id].buffer,
    );
    const hdri = new T.DataTexture(
      data,
      width,
      height,
      T.RGBAFormat,
      T.HalfFloatType,
    );
    hdri.mapping = T.EquirectangularReflectionMapping;
    hdri.flipY = true;
    hdri.minFilter = hdri.magFilter = T.LinearFilter;
    hdri.needsUpdate = true;
    skies[id] = hdri;
  }
  const hdri = skies[id];
  // AgX keeps highlights natural and colours less saturated than ACES.
  renderer.toneMapping = T.AgXToneMapping;
  renderer.toneMappingExposure = 1.12;
  map.background = hdri;
  map.backgroundIntensity = [1.05, 0.29, 0.105][id];
  for (let s of [map, front, lobby]) {
    s.environment = hdri;
    s.environmentIntensity = s === map ? [0.47, 0.62, 0.22][id] : 0.8;
    s.environmentRotation.y = 0.58;
  }
  map.backgroundRotation.y = [0.58, 2.45, 1.2][id];
}
// Planar texture coordinates in object space, independent of primitive size.
// Each triangle shares a projection so bevels do not stretch across mirrored UVs.
export function project(g) {
  const { position: p, normal: n } = g.attributes;
  const a = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i += 3) {
    const x = Math.abs(n.getX(i)),
      y = Math.abs(n.getY(i)),
      z = Math.abs(n.getZ(i));
    for (let j = i; j < i + 3; j++) {
      a[j * 2] = x > y && x > z ? p.getZ(j) : p.getX(j);
      a[j * 2 + 1] = y > x && y > z ? p.getZ(j) : p.getY(j);
    }
  }
  g.setAttribute("uv", new T.BufferAttribute(a, 2));
}

function brushed() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const ctx = c.getContext("2d"),
    px = ctx.createImageData(512, 512);
  let seed = 14;
  const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < px.data.length; i += 4) {
    const v = 160 + 66 * rng() + 13 * Math.sin(i * 0.0003);
    px.data.set([v, v, v, 255], i);
  }
  ctx.putImageData(px, 0, 0);
  for (let i = 0; i < 2600; i++) {
    ctx.strokeStyle = i % 2 ? "#fff5" : "#0003";
    ctx.lineWidth = 0.55;
    let x = rng() * 512,
      y = rng() * 512;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + rng() * 21, y + 3 - rng() * 6);
    ctx.stroke();
  }
  let tex = new T.CanvasTexture(c);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.anisotropy = 8;
  return new T.MeshStandardMaterial({
    vertexColors: true,
    map: tex,
    bumpMap: tex,
    bumpScale: 0.00059,
    metalness: 0.43,
    roughnessMap: tex,
    roughness: 0.62,
  });
}

function weave() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d");
  for (let i = 0; i < 128; i += 2)
    for (let j = 0; j < 128; j += 2) {
      const l = 185 + Math.random() * 53;
      ctx.fillStyle = "rgb(" + [l, l, l].join(",") + ")";
      ctx.fillRect(i, j, 2, 2);
      ctx.fillStyle = "#1114";
      ctx.fillRect(i, j, (i + j) % 4 ? 1 : 2, (i + j) % 4 ? 2 : 1);
    }
  const tex = new T.CanvasTexture(c);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(6, 6);
  return new T.MeshStandardMaterial({
    vertexColors: true,
    map: tex,
    bumpMap: tex,
    bumpScale: 0.00048,
    roughness: 0.89,
    color: new T.Color().setScalar(1.44),
  });
}

// Dyed ripstop pattern. The base weave and the larger color blocks use
// independent frequencies, so a distant leg retains the broad material breakup.
export const ripstop = (() => {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#b1b2aa";
  ctx.fillRect(0, 0, 512, 512);
  let seed = 381;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 424; i++) {
    const x = r() * 512,
      y = r() * 512;
    ctx.fillStyle = ["#37373282", "#fffff242", "#74746771", "#22242163"][i % 4];
    ctx.beginPath();
    for (let j = 0; j < 15; j++) {
      const a = (j * Math.PI * 2) / 15,
        w = 5 + r() * 19;
      ctx.lineTo(x + Math.cos(a) * w * 1.52, y + Math.sin(a) * w * 0.86);
    }
    ctx.fill();
  }
  for (let j = 0; j < 512; j += 4) {
    ctx.fillStyle = "#0002";
    ctx.fillRect(0, j, 512, 1);
    ctx.fillStyle = "#fff2";
    ctx.fillRect(j, 0, 1, 512);
  }
  let tex = new T.CanvasTexture(c);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(1.74, 1.74);
  tex.anisotropy = 4;
  return new T.MeshStandardMaterial({
    vertexColors: true,
    map: tex,
    bumpMap: cloth.bumpMap,
    bumpScale: 0.0008,
    roughness: 0.89,
    color: new T.Color().setScalar(1.96),
  });
})();
