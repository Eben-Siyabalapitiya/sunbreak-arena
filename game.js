import { gradeAt } from "./wear";
import { operators, operatorsReady, soldier, wear, fpArms } from "./operator";
import { createFilm } from "./film";
import { unlock as audio, mix as mixAudio, cue } from "./audio";
import { aid, casings } from "./supplies";
import { throwView, throwTiming, grenade, arcPoints, throwKinds } from "./throw";
import { icon, classes, slots, bindings, letters, melee, slotNames, slotOf } from "./loadout";
import map0 from "./assets/map0.jpg";
import map1 from "./assets/map1.jpg";
import map2 from "./assets/map2.jpg";
import gate from "./assets/gate.jpg";import port from "./assets/port.jpg";
import prismCard from "./assets/prism.jpg";
const cards = [map0, map1, map2,gate,port,prismCard];
import { profiles } from "./profile";
import { party } from "./party";
import { outfitRig, outfitArms, casual } from "./outfit";
let wardrobeData = null;
const standard = { shoulders: 1, waist: 1, limbs: 1, stride: 1 };
import { fitBody, fitPhoto, wearPhoto, disposePhoto } from "./portrait";
let fullFit = false,
  bodyShape = { shoulders: 1, waist: 1, limbs: 1, stride: 1 };
let portraitFace = null,
  closePortrait = false;
import { pilot, pose, dress } from "./runner";
import { bladeGlove, rig, animate } from "./motion";
import { environment } from "./surface";
import * as T from "three";
import {
  V,
  group,
  box,
  ball,
  lit,
  ring,
  PI,
  skins,
  kit,
  pulse,
  isBlade,
  optics,
  factory,
  gun,
  holds,
  noIrons,
  IRON,
  white,
  cyan,
  red,
  ink,
  voice,
} from "./art";
import { arenas, arena, light, blob, plans, walls, zones } from "./world";
function bootStep(k, text) {
  document.getElementById("boot").style.setProperty("--k", k);
  document.getElementById("bootText").textContent = text;
}
const $ = (id) => document.getElementById(id),
  cv = $("world"),
  clamp = (x, a, b) => Math.max(a, Math.min(b, x)),
  mix = T.MathUtils.lerp,
  rand = Math.random,
  hex = (n) => "#" + n.toString(16).padStart(6, "0");
let opt = {
  mode: 0,
  skill: 1,
  skin: 0,
  gear: 0,
  quality: 1,
  fov: 78,
  sense: 1,
  volume: 35,
  fps: true,
  adsSense: 1,
  scopeSense: 0.8,
  motion: 1,
  optics: [...factory],
  finishes: kit.map(() => -1),
  reticle: 0,
  color: 0,
  crouchToggle: false,
  xp: 0,
  callsign: "Vega",
  best: 0,
  minutes: 10,
  arenaId: 0,
  fullClock: false,
  damageNumbers: true,
  operator: 0,
};
// Rebindable keys (KeyboardEvent.code). Control and the right Shift stay as
// extra crouch and sprint keys.
const defaultBinds = {
  forward: "KeyW",
  back: "KeyS",
  left: "KeyA",
  right: "KeyD",
  jump: "Space",
  crouch: "KeyC",
  sprint: "ShiftLeft",
  reload: "KeyR",
  frag: "KeyE",
  flash: "KeyQ",
  smoke: "KeyF",
  inspect: "KeyV",
  select: "KeyB",
};
const bindNames = {
  forward: "Move forward",
  back: "Move back",
  left: "Move left",
  right: "Move right",
  jump: "Jump",
  crouch: "Crouch",
  sprint: "Sprint",
  reload: "Reload",
  frag: "Frag grenade (hold to aim)",
  flash: "Flashbang (hold to aim)",
  smoke: "Smoke (hold to aim)",
  inspect: "Inspect",
  select: "Select weapon",
};
const keyName = (c) =>
  !c
    ? "—"
    : c
        .replace(/^Key/, "")
        .replace(/^Digit/, "")
        .replace(/^Numpad/, "Num ")
        .replace(/(Left|Right)$/, "")
        .replace("Control", "Ctrl")
        .replace("Arrow", "↑→↓←".includes(c) ? "" : "Arrow ");
const held = (a) => keys.has(opt.binds[a]);
try {
  Object.assign(opt, JSON.parse(localStorage.sunbreak1));
} catch {}
// Saves from before the real-gun update may point at a removed weapon.
if (!(opt.gear < kit.length)) opt.gear = 0;
if (!opt.version3) {
  opt.optics = [...factory];
  opt.version3 = true;
}
opt.optics = kit.map((_, i) => {
  const o = opt.optics?.[i] ?? factory[i];
  return noIrons.has(i) && o === IRON ? factory[i] : o;
});
opt.finishes = kit.map((_, i) => opt.finishes?.[i] ?? -1);
opt.binds = { ...defaultBinds, ...opt.binds };
if (![0,1,2,3,4,5].includes(opt.arenaId)) opt.arenaId = 0;
if (!opt.version2) {
  opt.fps = true;
  opt.version2 = true;
}
opt.slots = slots(opt);
opt.gear = opt.slots[0];
opt.hotkeys = bindings(opt);
let browsing = opt.gear;
const tint = ["#ff624e", "#69fff2", "#ffcf57", "#97fc64", "#ffffff"];
const gearSkin = (i) =>
  skins[opt.finishes[i] === -1 ? opt.skin : opt.finishes[i]];
const glass = (i) => !isBlade(i) && opt.optics[i] >= 3 && opt.optics[i] < 6;
const magnify = (i) => (isBlade(i) ? kit[i][6] : optics[opt.optics[i]][1]);
function save() {
  window.dispatchEvent(new Event("sunbreak-options"));
  try {
    localStorage.sunbreak1 = JSON.stringify(opt);
  } catch {}
}
let renderer;
try {
  renderer = new T.WebGLRenderer({
    canvas: cv,
    antialias: true,
    powerPreference: "high-performance",
    alpha: false,
  });
} catch (e) {
  $("bootText").textContent =
    "Enable hardware acceleration and WebGL 2 to play Sunbreak.";
  throw e;
}
bootStep(0.62, "Building the arena");
renderer.autoClear = false;
renderer.localClippingEnabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
renderer.shadowMap.autoUpdate = true;
const map = new T.Scene(),
  front = new T.Scene(),
  lobby = new T.Scene(),
  cam = new T.PerspectiveCamera(65, 1, 0.045, 300),
  fp = new T.PerspectiveCamera(58, 1, 0.015, 6),
  portrait = new T.PerspectiveCamera(33, 1, 0.01, 10);

const film = createFilm(renderer, map, cam);
const stages = [];
let current, limit;
// Swaps the arena behind the menu. The map's picture covers the moment it
// takes to build, then clears to the real thing.
let mapTicket = 0;
function showMap(id) {
  const ticket = ++mapTicket;
  if (id === current.id) return;
  const veil = $("veil");
  veil.style.backgroundImage = "url(" + cards[id] + ")";
  veil.hidden = false;
  veil.getAnimations().forEach((a) => a.cancel());
  veil.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, fill: "forwards" }).onfinish = () =>
    requestAnimationFrame(() => {
      if (ticket !== mapTicket) return;
      if (state === "home") prepareArena(id);
      requestAnimationFrame(() => {
        if (ticket !== mapTicket) return;
        veil.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, easing: "ease-out", fill: "forwards" }).onfinish = () => {
          if (ticket === mapTicket) veil.hidden = true;
        };
      });
    });
}
function pickMap(id) {
  opt.arenaId = id;
  save();
  menu();
  showMap(id);
}
const moods = [
  "Market alleys at midday",
  "Freight lanes at blue hour",
  "Stepped roofs in midnight rain",
  "Spice market with twin gates",
  "Fishing port and lighthouse",
  "Open court with raised galleries",
];
function loadStage(id) {
  if (current) map.remove(current.root);
  if (!stages[id]) {
    walls.length = 0;
    const root = new T.Group();
    arena(root, id);
    stages[id] = {
      root,
      id,
      obstacles: [...walls],
      theme:id===5?1:id>=3?0:id,plan: plans[id],
      sun: root.children.find((c) => c.isDirectionalLight),
    };
  }
  current = stages[id];
  limit = current.plan.radius;
  environment(renderer, map, front, lobby, current.theme);
  if(id===5)map.background=new T.Color(0xc6e8ff);
  walls.splice(0, walls.length, ...current.obstacles);
  zones.splice(0, zones.length, ...current.plan.sites);
  map.add(current.root);
  map.fog = current.root.fog;
  renderer.shadowMap.needsUpdate = true;
}
loadStage(opt.arenaId);
const keyLight = light(lobby);
const studio = group(lobby);
const stage = new T.Mesh(
  new T.CylinderGeometry(1.32, 1.35, 0.122, 80),
  new T.MeshStandardMaterial({
    color: 0x384146,
    metalness: 0.24,
    roughness: 0.52,
  }),
);
stage.position.y = -0.066;
studio.add(stage);
stage.receiveShadow = true;
ring(studio, lit(0xc49b60), 0, 0.002, 0, 1.013, 0.005).rotation.x = Math.PI / 2;
const pool = blob(studio, 0, 0, 1.94, 1.09, 0.008);
const rim = new T.DirectionalLight(0xffd39a, 1.6);
rim.position.set(-1.2, 0.5, -0.4);
lobby.add(rim);
const fill = new T.DirectionalLight(0xd4e4ff, 0.78);
fill.position.set(1.2, 1, 1.7);
lobby.add(fill);
studio.visible = false;
// Sample shade along the same solar direction as the arena. Rotate the
// environment into camera space so highlights stay fixed to the station.
const sunDir = new V(-20, 32, -15).normalize(),
  viewSun = light(front);
const bounce = front.children.filter(
  (x) => x.isDirectionalLight && x !== viewSun,
)[0];
const incoming = new T.Quaternion(),
  skyAngle = new T.Quaternion().setFromAxisAngle(new V(0, 1, 0), 0.58);
let daylight = 1;
function lightHands(dt) {
  sunDir.copy(current.sun.position).normalize();
  viewSun.color.copy(current.sun.color);
  incoming.copy(cam.quaternion).invert();
  viewSun.position.copy(sunDir).applyQuaternion(incoming);
  daylight +=
    ((trace(eye, sunDir, 14) < 14 ? 0 : 1) - daylight) *
    (1 - Math.exp(-dt * 16));
  viewSun.intensity = 0.17 + current.sun.intensity * daylight;
  bounce.position.set(-1, 1, 2);
  bounce.intensity = (current.id === 2 ? 0.45 : 0.93) + daylight * 0.38;
  front.environmentIntensity = 0.52 + 0.32 * daylight;
  front.environmentRotation.setFromQuaternion(incoming.multiply(skyAngle));
}
const shadowOnly = new T.MeshBasicMaterial({
  colorWrite: false,
  depthWrite: false,
});

let crouch = 0,
  low = false,
  legsRig,
  bodyPanel = false,
  showAngle = -0.31,
  turning = false,
  turnSpeed = 0,
  showAction = 0;
let state = "home",
  hero,
  equip = [],
  preview,
  previewCam,
  previewScene,
  model,
  spin = 0,
  drag = 0,
  clock = 0;
function resize() {
  let w = innerWidth,
    h = innerHeight;
  renderer.setPixelRatio(
    Math.min(devicePixelRatio, 1.6) * [0.72, 1, 1.25][opt.quality],
  );
  renderer.setSize(w, h, false);
  renderer.shadowMap.enabled = opt.quality !== 0;
  renderer.shadowMap.needsUpdate = true;
  for (let c of [cam, fp, portrait]) {
    c.aspect = w / h;
    c.updateProjectionMatrix();
  }
  portrait.position.set(
    0,
    bodyPanel ? 1.07 : 1.12,
    bodyPanel ? (showAction === 3 ? 5.83 : 4.11) : 3.55,
  );
  if (bodyPanel && closePortrait) portrait.position.set(0, 1.555, 0.944);
  portrait.position.y +=
    0.85 *
    (fullFit ? bodyShape.stride - 1 : 0) *
    (bodyPanel && !closePortrait ? 0.5 : 1);
  portrait.setViewOffset(w, h, -w * (bodyPanel ? 0.115 : 0.184), 0, w, h);
}
window.onresize = resize;
resize();
function release(o) {
  o?.traverse((m) => {
    if (m.isMesh && !m.userData.shared) {
      m.geometry.dispose();
      if (m.material.map && !m.material.vertexColors) {
        m.material.map.dispose();
        m.material.dispose();
      }
    }
  });
  o?.removeFromParent();
}
function paint() {
  portraitFace?.removeFromParent();
  hero?.rig?.model.traverse((o) => {
    if (o.isMesh) o.material.dispose();
    o.skeleton?.dispose();
  });
  release(hero?.root);
  release(legsRig?.root);
  legsRig = pilot(map, skins[opt.skin], false, 0);
  // The GLB can resolve after the shadow pass. Exclude the whole socket.
  legsRig.g.visible = false;
  legsRig.body.traverse((part) => {
    if (part.isMesh) part.material = shadowOnly;
  });
  legsRig.root.traverse((part) => (part.castShadow = false));
  legsRig.root.visible = false;
  legsRig.local = true;
  hero = pilot(
    lobby,
    skins[opt.skin],
    true,
    opt.gear,
    gearSkin(opt.gear),
    opt.optics[opt.gear],
  );
  hero.root.rotation.y = -0.31;
  wearPhoto(hero.head, portraitFace);
  if (fullFit) {
    outfitRig(hero, wardrobeData || casual, portraitFace);
    outfitRig(legsRig, wardrobeData || casual, null);
  }
  dress(hero, fullFit ? bodyShape : standard);
  if (!fullFit && !portraitFace) soldier(hero, opt.skin, opt.operator);
  dress(legsRig, fullFit ? bodyShape : standard);
  for (let g of equip) release(g);
  equip = kit.map((_, i) => {
    let g = gun(i, gearSkin(i), true, opt.optics[i], opt.finishes[i]);
    front.add(g);
    if (!isBlade(i)) rig(g, i, gearSkin(i));
    else bladeGlove(g, skins[opt.skin]);
    if (fullFit) outfitArms(g, wardrobeData || casual);
    g.visible = false;
    return g;
  });
  $("finish").textContent =
    (fullFit ? "Custom" : skins[opt.skin][0]) + "  /  " + kit[opt.gear][0];
}
const modes = ["Hardpoint", "Team Deathmatch", "Practice"],
  rules = [
    "Control the rotating point. Each kill adds 2. Beat the rivals to 60 points.",
    "Score 20 kills before the rivals take you down 8 times. Chain hits and keep moving.",
    "Free play with unlimited reloads. Press T to toggle running and jumping opponents.",
  ];
