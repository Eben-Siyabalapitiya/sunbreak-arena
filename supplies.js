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

// First-person healing: gloved hands use the wrap or medkit while it runs.
export function healView(front, glove) {
  const root = group(front),
    left = group(root),
    right = group(root);
  glove(left);
  glove(right);
  left.rotation.set(0.2, 0.5, -1.2);
  // Wrap: a roll in the right fist and a strip running to the left wrist.
  const roll = group(right, 0.02, 0.11, 0.02);
  cyl(roll, 0xe9dbbd, 0, 0, 0, 0.045, 0.045, 0.085, 18);
  cyl(roll, 0x456964, 0, 0, 0, 0.047, 0.047, 0.03, 18);
  const strip = box(root, 0xdcd0b4, 0, 0, 0, 0.004, 1, 0.05);
  // Medkit: a case in the left fist with a lid and an injector in the right.
  const kit = group(root);
  box(kit, 0x604633, 0, 0, 0, 0.27, 0.06, 0.19, 0.012);
  box(kit, white, 0, 0.032, 0, 0.09, 0.004, 0.026);
  box(kit, white, 0, 0.032, 0, 0.026, 0.004, 0.09);
  const lid = group(kit, 0, 0.03, -0.095);
  box(lid, 0x4f3a2a, 0, 0.012, 0.095, 0.27, 0.022, 0.19, 0.01);
  const pen = group(right, 0.02, 0.1, 0.02);
  cyl(pen, 0xd9d4c4, 0, 0, 0, 0.014, 0.014, 0.15, 10);
  cyl(pen, 0xc4493d, 0, 0.08, 0, 0.016, 0.016, 0.02, 10);
  cyl(pen, 0x8a9499, 0, -0.09, 0, 0.004, 0.004, 0.04, 6);
  root.visible = false;
  const ease = (t, a, b) => T.MathUtils.smoothstep(t, a, b);
  let show = 0,
    type = 0;
  return (treatment, aidList, time, dt) => {
    if (treatment) type = treatment.type;
    show = T.MathUtils.lerp(show, treatment ? 1 : 0, 1 - Math.exp(-dt * 11));
    root.visible = show > 0.02;
    if (!root.visible) return show;
    const p = treatment ? 1 - treatment.time / aidList[type].seconds : 1,
      drop = (1 - show) * 0.45;
    roll.visible = strip.visible = type === 0;
    kit.visible = pen.visible = type === 1;
    left.position.set(-0.17, -0.24 - drop, -0.52);
    kit.position.set(-0.1, -0.17 - drop, -0.56);
    kit.rotation.set(0.55, 0.25, 0.05);
    if (type === 0) {
      // Wind the roll around the left forearm.
      const a = time * 9,
        wrist = new V(-0.12, -0.25 - drop, -0.5);
      right.position.set(
        wrist.x + 0.1 + Math.cos(a) * 0.08,
        wrist.y + 0.03 + Math.sin(a) * 0.06,
        wrist.z + 0.02,
      );
      right.rotation.set(0.3, -0.4, 0.9 + Math.sin(a) * 0.3);
      roll.rotation.z = a * 2;
      const from = roll.getWorldPosition(new V()),
        span = from.clone().sub(wrist);
      strip.position.copy(wrist).addScaledVector(span, 0.5);
      strip.scale.y = span.length();
      strip.quaternion.setFromUnitVectors(new V(0, 1, 0), span.normalize());
    } else {
      // Open the case, take the injector, press it into the arm, close.
      lid.rotation.x = -1.7 * ease(p, 0.05, 0.22) * (1 - ease(p, 0.88, 0.98));
      const reach = ease(p, 0.2, 0.36) - ease(p, 0.42, 0.55),
        press = ease(p, 0.55, 0.7) * (1 - ease(p, 0.86, 0.96));
      right.position.set(
        0.18 - 0.26 * reach - 0.24 * press,
        -0.25 - drop + 0.1 * reach + 0.02 * press,
        -0.58 - 0.02 * reach + 0.08 * press,
      );
      right.rotation.set(0.1 + 1.2 * press, 0.4 * press, 0.3 - 0.6 * reach);
      pen.position.y = 0.1 - 0.03 * ease(p, 0.66, 0.72);
    }
    return show;
  };
}
