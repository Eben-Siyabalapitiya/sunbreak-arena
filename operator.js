import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import data from "./assets/operator.glb";
import kaedeData from "./assets/characters/tactical.glb";
import elleData from "./assets/characters/elle.glb";
import renData from "./assets/characters/hoodie.glb";
const V = T.Vector3,
  Q = T.Quaternion;
let source;
// Downloaded Sketchfab characters (CC BY 4.0). The original soldier rig stays
// as an invisible driver, and each character copies its pose every frame.
export const operators = [
  { name: "Kaede", role: "Assault", data: kaedeData, credit: "DanlyVostok" },
  { name: "Elle", role: "Recon", data: elleData, credit: "Kai Sama" },
  { name: "Ren", role: "Breacher", data: renData, credit: "VR Avatars" },
  { name: "Vanguard", role: "Heavy" },
];
const loader = new GLTFLoader();
export const operatorsReady = Promise.all([
  loader.parseAsync(data.slice().buffer, "").then((g) => (source = g)),
  ...operators.map((o) =>
    o.data
      ? loader.parseAsync(o.data.slice().buffer, "").then((g) => (o.gltf = g))
      : null,
  ),
]);
// VRoid / VRChat bone names mapped onto the soldier rig's Mixamo names.
const vroid = {
  C_Hips: "Hips",
  C_Spine: "Spine",
  C_Chest: "Spine1",
  C_UpperChest: "Spine2",
  C_Neck: "Neck",
  C_Head: "Head",
};
for (const [s, side] of [
  ["L", "Left"],
  ["R", "Right"],
])
  Object.assign(vroid, {
    [s + "_Shoulder"]: side + "Shoulder",
    [s + "_UpperArm"]: side + "Arm",
    [s + "_LowerArm"]: side + "ForeArm",
    [s + "_Hand"]: side + "Hand",
    [s + "_Thumb1"]: side + "HandThumb1",
    [s + "_Index1"]: side + "HandIndex1",
    [s + "_Middle1"]: side + "HandMiddle1",
    [s + "_Middle2"]: side + "HandMiddle2",
    [s + "_Middle3"]: side + "HandMiddle3",
    [s + "_UpperLeg"]: side + "UpLeg",
    [s + "_LowerLeg"]: side + "Leg",
    [s + "_Foot"]: side + "Foot",
    [s + "_ToeBase"]: side + "ToeBase",
  });
const boneKey = (name) => {
  const n = name.replace(/^mixamorig/, "").replace(/_\d+$/, "");
  return vroid[n.replace(/^J_Bip_/, "")] || n;
};
// Each bone is turned so it points at this child in the shared T-pose.
const chain = {
  Hips: "Spine",
  Spine: "Spine1",
  Spine1: "Spine2",
  Spine2: "Neck",
  Neck: "Head",
};
for (const side of ["Left", "Right"])
  Object.assign(chain, {
    [side + "Shoulder"]: side + "Arm",
    [side + "Arm"]: side + "ForeArm",
    [side + "ForeArm"]: side + "Hand",
    [side + "Hand"]: side + "HandMiddle1",
    [side + "HandMiddle1"]: side + "HandMiddle2",
    [side + "HandMiddle2"]: side + "HandMiddle3",
    [side + "UpLeg"]: side + "Leg",
    [side + "Leg"]: side + "Foot",
    [side + "Foot"]: side + "ToeBase",
  });