function buttons(id, list, k, cb) {
  let p = $(id);
  p.innerHTML = "";
  list.forEach((s, i) => {
    let b = document.createElement("button");
    b.textContent = s;
    b.classList.toggle("on", opt[k] === i);
    p.append(b);
    b.onclick = () => {
      opt[k] = i;
      save();
      cb();
      sound("ui");
    };
  });
}
function dyes() {
  buttons(
    "dyes",
    skins.map(() => ""),
    "skin",
    () => {
      paint();
      dyes();
      if (model) inspect();
    },
  );
  Array.from($("dyes").children).forEach((o, i) => {
    let [name, a, b] = skins[i];
    const level = [1, 1, 1, 2, 4][i];
    o.disabled = level > 1 + Math.floor(opt.xp / 500) && opt.skin !== i;
    o.title = name + (o.disabled ? " · Level " + level : "");
    o.setAttribute("aria-label", name);
    o.style.background =
      "linear-gradient(135deg," + hex(a) + " 58%," + hex(b) + " 58%)";
  });
}
function rank() {
  $("rank").textContent =
    "LV " + (1 + Math.floor(opt.xp / 500)) + "   /   " + (opt.xp % 500) + " XP";
  $("xpBar").value = opt.xp % 500;
  $("callsign").value = opt.callsign;
  $("heroTag").querySelector("strong").textContent = opt.callsign;
}
$("callsign").onchange = (e) => {
  opt.callsign = e.target.value.trim().slice(0, 15) || "Vega";
  rank();
  save();
};
$("playTab").onclick = () => {
  if (bodyPanel) wardrobe(false);
};
function menu() {
  rank();

  buttons("modes", modes, "mode", menu);
  Array.from($("modes").children).forEach((b, i) => {
    b.title = rules[i];
  });
  $("mapName").textContent = arenas[opt.arenaId];
  $("mapMood").textContent = moods[opt.arenaId];
  if (!$("mapStrip").children.length)
    arenas.forEach((name, i) => {
      const b = document.createElement("button");
      b.innerHTML = '<img alt="" src="' + cards[i] + '"><span>' + name + "</span>";
      b.onclick = () => {
        sound("ui");
        pickMap(i);
      };
      $("mapStrip").append(b);
    });
  Array.from($("mapStrip").children).forEach((b, i) => {
    b.classList.toggle("on", i === opt.arenaId);
    b.setAttribute("aria-pressed", String(i === opt.arenaId));
  });
  $("matchSetup").innerHTML =
    "<span>Match length</span><em>" +
    (opt.mode === 2
      ? "Unlimited"
      : opt.minutes
        ? clockText(Math.round(opt.minutes * 60))
        : "No timer") +
    "  ›</em>";
  $("gunCard").innerHTML =
    icon(opt.gear) + "<span><b>" + kit[opt.gear][0] + "</b>" + kit[opt.gear][1] + "</span><em>Change</em>";
  $("explain").textContent = opt.fullClock
    ? matchRule()
    : [
        "Hold the rotating point. First to 60 wins.",
        "Reach 20 kills before your eighth death.",
        "Unlimited ammo. Press T to toggle moving targets.",
      ][opt.mode];
  buttons("diff", ["Chill", "Normal", "Expert"], "skill", menu);
  $("diff").parentElement.style.visibility = opt.mode === 2 ? "hidden" : "";
  dyes();
}
function matchRule() {
  if (!opt.fullClock || opt.mode === 2) return rules[opt.mode];
  return (
    (opt.mode ? "Score kills" : "Hold points and score kills") +
    (opt.minutes
      ? ". Highest score at time wins."
      : " in endless play. Leave from Pause.")
  );
}
$("matchSetup").onclick = () => {
  let choice = opt.arenaId;
  const seconds = Math.round(opt.minutes * 60);
  modal(
    '<h2>Match setup</h2><div class="mapGrid"><div id="arenas"></div><div id="mapView"><img id="previewMap" alt="Arena preview"><strong id="mapTitle"></strong><small id="mapDesc"></small></div></div><div class="line">Bot match time<div id="arenaTime"><input aria-label="Minutes" type="number" min="0" max="99" id="mm">m<input aria-label="Seconds" type="number" min="0" max="59" id="ss">s</div></div><label class="line">Ignore score limits<input type="checkbox" id="fullClock"></label><p>00:00 disables the timer. Practice is unlimited. In 1v1 the host picks the map and the first to five wins.</p><button id="applyMatch" class="go">Apply</button>',
  );
  $("panel").className = "mapPanel";
  function view(i) {
    $("previewMap").src = cards[i];
    $("mapTitle").textContent = arenas[i];
    $("mapDesc").textContent =
      [
        "Market alleys · midday",
        "Freight lanes · blue hour",
        "Stepped roofs · midnight rain","Spice market · twin gates","Fishing port · lighthouse","Prism Court · elevated galleries",
      ][i] +
      "   /   " +
      (plans[i].radius * 2 + " × " + plans[i].radius * 2) +
      " m";
  }
  view(choice);
  $("mm").value = Math.floor(seconds / 60);
  $("ss").value = seconds % 60;
  $("fullClock").checked = opt.fullClock;
  arenas.forEach((name, i) => {
    const b = document.createElement("button");
    b.innerHTML = '<img alt="" src="' + cards[i] + '">' + name;

    b.classList.toggle("on", choice === i);
    b.setAttribute("aria-pressed", String(choice === i));
    b.onclick = () => {
      choice = i;
      view(i);
      pickMap(i);
      Array.from($("arenas").children).forEach((a, j) => {
        a.classList.toggle("on", i === j);
        a.setAttribute("aria-pressed", String(i === j));
      });
    };
    $("arenas").append(b);
  });
  $("applyMatch").onclick = () => {
    if (!$("mm").reportValidity() || !$("ss").reportValidity()) return;
    opt.minutes = +$("mm").value + +$("ss").value / 60;
    opt.arenaId = choice;
    opt.fullClock = $("fullClock").checked;
    save();
    menu();
    close();
  };
};
function modal(s, back) {
  $("panel").className = "";
  $("dialog").hidden = false;
  $("panel").innerHTML = s + '<button id="back">Back</button>';
  $("back").onclick = back || close;
}
function close() {
  $("dialog").hidden = true;
  $("panel").className = "";
  if (model) {
    release(model);
    model = null;
    paint();
  }
  if (state === "pause") pauseMenu();
}
$("settings").onclick = () => {
  modal(
    '<h2>Settings</h2><div class="line">Render quality<select id="quality"><option>Fast • 72% • FX off</option><option>Native + FX</option><option>Ultra • 125%</option></select></div>' +
      [
        ["sense", "Mouse sensitivity", 0.1, 4, 0.01],
        ["adsSense", "Aim multiplier", 0.1, 2, 0.01],
        ["scopeSense", "Scope multiplier", 0.1, 2, 0.01],
        ["motion", "Camera motion", 0, 1, 0.05],
        ["fov", "Field of view", 60, 100, 1],
        ["volume", "Sound", 0, 100, 1],
      ]
        .map(
          ([k, n, a, b, s]) =>
            '<label class="line">' +
            n +
            '<input id="' +
            k +
            '" type="range" min="' +
            a +
            '" max="' +
            b +
            '" step="' +
            s +
            '" value="' +
            opt[k] +
            '"><output>' +
            opt[k] +
            "</output></label>",
        )
        .join("") +
      '<label class="line">Toggle crouch<input type="checkbox" id="toggleC"></label><label class="line">Show FPS<input type="checkbox" id="fps"></label><label class="line">Damage numbers<input type="checkbox" id="damageNumbers"></label><p>Fast disables sun shadows. Resolution is relative to your screen, with a pixel density cap of 1.6×.</p>',
  );
  $("panel").className = "preferences";
  const boxKeys = document.createElement("details");
  boxKeys.id = "quickKeys";
  boxKeys.innerHTML =
    "<summary>Weapon shortcuts · 1 / 2 / 3</summary><p>Assign an extra key to any item. Only carried items respond. Assigning a used key moves it.</p>";
  $("quality").parentElement.after(boxKeys);
  const binds = document.createElement("details");
  binds.id = "binds";
  binds.open = true;
  binds.innerHTML =
    "<summary>Key bindings</summary><p>Click an action, then press the new key. Esc cancels.</p>";
  boxKeys.before(binds);
  const drawBinds = () => {
    binds.querySelectorAll(".line,.resetKeys").forEach((n) => n.remove());
    for (const [a, label] of Object.entries(bindNames)) {
      const line = document.createElement("div"),
        b = document.createElement("button");
      line.className = "line";
      line.textContent = label;
      b.className = "bind";
      b.textContent = keyName(opt.binds[a]);
      b.onclick = () => {
        b.textContent = "Press a key…";
        b.classList.add("listening");
        const take = (e) => {
          e.preventDefault();
          e.stopPropagation();
          window.removeEventListener("keydown", take, true);
          if (e.code !== "Escape") {
            // A key already in use swaps over to this action's old key.
            const other = Object.keys(opt.binds).find(
              (k) => opt.binds[k] === e.code,
            );
            if (other) opt.binds[other] = opt.binds[a];
            opt.binds[a] = e.code;
            save();
          }
          drawBinds();
        };
        window.addEventListener("keydown", take, true);
      };
      line.append(b);
      binds.append(line);
    }
    const reset = document.createElement("button");
    reset.className = "resetKeys";
    reset.textContent = "Reset keys";
    reset.onclick = () => {
      opt.binds = { ...defaultBinds };
      save();
      drawBinds();
    };
    binds.append(reset);
  };
  drawBinds();
  for (const [j, item] of kit.entries()) {
    const line = document.createElement("label");
    line.className = "line";
    line.textContent = item[0];
    const select = document.createElement("select");
    select.dataset.key = j;
    select.add(new Option("None", ""));
    letters.forEach((l) => select.add(new Option(l, l)));
    select.value = opt.hotkeys[j] || "";
    select.onchange = () => {
      for (const el of boxKeys.querySelectorAll("select"))
        if (el !== select && el.value === select.value) {
          delete opt.hotkeys[el.dataset.key];
          el.value = "";
        }
      opt.hotkeys[j] = select.value;
      $("belt").dataset.rack = "";
      save();
    };
    line.append(select);
    boxKeys.append(line);
  }
  $("quality").selectedIndex = opt.quality;
  $("fps").checked = opt.fps;
  $("damageNumbers").checked = opt.damageNumbers;
  $("damageNumbers").onchange = () => {
    opt.damageNumbers = $("damageNumbers").checked;
    save();
  };
  $("toggleC").checked = opt.crouchToggle;
  $("toggleC").onchange = () => {
    opt.crouchToggle = $("toggleC").checked;
    save();
  };
  const reset = document.createElement("button");
  reset.textContent = "Reset sensitivity";
  reset.onclick = () => {
    Object.assign(opt, { sense: 1, adsSense: 1, scopeSense: 0.8 });
    save();
    $("settings").click();
  };
  $("back").before(reset);
  for (let k of [
    "quality",
    "sense",
    "adsSense",
    "scopeSense",
    "motion",
    "fov",
    "volume",
    "fps",
  ])
    $(k).oninput = () => {
      let e = $(k);
      opt[k] =
        k === "fps" ? e.checked : k === "quality" ? e.selectedIndex : +e.value;
      if (e.nextElementSibling?.tagName === "OUTPUT")
        e.nextElementSibling.textContent = e.value;
      save();
      if (k === "quality") resize();
    };
};
// Every third-party asset is credited here, as its license asks.
$("credits").onclick = () =>
  modal(
    "<h2>Credits</h2><div class='credits'>" +
      [
        ["Operators", "Kaede: Game Ready Low Poly Tactical Character by DanlyVostok. Elle: Elle - Sci-Fi Anime Girl by Kai Sama. Ren: Anime Character Model - Boy by VR Avatars. All CC BY 4.0, via Sketchfab, retargeted for Sunbreak."],
        ["Weapons", "Weapon Pack of 10/100 Parts 1, 2, 3, 4, 7 and 8 by OBUR Games, CC BY 4.0, via Sketchfab. Resized and recolored. Weapon names in Sunbreak are fictional."],
        ["Vanguard", "Soldier model and motion clips from the three.js examples (Mixamo), MIT."],
        ["Arena textures and sky", "Poly Haven, CC0."],
        ["Sound", "CC0 samples from OpenGameArt, trimmed and normalized."],
        ["Fonts", "Barlow Condensed, Space Grotesk and Chakra Petch, SIL Open Font License 1.1."],
        ["Code libraries", "three.js (MIT), PeerJS (MIT), MediaPipe Tasks Vision (Apache 2.0)."],
        ["Privacy", "Sunbreak runs in your browser. Photos used for a custom face stay on your device. Online 1v1 connects you directly to the other player, who can see your IP address, so only play with people you trust."],
      ]
        .map(([h, t]) => "<h3>" + h + "</h3><p>" + t + "</p>")
        .join("") +
      "<p class='smallPrint'>CC BY 4.0: creativecommons.org/licenses/by/4.0. Sunbreak is a fan-made game and is not affiliated with any weapon manufacturer.</p></div>",
  );
$("help").onclick = () =>
  modal(
    "<h2>Controls</h2>" +
      Object.entries({
        Crouch: keyName(opt.binds.crouch) + " / Ctrl",
        Scoreboard: "Tab",
        "Smoke · hold to aim": keyName(opt.binds.smoke),
        "Move • Jump":
          ["forward", "left", "back", "right"]
            .map((a) => keyName(opt.binds[a]))
            .join(" ") +
          "  /  " +
          keyName(opt.binds.jump),
        "Fire • Hold to aim": "Left  /  Right mouse",
        "Switch gear": "1 / 2 / 3 or Wheel",
        Reload: keyName(opt.binds.reload),
        Inspect: keyName(opt.binds.inspect),
        "Practice movement": "T",
        "Hold to sprint": keyName(opt.binds.sprint),
        "Flashbang · hold to aim": keyName(opt.binds.flash),
        "Frag grenade · hold to aim": keyName(opt.binds.frag),
        "Pause • Release mouse": "Esc  /  P",
        "Select weapon": keyName(opt.binds.select),
        "Commands (/xray /aimbot /fly /clear)": "/",
        Fullscreen: "F11",
      })
        .map(
          ([n, v]) => '<div class="line">' + n + "<kbd>" + v + "</kbd></div>",
        )
        .join("") +
      "<p>Aim and fire together to shoot while zoomed. Health regenerates: 8 seconds after you were last hit, you recover 15 HP every half second until full. Every third kill in a streak restocks equipment and grants 5 seconds of faster fire.</p>",
  );
$("full").onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement
        .requestFullscreen()
        // In fullscreen, Keyboard Lock lets the game keep Ctrl+W, Ctrl+T etc.
        .then(() => navigator.keyboard?.lock?.())
        .catch(() => {});
document.addEventListener("fullscreenchange", () => {
  if (!document.fullscreenElement) navigator.keyboard?.unlock?.();
});
function inspect() {
  release(model);
  model = gun(
    browsing,
    gearSkin(browsing),
    true,
    opt.optics[browsing],
    opt.finishes[browsing],
  );
  previewScene.add(model);
  spin = 0;
  if (isBlade(browsing)) model.rotation.z = browsing === 9 ? 0 : -1.35;
  else model.rotation.y = -1.3;
  $("gearName").textContent = kit[browsing][0];
  $("gearType").textContent = kit[browsing][1];
  const i = browsing,
    k = kit[i],
    blade = isBlade(i);
  $("gearInfo").textContent = blade
    ? i === 9
      ? "Blocks shots from the front"
      : "Melee"
    : k[2] + " rounds  ·  " + magnify(i) + "× optic";
  const bar = (label, v) =>
    "<div class='stat'><span>" +
    label +
    "</span><i><b style='width:" +
    Math.round(Math.max(0.06, Math.min(1, v)) * 100) +
    "%'></b></i></div>";
  $("gearStats").innerHTML = blade
    ? bar("Damage", k[4] / 130) + bar("Speed", 0.2 / k[3])
    : bar("Damage", ((k[4] * k[8]) / 110) ** 0.7) +
      bar("Fire rate", 0.055 / k[3]) +
      bar("Accuracy", 1 - k[7] / 0.08) +
      bar("Reload", 1.1 / k[5]);
  // One weapon class at a time keeps the list short.
  const group = classes.findIndex((c) => c[1].includes(i));
  $("classes").replaceChildren();
  classes.forEach(([name, list], c) => {
    const b = document.createElement("button");
    b.textContent = name;
    b.classList.toggle("on", c === group);
    b.onclick = () => {
      browsing = list[0];
      inspect();
    };
    $("classes").append(b);
  });
  $("items").replaceChildren();
  for (const [name, list] of [classes[group]]) {
    for (const j of list) {
      const b = document.createElement("button");
      b.dataset.item = j;
      b.innerHTML =
        icon(j) +
        "<span>" +
        kit[j][0] +
        "</span>" +
        (opt.slots.includes(j)
          ? "<em>" + slotNames[opt.slots.indexOf(j)] + "</em>"
          : "");
      b.classList.toggle("on", j === i);
      b.onclick = () => {
        browsing = j;
        inspect();
      };
      $("items").append(b);
    }
  }
  $("carry").replaceChildren();
  opt.slots.forEach((id, index) => {
    const b = document.createElement("button");
    b.innerHTML =
      "<small>" + slotNames[index] + "</small>" + kit[id][0];
    b.classList.toggle("on", i === id);
    b.onclick = () => {
      browsing = id;
      inspect();
    };
    $("carry").append(b);
  });
  // Equip whatever is being looked at into the slot it belongs to.
  const held = opt.slots.includes(i);
  $("equip").textContent = held
    ? "Equipped  •  " + slotNames[slotOf(i)]
    : "Select  •  " + slotNames[slotOf(i)] + " slot";
  $("equip").disabled = held;
  $("equip").onclick = () => {
    opt.slots[slotOf(i)] = i;
    opt.gear = opt.slots[0];
    save();
    inspect();
    sound("ui");
  };
  const picker = (id, labels, selected, onPick) => {
    const el = $(id);
    el.replaceChildren();
    labels.forEach((label, j) => {
      const b = document.createElement("button");
      const level =
        id === "coating"
          ? [1, 1, 1, 1, 2, 4][j] || 1
          : id === "lenses" && j === 3
            ? 3
            : 1;
      b.disabled = level > 1 + Math.floor(opt.xp / 500) && selected !== j;
      b.textContent = label + (b.disabled ? " LV" + level : "");
      b.classList.toggle("on", j === selected);
      b.onclick = () => {
        onPick(j);
        save();
        inspect();
        sound("ui");
      };
      el.append(b);
    });
  };
  $("sights").hidden = blade;
  picker(
    "coating",
    ["Factory", ...skins.map((x) => x[0])],
    opt.finishes[i] + 1,
    (j) => (opt.finishes[i] = j - 1),
  );
  picker(
    "lenses",
    optics.map(([name, n]) => name + " " + n + "×"),
    opt.optics[i],
    (j) => (opt.optics[i] = j),
  );
  picker(
    "reticles",
    ["Dot", "Ring", "Chevron", "Cross"],
    opt.reticle,
    (j) => (opt.reticle = j),
  );
  picker(
    "hues",
    tint.map(() => "●"),
    opt.color,
    (j) => (opt.color = j),
  );
  Array.from($("hues").children).forEach((b, j) => {
    b.title = ["Red", "Cyan", "Amber", "Lime", "White"][j];
    b.style.color = tint[j];
  });
  document.body.style.setProperty("--reticle", tint[opt.color]);
  $("sample").className = "sample r" + opt.reticle;
  $("sample").hidden = blade;
}
$("gunCard").onclick = () => $("gear").click();
$("gear").onclick = () => {
  browsing = opt.gear;
  modal(
    '<h2>Loadouts</h2><div id="carry"></div><div id="classes"></div><div id="loadout"><div id="items"></div><div><div id="display"><i id="sample"></i></div><div class="line"><span id="gearName"></span><kbd id="gearType"></kbd></div><p id="gearInfo"></p><button id="equip" class="go"></button><div id="gearStats"></div><section id="sights"><small>Optic</small><div class="pick" id="lenses"></div></section><small>Finish</small><div class="pick" id="coating"></div><details id="reticleBox"><summary>Reticle</summary><div class="row"><div id="reticles" class="pick"></div><div id="hues" class="pick"></div></div></details></div></div>',
  );
  $("panel").className = "armory";
  $("back").textContent = "Done";
  if (!preview) {
    preview = new T.WebGLRenderer({ antialias: true, alpha: true });
    preview.setPixelRatio(1.5);
    previewCam = new T.PerspectiveCamera(27, 2, 0.01, 20);
    previewScene = new T.Scene();
    previewScene.environment = map.environment;
    light(previewScene);
    preview.domElement.onpointerdown = (e) => {
      drag = e.clientX;
      preview.domElement.setPointerCapture(e.pointerId);
    };
    preview.domElement.onpointermove = (e) => {
      if (drag) {
        spin += (e.clientX - drag) * 0.018;
        drag = e.clientX;
      }
    };
    preview.domElement.onpointerup = () => (drag = 0);
  }
  $("display").append(preview.domElement);
  inspect();
};
function drawLobby(lobbyStep) {
  cam.position.set(0, 3.4, 16);
  cam.rotation.set(0.14, 0.04 + 0.04 * Math.sin(clock * 0.14), 0, "YXZ");
  cam.fov = 53;
  cam.updateProjectionMatrix();
  renderer.clear();
  if (!bodyPanel) renderer.render(map, cam);
  renderer.clearDepth();
  studio.visible = bodyPanel;
  lobby.background = bodyPanel ? new T.Color(0x263139) : null;
  hero.relaxed = bodyPanel && fullFit && showAction === 0;
  hero.g.visible = !hero.relaxed;
  if (bodyPanel) {
    const t = clock % 2.14;
    hero.hero = showAction === 0;
    hero.drill = showAction === 1;
    hero.seen = showAction === 2;
    hero.root.rotation.y = showAngle;
    hero.root.position.y =
      showAction === 3 ? Math.max(0, 4.6 * t - 6.5 * t * t) : 0;
    hero.vy = showAction === 3 && hero.root.position.y > 0.001 ? 1 : 0;
    hero.landing =
      showAction === 3 && t > 0.707 ? Math.exp(-13 * (t - 0.707)) : 0;
    hero.crouch = mix(
      hero.crouch || 0,
      showAction === 4 ? 1 : 0,
      1 - Math.exp(-lobbyStep * 12),
    );
    const v = showAction === 1 ? 3.51 : 0,
      side = showAction === 2 ? Math.cos(clock * 2) * 2.66 : 0;
    pose(
      hero,
      lobbyStep,
      clock,
      v * Math.sin(showAngle) + side * Math.cos(showAngle),
      v * Math.cos(showAngle) - side * Math.sin(showAngle),
      0,
    );
  } else {
    // A flick keeps the character turning and eases to a stop.
    if (!turning) showAngle += turnSpeed * lobbyStep;
    turnSpeed *= Math.exp(-lobbyStep * (turning ? 20 : 4));
    hero.root.rotation.y = showAngle;
    pose(hero, lobbyStep, clock, 0, 0, 0);
  }
  if (portraitFace) {
    const blink = clock % 4.17;
    portraitFace.morphTargetInfluences[0] = Math.max(
      0,
      1 - Math.abs(blink - 0.18) / 0.092,
    );
  }
  renderer.render(lobby, portrait);
  if (model) {
    let w = $("display").clientWidth,
      h = $("display").clientHeight;
    if (
      w !== preview.domElement.clientWidth ||
      h !== preview.domElement.clientHeight
    ) {
      preview.setSize(w, h);
      previewCam.aspect = w / h;
      previewCam.updateProjectionMatrix();
    }
    previewCam.position.set(
      isBlade(browsing) ? 0.34 : browsing === 3 || browsing === 8 ? 0.37 : 0.26,
      0.105,
      Math.max(
        browsing === 9 ? 2.4 : 1.43,
        (browsing === 3 || browsing === 8 ? 3.99 : 3.28) / (w / h),
      ),
    );
    previewCam.rotation.x = -0.061;
    if (isBlade(browsing))
      model.rotation.y =
        (browsing === 9 ? -0.25 : browsing === 7 || browsing === 8 ? -1.2 : 0.2) + spin + Math.sin(clock) * 0.22;
    else model.rotation.y = -1.32 + spin + Math.sin(clock) * 0.19;
    preview.render(previewScene, previewCam);
  }
}
paint();
menu();
document.body.style.setProperty("--reticle", tint[opt.color]);
function sound(type, j = 0, source = null) {
  const height = (source || player).y;
  cue(
    type,
    j,
    source,
    height > 0.25 ? "metal" : ["sand", "metal", "concrete"][current.theme],
  );
}
addEventListener("pointerdown", audio, true);
addEventListener("keydown", audio, true);
document.addEventListener("pointerover", (e) => {
  const b = e.target.closest("button");
  if (b && !b.contains(e.relatedTarget)) sound("hover");
});
document.addEventListener("click", (e) => {
  if (e.target.closest("button")) sound("ui");
});
// The arena and line-of-sight tests share the same obstacle list.
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
function move(p, x, z, r = 0.39) {
  for (let axis of ["x", "z"]) {
    let vel = axis === "x" ? x : z;
    if (!vel) continue;
    p[axis] = clamp(p[axis] + vel, -limit + r, limit - r);
    for (let w of walls)
      if (
        p.y < w.h - 0.01 &&
        p.y + 1.78 > w.low &&
        p.x > w.x1 - r &&
        p.x < w.x2 + r &&
        p.z > w.z1 - r &&
        p.z < w.z2 + r
      )
        p[axis] = vel > 0 ? w[axis + "1"] - r : w[axis + "2"] + r;
  }
}
function trace(p, d, max = 70) {
  let a = 1 / (d.x || 1e-9),
    b = 1 / (d.y || 1e-9),
    c = 1 / (d.z || 1e-9);
  if (b < 0) max = Math.min(max, -p.y * b);
  for (let w of walls) {
    let start = Math.max(
      ((a > 0 ? w.x1 : w.x2) - p.x) * a,
      ((c > 0 ? w.z1 : w.z2) - p.z) * c,
      ((b > 0 ? w.low : w.h) - p.y) * b,
      0,
    );
    if (
      start < max &&
      start <=
        Math.min(
          ((a > 0 ? w.x2 : w.x1) - p.x) * a,
          ((c > 0 ? w.z2 : w.z1) - p.z) * c,
          ((b > 0 ? w.h : w.low) - p.y) * b,
        )
    )
      max = start;
  }
  return max;
}
const N = 57,
  cell = (p) => Math.round(p.x) + 28 + (Math.round(p.z) + 28) * N,
  grid = Array.from(
    { length: N * N },
    (_, i) => new V((i % N) - 28, 0, Math.floor(i / N) - 28),
  ),
  walkable = (p) =>
    Math.max(Math.abs(p.x), Math.abs(p.z)) < limit &&
    !walls.some(
      (w) =>
        w.low < 1.8 &&
        p.x > w.x1 - 0.46 &&
        p.x < w.x2 + 0.46 &&
        p.z > w.z1 - 0.46 &&
        p.z < w.z2 + 0.46,
    ),
  walk = grid.map(walkable);
