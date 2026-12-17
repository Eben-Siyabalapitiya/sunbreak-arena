import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import data from "./assets/operator.glb";
const V = T.Vector3,
  Q = T.Quaternion;
let source;
export const operatorsReady = new GLTFLoader()
  .parseAsync(data.slice().buffer, "")
  .then((g) => (source = g));
function align(b, child, target) {
  const origin = b.getWorldPosition(new V()),
    from = child.getWorldPosition(new V()).sub(origin).normalize(),
    to = target.clone().sub(origin).normalize();
  const turn = new Q().setFromUnitVectors(from, to);
  b.quaternion.copy(
    b.parent
      .getWorldQuaternion(new Q())
      .invert()
      .multiply(turn)
      .multiply(b.getWorldQuaternion(new Q())),
  );
}
function reach(a, b, h, target, hint) {
  const base = a.getWorldPosition(new V()),
    end = h.getWorldPosition(new V()),
    joint = b.getWorldPosition(new V());
  const l = joint.distanceTo(base),
    r = end.distanceTo(joint),
    dir = target.clone().sub(base);
  const d = T.MathUtils.clamp(dir.length(), 0.08, l + r - 0.001);
  dir.normalize();
  const x = (l * l - r * r + d * d) / (2 * d);
  const bend = hint.addScaledVector(dir, -hint.dot(dir)).normalize();
  align(
    a,
    b,
    base
      .addScaledVector(dir, x)
      .addScaledVector(bend, Math.sqrt(Math.max(0, l * l - x * x))),
  );
  align(b, h, target);
}
export function soldier(e, skin) {
  if (!source || e.rig) return;
  for (const c of e.root.children)
    if (c !== e.body && c !== e.marker) c.visible = false;
  for (const c of e.body.children) if (c !== e.g) c.visible = false;
  const model = clone(source.scene),
    bones = {},
    mixer = new T.AnimationMixer(model);
  model.rotation.y = Math.PI;
  e.root.add(model);
  model.traverse((o) => {
    if (o.isBone) bones[o.name.replace("mixamorig", "")] = o;
    if (o.isMesh) {
      o.userData.shared = true;
      o.frustumCulled = false;
      o.material = o.material.clone();
      o.material.roughness = 0.67;
      if (o.name.includes("visor"))
        o.material.color.setHex(e.hero ? 0xeac084 : 0xbf5438);
      else
        o.material.color.setHex(
          e.hero
            ? [0x74838d, 0x73805a, 0x988368, 0x48617c, 0x957552][skin]
            : 0xac8e77,
        );
    }
  });
  const actions = source.animations.map((c) => mixer.clipAction(c));
  for (const i of [0, 1, 3]) actions[i].play();
  const arms = ["Right", "Left"].map((side) =>
    ["Arm", "ForeArm", "Hand", "HandMiddle1"].map((k) => bones[side + k]),
  );
  e.rig = { model, mixer, bones };
  e.collapse = (dt) => {
    const t = Math.min(dt, e.fall);
    bones.Spine1.rotateX(t * 0.59);
    bones.Head.rotateX(t * 0.68);
    bones.RightUpLeg.rotateX(t * 0.74);
    bones.LeftLeg.rotateX(-t * 1.21);
    bones.RightForeArm.rotateY(t * 0.73);
    bones.LeftArm.rotateZ(t * 0.77);
    model.rotation.z -= t * 0.22;
  };

  e.animateRig = (dt, t, aim) => {
    model.rotation.z = 0;
    const run = e.run,
      low = e.crouch || 0,
      speed = T.MathUtils.smoothstep(run, 0.45, 0.97);
    actions[0].weight = 1 - run;
    actions[1].weight = run * speed;
    actions[3].weight = run * (1 - speed);
    mixer.update(dt);
    const reload = e.loading > 0 ? Math.sin((Math.PI * e.loading) / 1.55) : 0;
    model.position.y = -0.34 * low - 0.06 * (e.landing || 0);
    bones.Spine2.rotateX(-aim * 0.4 + 0.12 * reload);
    bones.Head.rotateX(-aim * 0.32 + 0.16 * reload);
    if (low) {
      for (const side of ["Left", "Right"]) {
        bones[side + "UpLeg"].rotateX(-0.78 * low);
        bones[side + "Leg"].rotateX(1.56 * low);
        bones[side + "Foot"].rotateX(-0.78 * low);
      }
    }
    if (e.hero) {
      e.g.position.set(-0.065, 0.29, 0.235);
      e.g.rotation.set(0.34, Math.PI + 0.92, -0.1);
    }
    if (e.seen && !e.hero) e.g.position.y += 0.09 * (1 - run * 0.42);
    e.g.position.z -= 0.05;
    e.g.rotation.z -= reload * 0.55;
    e.g.rotation.x -= reload * 0.32;
    for (let i = 0; i < 2; i++) {
      const [a, b, h, finger] = arms[i],
        s = i ? 1 : -1;
      if (!a || !finger || (i && e.g.userData.blade)) continue;
      const target = e.g.localToWorld(
        new V(
          s * 0.079,
          -0.135 - (i ? 0.32 * reload : 0),
          i ? -0.33 + 0.35 * reload : 0.116,
        ),
      );
      reach(
        a,
        b,
        h,
        target,
        new V(0.5 * s, -1, -0.26).applyQuaternion(e.root.quaternion),
      );
      align(
        h,
        finger,
        e.g.localToWorld(
          new V(
            0,
            -0.11 - (i ? 0.32 * reload : 0),
            i ? -0.45 + 0.35 * reload : -0.03,
          ),
        ),
      );
    }
  };
}