const bonesOf = (root) => {
  const out = {};
  root.traverse((o) => {
    if (o.isBone && !out[boneKey(o.name)]) out[boneKey(o.name)] = o;
  });
  return out;
};
const depth = (o) => (o.parent ? depth(o.parent) + 1 : 0);
// Rest pose of the driver: its T-pose clip, in model space.
let driverRest;
function restOfDriver() {
  if (driverRest) return driverRest;
  const model = clone(source.scene),
    mixer = new T.AnimationMixer(model);
  mixer.clipAction(source.animations.find((c) => /tpose/i.test(c.name))).play();
  mixer.update(0);
  model.updateMatrixWorld(true);
  const bones = bonesOf(model),
    q = {},
    p = {};
  for (const k in bones) {
    q[k] = bones[k].getWorldQuaternion(new Q());
    p[k] = bones[k].getWorldPosition(new V());
  }
  return (driverRest = { q, p, head: p.Head.y - p.LeftFoot.y });
}
// Rest pose of a character, bent into the driver's T-pose so animations line up.
// A character inside a holder, turned to face the same way as the driver.
function build(op) {
  const holder = new T.Group(),
    model = clone(op.gltf.scene);
  holder.add(model);
  if (op.flip) model.rotation.y = Math.PI;
  holder.updateMatrixWorld(true);
  return holder;
}
function restOf(op) {
  if (op.rest) return op.rest;
  const dr = restOfDriver();
  let model = build(op),
    b0 = bonesOf(model);
  const side = (bones, p) =>
    Math.sign(
      (p ? p.LeftArm : bones.LeftArm.getWorldPosition(new V())).x -
        (p ? p.RightArm : bones.RightArm.getWorldPosition(new V())).x,
    );
  if (side(b0) !== side(null, dr.p)) {
    op.flip = true;
    model = build(op);
  }
  const bones = bonesOf(model),
    keys = Object.keys(bones)
      .filter((k) => dr.q[k])
      .sort((a, b) => depth(bones[a]) - depth(bones[b]));
  for (const k of keys) {
    const c = chain[k];
    if (!c || !bones[c] || !dr.p[c]) continue;
    const b = bones[k],
      from = bones[c].getWorldPosition(new V()).sub(b.getWorldPosition(new V())),
      to = dr.p[c].clone().sub(dr.p[k]);
    if (from.lengthSq() < 1e-10) continue;
    const turn = new Q().setFromUnitVectors(from.normalize(), to.normalize()),
      world = turn.multiply(b.getWorldQuaternion(new Q()));
    b.quaternion.copy(b.parent.getWorldQuaternion(new Q()).invert().multiply(world));
    b.updateMatrixWorld(true);
  }
  const q = {},
    p = {};
  for (const k of keys) {
    q[k] = bones[k].getWorldQuaternion(new Q());
    p[k] = bones[k].getWorldPosition(new V());
  }
  return (op.rest = { keys, q, p, scale: dr.head / (p.Head.y - p.LeftFoot.y) });
}
// Shows the chosen character on a soldier rig; the soldier's meshes are hidden.
export function wear(e, index) {
  const op = operators[index] || operators[0];
  e.look?.removeFromParent();
  e.look = null;
  const driver = e.rig?.model;
  if (!driver) return;
  driver.traverse((o) => o.isMesh && (o.visible = !op.gltf));
  e.lookSync = null;
  if (!op.gltf) {
    // Vanguard is the soldier rig itself: put its own hands on the gun.
    const bones = e.rig.bones,
      u = driver.userData;
    if (!u.hands) {
      const palm = {};
      for (const side of ["Left", "Right"]) {
        const h = bones[side + "Hand"],
          knuckle = h?.children.find((c) => c.isBone && /Middle/i.test(c.name));
        if (!h || !knuckle) return;
        const f = knuckle.position.clone().normalize(),
          n = palmOf(h).applyQuaternion(h.getWorldQuaternion(new Q()).invert());
        n.addScaledVector(f, -f.dot(n)).normalize();
        palm[side] = {
          basis: new T.Matrix4().makeBasis(f, n, new V().crossVectors(f, n)),
          knuckle,
        };
      }
      u.hands = { palm, grip: curlOf(driver, bones) };
    }
    const { palm, grip } = u.hands,
      q = new Q();
    e.lookSync = () => {
      handsOnGun(e, bones, palm);
      const hold = e.relaxed ? 0.35 : 1;
      for (const g of grip)
        g.b.quaternion.copy(g.rest).multiply(q.setFromAxisAngle(g.axis, g.bend * hold));
    };
    return;
  }
  const rest = restOf(op),
    model = build(op),
    bones = bonesOf(model);
  model.traverse((o) => {
    if (!o.isMesh) return;
    o.userData.shared = true;
    o.frustumCulled = false;
    o.castShadow = true;
  });
  // Bind-pose transforms in the holder: set once, since only mapped bones move.
  model.updateMatrixWorld(true);
  const db = e.rig.bones,
    // Fingers get their own grip below, so only body bones copy the driver.
    keys = rest.keys.filter((k) => db[k] && !finger.test(k)),
    dr = restOfDriver(),
    held = (o) => {
      const r = new Q();
      o.matrixWorld.decompose(new V(), r, new V());
      return r;
    },
    link = keys.map((k) => {
      const b = bones[k];
      let up = b.parent;
      while (up && !keys.some((n) => bones[n] === up)) up = up.parent;
      const pk = up ? keys.find((n) => bones[n] === up) : null;
      return {
        k,
        b,
        pk,
        // Parent rotation relative to the nearest mapped ancestor (or fixed).
        rel: pk ? held(bones[pk]).invert().multiply(held(b.parent)) : held(b.parent),
        undo: dr.q[k].clone().invert(),
      };
    }),
    hipsParent = bones.Hips.parent.matrixWorld.clone().invert(),
    now = {},
    inv = new T.Matrix4(),
    m = new T.Matrix4(),
    q = new Q(),
    p = new Q(),
    v = new V(),
    sc = new V();
  for (const k of keys) now[k] = new Q();
  const grip = curlOf(model, bones);
  // Each hand's rest frame: wrist-to-knuckle direction and palm normal.
  const palm = {};
  for (const side of ["Left", "Right"]) {
    const h = bones[side + "Hand"],
      knuckle = h?.children.find((c) => c.isBone && /Middle/i.test(c.name));
    if (!h || !knuckle) continue;
    const f = knuckle.position.clone().normalize(),
      n = palmOf(h).applyQuaternion(h.getWorldQuaternion(new Q()).invert());
    n.addScaledVector(f, -f.dot(n)).normalize();
    palm[side] = {
      basis: new T.Matrix4().makeBasis(f, n, new V().crossVectors(f, n)),
      knuckle,
    };
  }
  e.root.add(model);
  e.look = model;
  e.lookSync = () => {
    model.position.copy(driver.position);
    model.quaternion.copy(driver.quaternion);
    model.scale.copy(driver.scale).multiplyScalar(rest.scale);
    driver.updateMatrixWorld(true);
    inv.copy(driver.matrixWorld).invert();
    for (const { k, b, pk, rel, undo } of link) {
      // The driver's change since its T-pose, added on top of this rig's T-pose.
      m.multiplyMatrices(inv, db[k].matrixWorld).decompose(v, q, sc);
      const target = now[k].copy(q).multiply(undo).multiply(rest.q[k]);
      p.copy(rel);
      if (pk) p.premultiply(now[pk]);
      b.quaternion.copy(p.invert().multiply(target));
      if (k === "Hips") {
        m.multiplyMatrices(inv, db.Hips.matrixWorld);
        b.position
          .setFromMatrixPosition(m)
          .divideScalar(rest.scale)
          .applyMatrix4(hipsParent);
      }
    }
    // Arm lengths differ from the driver's, so solve each arm onto the
    // driver's wrists: that keeps both hands on the gun.
    const turn = model.getWorldQuaternion(new Q());
    for (const side of ["Left", "Right"]) {
      const a = bones[side + "Arm"],
        f = bones[side + "ForeArm"],
        h = bones[side + "Hand"],
        da = db[side + "Arm"],
        df = db[side + "ForeArm"],
        dh = db[side + "Hand"];
      if (!a || !f || !h || !da || !df || !dh) continue;
      const wrist = dh.getWorldPosition(new V()),
        shoulder = da.getWorldPosition(new V()),
        elbow = df
          .getWorldPosition(new V())
          .sub(shoulder.lerp(wrist, 0.5));
      reach(a, f, h, wrist, elbow);
      h.quaternion.copy(
        h.parent
          .getWorldQuaternion(new Q())
          .invert()
          .multiply(turn.clone().multiply(now[side + "Hand"])),
      );
    }
    handsOnGun(e, bones, palm);
    const hold = e.relaxed ? 0.35 : 1;
    for (const g of grip) {
      const bend = g.bend * hold;
      if (g.last === bend) continue;
      g.last = bend;
      g.b.quaternion.copy(g.rest).multiply(q.setFromAxisAngle(g.axis, bend));
    }
  };
}
const finger = /Thumb|Index|Middle|Ring|Little|Pinky/i;
// Which way the palm faces in the bind pose (world space), from the hand's own
// shape: the knuckles span the back of the hand and the thumb sits on the
// palm side of that plane. Models differ, so this is measured, not assumed.
function palmOf(h) {
  if (h.userData.palm) return h.userData.palm.clone();
  const find = (re) => {
    let hit = null;
    h.traverse((b) => !hit && b.isBone && re.test(b.name) && (hit = b));
    return hit;
  };
  const at = (b) => b.getWorldPosition(new V()),
    base = at(h),
    index = find(/Index1/i),
    middle = find(/Middle1/i),
    pinky = find(/Little1|Pinky1|Ring1/i),
    thumb = find(/Thumb2/i) || find(/Thumb1/i);
  let n = new V(0, -1, 0);
  if (index && middle && pinky && thumb) {
    const fwd = at(middle).sub(base).normalize(),
      across = at(index).sub(at(pinky)).normalize();
    n.crossVectors(fwd, across).normalize();
    if (n.dot(at(thumb).sub(base)) < 0) n.negate();
  }
  h.userData.palm = n;
  return n.clone();
}
// Hands go to fixed points on the gun: the trigger hand wraps the pistol grip
// from the outside, the support hand cups the handguard from below.
const ax = new V(),
  ay = new V(),
  az = new V(),
  basis = new T.Matrix4(),
  turn = new Q();