function flow(p) {
  let first = cell(p);
  if (!walk[first]) {
    let best = Infinity;
    for (let n = 0; n < grid.length; n++)
      if (walk[n]) {
        let d = grid[n].distanceToSquared(p);
        if (d < best) {
          best = d;
          first = n;
        }
      }
  }
  let q = [first],
    next = new Int16Array(grid.length).fill(-1);
  next[first] = first;
  for (let j = 0; j < q.length; j++)
    for (let i of [-1, 1, -N, N]) {
      let n = q[j] + i;
      if (walk[n] && next[n] === -1) {
        q.push(n);
        next[n] = q[j];
      }
    }
  return next;
}
let zonePaths = zones.map(([x, z]) => flow(new V(x, 0, z))),
  path,
  routeTimer = 0;
const player = new V(),
  vel = new V(),
  eye = cam.position,
  dir = new V(),
  keys = new Set(),
  enemies = [];
let yaw,
  pitch,
  ads,
  fire,
  zoom,
  trigger,
  cd,
  reload,
  swap,
  kick,
  sway,
  gunId,
  ammo,
  hp,
  inv,
  hurt,
  dead,
  walkTime,
  ground,
  dash,
  dashTime,
  scan,
  sight,
  orb,
  elapsed,
  score,
  enemyScore,
  kills,
  losses,
  streak,
  zoneIndex,
  zoneLeft,
  control,
  toast,
  hitTime,
  shake,
  killText,
  lastHit,
  locked = false;
const zone = group(map),
  zMat = lit(0xdaff42).clone(),
  wallMat = new T.MeshBasicMaterial({
    color: 0x73ffea,
    transparent: true,
    opacity: 0.13,
    side: T.DoubleSide,
    depthWrite: false,
  });
ring(zone, zMat, 0, 0.033, 0, 3, 0.04).rotation.x = PI / 2;
let band = new T.Mesh(new T.CylinderGeometry(3, 3, 0.49, 60, 1, true), wallMat);
zone.add(band);
band.position.y = 0.25;
for (let j = 0; j < 8; j++) {
  let q = group(zone);
  q.rotation.y = (j * PI) / 4;
  box(q, zMat, 0, 0.19, 3, 0.06, 0.38, 0.06);
}
const enemyColors = [0xb9533a, 0xb46f43, 0x9f433d, 0xad5d4c, 0xb95944, 0xb46f43, 0x9f433d],
  names = ["Flint", "Nova", "Lynx", "Echo", "Vex"];
// Five bots, plus two spare bodies so a full party of eight fits.
for (let j = 0; j < 7; j++) {
  let o = pilot(map, ["", enemyColors[j], 0x715e43, 0xff9734], false, j % 4);
  o.root.traverse((part) => (part.castShadow = false));
  let shadow = blob(map, 0, 0, 1.85, 1.39);
  let marker = group(o.root, 0, 1.936, 0);
  box(marker, lit(0xf05647), 0, 0, 0, 0.1, 0.1, 0.027).rotation.z = PI / 4;
  let bar = box(marker, lit(0xff3849), 0, -0.179, 0, 0.72, 0.054, 0.04);
  let scan = document.createElement("span");
  scan.className = "scan";
  scan.textContent = "◇";
  $("scans").append(scan);
  enemies.push({
    ...o,
    p: o.root.position,
    j,
    name: names[j],
    marker,
    bar,
    scan,
    shadow,
  });
}
const bench = enemies.slice();
enemies.length = 5;
function spawn(e, first = false, at = null) {
  let pair = at
    ? at
    : first
    ? current.plan.bots[e.j]
    : current.plan.bots
        .filter(([x, z]) => dist(player, { x, z }) > 11)
        .sort(() => rand() - 0.5)[0];
  if (opt.mode === 2 && !at)
    pair = [
      [0, 0],
      [-2, 6],
      [2, 4],
      [-3, 10],
      [1, 8],
    ][e.j];
  e.p.set(pair[0], 0, pair[1]);
  if (!walkable(e.p)) {
    let best = Infinity,
      closest;
    grid.forEach((p, i) => {
      const d = p.distanceToSquared(e.p);
      if (walk[i] && d < best) {
        best = d;
        closest = p;
      }
    });
    e.p.copy(closest);
  }
  e.checkpoint = e.p.clone();
  e.checkTime = 0;
  e.recover = 0;
  e.root.rotation.x = 0;
  e.marker.visible = true;
  e.fall = 0;
  e.loading = 0;
  e.fired = 0;
  e.hp = 100;
  e.vx = e.vz = e.vy = e.landing = 0;
  e.nextJump = elapsed + 1.2 + e.j * 0.875;
  e.wait = 0;
  e.cool = 1 + rand();
  e.flash = 0;
  e.gait = e.j * 0.997;
  e.run = e.fwd = e.side = 0;
  e.seen = false;
  e.root.visible = e.shadow.visible = true;
  e.bar.visible = false;
  e.scan.hidden = true;
  e.root.rotation.y = 0;
}
// Health comes back on its own, so there are no heal pickups.
const pickups = [],
  shells = casings(map, walls);
let stock = [0, 0],
  treatment = null,
  hurtAt = -99,
  lastHp = 150,
  regenAt = 0;
// Health regeneration: 8 seconds after the last hit, +15 every half second.
const REGEN_DELAY = 8,
  REGEN_STEP = 15,
  REGEN_EVERY = 0.5;
function placeSupply(index, spot) {
  const item = pickups[index];
  item.spot = spot;
  item.o.visible = spot >= 0;
  if (spot >= 0) {
    const [x, z] = current.plan.spots[spot];
    item.o.position.set(x, 0.43, z);
  }
}
function scatter() {
  hurtAt = -99;
  lastHp = hp;
  stock = [0, 0];
  treatment = null;
  shells.reset();
  let seed = Math.floor(rand() * 1e8);
  const choices = current.plan.spots.map((_, i) => i);
  pickups.forEach((item, i) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    placeSupply(
      i,
      choices.splice(Math.floor((seed / 4294967296) * choices.length), 1)[0],
    );
    item.wait = 0;
  });
}
// Test hook for screenshot scripts; only with ?test in the address.
if (location.search.includes("test"))
  (window.sbAngle = (a) => (showAngle = a)),
  (window.sbHero = () => hero),
  (window.sbNet = {
    info: () => ({
      state, hp, score, enemyScore, kills, losses, dead,
      freeze: duel?.freeze,
      me: player.toArray(),
      men: enemies.map((e) => ({ id: e.pid, name: e.name, hp: e.hp, friend: e.friend, seen: e.root.visible, at: e.p.toArray() })),
    }),
    hit: (id, n = 60) => damage(enemies.find((e) => e.pid === id), n, false, "KR-21"),
    go(x, z, a, tilt = 0) {
      player.set(x, 0, z);
      yaw = a;
      pitch = tilt;
    },
  }),
  (window.sbArms = () => fpArms(0)),
  (window.sbLab = { T, gun, holds, map, front, renderer, equip: () => equip }),
  window.sbTest = () => {
    hp = 40;
  };
function startAid(type) {
  if (dead || duel?.freeze || reload || fire || treatment || state !== "play")
    return;
  if (!stock[type] || hp >= 150) {
    feed(!stock[type] ? "Collect a " + aid[type].name : "Health full");
    return;
  }
  zoom = false;
  treatment = { type, time: aid[type].seconds };
  sound("cloth");
}
function applyAid(type) {
  if (!stock[type] || hp <= 0 || hp >= 150) return;
  stock[type]--;
  hp = Math.min(150, hp + aid[type].value);
  healed = 1.3;
  sound("orb");
}
function suppliesTick(dt) {
  if (hp < lastHp) hurtAt = elapsed;
  lastHp = hp;
  if (!duel && !dead && hp > 0 && hp < 150 && elapsed - hurtAt >= REGEN_DELAY) {
    if ((regenAt -= dt) <= 0) {
      regenAt = REGEN_EVERY;
      hp = lastHp = Math.min(150, hp + REGEN_STEP);
      healed = 0.5;
    }
  } else regenAt = 0;
  if (treatment) {
    if (fire || dead || reload) treatment = null;
    else if ((treatment.time -= dt) <= 0) {
      const type = treatment.type;
      treatment = null;
      applyAid(type);
    }
  }
  pickups.forEach(({ o, type, spot }, i) => {
    const item = pickups[i];
    if (spot < 0) {
      if (!duel && (item.wait -= dt) <= 0) {
        const free = current.plan.spots
          .map((_, j) => j)
          .filter((j) => !pickups.some((p) => p.spot === j));
        const next = free[Math.floor(rand() * free.length)];
        placeSupply(i, next);
      }
      return;
    }
    o.rotation.y = elapsed * 0.84 + i;
    o.position.y = 0.43 + 0.045 * Math.cos(elapsed * 3 + i);
    const close = (p) => p.distanceToSquared(o.position) < 1.75;
    const mine = !dead && stock[type] < aid[type].max && close(player);
    if (!mine) return;
    stock[type]++;
    sound("snap");
    feed("+1 " + aid[type].name + "  ·  " + (4 + type));
    placeSupply(i, -1);
    item.wait = 12 + rand() * 9;
  });
}
let fx = [],
  orbs = [],
  boost = 0,
  healed = 0;
const beamGeo = new T.BoxGeometry(),
  beamPool = [];
function effect(a, b, color, size = 0.024, life = 0.085, velocity = null) {
  let m = beamPool.pop() || new T.Mesh(beamGeo, lit(color));
  m.visible = true;
  m.material = lit(color);
  map.add(m);
  m.position.copy(a).lerp(b, 0.5);
  m.scale.set(size, size, Math.max(size, a.distanceTo(b)));
  m.lookAt(b);
  fx.push({ m, life, time: life, size, velocity });
}
function burst(p, c, n = 11) {
  for (let i = 0; i < n; i++) {
    let v = new V(rand() - 0.5, rand() - 0.3, rand() - 0.5).multiplyScalar(7);
    effect(
      p,
      p.clone().addScaledVector(v, 0.047),
      i % 3 ? c : white,
      0.027 + rand() * 0.061,
      0.18 + rand() * 0.33,
      v,
    );
  }
}
// Practice commands typed in the console (/). Off in online 1v1.
const cheats = { xray: false, aimbot: false, fly: false };
let aimIndex = -1,
  // With /fly on, double-tapping jump switches between flying and walking.
  flying = false,
  lastJump = -9;
const commandHelp =
  "/xray see enemies through walls · /aimbot lock on to heads while firing, Y switches target · /fly fly through walls (Jump up, Crouch down, double-tap Jump to walk or fly) · /health 9999 your health · /health 500 Name or /health 500 all for bots · /clear turn everything off";
function showCheats() {
  $("cheats").innerHTML = Object.keys(cheats)
    .filter((k) => cheats[k])
    .map((k) => "<span>" + k + "</span>")
    .join("");
}
// /health 9999 sets yours; add a bot's name (or "all") to set theirs.
function setHealth([amount, ...who]) {
  const value = Math.round(+amount);
  if (!(value > 0) || value > 1e9) {
    feed("Use /health 9999, /health 500 Name or /health 500 all");
    return;
  }
  const name = who.join(" ");
  if (!name || name === "me") {
    hp = lastHp = value;
    feed("Your health  •  " + value);
    return;
  }
  const hit = enemies.filter(
    (e) => e.hp > 0 && (name === "all" || e.name.toLowerCase().startsWith(name)),
  );
  if (!hit.length) {
    feed("No bot called " + name);
    return;
  }
  for (const e of hit) {
    e.hp = value;
    e.bar.scale.x = Math.min(1, value / 100);
  }
  feed((name === "all" ? "All bots" : hit[0].name) + "  •  health " + value);
}
function command(text) {
  const c = text.trim().toLowerCase().replace(/^\//, "");
  if (!c) return;
  if (duel) {
    feed("Commands are off in online matches");
    return;
  }
  const name = { xtray: "xray", xray: "xray", aimbot: "aimbot", fly: "fly", noclip: "fly" }[c];
  if (name) {
    cheats[name] = !cheats[name];
    feed("/" + name + (cheats[name] ? " on" : " off"));
    if (name === "fly") {
      flying = cheats.fly;
      vel.set(0, 0, 0);
    }
    if (name === "aimbot") aimIndex = -1;
  } else if (c === "clear") {
    for (const k in cheats) cheats[k] = false;
    flying = false;
    feed("All commands off");
  } else if (/^(health|hp)\b/.test(c)) setHealth(c.split(/\s+/).slice(1));
  else if (c === "help") feed(commandHelp);
  else feed("Unknown command: /" + c);
  showCheats();
}
function openConsole() {
  $("cmd").hidden = false;
  $("cmdInput").value = "/";
  $("cmdInput").focus();
  keys.clear();
  fire = zoom = false;
}
function closeConsole() {
  $("cmd").hidden = true;
  $("cmdInput").blur();
}
$("cmd").onsubmit = (e) => {
  e.preventDefault();
  command($("cmdInput").value);
  closeConsole();
};
$("cmdInput").onkeydown = (e) => {
  e.stopPropagation();
  if (e.key === "Escape") closeConsole();
};
// Enemies the aimbot can see: alive, head in view, nothing in between.
function headOf(e) {
  return e.head.getWorldPosition(new V());
}
function clearShot(e) {
  const h = headOf(e),
    d = h.clone().sub(eye),
    n = d.length();
  return trace(eye, d.normalize(), n) >= n - 0.35;
}
function aimTargets() {
  return enemies
    .filter((e) => e.hp > 0)
    .sort((a, b) => dist(a.p, player) - dist(b.p, player));
}
function cycleTarget() {
  const list = aimTargets();
  if (!list.length) return;
  aimIndex = (aimIndex + 1) % list.length;
  feed("Target " + (aimIndex + 1) + " / " + list.length);
}
// Turns the view onto the target's head; false when there is no clear shot.
function lockOn() {
  const list = aimTargets();
  if (!list.length) return false;
  const target =
    aimIndex >= 0 ? list[aimIndex % list.length] : list.find(clearShot);
  if (!target || !clearShot(target)) return false;
  const d = headOf(target).sub(eye).normalize();
  yaw = Math.atan2(-d.x, -d.z);
  pitch = clamp(Math.asin(d.y), -1.49, 1.49);
  dir.copy(d);
  return true;
}
const xrayMat = new T.MeshBasicMaterial({
  color: 0xff2e24,
  transparent: true,
  opacity: 0.8,
  depthTest: false,
  depthWrite: false,
});
// Second pass that draws only enemies, on top of everything.
function xrayPass() {
  for (const e of enemies)
    e.root.traverse((o) =>
      e.hp > 0 ? o.layers.enable(1) : o.layers.disable(1),
    );
  const bg = map.background,
    fog = map.fog,
    shadows = renderer.shadowMap.autoUpdate;
  map.background = map.fog = null;
  map.overrideMaterial = xrayMat;
  renderer.shadowMap.autoUpdate = false;
  cam.layers.set(1);
  renderer.render(map, cam);
  cam.layers.set(0);
  map.overrideMaterial = null;
  map.background = bg;
  map.fog = fog;
  renderer.shadowMap.autoUpdate = shadows;
}
// In-match weapon picker.
function selectMenu() {
  if (state !== "play") return;
  state = "pause";
  fire = zoom = false;
  keys.clear();
  if (document.pointerLockElement) document.exitPointerLock();
  let tab = Math.max(
    0,
    classes.findIndex((c) => c[1].includes(gunId)),
  );
  modal(
    '<h2>Select weapon</h2><div id="pickTabs"></div><div id="pickItems"></div>',
    resume,
  );
  $("panel").className = "picker";
  $("back").textContent = "Back to game";
  const draw = () => {
    $("pickTabs").innerHTML = classes
      .map(
        (c, i) =>
          '<button data-tab="' + i + '"' + (i === tab ? ' class="on"' : "") + ">" + c[0] + "</button>",
      )
      .join("");
    $("pickItems").innerHTML = classes[tab][1]
      .map(
        (i) =>
          '<button data-pick="' + i + '"' + (opt.slots.includes(i) ? ' class="held"' : "") + ">" +
          icon(i) + "<b>" + kit[i][0] + "</b><small>" + kit[i][1] + "</small></button>",
      )
      .join("");
    $("pickTabs").querySelectorAll("button").forEach(
      (b) => (b.onclick = () => ((tab = +b.dataset.tab), draw())),
    );
    $("pickItems").querySelectorAll("button").forEach(
      (b) => (b.onclick = () => {
        pickWeapon(+b.dataset.pick);
        resume();
      }),
    );
  };
  draw();
}
// Each weapon goes in its own slot (main gun, pistol, sniper, knife or
// shield), replacing what was there. Already carried: just switch to it.
function pickWeapon(i) {
  if (!opt.slots.includes(i)) {
    opt.slots[slotOf(i)] = i;
    opt.gear = opt.slots[0];
    ammo[i] = kit[i][2];
    $("belt").dataset.rack = "";
    save();
  }
  change(i);
}
let throwing = null;
const arcBuffer = new Float32Array(3 * 56),
  // The arc is a trail of dots, easy to read against any ground.
  arcLine = new T.InstancedMesh(
    new T.SphereGeometry(0.055, 8, 6),
    new T.MeshBasicMaterial({
      color: 0xf4efe2,
      transparent: true,
      opacity: 0.9,
      depthTest: false,
    }),
    56,
  ),
  arcMark = new T.Mesh(
    new T.RingGeometry(0.38, 0.55, 40).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      color: 0xf4efe2,
      transparent: true,
      opacity: 0.8,
      depthTest: false,
    }),
  );
