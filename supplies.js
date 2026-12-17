import { group, box, bake, cyl, ink, white, lit, ring, PI, V } from "./art";
import * as T from "three";
export const aid = [
  { name: "Wrap", value: 35, seconds: 1.5, max: 4 },
  { name: "Medkit", value: 85, seconds: 3, max: 2 },
];

export function supplyMeshes(map) {
  return Array.from({ length: 6 }, (_, i) => {
    const type = i % 2,
      o = group(map);
    if (type) {
      box(o, 0x604633, 0, 0, 0, 0.77, 0.49, 0.42, 0.055);
      box(o, 0x192420, 0, 0.24, 0, 0.6, 0.033, 0.33);
      box(o, 0x62614c, 0, 0.3, 0, 0.32, 0.11, 0.08, 0.025);
      for (const sign of [-1, 1]) {
        box(o, 0x252e28, sign * 0.28, 0, 0, 0.07, 0.51, 0.44);
        box(o, white, 0, 0, 0.217 * sign, 0.27, 0.077, 0.012);
        box(o, white, 0, 0, 0.218 * sign, 0.077, 0.27, 0.012);
      }
    } else {
      for (const side of [-1, 1]) {
        cyl(o, 0xe9dbbd, side * 0.145, 0, 0, 0.14, 0.14, 0.37, 16);
        cyl(o, 0x456964, side * 0.145, 0, 0, 0.144, 0.144, 0.13, 16);
        cyl(o, ink, side * 0.145, 0.186, 0, 0.049, 0.049, 0.01);
      }
    }
    ring(
      o,
      lit(type ? 0xe8af6f : 0x85d4bb),
      0,
      -0.34,
      0,
      0.48,
      0.016,
    ).rotation.x = PI / 2;
    bake(o);
    o.visible = false;
    return { o, type, spot: -1, wait: 0 };
  });
}

// One draw for the pool. Cases tumble in world space and bounce off cover.
export function casings(map, walls) {
  const capacity = 32,
    mesh = new T.InstancedMesh(
      new T.CylinderGeometry(0.011, 0.012, 0.046, 10),
      new T.MeshStandardMaterial({
        color: 0xedbe64,
        roughness: 0.3,
        metalness: 0.55,
      }),
      capacity,
    );
  mesh.frustumCulled = false;
  mesh.count = 0;
  map.add(mesh);
  const temp = new T.Object3D(),
    pool = Array.from({ length: capacity }, () => ({
      p: new V(),
      v: new V(),
      life: 0,
    }));
  let pointer = 0;
  return {
    reset() {
      for (const c of pool) c.life = 0;
      mesh.count = 0;
    },
    toss(camera, ads) {
      const c = pool[pointer++ % capacity];
      c.p
        .set(0.19 - 0.12 * ads, -0.106, -0.55)
        .applyQuaternion(camera.quaternion)
        .add(camera.position);
      c.v
        .set(1.85 + Math.random(), 0.85 + Math.random(), -0.8 - Math.random())
        .applyQuaternion(camera.quaternion);
      c.life = 1.75;
      c.spin = 13 + Math.random() * 11;
    },
    advance(dt) {
      let n = 0;
      for (const c of pool) {
        if ((c.life -= dt) <= 0) continue;
        c.v.y -= 9.8 * dt;
        const prev = c.p.y;
        c.p.addScaledVector(c.v, dt);
        let floor = 0.025;
        for (const w of walls)
          if (
            c.p.y >= w.low &&
            c.p.x >= w.x1 &&
            c.p.x < w.x2 &&
            c.p.z >= w.z1 &&
            c.p.z < w.z2
          ) {
            if (prev < w.h - 0.01) {
              c.life = 0;
              break;
            }
            floor = Math.max(floor, w.h + 0.025);
          }
        if (c.p.y <= floor) {
          c.p.y = floor;
          c.v.y = Math.abs(c.v.y) * 0.31;
          c.v.x *= 0.65;
          c.v.z *= 0.65;
        }
        temp.position.copy(c.p);
        temp.rotation.set(
          c.p.y <= floor + 0.04 ? PI / 2 : c.spin * c.life,
          c.spin * 0.3,
          0,
        );
        temp.scale.setScalar(Math.min(1, c.life * 5));
        temp.updateMatrix();
        mesh.setMatrixAt(n++, temp.matrix);
      }
      mesh.count = n;
      mesh.instanceMatrix.needsUpdate = n > 0;
    },
  };
}