function handsOnGun(e, bones, palm) {
  const g = e.g,
    grip = g?.userData.grip;
  if (!grip || !g.visible || e.relaxed) return;
  g.updateMatrixWorld(true);
  const gs = g.matrixWorld.getMaxScaleOnAxis();
  g.matrixWorld.extractBasis(ax, ay, az);
  ax.normalize();
  ay.normalize();
  az.normalize();
  for (const side of ["Right", "Left"]) {
    const a = bones[side + "Arm"],
      f = bones[side + "ForeArm"],
      h = bones[side + "Hand"],
      p = palm[side];
    if (!a || !f || !h || !p) continue;
    const shoulder = a.getWorldPosition(new V()),
      other = bones[(side === "Right" ? "Left" : "Right") + "Arm"],
      // Which side of the gun this hand is on, from the shoulders themselves:
      // the gun sits off to one side, so both can be on the same side of it.
      sx =
        Math.sign(
          g.worldToLocal(shoulder.clone()).x -
            g.worldToLocal(other.getWorldPosition(new V())).x,
        ) || 1,
      trigger = side === "Right",
      len = p.knuckle.getWorldPosition(new V()).distanceTo(h.getWorldPosition(new V()));
    let centre, fwd, normal;
    if (trigger) {
      const [y, z] = grip.trigger;
      centre = g
        .localToWorld(new V(grip.x, y, z))
        .addScaledVector(ax, sx * (grip.half * gs + len * 0.18))
        .addScaledVector(ay, len * 0.06);
      normal = ax.clone().multiplyScalar(-sx);
      fwd = ay.clone().multiplyScalar(-0.5).addScaledVector(az, -0.87);
    } else {
      let [y, z] = grip.support;
      if (grip.fist) {
        // Both hands around the one grip, fingers over the trigger hand's.
        centre = g
          .localToWorld(new V(grip.x, y, z))
          .addScaledVector(ax, sx * (grip.half * gs + len * 0.3))
          .addScaledVector(ay, -len * 0.12);
        normal = ax.clone().multiplyScalar(-sx);
        fwd = ay.clone().multiplyScalar(-0.35).addScaledVector(az, -0.9);
      } else {
        // Shorter arms hold the handguard further back instead of floating.
        const span = a.getWorldPosition(new V()).distanceTo(f.getWorldPosition(new V())) + f.getWorldPosition(new V()).distanceTo(h.getWorldPosition(new V()));
        while (z < grip.trigger[1] - 0.2 && g.localToWorld(new V(grip.x, y, z)).distanceTo(shoulder) > span * 0.93) {
          z += 0.02;
          y = grip.below(z);
        }
        centre = g
          .localToWorld(new V(grip.x, y, z))
          .addScaledVector(ay, -len * 0.22)
          .addScaledVector(ax, sx * len * 0.12);
        normal = ay.clone();
        fwd = ax.clone().multiplyScalar(-sx * 0.55).addScaledVector(az, -0.85);
      }
    }
    fwd.addScaledVector(normal, -fwd.dot(normal)).normalize();
    const wrist = centre.addScaledVector(fwd, -len * 0.55),
      elbow = new V(sx * 0.4, -1, 0.3).applyQuaternion(g.getWorldQuaternion(turn));
    reach(a, f, h, wrist, elbow);
    basis.makeBasis(fwd, normal, new V().crossVectors(fwd, normal));
    turn.setFromRotationMatrix(
      basis.multiply(new T.Matrix4().copy(p.basis).transpose()),
    );
    h.quaternion.copy(
      h.parent.getWorldQuaternion(new Q()).invert().multiply(turn),
    );
  }
}
// A natural grip: each finger joint turns toward the palm about an axis found
// from the model's own T-pose, so it works whatever the rig's bone axes are.
function curlOf(model, bones) {
  const out = [],
    w = new Q();
  model.updateMatrixWorld(true);
  model.traverse((b) => {
    const part = b.name.match(/(Thumb|Index|Middle|Ring|Little|Pinky)(\d)/i);
    if (!b.isBone || !part || /end/i.test(b.name)) return;
    let up = b.parent,
      side = null;
    while (up && !side) {
      if (up === bones.LeftHand) side = "Left";
      else if (up === bones.RightHand) side = "Right";
      up = up.parent;
    }
    const child = b.children.find((c) => c.isBone);
    if (!side || !child) return;
    const from = b.getWorldPosition(new V()),
      dir = child.getWorldPosition(new V()).sub(from).normalize(),
      axis = new V().crossVectors(dir, palmOf(side === "Left" ? bones.LeftHand : bones.RightHand));
    if (axis.lengthSq() < 1e-6) return;
    b.getWorldQuaternion(w);
    axis.normalize().applyQuaternion(w.clone().invert());
    const name = b.name,
      joint = Number(part[2]),
      thumb = /Thumb/i.test(name),
      index = /Index/i.test(name),
      trigger = side === "Right";
    // Trigger hand: the index finger rests straighter along the guard.
    let bend = thumb ? 0.35 : ([0, 0.95, 1.05, 0.7][joint] ?? 0.8);
    if (index && trigger) bend *= 0.75;
    // A handguard is thinner than a fist: wrap it, don't clench through it.
    if (!trigger && !thumb) bend *= [0, 0.45, 1, 1][joint] ?? 1;
    out.push({ b, axis, bend, rest: b.quaternion.clone(), last: null });
  });
  return out;
}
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
export function soldier(e, skin, look = e.j % 3 || 0) {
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
  wear(e, look);
  e.collapse = (dt) => {
    const t = Math.min(dt, e.fall);
    bones.Spine1.rotateX(t * 0.59);
    bones.Head.rotateX(t * 0.68);
    bones.RightUpLeg.rotateX(t * 0.74);
    bones.LeftLeg.rotateX(-t * 1.21);
    bones.RightForeArm.rotateY(t * 0.73);
    bones.LeftArm.rotateZ(t * 0.77);
    model.rotation.z -= t * 0.22;
    e.lookSync?.();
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
    // Tuck the legs in the air; bend the knees as the landing lands.
    e.tuck = T.MathUtils.lerp(
      e.tuck || 0,
      e.vy ? 1 : 0,
      1 - Math.exp(-dt * (e.vy ? 10 : 16)),
    );
    if (e.tuck > 0.01 || e.landing > 0.01) {
      const land = Math.min(1, (e.landing || 0) * 0.8);
      for (const [side, k] of [
        ["Left", 1],
        ["Right", 0.55],
      ]) {
        const j = e.tuck * k;
        bones[side + "UpLeg"].rotateX(-1.05 * j - 0.6 * land);
        bones[side + "Leg"].rotateX(1.6 * j + 1.1 * land);
        bones[side + "Foot"].rotateX(-0.45 * j - 0.5 * land);
      }
      bones.Spine1.rotateX(0.12 * e.tuck + 0.15 * land);
      model.position.y -= 0.12 * land;
    }
    if (low) {
      for (const side of ["Left", "Right"]) {
        bones[side + "UpLeg"].rotateX(-0.78 * low);
        bones[side + "Leg"].rotateX(1.56 * low);
        bones[side + "Foot"].rotateX(-0.78 * low);
      }
    }
    // Menu stance: low ready, muzzle down and forward.
    if (e.hero) {
      e.g.rotation.x -= 0.42;
      e.g.position.y -= 0.06;
    }
    if (e.seen && !e.hero) e.g.position.y += 0.09 * (1 - run * 0.42);
    e.g.position.z -= 0.05;
    e.g.rotation.z -= reload * 0.55;
    e.g.rotation.x -= reload * 0.32;
    // Hand offsets were tuned for the old gun size.
    const k = 0.522 / e.g.scale.x;
    for (let i = 0; i < 2; i++) {
      const [a, b, h, finger] = arms[i],
        s = i ? 1 : -1;
      if (!a || !finger || (i && e.g.userData.blade)) continue;
      const target = e.g.localToWorld(
        new V(
          s * 0.079,
          -0.135 - (i ? 0.32 * reload : 0),
          i ? -0.33 + 0.35 * reload : 0.116,
        ).multiplyScalar(k),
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
          ).multiplyScalar(k),
        ),
      );
    }
    e.lookSync?.();
  };
}