arcLine.frustumCulled = false;
arcLine.renderOrder = arcMark.renderOrder = 999;
arcLine.visible = arcMark.visible = false;
map.add(arcLine, arcMark);
if (location.search.includes("test"))
  window.sbArc = () => [arcLine.count, arcLine.visible, arcMark.position.toArray()];
const markTint = [0xff7a4d, 0xf4efe2, 0x9fd1a8];
function readyThrow(kind, key) {
  if (throwing || duel?.freeze || reload || [orb, scan, dash][kind] > 0) {
    if ([orb, scan, dash][kind] > 0) feed(throwKinds[kind] + " not ready");
    return;
  }
  zoom = false;
  throwing = { kind, key, phase: "pull", t: 0, release: false };
  sound("cloth");
}
function letGo() {
  // Releasing early still finishes pulling the pin before the throw.
  throwing.letGo = true;
}
function throwTick(dt) {
  const th = throwing;
  arcLine.visible = arcMark.visible = false;
  if (!th) return;
  if (dead || state !== "play") {
    throwing = null;
    return;
  }
  th.t += dt;
  if (th.phase === "pull" && th.t >= throwTiming.PULL) {
    th.phase = th.letGo ? "throw" : "hold";
    th.t = 0;
  } else if (th.phase === "hold" && th.letGo) {
    th.phase = "throw";
    th.t = 0;
  }
  if (th.phase === "hold" || th.phase === "pull") {
    const { count, end } = arcPoints(
      eye,
      dir.clone().multiplyScalar(18),
      trace,
      1.12,
      6,
      arcBuffer,
    );
    const at = new T.Matrix4();
    let dots = 0;
    for (let i = 1; i < count; i += 1) {
      // Skip dots right in front of the camera.
      const dx = arcBuffer[i * 3] - eye.x,
        dy = arcBuffer[i * 3 + 1] - eye.y,
        dz = arcBuffer[i * 3 + 2] - eye.z;
      if (dx * dx + dy * dy + dz * dz < 4) continue;
      at.makeTranslation(arcBuffer[i * 3], arcBuffer[i * 3 + 1], arcBuffer[i * 3 + 2]);
      arcLine.setMatrixAt(dots++, at);
    }
    arcLine.count = dots;
    arcLine.instanceMatrix.needsUpdate = true;
    arcMark.position.copy(end).y = Math.max(0.03, end.y - 0.15);
    arcMark.material.color.setHex(markTint[th.kind]);
    arcLine.material.color.setHex(markTint[th.kind]);
    arcLine.visible = arcMark.visible = th.phase === "hold";
  }
  if (th.phase === "throw") {
    if (!th.release && th.t >= throwTiming.RELEASE) {
      th.release = true;
      launch(th.kind);
    }
    if (th.t >= throwTiming.THROW) throwing = null;
  }
}
function launch(kind = 0) {
  if (duel?.freeze || [orb, scan, dash][kind] > 0) return;
  if (kind === 0) orb = 8;
  else if (kind === 1) scan = 12;
  else dash = 14;
  sound("cloth");
  const m = grenade(kind, map).o;
  m.scale.setScalar(1.6);
  m.position.copy(eye).addScaledVector(dir, 0.3);
  orbs.push({ kind, m, v: dir.clone().multiplyScalar(18), life: 1.12 });
  feed(["Frag grenade", "Flashbang", "Smoke grenade"][kind]);
}
const clouds = [];
function tactical(kind, p, remote = false) {
  if (!remote && duel) duel.send(["tactic", duel.round, kind, p.x, p.y, p.z]);
  sound("boom", 0, p);
  if (kind === 1) {
    const exposed = (a) => {
      const d = a.clone().sub(p),
        n = d.length();
      return n < 12 && trace(p, d.normalize(), n) >= n - 0.1;
    };
    if (exposed(eye) && dir.dot(p.clone().sub(eye).normalize()) > -0.2)
      $("blind").animate(
        [{ opacity: 0.8 }, { opacity: 0.66, offset: 0.25 }, { opacity: 0 }],
        1550,
      );
    for (const e of enemies)
      if (exposed(e.p.clone().add(new V(0, 1, 0)))) e.cool = 3;
  } else {
    if (clouds.length >= 4) return;
    const m = new T.Group();
    map.add(m);
    m.position.copy(p);
    m.position.y += 0.7;
    const material = new T.SpriteMaterial({
      map: flashTexture,
      color: 0x92938f,
      transparent: true,
      depthWrite: false,
    });
    for (let i = 0; i < 20; i++) {
      let s = new T.Sprite(material);
      s.scale.setScalar(4);
      s.position.set(
        Math.sin(i * 4) * 1.52,
        rand() * 1.9 - 0.6,
        Math.cos(i * 4) * 1.52,
      );
      m.add(s);
    }
    clouds.push({ m, material, t: 7 });
  }
}
function updateSmoke(dt) {
  let opacity = 0;
  for (let i = clouds.length - 1; i >= 0; i--) {
    const c = clouds[i];
    c.t -= dt;
    if (c.t <= 0) {
      map.remove(c.m);
      c.material.dispose();
      clouds.splice(i, 1);
      continue;
    }
    c.m.scale.setScalar(Math.min(1, 0.1 + (7 - c.t) * 2));
    c.material.opacity = Math.min(0.85, c.t);
    opacity = Math.max(
      opacity,
      clamp(2.6 * c.m.scale.x - eye.distanceTo(c.m.position), 0, 0.95) *
        c.material.opacity,
    );
  }
  $("blind").style.opacity = opacity;
}
const flashTexture = (() => {
  const c = document.createElement("canvas");
  c.width = c.height = 192;
  const ctx = c.getContext("2d");
  for (let j = 0; j < 180; j++) {
    const a = j * 2.4,
      r = rand() ** 1.5 * 64,
      x = 96 + r * Math.cos(a),
      y = 96 + r * Math.sin(a),
      w = 12 + rand() * 24;
    const g = ctx.createRadialGradient(x, y, 0, x, y, w);
    g.addColorStop(0, "rgba(255,255,255,.54)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - w, y - w, 2 * w, 2 * w);
  }
  return new T.CanvasTexture(c);
})();
const holes = [],
  wisps = [];
const markGeo = new T.CircleGeometry(0.047, 10),
  markMat = new T.MeshBasicMaterial({
    color: 0x191817,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -3,
  });
let kickX = 0,
  kickY = 0;
function puff(p, flash = false) {
  let f = wisps.find((m) => !m.visible);
  if (!f) {
    if (wisps.length >= 60) return;
    f = new T.Sprite(
      new T.SpriteMaterial({ map: flashTexture, depthWrite: false }),
    );
    map.add(f);
    wisps.push(f);
  }
  f.visible = true;
  f.position.copy(p);
  f.life = f.left = flash ? 0.048 : 0.49;
  f.material.color.setHex(
    flash ? 0xffb74e : current.theme === 0 ? 0xb9aa91 : 0xbfc5c9,
  );
  f.material.blending = flash ? T.AdditiveBlending : T.NormalBlending;
  f.material.rotation = rand() * PI;
  f.material.opacity = flash ? 0.93 : 0.28;
  f.scale.setScalar(flash ? 0.37 : 0.19);
}
function scar(p, d, detail) {
  let n = new V(0, 1, 0),
    gap = Math.abs(p.y);
  if (detail?.face) {
    n.copy(detail.face.normal).transformDirection(detail.object.matrixWorld);
    gap = 0;
  } else
    for (const w of walls) {
      if (
        p.x < w.x1 - 0.01 ||
        p.x > w.x2 + 0.01 ||
        p.z < w.z1 - 0.01 ||
        p.z > w.z2 + 0.01 ||
        p.y > w.h + 0.01 ||
        p.y < w.low - 0.01
      )
        continue;
      for (const [a, x, y, z] of [
        [p.x - w.x1, -1, 0, 0],
        [p.x - w.x2, 1, 0, 0],
        [p.z - w.z1, 0, 0, -1],
        [p.z - w.z2, 0, 0, 1],
        [p.y - w.h, 0, 1, 0],
        [p.y - w.low, 0, -1, 0],
      ])
        if (Math.abs(a) < gap) {
          gap = Math.abs(a);
          n.set(x, y, z);
        }
    }
  if (gap > 0.01) return;
  if (n.dot(d) > 0) n.negate();
  const m = holes.length < 72 ? new T.Mesh(markGeo, markMat) : holes.shift();
  m.position.copy(p).addScaledVector(n, 0.004);
  m.lookAt(p.clone().add(n));
  map.add(m);
  holes.push(m);
  puff(p.clone().addScaledVector(n, 0.1));
}
function advanceGunFx(dt) {
  kickX *= Math.exp(-14 * dt);
  kickY *= Math.exp(-12 * dt);
  for (const s of wisps)
    if (s.visible) {
      s.left -= dt;
      s.visible = s.left > 0;
      s.position.y += dt * 0.39;
      s.material.opacity =
        Math.max(0, s.left / s.life) * (s.life < 0.1 ? 0.95 : 0.27);
      s.scale.addScalar(dt * 0.83);
    }
}
const ringGeo = new T.TorusGeometry(1, 0.024, 6, 36);
const blasts = [];
function explode(at, local = false, label = "Comet blast") {
  const root = group(map, at.x, at.y, at.z);
  for (let j = 0; j < 10; j++) {
    const m =
      j === 1
        ? new T.Mesh(
            ringGeo,
            new T.MeshBasicMaterial({
              color: 0xffab37,
              transparent: true,
              depthWrite: false,
            }),
          )
        : new T.Sprite(
            new T.SpriteMaterial({
              map: flashTexture,
              rotation: rand() * PI,
              color: j === 0 ? 0xffc652 : j < 6 ? 0xff4c0a : 0x292430,
              depthWrite: false,
              transparent: true,
              blending: j < 6 ? T.AdditiveBlending : T.NormalBlending,
            }),
          );
    root.add(m);
    if (j === 1) m.rotation.x = PI / 2;
    else if (j > 1)
      m.position
        .set(Math.cos(j * 2.4), rand() * 0.9, Math.sin(j * 2.4))
        .multiplyScalar(0.77);
  }
  blasts.push({ root, t: 0 });
  burst(at, 0xff9526, 34);
  sound("boom", 0, at);
  shake = Math.max(shake, 0.1 * Math.max(0, 1 - eye.distanceTo(at) / 15));
  if (!local) return;
  let direct = false;
  duel?.send(["blast", duel.round, at.x, at.y, at.z]);
  for (const e of enemies) {
    if (e.hp <= 0 || e.friend) continue;
    const delta = e.p
        .clone()
        .add(new V(0, 1, 0))
        .sub(at),
      d = delta.length();
    if (d > 4.6 || trace(at, delta.normalize(), d) < d - 0.05) continue;
    if (!direct && label === "Comet blast") {
      landed++;
      direct = true;
    }
    damage(
      e,
      Math.round(118 * (1 - (0.82 * Math.max(0, d - 1)) / 3.6)),
      false,
      label,
    );
  }
}
function advanceBlasts(dt) {
  for (let i = blasts.length - 1; i >= 0; i--) {
    const b = blasts[i],
      t = (b.t += dt);
    if (t >= 0.86) {
      b.root.removeFromParent();
      b.root.children.forEach((o) => o.material.dispose());
      blasts.splice(i, 1);
      continue;
    }
    b.root.children.forEach((o, j) => {
      const smoke = j >= 6;
      o.scale.setScalar(
        j === 1
          ? Math.min(4.6, t * 16)
          : j === 0
            ? Math.min(6.3, t * 54)
            : Math.min(3.6, 0.35 + t * 12),
      );
      if (j > 1) {
        o.position.y += dt * (smoke ? 2.7 : 1);
        o.material.rotation += dt * 0.82;
        o.position.x += dt * Math.cos(j * 2.4) * 2.2;
      }
      o.material.opacity = smoke
        ? 0.34 * Math.min(1, t * 5) * (1 - t / 0.86)
        : 0.94 * Math.max(0, 1 - t / (j === 1 ? 0.42 : 0.31));
    });
  }
}
function effects(dt) {
  updateSmoke(dt);
  advanceBlasts(dt);
  advanceGunFx(dt);
  for (let i = fx.length - 1; i >= 0; i--) {
    let f = fx[i];
    f.time -= dt;
    if (f.time <= 0) {
      map.remove(f.m);
      if (!f.projectile) beamPool.push(f.m);
      fx.splice(i, 1);
      if (f.projectile && (!duel || f.round === duel.round))
        explode(f.impact, true);
      continue;
    }
    if (f.projectile) {
      f.m.position.lerpVectors(f.from, f.to, 1 - f.time / f.life);
      continue;
    }
    f.m.visible = f.m.position.distanceToSquared(eye) > 0.65;
    f.m.scale.x = f.m.scale.y = (f.size * f.time) / f.life;
    if (f.velocity) {
      f.m.position.addScaledVector(f.velocity, dt);
      f.velocity.y -= 8 * dt;
    }
  }
  for (let i = orbs.length - 1; i >= 0; i--) {
    let o = orbs[i],
      p = o.m.position,
      d = o.v.clone().normalize(),
      n = o.v.length() * dt,
      a = trace(p, d, n),
      last = p.clone();
    p.addScaledVector(d, a);
    o.m.rotation.x -= dt * 9;
    o.v.y -= 6 * dt;
    o.life -= dt;

    if (
      a < n ||
      o.life <= 0 ||
      enemies.some(
        (e) => e.hp > 0 && !e.friend && dist(e.p, p) < 0.83 && p.y < 2.3,
      )
    ) {
      orbs.splice(i, 1);
      map.remove(o.m);
      p.addScaledVector(d, -0.08);
      if (o.kind) tactical(o.kind, p);
      else explode(p, true, "Frag grenade");
    }
  }
}
function feed(t, enemy = false) {
  let el = document.createElement("div");
  el.textContent = t;
  if (enemy) el.style.color = "#ff6956";
  $("feed").prepend(el);
  setTimeout(() => el.remove(), 3150);
}
// Floating damage numbers above whoever was hit; headshots show in yellow.
const popups = [];
function popup(at, value, crit) {
  if (!opt.damageNumbers) return;
  const el = document.createElement("div");
  el.className = "dmg" + (crit ? " crit" : "");
  el.textContent = Math.round(value);
  document.body.append(el);
  popups.push({
    el,
    at: at.clone().add(new V((Math.random() - 0.5) * 0.4, 1.85, 0)),
    t: 0,
    side: Math.random() < 0.5 ? -1 : 1,
  });
}
function popupStep(dt) {
  for (let i = popups.length; i--;) {
    const p = popups[i];
    p.t += dt;
    if (p.t > 0.85 || state !== "play") {
      p.el.remove();
      popups.splice(i, 1);
      continue;
    }
    const s = p.at
      .clone()
      .setY(p.at.y + p.t * 0.45)
      .project(cam);
    p.el.style.opacity = s.z < 1 ? Math.min(1, (0.85 - p.t) * 4) : 0;
    p.el.style.transform =
      "translate(" +
      ((s.x + 1) / 2) * innerWidth +
      "px," +
      ((1 - s.y) / 2) * innerHeight +
      "px) translate(-50%,-50%) translateX(" +
      p.t * 26 * p.side +
      "px) scale(" +
      (p.t < 0.07 ? 1.45 - p.t * 6.4 : 1) +
      ")";
  }
}
let blockTime = 0;
function guardState() {
  return gunId === 9 ? (ads > 0.5 ? 2 : 1) : 0;
}
function defended(guard, facing, defender, attacker) {
  if (!guard) return false;
  const x = attacker.x - defender.x,
    z = attacker.z - defender.z;
  return (
    -(Math.sin(facing) * x + Math.cos(facing) * z) >=
    Math.hypot(x, z) * (guard === 2 ? 0.12 : 0.5)
  );
}
function blocked() {
  blockTime = 0.48;
  sound("seat");
  burst(eye.clone().addScaledVector(dir, 0.95), 0x65e6ff, 5);
}
function damage(e, value, crit, source) {
  if (duel) {
    if (duel.freeze > 0) return;
    const bullet =
      source === "Comet blast" ||
      (source !== "Frag grenade" && !isBlade(gunId));
    if (duel.host) adjudicate(duel.id, e.pid, value, bullet, crit);
    else duel.send(["hit", e.pid, value, +bullet, +crit]);
    return;
  }
  if (crit) heads++;
  e.hp -= value;
  popup(e.p, value, crit);
  e.flash = 0.15;
  e.bar.visible = true;
  e.bar.scale.x = Math.min(1, Math.max(0.01, e.hp / 100));
  hitTime = 0.16;
  $("hit").style.color = crit ? "#ffe44d" : "white";
  if (crit) {
    sound("head");
    toast = 1.05;
    killText = "Headshot";
  }
  if (e.hp > 0) {
    if (!crit) sound("hit");
    return;
  }
  burst(e.p.clone().add(new V(0, 1, 0)), enemyColors[e.j], 24);
  e.marker.visible = false;
  e.fall = 0.66;
  e.scan.hidden = true;
  e.wait = opt.mode === 2 ? 0.75 : 3.3;
  kills++;
  e.downs++;
  score += opt.mode === 0 ? 2 : 1;
  streak++;
  if (streak % 3 === 0) {
    boost = 5;
    dash = scan = orb = 0;
  }
  sound("kill");
  feed("You   ›   " + source + "   ›   " + e.name);
  toast = 1.42;
  killText =
    (crit ? "Headshot  •  " : "") +
    e.name +
    " eliminated" +
    (streak > 1 ? "   /   ×" + streak : "");
}
function change(j) {
  if (!opt.slots.includes(j) || !kit[j] || j === gunId) return;
  treatment = null;
  gunId = j;
  swap = 0.27;
  reload = 0;
  cd = Math.max(0.2, cd);
  ads = 0;
  kick = 0;
}
function charge(manual = false) {
  if (
    !treatment &&
    !reload &&
    !isBlade(gunId) &&
    (manual || ammo[gunId] < kit[gunId][2])
  ) {
    reload = kit[gunId][5];
    sound("reload");
  }
}
// Test the animated helmet independently before the broader body volumes.
function pickTarget(origin, d, limit, melee = false) {
  const ray = new T.Ray(origin, d),
    point = new V(),
    sphere = new T.Sphere();
  let best = null;
  function entry(node, y, r) {
    sphere.center.set(0, y, 0).applyMatrix4(node.matrixWorld);
    sphere.radius = r + (melee ? 0.48 : 0);
    if (sphere.containsPoint(origin)) return 0.001;
    return ray.intersectSphere(sphere, point)
      ? point.distanceTo(origin)
      : Infinity;
  }
  for (const enemy of enemies) {
    if (enemy.hp <= 0 || enemy.friend || !enemy.root.visible) continue;
    enemy.head.updateWorldMatrix(true, false);
    const head = melee ? Infinity : entry(enemy.head, 0.018, 0.207);
    const body = Math.min(
      entry(enemy.body, 0.326, 0.306),
      entry(enemy.body, 0.066, 0.29),
      entry(enemy.root, 0.61 - 0.21 * (enemy.crouch || 0), 0.266),
      entry(enemy.root, 0.253, 0.25),
    );
    const critical = head < limit && head <= body + 0.18;
    const distance = critical ? head : body;
    if (distance < limit && (!best || distance < best.distance))
      best = { enemy, distance, critical };
  }
  return best;
}
const detailRay = new T.Raycaster();
function shoot() {
  if (throwing) return;
  if (cheats.aimbot && !duel && !lockOn()) return;
  const [name, , cap, delay, power, , , scatter, count] = kit[gunId],
    slash = isBlade(gunId);
  if (cap && !ammo[gunId]) {
    charge();
    return;
  }
  if (cap && gunId !== 4) shells.toss(cam, ads);
  let connected = false;
  if (cap) {
    ammo[gunId]--;
    shots++;
  }
  cd += delay * (boost > 0 ? 0.73 : 1);
  kick = 1;
  shake = gunId === 3 || gunId === 17 ? 0.071 : gunId === 18 ? 0.05 : 0.03;
  sound("gun", voice(gunId));
  let origin = eye
      .clone()
      .add(
        new V(0.247 * (1 - ads), -0.21, -1.26).applyQuaternion(cam.quaternion),
      ),
    spread = scatter * (1 - (kit[gunId][8] > 1 ? 0.22 : 0.96) * ads);
  if (!slash) {
    const amount =
      ([0.016, 0.01, 0.02, 0.041, 0.051, , , , , , 0.034, 0.022, 0.018, 0.011, 0.009, 0.01, 0.016, 0.06, 0.045][gunId] || 0.034) *
      (1 - 0.54 * ads);
    kickY = Math.min(0.074, kickY + amount * (1 + 0.05 * Math.min(trigger, 6)));
    kickX += Math.sin(trigger * (0.9 + 0.09 * gunId) + gunId) * amount * 0.43;
    const muzzle = origin.clone().addScaledVector(dir, 0.46);
    if (ads < 0.9) {
      puff(muzzle, true);
      puff(muzzle);
    }
  }
  if (!slash && ads < 0.6)
    for (let j = 0; j < 4; j++) {
      let a = origin.clone().addScaledVector(dir, 0.51);
      effect(
        a,
        a.clone().addScaledVector(dir, 0.12),
        j % 2 ? white : gearSkin(gunId)[3],
        0.014,
        0.068,
        new V(rand() - 0.5, rand() - 0.5, 0),
      );
    }
  for (let i = 0; i < count; i++) {
    let d = dir.clone();
    if (!slash && (count > 1 || trigger > 1))
      d.add(
        new V(rand() - 0.5, rand() - 0.5, rand() - 0.5).multiplyScalar(
          spread * 2,
        ),
      ).normalize();
    let near = trace(eye, d, slash ? 2.88 : 62),
      target = null,
      critical = false;
    // Resolve openings and exposed rooftop details against the merged triangles.
    detailRay.set(eye, d);
    detailRay.far = near;
    const detail = detailRay.intersectObject(
      current.root.userData.details,
      true,
    )[0];
    if (detail) near = detail.distance;
    const contact = pickTarget(eye, d, near, slash);
    if (contact) {
      near = contact.distance;
      target = contact.enemy;
      critical = contact.critical;
    }
    let p = eye.clone().addScaledVector(d, near);
    if (gunId === 4) {
      const m = pulse() || new T.Group();
      if (m) {
        m.position.copy(origin);
        m.scale.setScalar(0.65);
        m.lookAt(p);
        m.rotateY(PI);
        map.add(m);
        fx.push({
          m,
          projectile: true,
          round: duel?.round,
          impact: p.clone().addScaledVector(d, -0.06),
          from: origin,
          to: p,
          time: 0.14,
          life: 0.14,
        });
      }
      continue;
    }
    if (!slash && near > 1.7 && ads < 0.93)
      effect(
        origin,
        p,
        gearSkin(gunId)[3],
        gunId === 3 || gunId === 17 ? 0.047 : 0.021,
        gunId === 3 || gunId === 17 ? 0.172 : 0.058,
      );
    if (target) {
      if (!slash && !connected) {
        landed++;
        connected = true;
      }
      damage(target, power * (critical ? 2 : 1), critical, name);
      burst(p, 0xffae43, 3);
    } else if (near < 60 && !slash) {
      scar(p, d, detail);
      burst(p, 0xffcc75, 2);
      if (!i) sound("impact", 0, p);
    }
  }
  trigger++;
}
function hostile(e, to, distance) {
  let hit =
    rand() <
      [0.21, 0.35, 0.55][opt.skill] * clamp(1.25 - distance / 36, 0.36, 1) &&
    inv <= 0;
  let a = e.p.clone();
  a.y += 1.24;
  a.addScaledVector(to, 0.85);
  let b = eye.clone();
  if (!hit) b.add(new V(rand() < 0.5 ? -1 : 1, 0.23, 0));
  if (distance > 2)
    effect(a, b.lerp(a, Math.min(0.9, 1.4 / distance)), 0xff5137, 0.028, 0.084);
  e.flash = 0.087;
  sound("bot", e.j % 4, e.p);
  if (!hit) return;
  if (defended(guardState(), yaw, player, e.p)) {
    blocked();
    return;
  }
  hp -= [8, 11, 15][opt.skill];

  hurt = 0.42;
  lastHit = Math.atan2(-to.x, -to.z) - yaw;
  sound("hurt");
  if (hp <= 0) {
    hp = 0;
    dead = 2.45;
    losses++;
    e.frags++;
    streak = 0;
    fire = zoom = false;
    if (opt.mode === 1) enemyScore++;
    feed(e.name + "   ›   You", true);
  }
}
function bots(dt) {
  routeTimer -= dt;
  if (routeTimer <= 0) {
    routeTimer = 0.32;
    path = flow(player);
  }
  for (let e of enemies) {
    if (e.hp <= 0) {
      if (e.fall > 0) {
        e.collapse?.(dt);
        e.fall -= dt;
        e.root.rotation.x =
          -1.48 * (1 - T.MathUtils.smoothstep(e.fall, 0, 0.66));
        e.p.y = Math.max(0.07, e.p.y - dt * 3);
        if (e.fall <= 0) e.root.visible = e.shadow.visible = false;
      }
      e.wait -= dt;
      if (e.wait <= 0) spawn(e);
      continue;
    }
    let p = e.p,
      t = elapsed + e.j,
      range = dist(p, player),
      v = eye.clone().sub(p);
    v.y -= 1.38;
    let len = v.length();
    v.normalize();
    let canSee =
      !dead &&
      !clouds.some(
        (c) =>
          new T.Line3(p, eye)
            .closestPointToPoint(c.m.position, true, new V())
            .distanceTo(c.m.position) <
          2.6 * c.m.scale.x,
      ) &&
      trace(new V(p.x, p.y + 1.38, p.z), v, len) >= len - 0.03;
    if (canSee && !e.seen) e.cool = Math.max(e.cool, 0.52);
    e.seen = canSee;
    e.drill = opt.mode === 2 && drills;
    e.cool -= dt;
    e.flash = Math.max(0, e.flash - dt);
    let oldX = p.x,
      oldZ = p.z,
      dx = 0,
      dz = 0;
    if (opt.mode !== 2) {
      e.checkTime += dt;
      e.recover -= dt;
      if (e.checkTime > 0.8) {
        if (dist(e.checkpoint, p) < 0.35) e.recover = 0.96;
        e.checkTime = 0;
        e.checkpoint.copy(p);
      }
      let defend = opt.mode === 0 && e.j % 2 === 0,
        heading = defend ? zonePaths[zoneIndex] : path;
      if (canSee && range < 18 && e.cool <= 0) {
        hostile(e, v, range);
        if (++e.fired >= 6) {
          e.fired = 0;
          e.loading = 1.55;
        }
        e.cool =
          e.loading > 0
            ? 1.55
            : [1.04, 0.81, 0.63][opt.skill] * (0.77 + rand() * 0.54);
      }
      if (
        (defend && dist(p, zone.position) < 2.16) ||
        (!defend && canSee && range < 10)
      ) {
        let strafe = Math.cos(2.4 * t) * 2.49,
          advance = range < 3 ? -1.2 : 0;
        dx = v.z * strafe + v.x * advance;
        dz = -v.x * strafe + v.z * advance;
      } else {
        let index = cell(p);
        if (heading[index] < 0) {
          let best = Infinity;
          for (const delta of [1, -1, N, -N, N + 1, N - 1, -N + 1, -N - 1]) {
            const n = cell(p) + delta;
            if (heading[n] >= 0 && dist(grid[n], p) < best) {
              best = dist(grid[n], p);
              index = n;
            }
          }
        }
        let dest = grid[heading[index]] || grid[index] || player;
        const center = grid[index];
        if (e.recover > 0 && center && dist(center, p) > 0.26) dest = center;
        if (
          !defend &&
          canSee &&
          e.recover <= 0 &&
          trace(
            new V(p.x, 0.25, p.z),
            new V(player.x - p.x, 0, player.z - p.z).normalize(),
            range,
          ) >=
            range - 0.01
        )
          dest = player;
        let speed =
          [2.52, 3.49, 4.47][opt.skill] / Math.max(0.3, dist(dest, p));
        dx = (dest.x - p.x) * speed;
        dz = (dest.z - p.z) * speed;
      }
      for (let b of enemies)
        if (e !== b && b.hp > 0 && dist(p, b.p) < 1.04) {
          dx += (p.x - b.p.x) * 3;
          dz += (p.z - b.p.z) * 3;
        }
    } else if (drills) {
      const lane = [0, 6, 4, 10, 8][e.j];
      dx = clamp(
        (3.61 * Math.sin(elapsed * 1.23 + e.j * 2.5) - p.x) * 7,
        -4.3,
        4.3,
      );
      dz = clamp((lane - p.z) * 3, -2, 2);
    }
    const follow = 1 - Math.exp(-dt * 10);
    e.vx = mix(e.vx, dx, follow);
    e.vz = mix(e.vz, dz, follow);
    const elevation = p.y;
    p.y = 0;
    move(p, e.vx * dt, e.vz * dt, 0.383);
    p.y = elevation;
    dx = (p.x - oldX) / dt;
    dz = (p.z - oldZ) / dt;
    if (
      elapsed > e.nextJump &&
      canSee &&
      Math.hypot(dx, dz) > 1.8 &&
      range < 15
    ) {
      e.vy = 6.03;
      e.nextJump = elapsed + 4.5 + rand() * 4.3;
    }
    e.landing *= Math.exp(-dt * 12);
    if (e.vy || p.y) {
      e.vy -= 21 * dt;
      p.y += e.vy * dt;
      if (p.y <= 0) {
        p.y = e.vy = 0;
        e.landing = 1;
      }
    }
    let angle =
        canSee && !(opt.mode === 2 && drills && Math.abs(dx) > 1.3)
          ? Math.atan2(v.x, v.z)
          : Math.atan2(dx, dz),
      diff = angle - e.root.rotation.y;
    e.root.rotation.y +=
      Math.atan2(Math.sin(diff), Math.cos(diff)) * Math.min(1, dt * 12);
    e.marker.quaternion
      .copy(e.root.quaternion)
      .invert()
      .multiply(cam.quaternion);
    e.shadow.position.set(p.x, 0.026, p.z);
    const lastStep = Math.floor(e.gait / PI);
    e.loading = Math.max(0, e.loading - dt);
    pose(e, dt, t, dx, dz, Math.asin(clamp(v.y, -0.5, 0.5)));
    if (range < 10 && !p.y && lastStep !== Math.floor(e.gait / PI))
      sound("step", 0, p);
  }
}
let stamina = 1,
  recovery = 0,
  exhausted = false,
  running = false;
function staminaTick(dt, wants) {
  running = wants && !exhausted && stamina > 0;
  if (running) {
    stamina = Math.max(0, stamina - dt / 6);
    recovery = 3;
    if (stamina <= 0.00001) {
      stamina = 0;
      exhausted = true;
      running = false;
    }
  } else {
    const rest = Math.max(0, dt - recovery);
    recovery = Math.max(0, recovery - dt);
    stamina = Math.min(1, stamina + rest / 4);
    if (stamina >= 0.25) exhausted = false;
  }
}
let swayY = 0,
  sprint = 0,
  drills = false;
let air = 0,
  impact = 0,
  lean = 0,
  vertical = 0,
  dashing = 0,
  pace = 0,
  inspectTime = 0;
function respawn() {
  low = false;
  crouch = 0;
  sprint = air = impact = lean = vertical = dashing = pace = inspectTime = 0;
  player.set(current.plan.start[0], 0, current.plan.start[1]);
  vel.set(0, 0, 0);
  yaw =
    pitch =
    ads =
    kick =
    sway =
    reload =
    cd =
    dead =
    hurt =
    dash =
    dashTime =
    scan =
    sight =
    orb =
    walkTime =
    trigger =
    hitTime =
    shake =
    swap =
    toast =
      0;
  stamina = 1;
  recovery = 0;
  running = exhausted = false;
  blockTime = 0;
  boost = healed = 0;
  hp = 150;
  ground = true;
  fire = zoom = false;
  inv = 2;
  $("belt").dataset.rack = "";
  $("ammo").dataset.a = "";
  gunId = opt.gear;
  ammo = kit.map((k) => k[2]);
}
function step(dt) {
  elapsed += dt;
  popupStep(dt);
  boost -= dt;
  healed -= dt;
  suppliesTick(dt);
  throwTick(dt);
  if (dead > 0) {
    // Online, the party leader says when and where you come back.
    dead = duel ? Math.max(0.01, dead - dt) : dead - dt;
    if (dead <= 0) respawn();
  }
  inv -= dt;

  hurt = Math.max(0, hurt - dt);
  toast -= dt;
  hitTime -= dt;
  blockTime -= dt;

  dash -= dt;
  dashTime -= dt;
  scan -= dt;
  sight -= dt;
  orb -= dt;
  kick = Math.max(0, kick - dt * (isBlade(gunId) ? 3.27 : 6));
  shake = Math.max(0, shake - dt);
  swap = Math.max(0, swap - dt);
  cd = Math.max(-dt, cd - dt);
  if (reload > 0) {
    const duration = kit[gunId][5],
      old = 1 - reload / duration;
    reload -= dt;
    for (const at of [0.55, 0.8])
      if (old < at && 1 - reload / duration >= at)
        sound(at === 0.55 ? "seat" : "bolt");
    if (reload <= 0) {
      ammo[gunId] = kit[gunId][2];
      reload = 0;
      sound("ui");
    }
  }
  ads = mix(
    ads,
    zoom && !reload && !swap && !dead ? 1 : 0,
    1 - Math.exp(-dt * 17),
  );
  let x = +held("right") - held("left"),
    z = +held("back") - held("forward");
  crouch = mix(
    crouch,
    !dead &&
      (opt.crouchToggle
        ? low
        : held("crouch") ||
          keys.has("ControlLeft") ||
          keys.has("ControlRight"))
      ? 1
      : 0,
    1 - Math.exp(-dt * 15),
  );
  const fast =
    !treatment &&
    crouch < 0.12 &&
    (held("sprint") || keys.has("ShiftRight")) &&
    z < 0 &&
    !zoom &&
    !fire &&
    !dead &&
    !reload &&
    !inspectTime;
  staminaTick(dt, fast);
  sprint = mix(sprint, running ? 1 : 0, 1 - Math.exp(-dt * (running ? 9 : 17)));
  let power =
    ((isBlade(gunId) ? 7.4 : 5.8) *
      (1 - 0.54 * crouch) *
      (1 + 0.46 * sprint) *
      (1 - 0.45 * ads) *
      (treatment ? 0.48 : 1)) /
    Math.max(1, Math.hypot(x, z));
  let motion = new V(x * power, 0, z * power).applyAxisAngle(
    new V(0, 1, 0),
    yaw,
  );
  if (dashTime <= 0) {
    let a = 1 - Math.exp(-dt * (ground ? 23 : 9));
    vel.x = mix(vel.x, motion.x, a);
    vel.z = mix(vel.z, motion.z, a);
  }
  if (!dead && cheats.fly && flying && !duel) {
    const look = new V(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)),
      side = new V(Math.cos(yaw), 0, -Math.sin(yaw)),
      up = +held("jump") - (held("crouch") || keys.has("ControlLeft")),
      rate = (held("sprint") ? 26 : 11) * dt;
    player
      .addScaledVector(look, -z * rate)
      .addScaledVector(side, x * rate)
      .addScaledVector(new V(0, 1, 0), up * rate);
    vel.set(0, 0, 0);
    ground = false;
  } else if (!dead) {
    move(player, vel.x * dt, vel.z * dt);
    let floor = current.id===5?0:gradeAt(current.theme, player.x, player.z),
      ceiling = Infinity;
    for (let w of walls)
      if (
        player.x > w.x1 - 0.39 &&
        player.x < w.x2 + 0.39 &&
        player.z > w.z1 - 0.39 &&
        player.z < w.z2 + 0.39
      ) {
        if (w.low > player.y) ceiling = Math.min(ceiling, w.low - 1.78);
        else floor = Math.max(floor, w.h);
      }
    vel.y -= 22 * dt;
    player.y += vel.y * dt;
    if (player.y > ceiling) {
      player.y = ceiling;
      vel.y = Math.min(0, vel.y);
    }
    if (!ground && player.y <= floor && vel.y < -1.5) {
      impact = Math.min(1.25, -vel.y / 8);
      sound("land");
    }
    ground = player.y <= floor;
    if (ground) {
      vel.y = 0;
      player.y = floor;
    }
  }
  let speed = ground && !dead ? Math.min(1, Math.hypot(vel.x, vel.z) / 6) : 0;
  const follow = 1 - Math.exp(-dt * 13);
  const prev = walkTime;
  walkTime += speed * dt * (10.6 + sprint * 3.7);
  if (Math.floor(prev / PI) !== Math.floor(walkTime / PI)) sound("step");
  pace = mix(pace, speed, follow);
  impact *= Math.exp(-dt * 11);
  lean = mix(lean, x, follow);
  air = mix(air, ground ? 0 : 1, follow);
  vertical = mix(vertical, vel.y, follow);
  dashing = mix(dashing, dashTime > 0 ? 1 : 0, follow);
  inspectTime = Math.max(0, inspectTime - dt);
  if (fire || zoom || reload || swap) inspectTime = 0;
  sway *= Math.exp(-dt * 10);
  swayY *= Math.exp(-dt * 10);
  eye.copy(player);
  eye.y +=
    1.619 -
    0.494 * crouch -
    impact * 0.137 * opt.motion -
    vertical * 0.008 +
    Math.cos(walkTime * 2) * 0.026 * pace * opt.motion -
    (dead ? 0.71 : 0);
  cam.rotation.set(
    pitch + (kickY + shake * 0.149) * opt.motion,
    yaw + kickX * opt.motion,
    (Math.sin(walkTime) * 0.006 * pace - lean * 0.014 + impact * 0.016) *
      opt.motion *
      (1 - ads),
    "YXZ",
  );
  cam.fov =
    (Math.atan(Math.tan((opt.fov * PI) / 360) / mix(1, magnify(gunId), ads)) *
      360) /
      PI +
    (dashing * 7 + sprint * 4 + air * 1.8 - impact * 1.8) * opt.motion;
  legsRig.root.visible = !dead;
  legsRig.root.position
    .copy(player)
    .addScaledVector(new V(Math.sin(yaw), 0, Math.cos(yaw)), 0.083);
  legsRig.root.rotation.y = yaw + PI;
  legsRig.phase = walkTime;
  legsRig.air = air;
  legsRig.crouch = crouch;
  legsRig.landing = impact;
  pose(legsRig, dt, elapsed, ground ? vel.x : 0, ground ? vel.z : 0, 0);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
  cam.getWorldDirection(dir);
  if (!duel?.freeze && !dead && fire && cd <= 0 && !swap && !reload) shoot();
  if (!fire) trigger = 0;
  if (!dead && !isBlade(gunId) && !ammo[gunId] && cd <= 0) charge();
  zoneIndex = Math.floor(elapsed / 24) % 3;
  zoneLeft = 24 - (elapsed % 24);
  zone.position.set(zones[zoneIndex][0], 0, zones[zoneIndex][1]);
  zone.visible = !duel && !opt.mode;
  if (duel) {
    partyTick(dt);
    effects(dt);
    return;
  }
  bots(dt);
  effects(dt);
  if (!opt.mode) {
    let ours = dist(player, zone.position) < 3 && !dead,
      theirs = enemies.some((e) => e.hp > 0 && dist(e.p, zone.position) < 3);
    control =
      ours && theirs
        ? "Contested"
        : ours
          ? "Linked"
          : theirs
            ? "Enemy link"
            : "Capture";
    if (ours && !theirs) score += dt * 2;
    if (theirs && !ours) enemyScore += dt * 1.09;
    zMat.color.setHex(ours ? 0x4affed : theirs ? 0xff4f41 : 0xdaff42);
    wallMat.color.copy(zMat.color);
  }
  if (
    opt.mode !== 2 &&
    !opt.fullClock &&
    (score >= (opt.mode ? 20 : 60) || enemyScore >= (opt.mode ? 8 : 60))
  )
    finish();
  else if (timed() && elapsed >= opt.minutes * 60) finish(true);
}
const radar = $("radar").getContext("2d"),
  point = new V();
function hud() {
  const $text = (id, s) => {
    s = String(s);
    if ($(id).textContent !== s) $(id).textContent = s;
  };
  $text("ally", Math.floor(score));
  $text("rival", Math.floor(enemyScore));
  $text(
    "time",
    clockText(
      duel
        ? Math.max(0, duel.ends - secs())
        : timed()
          ? Math.max(0, opt.minutes * 60 - elapsed + 0.999)
          : elapsed,
    ),
  );
  $text("mode", duel ? (duel.mode ? "Team match" : "Free for all") : modes[opt.mode]);
  $text(
    "status",
    duel
      ? duel.freeze > 0
        ? "Starting in " + Math.ceil(duel.freeze)
        : "First to " + duel.goal + " kills"
      : opt.mode === 2
        ? drills
          ? "T • Stop runners"
          : "T • Moving targets"
        : opt.mode
          ? opt.fullClock
            ? "Kills · " + kills
            : "First to 20  •  " + (8 - losses) + " lives"
          : control +
            "   /   " +
            "ABC"[zoneIndex] +
            "   /   " +
            Math.ceil(zoneLeft) +
            "s",
  );
  $text(
    "runLabel",
    running
      ? "SPRINTING"
      : recovery > 0
        ? "REST  " + recovery.toFixed(1) + "s"
        : stamina < 1
          ? "RECOVERING"
          : "SPRINT READY",
  );
  $("energy").classList.toggle("empty", exhausted);
  $("energy").querySelector("i").style.transform = "scaleX(" + stamina + ")";
  $text("hp", Math.ceil(hp));
  $text(
    "posture",
    dead
      ? ""
      : crouch > 0.5
        ? "Crouched"
        : !ground
          ? "Airborne"
          : sprint > 0.5
            ? "Sprint"
            : player.y > 0.2
              ? "Deck  +" + player.y.toFixed(1) + " m"
              : "",
  );
  $("life").style.width = Math.min(100, hp / 1.5) + "%";
  $("life").style.background = hp < 46 ? "#ff6748" : "";
  $("bearing").style.opacity = Math.max(0, hurt * 3);
  $("bearing").style.transform =
    "translate(-50%,-50%) rotate(" + (PI - (lastHit || 0)) + "rad)";
  $("tint").style.background = hurt
    ? "radial-gradient(ellipse at " +
      (50 + Math.sin(lastHit) * 43) +
      "% " +
      (50 + Math.cos(lastHit) * 43) +
      "%,rgba(255,52,32," +
      hurt +
      "),transparent 54%)"
    : hp < 46
      ? "radial-gradient(transparent 48%,#ff142837)"
      : "";
  const scopeActive = glass(gunId) && ads > 0.86;
  if (scopeActive) {
    $("scope").className = "optic" + opt.optics[gunId];
    $("scope").firstElementChild.dataset.label =
      optics[opt.optics[gunId]][0] + "  /  " + magnify(gunId) + "×";
  }
  $("cross").dataset.pattern = ads > 0.52 ? opt.reticle : "";
  $("scope").hidden = !scopeActive;
  $("cross").style.opacity = reload || inspectTime ? "0" : "1";
  $("notice").classList.toggle("charging", !!reload);
  $("cross").style.setProperty(
    "--spread",
    8 + kick * 7 + (kit[gunId][8] > 1 ? 17 : 0) + "px",
  );
  $("cross").classList.toggle("aim", ads > 0.55);
  if (!$("standings").hidden && counter % 10 === 0) scoreboard();
  $("hit").style.opacity = clamp(hitTime * 11, 0, 1);
  $text("kill", toast > 0 ? killText : "");
  $text(
    "notice",
    blockTime > 0
      ? "BLOCKED"
      : gunId === 9
        ? ads > 0.5
          ? "WIDE GUARD"
          : "FRONT GUARD"
        : reload
          ? "RELOADING  " + reload.toFixed(1)
          : healed > 0
            ? "HEALTH RESTORED"
            : boost > 0
              ? "RAPID FIRE  /  " + Math.ceil(boost) + "s"
              : ammo[gunId] && ammo[gunId] <= kit[gunId][2] * 0.2
                ? "R  •  RELOAD"
                : "",
  );
  $("respawn").hidden = !dead;
  if (dead) $text("respawn", "Respawning   /   " + dead.toFixed(1));
  let a = gunId + "-" + ammo[gunId];
  if ($("belt").dataset.rack !== String(gunId)) {
    $("belt").dataset.rack = gunId;
    $("belt").innerHTML = opt.slots
      .map(
        (j, i) =>
          '<div class="' +
          (gunId === j ? "active" : "") +
          '"><kbd>' +
          (i + 1) +
          "</kbd>" +
          icon(j) +
          kit[j][0] +
          "<small>" +
          (opt.hotkeys[j] || "") +
          "</small></div>",
      )
      .join("");
  }
  if ($("ammo").dataset.a !== a) {
    $("ammo").dataset.a = a;
    $("ammo").innerHTML =
      "<small>" +
      (opt.slots.indexOf(gunId) + 1) +
      " &nbsp; " +
      kit[gunId][0] +
      "</small><br><strong>" +
      (isBlade(gunId) ? "∞" : ammo[gunId]) +
      "</strong> <small>" +
      (isBlade(gunId) ? "" : "/ " + kit[gunId][2]) +
      "</small>";
  }
  [dash, scan, orb].forEach((n, i) => {
    let el = $("powers").children[i];
    el.style.opacity = n > 0 ? 0.64 : 1;
    el.firstChild.textContent = n > 0 ? Math.ceil(n) + "s" : ["F", "Q", "E"][i];
  });
  $("pin").hidden = !!duel || !!opt.mode || dist(player, zone.position) < 3;
  if (!$("pin").hidden) {
    point.copy(zone.position);
    point.y = 2.45;
    point.project(cam);
    let x = point.x,
      y = -point.y;
    if (point.z > 1) {
      x = x < 0 ? 1 : -1;
      y = 0;
    }
    $("pin").style.opacity =
      Math.abs(x) < 0.14 && Math.abs(y) < 0.21 ? 0.24 : 1;
    $("pin").style.left = clamp(50 + x * 50, 5, 95) + "%";
    $("pin").style.top = clamp(50 + y * 50, 23, 78) + "%";
    $text("letter", "ABC"[zoneIndex]);
    $text("meters", Math.round(dist(zone.position, player)) + " m");
  }
  let ctx = radar;
  ctx.resetTransform();
  ctx.fillStyle = "#071a2d";
  ctx.fillRect(0, 0, 336, 336);
  ctx.translate(168, 168);
  ctx.scale(114 / limit, 114 / limit);
  ctx.rotate(yaw);

  ctx.strokeStyle = "#95cbef";
  ctx.lineWidth = 0.16;
  ctx.strokeRect(-limit, -limit, limit * 2, limit * 2);
  ctx.fillStyle = current.plan.tone;
  for (let w of walls) if (!w.low) ctx.fillRect(w.x1, w.z1, w.w, w.d);
  function dot(p, r, c) {
    ctx.beginPath();
    ctx.arc(p.x, p.z, r, 0, PI * 2);
    ctx.fillStyle = c;
    ctx.fill();
  }
  if (!opt.mode && !duel)
    zones.forEach(([x, z], i) => {
      ctx.save();
      ctx.translate(x, z);
      ctx.rotate(-yaw);
      ctx.fillStyle = i === zoneIndex ? "#fff4bc" : "#e3eced";
      ctx.font = "bold 3px Arial";
      ctx.fillText("ABC"[i], -1, 1);
      ctx.restore();
    });
  for (let { o } of pickups) if (o.visible) dot(o.position, 0.38, "#77ffce");
  if (!duel && !opt.mode) dot(zone.position, 3, "#d9ff426e");
  for (let e of enemies) {
    if (e.hp > 0 && e.seen) dot(e.p, 0.58, e.friend ? "#5cb6ff" : "#ff4b54");
  }
  ctx.translate(player.x, player.z);
  ctx.rotate(-yaw);
  ctx.beginPath();
  ctx.moveTo(0, -1.38);
  ctx.lineTo(0.88, 0.96);
  ctx.lineTo(0, 0.53);
  ctx.lineTo(-0.88, 0.96);
  ctx.fillStyle = "#64fff6";
  ctx.fill();
}
$("pin").innerHTML = '<b id="letter"></b><span id="meters"></span>';
$("powers").innerHTML = ["Smoke", "Flashbang", "Frag grenade"]
  .map((s) => "<div><b></b><small>" + s + "</small></div>")
  .join("");