// First-person arms: the chosen character's own arms, hands and fingers,
// cut off near the camera. pose() puts a palm at a point with a direction
// for the fingers and the palm, solves the arm and bends the fingers.
const armsCache = {};
export function fpArms(index) {
  const op = operators[index] || operators[0];
  if (armsCache[op.name]) return armsCache[op.name];
  if (!source || (op.data && !op.gltf)) return null;
  const holder = new T.Group(),
    model = clone((op.gltf || source).scene);
  holder.add(model);
  holder.updateMatrixWorld(true);
  const bones = bonesOf(model),
    at = (b) => b.getWorldPosition(new V());
  if (!bones.RightArm || !bones.LeftArm || !bones.RightHand || !bones.LeftHand)
    return null;
  // Face away from the camera (-z) with the right arm on the right.
  if (at(bones.RightArm).x < at(bones.LeftArm).x) model.rotation.y = Math.PI;
  holder.updateMatrixWorld(true);
  const arm =
    at(bones.RightArm).distanceTo(at(bones.RightForeArm)) +
    at(bones.RightForeArm).distanceTo(at(bones.RightHand));
  model.scale.multiplyScalar(0.54 / arm);
  holder.updateMatrixWorld(true);
  const mid = at(bones.RightArm).add(at(bones.LeftArm)).multiplyScalar(0.5);
  model.position.add(new V(0, -0.34, 0.02).sub(mid));
  holder.updateMatrixWorld(true);
  // Anything closer than this to the camera (body, head, hair) is cut away.
  const cut = [new T.Plane(new V(0, 0, -1), -0.2)];
  model.traverse((o) => {
    if (!o.isMesh) return;
    const own = (m) => {
      m = m.clone();
      m.clippingPlanes = cut;
      return m;
    };
    o.material = Array.isArray(o.material) ? o.material.map(own) : own(o.material);
    o.frustumCulled = false;
    o.castShadow = o.receiveShadow = false;
  });
  if (bones.Head) bones.Head.scale.setScalar(0.001);
  const palm = {},
    curl = { Left: [], Right: [] };
  // The soldier rig measures its palm back to front.
  if (!op.gltf)
    for (const side of ["Left", "Right"]) {
      palmOf(bones[side + "Hand"]);
      bones[side + "Hand"].userData.palm.negate();
    }
  for (const side of ["Left", "Right"]) {
    const h = bones[side + "Hand"],
      knuckle = h.children.find((c) => c.isBone && /Middle/i.test(c.name));
    if (!knuckle) return null;
    const f = knuckle.position.clone().normalize(),
      n = palmOf(h).applyQuaternion(h.getWorldQuaternion(new Q()).invert());
    n.addScaledVector(f, -f.dot(n)).normalize();
    palm[side] = {
      basis: new T.Matrix4().makeBasis(f, n, new V().crossVectors(f, n)),
      knuckle,
      len: at(knuckle).distanceTo(at(h)),
    };
  }
  for (const g of curlOf(model, bones)) {
    let up = g.b.parent;
    while (up && up !== bones.LeftHand && up !== bones.RightHand) up = up.parent;
    curl[up === bones.LeftHand ? "Left" : "Right"].push(g);
  }
  const q = new Q(),
    m = new T.Matrix4();
  const out = {
    root: holder,
    // Size and depth: throwing uses real proportions; holding a gun uses
    // bigger, longer arms so the hands match the close-up weapon.
    fit(scale, x = 0, y = 0, z = 0) {
      if (scale === 1) this.narrow(1);
      holder.scale.setScalar(scale);
      holder.position.set(x, y, z);
      holder.updateMatrixWorld(true);
    },
    // Puts the shoulders a set offset from a point (camera space).
    shoulders(scale, at, narrow = 1) {
      this.narrow(narrow);
      this.fit(scale, at.x, at.y + 0.34 * scale, at.z - 0.02 * scale);
    },
    // Brings the shoulders in toward the chest (1 = as modelled).
    narrow(f) {
      for (const k of ["LeftShoulder", "RightShoulder", "LeftArm", "RightArm"]) {
        const b = bones[k];
        if (!b) continue;
        b.userData.home ??= b.position.clone();
        b.position.copy(b.userData.home).multiplyScalar(f);
      }
    },
    palm(side) {
      return palm[side].len * model.matrixWorld.getMaxScaleOnAxis() / model.scale.x;
    },
    // `from` (gun hands only) is where the shoulder sits relative to the
    // wrist, so the forearm always comes in from below and never stretches.
    pose(side, centre, fwd, normal, amount, hint, from) {
      const a = bones[side + "Arm"],
        f = bones[side + "ForeArm"],
        h = bones[side + "Hand"],
        p = palm[side];
      fwd = fwd.clone().normalize();
      normal = normal.clone().addScaledVector(fwd, -fwd.dot(normal)).normalize();
      const s = model.matrixWorld.getMaxScaleOnAxis() / model.scale.x,
        wrist = centre.clone().addScaledVector(fwd, -p.len * 0.55 * s);
      if (from) {
        const at = wrist.clone().addScaledVector(from, (0.5 * s) / from.length());
        a.position.copy(a.parent.worldToLocal(at));
        a.updateWorldMatrix(false, true);
      }
      reach(a, f, h, wrist, hint.clone());
      m.makeBasis(fwd, normal, new V().crossVectors(fwd, normal)).multiply(
        new T.Matrix4().copy(p.basis).transpose(),
      );
      q.setFromRotationMatrix(m);
      h.quaternion.copy(h.parent.getWorldQuaternion(new Q()).invert().multiply(q));
      for (const g of curl[side])
        g.b.quaternion.copy(g.rest).multiply(new Q().setFromAxisAngle(g.axis, g.bend * amount));
    },
  };
  return (armsCache[op.name] = out);
}