let tosser = null;
// Your character's own arms hold the gun: the trigger hand wraps the pistol
// grip from the right, the support hand cups the handguard from below, and
// both follow the reload.
const ax = new V(),
  ay = new V(),
  az = new V(),
  armHintR = new V(0.35, -1, 0.3),
  armHintL = new V(-0.35, -1, 0.3),
  fromR = new V(0.32, -0.62, 0.72),
  fromL = new V(-0.3, -0.66, 0.7),
  // Real hands next to a real-sized gun.
  armScale = 1.05;
function holdGun(m, blade, tossing) {
  const arms = fpArms(0),
    parts = m.userData.parts,
    grip = m.userData.grip;
  const fist = blade && m.userData.fist;
  if (fist) {
    // Knives and the shield sit in the same gloved hand as everything else.
    fist.visible = !arms;
    if (arms && m.visible && tossing < 0.02) {
      if (arms.root.parent !== front) front.add(arms.root);
      arms.root.visible = true;
      m.updateMatrixWorld(true);
      const shield = gunId === 9,
        side = shield ? "Left" : "Right",
        handle = ay.setFromMatrixColumn(m.matrixWorld, 1).normalize(),
        fwd = new V(shield ? 0.45 : -0.75, 0.1, -0.8).projectOnPlane(handle).normalize(),
        normal = new V().crossVectors(handle, fwd);
      if (normal.x > 0 !== shield) normal.negate();
      // Blades are modelled larger than life, so the hand matches them.
      arms.shoulders(shield ? 1.25 : 1.6, m.position.clone().add(new V(0, -0.75, 0.75)), 1);
      const len = arms.palm(side),
        at = m.localToWorld(new V(0, -0.018, 0)).addScaledVector(normal, -(0.012 + len * 0.14));
      arms.pose(side, at, fwd, normal, shield ? 1.7 : 1.2, (shield ? armHintL : armHintR).clone(), shield ? fromL : fromR);
      // The free hand stays down by your side.
      arms.pose(shield ? "Right" : "Left", new V(shield ? 0.5 : -0.5, -1.6, -0.3), new V(0, 0, -1), new V(0, -1, 0), 0.4, armHintL.clone(), new V(0, -1, 0.3));
      return;
    }
  }
  const holding = !!arms && !blade && m.visible && tossing < 0.02 && !!grip && !!parts;
  if (parts)
    for (const k of ["arm", "glove", "sleeve", "right"]) parts[k].visible = !holding;
  if (!arms) return;
  if (arms.root.parent !== front) front.add(arms.root);
  arms.root.visible = holding || tossing > 0.02;
  if (!holding) {
    if (tossing > 0.02) arms.fit(1, 0);
    return;
  }
  m.updateMatrixWorld(true);
  m.matrixWorld.extractBasis(ax, ay, az);
  const gs = ax.length();
  ax.normalize();
  ay.normalize();
  az.normalize();
  arms.shoulders(armScale, m.position.clone().add(new V(0, -0.75, 0.75)), 1);
  const len = arms.palm("Right"),
    [ty, tz] = grip.trigger;
  // Fingers wrap the grip from its right side, web of the thumb up high.
  const trigger = m
    .localToWorld(new V(grip.x, ty, tz))
    .addScaledVector(ax, grip.half * gs + len * 0.17)
    .addScaledVector(ay, len * 0.06);
  arms.pose(
    "Right",
    trigger,
    ay.clone().multiplyScalar(-0.45).addScaledVector(az, -0.9),
    ax.clone().negate(),
    1,
    armHintR.clone(),
    fromR,
  );
  // The other hand cups the handguard from below, or closes around the
  // magazine (and the pistol grip) from the left.
  const held = m.userData.held || 0,
    side = grip.pistol ? 1 - held : grip.fist ? 1 : held,
    support = m
      .localToWorld((m.userData.handAt || new V(0, ...grip.support)).clone().add(new V(grip.x * (1 - held), 0, 0)))
      .addScaledVector(ay, -len * (0.22 - 0.12 * side))
      .addScaledVector(ax, -len * (0.06 + side * 0.24) - grip.half * gs * side);
  arms.pose(
    "Left",
    support,
    ax.clone().multiplyScalar(0.55 - 0.45 * side).addScaledVector(az, -0.85).addScaledVector(ay, -0.2 * side),
    ay.clone().multiplyScalar(1 - side).addScaledVector(ax, side + 0.001),
    1 - 0.35 * Math.sin(held * PI),
    armHintL.clone(),
    fromL,
  );
}
function drawMatch(dt = 1 / 60) {
  tosser ||= throwView(front, () => fpArms(0));
  shells.advance(dt);
  lightHands(dt);
  renderer.clear();
  if (opt.quality) film(current.theme);
  else renderer.render(map, cam);
  let m = equip[gunId],
    blade = isBlade(gunId);
  for (let g of equip) g.visible = false;
  m.visible = !dead && !(glass(gunId) && ads > 0.86);
  animate(m, {
    id: gunId,
    scoped: glass(gunId),
    reload,
    ads,
    swap,
    kick,
    phase: walkTime,
    speed: pace * opt.motion,
    crouch,
    air,
    impact,
    lean,
    sway,
    swayY,
    vertical,
    sprint,
    dashing,
    time: elapsed,
    inspect: T.MathUtils.smoothstep(
      Math.min(inspectTime, 2.1 - inspectTime),
      0,
      0.39,
    ),
  });
  const downView = T.MathUtils.smoothstep(-pitch, 0.91, 1.42) * (1 - ads);
  m.position.x += downView * 0.237;
  m.position.y -= downView * (blade ? 0.16 : 0.235);
  if (cheats.xray && !duel) xrayPass();
  // The gun drops away while a grenade is in hand.
  const tossing = tosser(throwing, dt);
  m.position.y -= 0.7 * tossing;
  m.visible = m.visible && tossing < 0.85;
  holdGun(m, blade, tossing);
  renderer.clearDepth();
  renderer.render(front, fp);
  hud();
}
function lock() {
  if (document.pointerLockElement !== cv) {
    try {
      cv.requestPointerLock()?.catch(() => {
        if (state === "play") feed("Click the arena to capture mouse");
      });
    } catch {}
  }
}
function resume() {
  audio();
  $("dialog").hidden = true;
  $("home").hidden = true;
  $("hud").hidden = false;
  state = "play";
  $("standings").hidden = true;
  keys.clear();
  fire = zoom = false;
  lock();
  if (duel && !locked)
    setTimeout(() => {
      if (state === "play" && !locked) feed("Click the arena to capture mouse");
    }, 400);
}
// Capture the fitted 3D pilot in the lobby lighting once per match.
function badge() {
  const canvas = $("identity");
  canvas.hidden = !portraitFace;
  if (!portraitFace) return;
  const clone = new T.Group();
  for (const child of hero.head.children) clone.add(child.clone());
  clone.scale.copy(hero.head.scale);
  clone.position.set(0, -0.018, 0);
  clone.rotation.set(0.016, -0.213, 0);
  const camera = new T.PerspectiveCamera(31, 1, 0.01, 4);
  camera.position.z = 0.736;
  hero.root.visible = false;
  studio.visible = false;
  lobby.background = null;
  clone.traverse((part) => {
    if (part.morphTargetInfluences) part.morphTargetInfluences.fill(0);
  });
  lobby.add(clone);
  renderer.setViewport(0, 0, 160, 160);
  renderer.clear();
  renderer.render(lobby, camera);
  const size = Math.round(160 * renderer.getPixelRatio());
  canvas
    .getContext("2d")
    .drawImage(cv, 0, cv.height - size, size, size, 0, 0, 160, 160);
  clone.removeFromParent();
  hero.root.visible = true;
  renderer.setViewport(0, 0, innerWidth, innerHeight);
}

// Online matches. `duel` is the party while a match runs; its leader decides
// every hit, health value and respawn, so all players see the same result.
let duel = null;
const MATCH_TIME = 600,
  RESPAWN = 3,
  secs = () => performance.now() / 1000;
const tag = (e, friend) => {
  if (!e.tag) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 48;
    e.tag = new T.Sprite(
      new T.SpriteMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false }),
    );
    e.tag.material.map.colorSpace = T.SRGBColorSpace;
    e.tag.scale.set(1.15, 0.216, 1);
    e.tag.position.y = 2.14;
    e.root.add(e.tag);
  }
  const g = e.tag.material.map.image.getContext("2d");
  g.clearRect(0, 0, 256, 48);
  g.font = "700 30px 'Barlow Condensed', Arial";
  g.textAlign = "center";
  g.lineWidth = 5;
  g.strokeStyle = "#0b1016";
  g.fillStyle = friend ? "#8fd0ff" : "#ff9384";
  g.strokeText(e.name, 128, 34);
  g.fillText(e.name, 128, 34);
  e.tag.material.map.needsUpdate = true;
};
function paintSide(e, friend) {
  e.friend = friend;
  const [diamond, bar] = e.marker.children;
  diamond.material = lit(friend ? 0x4aa8ff : 0xf05647);
  bar.material = lit(friend ? 0x4aa8ff : 0xff3849);
}
function showGuard(e, level) {
  if (!e.shield) {
    if (!level) return;
    e.shield = gun(9, skins[0]);
    e.body.add(e.shield);
    e.shield.position.set(-0.04, 0.17, 0.35);
    e.shield.rotation.y = PI;
  }
  e.shield.visible = !!level;
  e.shield.position.y = level === 2 ? 0.3 : 0.17;
  e.g.visible = !level;
}
// The five bots come back when the match is over.
function restoreBots() {
  for (const e of bench) {
    e.root.visible = e.shadow.visible = false;
    if (e.tag) e.tag.visible = false;
    e.scan.hidden = true;
    showGuard(e, 0);
    paintSide(e, false);
    if (e.op != null) wear(e, e.j % 3);
    e.op = null;
    e.air = undefined;
    e.crouch = 0;
  }
  enemies.splice(0, enemies.length, ...bench.slice(0, 5));
}
const avatar = (id) => enemies.find((e) => e.pid === id);
const sameTeam = (a, b) => duel.mode === 1 && a.team === b.team;
function openSpots() {
  return grid.filter(
    (p, i) =>
      walk[i] &&
      zonePaths[0][i] >= 0 &&
      Math.max(Math.abs(p.x), Math.abs(p.z)) < limit - 1.5,
  );
}
const facing = (p) => Math.atan2(p.x, p.z);
// Starting places: teams at opposite ends, free for all spread out.
function startSpots(room) {
  prepareArena(room.arenaId);
  const all = openSpots().sort(() => rand() - 0.5),
    far = Math.max(...all.map((p) => Math.abs(p.z))) * 0.62,
    taken = [];
  return room.players.map((man) => {
    const own = room.mode
      ? all.filter((p) => (man.team ? -p.z : p.z) > far)
      : all;
    let best = own[0],
      top = -1;
    for (const p of own.slice(0, 120)) {
      const near = Math.min(room.mode ? 3 : 99, ...taken.map((q) => dist(p, q)));
      if (near > top) (top = near), (best = p);
    }
    taken.push(best);
    return [man.id, best.x, best.z, facing(best)];
  });
}
// Respawn well away from living opponents.
function spawnSpot(man) {
  const foes = [...duel.men.values()].filter(
    (m) => m !== man && m.hp > 0 && !sameTeam(m, man),
  );
  const all = openSpots().sort(() => rand() - 0.5).slice(0, 60);
  let best = all[0],
    top = -1;
  for (const p of all) {
    const near = Math.min(99, ...foes.map((m) => dist(p, m.pos)));
    if (near > top) (top = near), (best = p);
  }
  return best;
}
function matchStart() {
  duel.men = new Map();
  duel.freeze = 3;
  duel.next = 0;
  duel.over = false;
  duel.ends = secs() + MATCH_TIME;
  const spots = new Map(duel.spots.map(([id, ...at]) => [id, at]));
  restoreBots();
  enemies.length = 0;
  const mine = duel.players.find((p) => p.id === duel.id);
  for (const p of duel.players) {
    if (p.wait) continue;
    duel.men.set(p.id, {
      id: p.id,
      name: p.name,
      team: p.team,
      hp: 150,
      k: 0,
      d: 0,
      pos: new V(),
      yaw: 0,
      guard: 0,
      safe: 0,
      hurtAt: -99,
      regenAt: 0,
      back: 0,
    });
    if (p.id === duel.id) continue;
    const e = bench[enemies.length];
    enemies.push(e);
    e.pid = p.id;
    e.name = p.name;
    e.op = p.op;
    wear(e, p.op);
    e.dest = new V();
    paintSide(e, !!duel.mode && p.team === mine.team);
    tag(e, e.friend);
  }
  for (const id of duel.men.keys()) arrive(id, ...(spots.get(id) || [0, 0, 0]));
}
function arrive(id, x, z, turn) {
  const man = duel.men.get(id);
  if (!man) return;
  man.hp = 150;
  man.pos.set(x, 0, z);
  man.safe = secs() + 1.5;
  man.hurtAt = -99;
  if (id === duel.id) {
    respawn();
    player.set(x, 0, z);
    yaw = turn;
    return;
  }
  const e = avatar(id);
  spawn(e, true, [x, z]);
  e.hp = 150;
  e.dest.set(x, 0, z);
  e.crouch = e.air = e.aim = 0;
  e.root.rotation.y = turn + PI;
  e.tag.visible = true;
  showGuard(e, 0);
}
// Leader only: tell everyone, then apply it here too.
function say(m) {
  duel.send(m);
  partyEvent(m);
}
function adjudicate(from, to, value, bullet, crit) {
  const a = duel?.men?.get(from),
    b = duel?.men?.get(to),
    now = secs();
  if (!duel?.host || duel.over || duel.freeze > 0 || !a || !b || a === b) return;
  if (b.hp <= 0 || now < b.safe || sameTeam(a, b) || !(value > 0)) return;
  if (bullet && defended(b.guard, b.yaw, b.pos, a.pos))
    return say(["block", from, to]);
  value = Math.min(270, Math.round(value));
  const left = Math.max(0, b.hp - value);
  b.hurtAt = now;
  b.regenAt = 0;
  if (!left) b.back = now + RESPAWN;
  say(["hp", to, left, from, value, +crit]);
  if (!left && tally(a) >= duel.goal) say(["end"]);
}
// A side's kills: the whole team, or just that player in free for all.
const tally = (man) =>
  duel.mode
    ? [...duel.men.values()].reduce((n, m) => n + (m.team === man.team ? m.k : 0), 0)
    : man.k;
function standing() {
  const me = duel.men.get(duel.id);
  score = tally(me);
  enemyScore = Math.max(
    0,
    ...[...duel.men.values()].filter((m) => m !== me && !sameTeam(m, me)).map(tally),
  );
}
function partyEvent(m) {
  if (!duel?.men || duel.over) return;
  const [kind, id, x, y, value, crit] = m,
    man = duel.men.get(id);
  if (kind === "end") return partyOver();
  if (!man) return;
  const e = avatar(id);
  if (kind === "spawn") return arrive(id, x, y, value);
  if (kind === "block") {
    if (x === duel.id) blocked();
    else if (id === duel.id) feed("Blocked by shield");
    return;
  }
  if (kind === "heal") {
    man.hp = x;
    if (e) {
      e.hp = x;
      e.bar.scale.x = x / 150;
    } else {
      hp = lastHp = x;
      healed = 0.5;
    }
    return;
  }
  if (kind !== "hp") return;
  const by = duel.men.get(y),
    mine = y === duel.id;
  man.hp = x;
  if (e) {
    e.hp = x;
    e.bar.visible = x < 150;
    e.bar.scale.x = Math.max(0.01, x / 150);
  } else {
    hp = lastHp = x;
    hurt = 0.38;
    sound("hurt");
    const foe = avatar(y);
    if (foe) lastHit = Math.atan2(foe.p.x - player.x, foe.p.z - player.z) - yaw;
  }
  if (mine && e) {
    popup(e.p, value, crit);
    hitTime = 0.16;
    $("hit").style.color = crit ? "#ffe44d" : "white";
    sound(crit ? "head" : "hit");
    if (crit) heads++;
  }
  if (x > 0) return;
  if (by) by.k++;
  man.d++;
  standing();
  if (e) {
    burst(e.p.clone().add(new V(0, 1, 0)), enemyColors[e.j], 24);
    e.marker.visible = e.tag.visible = false;
    e.fall = 0.66;
  } else {
    dead = RESPAWN;
    losses++;
    streak = 0;
    fire = zoom = false;
  }
  feed(
    (mine ? "You" : by?.name || "?") + "   ›   " + (e ? man.name : "You"),
    !e || (e.friend && !mine),
  );
  if (mine) {
    kills++;
    streak++;
    sound("kill");
    toast = 1.42;
    killText = (crit ? "Headshot  •  " : "") + man.name + " eliminated";
  }
}
const pace3 = (n) => Math.round(n * 100) / 100;
const myMove = () => [
  pace3(player.x),
  pace3(player.y),
  pace3(player.z),
  pace3(yaw),
  pace3(crouch),
  pace3(pitch),
  +!ground,
  +(kick > 0.51),
  guardState(),
];
function moved(id, v) {
  const man = duel.men.get(id);
  if (!man || man.hp <= 0 || v.length !== 9) return;
  man.pos.set(clamp(v[0], -limit, limit), clamp(v[1], 0, 10), clamp(v[2], -limit, limit));
  man.yaw = v[3];
  man.guard = v[8] === 2 ? 2 : v[8] === 1 ? 1 : 0;
  man.move = v;
  const e = avatar(id);
  if (!e) return;
  e.dest.copy(man.pos);
  e.root.rotation.y = v[3] + PI;
  e.crouch = clamp(v[4], 0, 1);
  e.aim = v[5];
  e.air = v[6] ? 1 : 0;
  showGuard(e, man.guard);
  if (v[7] && e.flash <= 0) {
    e.flash = 0.12;
    sound("bot", e.j % 4, e.p);
    const from = e.p.clone().add(new V(0, 1.3, 0)),
      way = new V(-Math.sin(v[3]) * Math.cos(v[5]), Math.sin(v[5]), -Math.cos(v[3]) * Math.cos(v[5]));
    effect(
      from.clone().addScaledVector(way, 0.8),
      from.clone().addScaledVector(way, 9),
      e.friend ? 0x8fd0ff : 0xff6449,
      0.012,
      0.065,
    );
  }
}
// Everyone's position in one packet, 25 times a second.
function snapshot(now) {
  if (now < (duel.snap || 0)) return;
  duel.snap = now + 0.04;
  const all = ["snap"];
  for (const man of duel.men.values())
    if (man.hp > 0 && man.move) all.push(man.id, ...man.move);
  duel.send(all);
}
// The leader's bookkeeping runs on a timer so it survives a hidden tab.
setInterval(() => {
  if (!duel?.host || !duel.men || duel.over) return;
  const now = secs();
  for (const man of duel.men.values()) {
    if (man.hp <= 0) {
      if (now >= man.back) {
        const p = spawnSpot(man);
        say(["spawn", man.id, p.x, p.z, facing(p)]);
      }
    } else if (man.hp < 150 && now - man.hurtAt >= REGEN_DELAY && now >= man.regenAt) {
      man.regenAt = now + REGEN_EVERY;
      say(["heal", man.id, Math.min(150, man.hp + REGEN_STEP)]);
    }
  }
  snapshot(now);
  if (now > duel.ends) say(["end"]);
}, 40);
function receiveParty(from, m) {
  if (!duel?.men || duel.over) return;
  if (m[0] === "tactic" || m[0] === "blast") {
    const at = m.slice(m[0] === "tactic" ? 3 : 2);
    if (m[1] !== duel.round || at.length !== 3 || at.some((n) => Math.abs(n) > 100)) return;
    if (duel.host) duel.send(m, from);
    if (m[0] === "blast") explode(new V(...at));
    else if (m[2] === 1 || m[2] === 2) tactical(m[2], new V(...at), true);
    return;
  }
  if (duel.host) {
    if (m[0] === "move") {
      moved(from, m.slice(1));
      snapshot(secs());
    } else if (m[0] === "hit") adjudicate(from, m[1], m[2], !!m[3], !!m[4]);
  } else if (m[0] === "snap") {
    for (let i = 1; i + 9 < m.length; i += 10)
      if (m[i] !== duel.id) moved(m[i], m.slice(i + 1, i + 10));
  } else partyEvent(m);
}
function partyTick(dt) {
  duel.freeze = Math.max(0, duel.freeze - dt);
  const me = duel.men.get(duel.id);
  if (me.hp > 0) {
    if (duel.host) moved(duel.id, myMove());
    else if ((duel.next -= dt) <= 0) {
      duel.next = 0.04;
      duel.send(["move", ...myMove()]);
    }
  }
  for (const e of enemies) {
    if (e.hp <= 0) {
      if (e.fall > 0) {
        e.collapse?.(dt);
        e.fall -= dt;
        e.root.rotation.x = -1.48 * (1 - T.MathUtils.smoothstep(e.fall, 0, 0.66));
        e.p.y = Math.max(0.07, e.p.y - dt * 3);
        if (e.fall <= 0) e.root.visible = e.shadow.visible = false;
      }
      continue;
    }
    const a = e.p.clone();
    e.p.lerp(e.dest, 1 - Math.exp(-dt * 18));
    e.shadow.position.set(e.p.x, 0.026, e.p.z);
    e.marker.quaternion.copy(e.root.quaternion).invert().multiply(cam.quaternion);
    const to = e.p.clone().add(new V(0, 1.3, 0)).sub(eye),
      n = to.length();
    e.seen = e.friend || trace(eye, to.normalize(), n) >= n - 0.2;
    e.flash = Math.max(0, e.flash - dt);
    const foot = Math.floor(e.gait / PI);
    pose(e, dt, elapsed, (e.p.x - a.x) / dt, (e.p.z - a.z) / dt, e.aim || 0);
    if (!e.air && Math.floor(e.gait / PI) !== foot) sound("step", 0, e.p);
  }
}
// Someone joined or left the party.
function rosterChanged(room) {
  if (!duel?.men || duel.over) return;
  for (const id of [...duel.men.keys()]) {
    if (room.players.some((p) => p.id === id)) continue;
    const e = avatar(id);
    feed(duel.men.get(id).name + " left");
    duel.men.delete(id);
    if (!e) continue;
    e.root.visible = e.shadow.visible = false;
    enemies.splice(enemies.indexOf(e), 1);
  }
  standing();
  const men = [...duel.men.values()];
  if (duel.host && !men.some((a) => men.some((b) => a !== b && !sameTeam(a, b))))
    say(["end"]);
}
function partyOver() {
  duel.over = true;
  state = "end";
  popupStep(0);
  standing();
  const won = score > enemyScore,
    even = score === enemyScore;
  if (document.pointerLockElement) document.exitPointerLock();
  sound(won ? "win" : "orb");
  modal(
    '<div class="tag">' +
      (duel.mode ? "Team match" : "Free for all") +
      " / " +
      arenas[current.id] +
      "</div><h2>" +
      (even ? "Draw" : won ? "Victory" : "Defeat") +
      "</h2><p>" +
      score +
      " — " +
      enemyScore +
      '</p><div id="finalBoard" class="board"></div>' +
      summary(won) +
      '<button class="go" id="again">Back to party »</button>',
    leave,
  );
  partyRows($("finalBoard"));
  $("back").textContent = "Leave party";
  $("again").onclick = () => {
    leave(true);
    squad.show();
  };
  squad.over();
}
function partyRows(board) {
  board.replaceChildren();
  const row = (tone, ...cells) => {
    for (const value of cells) {
      const b = document.createElement("span");
      b.textContent = value;
      if (tone) b.style.color = tone;
      board.append(b);
    }
  };
  const me = duel.men.get(duel.id),
    men = [...duel.men.values()].sort((a, b) => b.k - a.k || a.d - b.d);
  row("", duel.mode ? "Player" : "Free for all", "Kills", "Deaths", "K/D");
  const list = (part, tone) => {
    for (const m of part)
      row(m === me ? "#e9ff70" : tone, m.name, m.k, m.d, (m.k / Math.max(1, m.d)).toFixed(2));
  };
  if (duel.mode) {
    list(men.filter((m) => m.team === me.team), "#8fd0ff");
    list(men.filter((m) => m.team !== me.team), "#ff9384");
  } else list(men, "");
}
const squad = party({
  modal,
  close,
  arenas,
  arenaId: () => opt.arenaId,
  me: () => ({ name: opt.callsign, op: opt.operator ?? 0 }),
  spots: startSpots,
  begin(room) {
    if (duel) leave(true);
    duel = room;
    start();
  },
  receive: receiveParty,
  roster: rosterChanged,
  joined: (name) => feed(name + " joined the party"),
  view: (id) => state === "home" && showMap(id),
  quit() {
    if (duel) leave();
    showMap(opt.arenaId);
  },
});

function prepareArena(selected) {
  if (selected !== current.id) {
    loadStage(selected);
    grid.forEach((p, i) => (walk[i] = walkable(p)));
    zonePaths = zones.map(([x, z]) => flow(new V(x, 0, z)));
    path = null;
  }
}
let shots = 0,
  landed = 0,
  heads = 0;
const accuracy = () =>
  shots ? Math.round((100 * Math.min(landed, shots)) / shots) : 0;
function scoreboard() {
  const board = $("standings");
  if (duel) return partyRows(board);
  board.replaceChildren();
  const row = (...cells) => {
    for (const value of cells) {
      const b = document.createElement("span");
      b.textContent = value;
      board.append(b);
    }
  };
  row("Operator", "Kills", "Deaths", "K/D");
  const add = (name, k, d) => row(name, k, d, (k / Math.max(1, d)).toFixed(2));
  add(opt.callsign, kills, losses);
  for (const e of enemies) add(e.name, e.frags, e.downs);
  row("Accuracy", accuracy() + "%", "Headshots", heads);
}
function summary(win) {
  const xp = kills * 35 + heads * 15 + 75 + (win ? 125 : 0),
    prev = Math.floor(opt.xp / 500);
  opt.xp += xp;
  rank();
  dyes();
  save();
  const rewards = ["", "Slate camo", "Prism optic", "Bronze camo"];
  const unlock = Array.from(
    { length: Math.floor(opt.xp / 500) - prev },
    (_, i) => rewards[prev + 1 + i],
  ).filter(Boolean);
  return (
    '<div class="line">Accuracy<kbd>' +
    accuracy() +
    '%</kbd></div><div class="line">Headshots<kbd>' +
    heads +
    '</kbd></div><div class="line">Level ' +
    (1 + Math.floor(opt.xp / 500)) +
    "<kbd>+" +
    xp +
    " XP</kbd></div>" +
    (unlock.length ? "<p>Unlocked · " + unlock.join(" / ") + "</p>" : "")
  );
}
let briefings = 0;
function start() {
  shots = landed = heads = 0;
  for (const e of enemies) e.frags = e.downs = 0;
  for (const h of holes.splice(0)) map.remove(h);
  for (const w of wisps) w.visible = false;
  kickX = kickY = 0;
  const stage = duel?.arenaId ?? opt.arenaId,
    loading = $("briefing");
  loading.innerHTML =
    '<img alt="" src="' + cards[stage] + '"><div class="intel"><strong>' +
    arenas[stage] +
    "</strong><b>" +
    (duel ? (duel.mode ? "Teams" : "Free for all") : modes[opt.mode]) +
    "</b><span>" +
    moods[stage] +
    '</span></div><div class="loadBar"><i></i></div><p>' +
    [
      "Stay out of fire for 8 seconds and your health comes back.",
      "Hold " + keyName(opt.binds.smoke) + " to aim smoke, release to throw.",
      "Press 4 for your melee slot.",
    "Use the outer alleys to flank the bridge.","Follow the lighthouse back to the long lane.","Use the two steps on each wing to reach the gallery."][stage] +
    "</p>";
  loading.hidden = false;
  // Lift only once the match is really drawing, so no half-built frame shows.
  let frames = 0;
  const visit = ++briefings,
    lift = () => {
      if (visit !== briefings) return;
      if (++frames < 5) return requestAnimationFrame(lift);
      loading.animate(
        [{ opacity: 1 }, { opacity: 1, offset: 0.62 }, { opacity: 0 }],
        1250,
      ).onfinish = () => visit === briefings && (loading.hidden = true);
    };
  requestAnimationFrame(lift);
  prepareArena(stage);
  badge();
  drills = false;
  elapsed =
    score =
    enemyScore =
    kills =
    streak =
    losses =
    zoneIndex =
    routeTimer =
      0;
  $("feed").innerHTML = "";
  if (!duel) scatter();
  for (let f of fx) {
    map.remove(f.m);
    if (!f.projectile) beamPool.push(f.m);
  }
  advanceBlasts(1);
  fx = [];
  for (let o of orbs) map.remove(o.m);
  orbs = [];
  updateSmoke(10);
  respawn();
  if (duel) matchStart();
  else
    enemies.forEach((e) => {
      e.name = names[e.j];
      e.air = undefined;
      e.crouch = 0;
      spawn(e, true);
    });
  resume();
  sound("ui");
}
$("start").onclick = start;
// keep: go back to the menu but stay in the party.
function leave(keep = false) {
  if (keep !== true) squad.stop();
  if (duel) {
    restoreBots();
    duel = null;
    prepareArena(opt.arenaId);
    document.exitPointerLock?.();
  }
  state = "home";
  updateSmoke(10);
  legsRig.root.visible = false;
  renderer.shadowMap.needsUpdate = true;
  $("hud").hidden = $("dialog").hidden = true;
  $("home").hidden = false;
  shells.reset();
  for (let e of bench) e.root.visible = e.shadow.visible = false;
  zone.visible = false;
  for (let item of pickups) item.o.visible = false;
  advanceBlasts(1);
  for (let f of fx) f.m.visible = false;
  for (let o of orbs) o.m.visible = false;
}
function pauseMenu() {
  state = "pause";
  fire = zoom = false;
  keys.clear();
  if (document.pointerLockElement) document.exitPointerLock();
  modal(
    '<div class="tag">' +
      arenas[current.id] +
      " / " +
      modes[opt.mode] +
      "</div><h2>Paused</h2><p>" +
      matchRule() +
      '</p><button class="go" id="resume">Resume »</button><button id="pick">Select weapon</button><button id="pref">Settings</button><button id="guide">Controls</button><button id="restart">Restart</button>',
    leave,
  );
  $("back").textContent = "Main menu";
  $("resume").onclick = resume;
  $("pick").onclick = () => {
    state = "play";
    selectMenu();
  };
  $("restart").onclick = start;
  if (duel) {
    $("restart").hidden = !duel.host;
    $("restart").textContent = "End match for everyone";
    $("restart").onclick = () => say(["end"]);
    $("panel").querySelector(".tag").textContent =
      "Party " + duel.code + " / " + arenas[current.id];
    $("panel").querySelector("h2").textContent = "Match in progress";
    $("panel").querySelector("p").textContent =
      "The match continues while this menu is open.";
    $("back").textContent = "Leave party";
  }
  $("guide").onclick = $("help").onclick;
  $("pref").onclick = $("settings").onclick;
}
// Matches outside Practice and duels end when the chosen match length runs out.
const timed = () => opt.mode !== 2 && !duel && opt.minutes > 0;
function clockText(t) {
  return (
    String(Math.floor(t / 60)).padStart(2, "0") +
    ":" +
    String(Math.floor(t % 60)).padStart(2, "0")
  );
}
function finish(timeUp = false) {
  state = "end";
  let win = timeUp
    ? Math.floor(score) > Math.floor(enemyScore)
    : score >= (opt.mode ? 20 : 60);
  if (document.pointerLockElement) document.exitPointerLock();
  opt.best = Math.max(opt.best, kills);
  save();
  sound(win ? "win" : "orb");
  modal(
    '<div class="tag">Match complete / ' +
      modes[opt.mode] +
      "</div><h2>" +
      (timeUp && Math.floor(score) === Math.floor(enemyScore)
        ? "Draw"
        : win
          ? "Victory"
          : "Defeat") +
      '</h2><div class="line">Score<kbd>' +
      Math.floor(score) +
      " — " +
      Math.floor(enemyScore) +
      '</kbd></div><div class="line">Kills / Deaths<kbd>' +
      kills +
      " / " +
      losses +
      '</kbd></div><div class="line">Best kills<kbd>' +
      opt.best +
      "</kbd></div>" +
      summary(win) +
      '<button id="replay" class="go">Play again »</button>',
    leave,
  );
  $("back").textContent = "Main menu";
  $("replay").onclick = start;
}
document.onpointerlockchange = () => {
  locked = document.pointerLockElement === cv;
  if (!locked && state === "play") pauseMenu();
};
window.onblur = () => {
  if (state === "play") pauseMenu();
};
window.oncontextmenu = (e) => e.preventDefault();
cv.onmousedown = (e) => {
  if (state !== "play" || dead) return;
  if (!locked) lock();
  if (e.button === 0) fire = true;
  if (e.button === 2) zoom = true;
};
window.onmouseup = (e) => {
  if (e.button === 0) fire = false;
  if (e.button === 2) zoom = false;
};
window.onmousemove = (e) => {
  if (state !== "play" || dead || (!locked && !e.buttons)) return;
  let s =
    (0.0021 *
      opt.sense *
      mix(1, glass(gunId) ? opt.scopeSense : opt.adsSense, ads)) /
    mix(1, magnify(gunId), ads);
  yaw -= e.movementX * s;
  pitch = clamp(pitch - e.movementY * s, -1.49, 1.49);
  sway = clamp(sway - e.movementX * 0.00054, -0.027, 0.027);
  swayY = clamp(swayY + e.movementY * 0.00042, -0.022, 0.022);
};
window.onwheel = (e) => {
  if (state === "play" && !dead)
    change(opt.slots[(opt.slots.indexOf(gunId) + (e.deltaY > 0 ? 1 : 4)) % 5]);
};
window.onkeyup = (e) => {
  keys.delete(e.code);
  if (throwing?.key === e.code && throwing.phase !== "throw") letGo();
  if (e.code === "Tab") $("standings").hidden = true;
};
// While playing, stop the browser acting on game keys (Ctrl+W/S/D, Alt, F-keys…)
// so crouching or combos never close or change the tab.
const blockKeys = (e) =>
  state === "play" &&
  (e.ctrlKey ||
    e.metaKey ||
    e.altKey ||
    /^(F\d|Tab|Space|Backspace|Arrow)/.test(e.code));
window.addEventListener("keyup", (e) => blockKeys(e) && e.preventDefault());
// Ask before leaving if a shortcut still slips through outside fullscreen.
window.addEventListener("beforeunload", (e) => {
  if (state === "play" || state === "pause") {
    e.preventDefault();
    e.returnValue = "";
  }
});
window.onkeydown = (e) => {
  let k = e.code;
  if (e.target === $("cmdInput")) return;
  if (k === "Tab" && state === "play") {
    e.preventDefault();
    $("standings").hidden = false;
    scoreboard();
    return;
  }
  if (blockKeys(e)) e.preventDefault();
  if (e.repeat) return;
  if (state !== "play") {
    if (bodyPanel && k === "Escape" && $("dialog").hidden) {
      wardrobe(false);
      return;
    }
    if (k === "Escape" && !$("dialog").hidden && state !== "pause")
      $("back").click();
    return;
  }
  if (k === "Escape" || k === "KeyP") {
    pauseMenu();
    return;
  }
  if (k === "Slash" || k === "NumpadDivide") {
    e.preventDefault();
    openConsole();
    return;
  }
  if (k === opt.binds.select) {
    selectMenu();
    return;
  }
  if (k === "KeyY" && cheats.aimbot) cycleTarget();
  if (dead) return;
  keys.add(k);
  if (k === opt.binds.jump && cheats.fly) {
    if (elapsed - lastJump < 0.3) {
      flying = !flying;
      vel.set(0, 0, 0);
      feed(flying ? "Flying" : "Walking");
      lastJump = -9;
    } else lastJump = elapsed;
  }
  if (k === opt.binds.jump && ground && !flying) {
    low = false;
    vel.y = 8.42;
    ground = false;
    sound("cloth");
  }
  if ((k === opt.binds.crouch || k.startsWith("Control")) && opt.crouchToggle)
    low = !low;
  if (k === opt.binds.frag) readyThrow(0, k);
  if (k === opt.binds.flash) readyThrow(1, k);
  if (k === opt.binds.smoke) readyThrow(2, k);
  if (!duel && k === "KeyT" && opt.mode === 2) {
    drills = !drills;
    feed(drills ? "Runners moving" : "Runners stationary");
  }
  if (k === opt.binds.inspect) inspectTime = inspectTime > 0 ? 0 : 2.1;
  if (k === opt.binds.reload) {
    if (isBlade(gunId)) inspectTime = 2.1;
    else charge(true);
  }
  if (/^Digit[1-5]$/.test(k)) change(opt.slots[+k.slice(-1) - 1]);
  const assigned = opt.slots.find(
    (i) => opt.hotkeys[i] && k === "Key" + opt.hotkeys[i],
  );
  if (assigned !== undefined) change(assigned);
};
const guide =
  "Use a fully clothed, front-facing photo from head to shoes with arms slightly apart. Use your own or get permission. Fitting stays on this device.";
function reshape(shape) {
  bodyShape = shape;
  for (const key in shape) $(key).value = Math.round(shape[key] * 100);
  dress(hero, shape);
  dress(legsRig, shape);
  resize();
}
for (const key in bodyShape)
  $(key).oninput = () => reshape({ ...bodyShape, [key]: +$(key).value / 100 });
$("resetBody").onclick = () => {
  ticket++;
  wardrobeData = null;
  applyPhoto(null);
  reshape({ ...standard });
  fitMode(true);
  profile.persist();
  $("fitNote").textContent = "Outfit, face and proportions cleared.";
};
function fitMode(body) {
  fullFit = body;
  paint();
  resize();
  $("bodyMode").classList.toggle("on", body);
  $("faceMode").classList.toggle("on", !body);
  $("bodyTools").hidden = !body;
  $("lockerDyes").hidden = body;
  $("faceTools").hidden = body || !portraitFace;
  $("chooseFace").textContent = body
    ? "Fit body"
    : portraitFace
      ? "Replace photo"
      : "Use a photo";
  $("fitNote").textContent = body ? guide : privacyNote;
  closeView(false);
}
$("bodyMode").onclick = () => {
  fitMode(true);
  profile.persist();
};
$("faceMode").onclick = () => {
  fitMode(false);
  profile.persist();
};
const privacyNote = $("fitNote").textContent;
function closeView(on) {
  closePortrait = on;
  $("headshot").textContent = on ? "Zoom out" : "Close-up";
  showAngle = on ? 0.128 : -0.51;
  if (on) {
    showAction = 0;
    updatePoses();
  }
  resize();
}
$("headshot").onclick = () => closeView(!closePortrait);
$("chooseFace").onclick = () => $("localImage").click();
function adjustPhoto() {
  if (!portraitFace) return;
  portraitFace.scale.set(
    +$("faceWidth").value / 100,
    1,
    +$("faceDepth").value / 100,
  );
  portraitFace.position.z = 0.049 + 0.07 * (1 - portraitFace.scale.z);
}
$("faceWidth").oninput = $("faceDepth").oninput = adjustPhoto;
function applyPhoto(face) {
  disposePhoto(portraitFace);
  portraitFace = face;
  $("identity").width = 160;
  $("identity").hidden = true;
  wearPhoto(hero.head, face);
  $("faceWidth").value = $("faceDepth").value = 100;
  $("faceTools").hidden = !face;
  $("chooseFace").textContent = face ? "Replace photo" : "Use a photo";
  $("fitNote").textContent = face
    ? "Fitted locally to Vega. Open Profile to manage saving."
    : privacyNote;
  if (bodyPanel) closeView(true);
}
let ticket = 0;
$("forgetFace").onclick = () => {
  ticket++;
  applyPhoto(null);
  profile.persist();
};
$("localImage").onchange = async (e) => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  const id = ++ticket;
  $("fitNote").textContent = "Fitting a 3D face on this device…";
  $("resetBody").disabled =
    $("bodyMode").disabled =
    $("faceMode").disabled =
    $("chooseFace").disabled =
      true;
  try {
    if (fullFit) {
      $("fitNote").textContent = "Fitting your character locally…";
      const { shape, face, outfit } = await fitBody(file);
      if (ticket !== id) {
        disposePhoto(face);
        return;
      }
      wardrobeData = outfit;
      applyPhoto(face);
      reshape(shape);
      fitMode(true);
      showAction = 0;
      showAngle = 0.138;
      updatePoses();
      resize();
      $("fitNote").textContent = face
        ? "Body and face fitted. Fine-tune the sliders or open Face mask."
        : "Body fitted. Use Face mask with a closer photo to change the face.";
      return;
    }
    const face = await fitPhoto(file);
    if (id === ticket) applyPhoto(face);
    else disposePhoto(face);
  } catch (err) {
    if (id === ticket) $("fitNote").textContent = err.message;
  } finally {
    profile.persist();
    $("resetBody").disabled =
      $("bodyMode").disabled =
      $("faceMode").disabled =
      $("chooseFace").disabled =
        false;
  }
};
function wardrobe(open) {
  closePortrait = false;
  $("headshot").textContent = "Close-up";
  bodyPanel = open;
  $("menu").hidden = $("heroTag").hidden = open;
  $("locker").hidden = !open;
  $("suit").textContent = open ? "Main menu" : "Operators";
  document.body.classList.toggle("focusSuit", open);
  showAngle = open ? -0.51 : -0.31;
  turnSpeed = 0;
  showAction = 0;
  if (!open) {
    hero.hero = true;
    hero.root.position.y = 0;
    hero.root.rotation.y = -0.31;
    hero.crouch = hero.landing = 0;
  }
  $("lockerDyes").append($("dyes"));
  if (!open) $("suitRow").append($("dyes"));
  updatePoses();
  resize();
}
function updateOperators() {
  $("operatorPick").innerHTML = "";
  if (!operators[opt.operator]) opt.operator = 0;
  $("operatorName").textContent = operators[opt.operator].name;
  operators.forEach((o, i) => {
    const b = document.createElement("button");
    b.innerHTML = "<b>" + o.name + "</b><small>" + o.role + "</small>";
    b.classList.toggle("on", i === opt.operator);
    b.onclick = () => {
      opt.operator = i;
      save();
      wear(hero, i);
      updateOperators();
    };
    $("operatorPick").append(b);
  });
}
function updatePoses() {
  updateOperators();
  $("poses").innerHTML = "";
  ["Idle", "Run", "Strafe", "Jump", "Crouch"].forEach((label, i) => {
    let b = document.createElement("button");
    b.textContent = label;
    b.classList.toggle("on", i === showAction);
    b.onclick = () => {
      if (closePortrait) closeView(false);
      showAction = i;
      updatePoses();
      resize();
    };
    $("poses").append(b);
  });
}
$("suit").onclick = () => wardrobe(!bodyPanel);
$("lockerBack").onclick = () => wardrobe(false);
$("home").addEventListener("pointerdown", (event) => {
  if (event.target !== $("home") || event.button) return;
  $("home").setPointerCapture(event.pointerId);
  turning = true;
  turnSpeed = 0;
  dragTime = event.timeStamp;
});
let dragTime = 0;
$("home").addEventListener("pointermove", (event) => {
  if (!turning) return;
  const by = event.movementX * 0.012,
    span = Math.max(0.004, (event.timeStamp - dragTime) / 1000);
  showAngle += by;
  dragTime = event.timeStamp;
  turnSpeed = clamp(by / span, -9, 9);
});
for (const name of ["pointerup", "pointercancel", "lostpointercapture"])
  $("home").addEventListener(name, () => (turning = false));
$("home").addEventListener("dblclick", (event) => {
  if (event.target === $("home") && !bodyPanel) showAngle = -0.31;
});
let last = performance.now(),
  counter = 0,
  stamp = last;
const lastStart = last;
function loop(now) {
  let dt = clamp((now - last) / 1000, 0.00001, 0.08);
  last = now;
  clock += dt;
  mixAudio(opt.volume, state === "home" ? 3 : current.theme, eye, yaw || 0);
  current.root.userData.advance?.(dt);
  if (state === "home") drawLobby(dt);
  else if (state === "play" || (duel && state === "pause")) {
    for (
      let remaining = dt;
      remaining > 0 && (state === "play" || (duel && state === "pause"));
      remaining -= 1 / 90
    )
      step(Math.min(1 / 90, remaining));
    drawMatch(dt);
  }
  counter++;
  if (counter === 1 && stamp === lastStart) {
    stamp = performance.now();
    counter = 0;
  }
  if (now - stamp > 700) {
    $("stats").textContent = opt.fps
      ? Math.round((counter * 1000) / (now - stamp)) + " FPS"
      : "";
    counter = 0;
    stamp = now;
  }
  requestAnimationFrame(loop);
}
const profile = profiles(
  modal,
  () => ({
    face: portraitFace,
    outfit: wardrobeData,
    shape: bodyShape,
    full: fullFit,
  }),
  (data, prefs) => {
    if (prefs) {
      Object.assign(opt, prefs);
      prepareArena(opt.arenaId);
      save();
      menu();
      document.body.style.setProperty("--reticle", tint[opt.color]);
    }
    wardrobeData = data.outfit;
    bodyShape = data.shape;
    applyPhoto(data.face);
    if (data.face) {
      $("faceWidth").value = data.face.scale.x * 100;
      $("faceDepth").value = data.face.scale.z * 100;
    }
    for (const k in bodyShape) $(k).value = Math.round(bodyShape[k] * 100);
    fitMode(data.full);
  },
  opt,
);
$("locker").addEventListener("change", (event) => {
  if (event.target.type === "range") profile.persist();
});
leave();
bootStep(0.82, "Suiting up operators");
Promise.all([
  profile.load(),
  operatorsReady.then(() => {
    for (const e of bench) soldier(e);
    if (!fullFit && !portraitFace) soldier(hero, opt.skin, opt.operator);
  }),
])
  .catch(() => {
    $("profile").textContent = "Profile !";
  })
  .finally(() => {
    bootStep(1, "Ready");
    loop(performance.now());
    // Let the first real frame land before the curtain lifts.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        $("boot").animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, easing: "ease-in" }).onfinish = () =>
          ($("boot").hidden = true);
      }),
    );
  });
