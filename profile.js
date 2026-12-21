import { slots, bindings } from "./loadout";
import { cloud } from "./cloud";
import { kit, factory } from "./art";
import * as T from "three";
import { makeFace } from "./portrait";
const $ = (id) => document.getElementById(id);
const key = "sunbreak.pilot1";
function check(ok) {
  if (!ok) throw Error("Invalid Sunbreak backup");
}
const encode = (c) => c.toDataURL("image/jpeg", 0.93);
async function canvas(data) {
  check(typeof data === "string" && data.startsWith("data:image/jpeg;base64,"));
  const im = new Image();
  im.src = data;
  await im.decode();
  check(im.width <= 1280 && im.height <= 1280);
  const c = document.createElement("canvas");
  c.width = im.width;
  c.height = im.height;
  c.getContext("2d").drawImage(im, 0, 0);
  return c;
}
function capture({ face, outfit, shape, full }) {
  const g = face?.geometry;
  return {
    version: 1,
    full,
    shape,
    face: face
      ? {
          image: encode(face.material.map.image),
          position: Array.from(g.attributes.position.array),
          color: Array.from(g.attributes.color.array),
          uv: Array.from(g.attributes.uv.array),
          blink: Array.from(g.morphAttributes.position[0].array),
          index: Array.from(g.index.array),
          width: face.scale.x,
          depth: face.scale.z,
        }
      : null,
    outfit: outfit
      ? {
          skin: outfit.skin,
          hair: outfit.hair,
          panels: Object.fromEntries(
            Object.entries(outfit.panels).map(([n, c]) => [n, encode(c)]),
          ),
        }
      : null,
  };
}
const valid = (v, min, max) => Number.isFinite(v) && v >= min && v <= max;
async function unpack(data) {
  check(data.version === 1);
  const shape = {};
  for (const k of ["shoulders", "waist", "limbs", "stride"]) {
    check(valid(data.shape[k], +$(k).min / 100, +$(k).max / 100));
    shape[k] = data.shape[k];
  }
  let face = null,
    outfit = null;
  if (data.outfit) {
    const { skin, hair, panels } = data.outfit;
    check(valid(skin, 0, 0xffffff) && valid(hair, 0, 0xffffff));
    outfit = { skin, hair, panels: {} };
    for (const name of [
      "shirt",
      "belt",
      ...["upper", "fore", "thigh", "shin", "shoe"].flatMap((n) => [
        n + "-1",
        n + "1",
      ]),
    ])
      outfit.panels[name] = await canvas(panels[name]);
  }
  if (data.face) {
    const { image, position, color, uv, blink, index, width, depth } =
      data.face;
    check(valid(width, 0.88, 1.1) && valid(depth, 0.7, 1.3));
    for (const arr of [position, color, uv, blink])
      check(
        Array.isArray(arr) &&
          arr.length === 468 * (arr === uv ? 2 : 3) &&
          arr.every((v) => valid(v, -2, 2)),
      );
    check(
      Array.isArray(index) &&
        index.length <= 3600 &&
        index.length % 3 === 0 &&
        index.every((i) => Number.isInteger(i) && valid(i, 0, 467)),
    );
    const tex = new T.CanvasTexture(await canvas(image));
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 8;
    face = makeFace(tex, position, color, uv, blink, index);
    face.scale.set(width, 1, depth);
    face.position.z = 0.049 + 0.07 * (1 - depth);
  }
  return { shape, outfit, face, full: !!data.full };
}
function preferences(p) {
  const out = {};
  for (const [k, [a, b]] of Object.entries({
    mode: [0, 2],
    skill: [0, 2],
    skin: [0, 4],
    gear: [0, p.optics?.length === 12 ? 11 : kit.length - 1],
    quality: [0, 2],
    fov: [60, 100],
    sense: [0.1, 4],
    volume: [0, 100],
    adsSense: [0.1, 2],
    scopeSense: [0.1, 2],
    motion: [0, 1],
    reticle: [0, 3],
    color: [0, 4],
    best: [0, 1e7],
  })) {
    check(
      valid(p[k], a, b) &&
        (["sense", "adsSense", "scopeSense", "motion"].includes(k) ||
          Number.isInteger(p[k])),
    );
    out[k] = p[k];
  }
  for (const k of ["optics", "finishes"]) {
    check(
      Array.isArray(p[k]) &&
        (p[k].length === 4 ||
          p[k].length === 10 ||
          p[k].length === 11 ||
          p[k].length === kit.length ||
          p[k].length === 12) &&
        p[k].every(
          (v) =>
            Number.isInteger(v) &&
            valid(v, k === "optics" ? 0 : -1, k === "optics" ? 6 : 4),
        ),
    );
    out[k] = kit.map((_, i) => p[k][i] ?? (k === "optics" ? factory[i] : -1));
  }
  if (out.gear >= kit.length) out.gear = 0;
  out.slots = slots(p);
  out.gear = out.slots[0];
  out.hotkeys = bindings(p);
  out.fps = !!p.fps;
  out.crouchToggle = !!p.crouchToggle;
  // Added later, so older profiles fall back to the defaults.
  out.arenaId = [0,1,2,3,4,5].includes(p.arenaId) ? p.arenaId : 0;
  out.fullClock = p.fullClock === true;
  out.minutes =
    Number.isFinite(p.minutes) && valid(p.minutes, 0, 99.99) ? p.minutes : 10;
  out.xp = Number.isSafeInteger(p.xp) && p.xp >= 0 && p.xp < 1e9 ? p.xp : 0;
  out.callsign =
    typeof p.callsign === "string" ? p.callsign.slice(0, 15) : "Vega";
  out.damageNumbers = p.damageNumbers !== false;
  out.operator = [0, 1, 2, 3].includes(p.operator) ? p.operator : 0;
  return out;
}
export function profiles(modal, get, put, opt) {
  let enabled = false;
  const status = (t) => {
    if ($("profileStatus")) $("profileStatus").textContent = t;
  };
  const label = () => {
    $("profile").textContent = enabled ? "Profile ✓" : "Profile";
  };
  const snapshot = () => ({ pilot: capture(get()), options: preferences(opt) });
  const drive = cloud(snapshot, async (backup, active) => {
    const prefs = preferences(backup.options);
    const decoded = await unpack(backup.pilot);
    if (!active()) throw Error("cancelled");
    put(decoded, prefs);
    persist();
  });
  window.addEventListener("sunbreak-options", drive.change);
  function persist(force = false) {
    drive.change();
    if (!enabled && !force) return;
    try {
      localStorage.setItem(key, JSON.stringify(capture(get())));
      enabled = true;
      label();
      status(
        "Saved on this browser. Character changes now save automatically.",
      );
    } catch {
      enabled = false;
      label();
      status("Browser storage unavailable or full. Download a backup instead.");
      $("fitNote").textContent = "Save failed. Download a backup in Profile.";
    }
  }
  async function load() {
    const data = localStorage.getItem(key);
    if (!data) return;
    const decoded = await unpack(JSON.parse(data));
    put(decoded);
    enabled = true;
    label();
  }
  $("profile").onclick = () => {
    modal(
      '<h2>Profile</h2><div id="driveBox" style="border-bottom:1px solid #ffffff35;padding:0 0 16px;margin-bottom:18px"></div><div class="tag">This browser</div><p id="profileStatus"></p><p>Settings and gear save automatically. Saving your character includes fitted face and clothing images. Anyone using this browser profile can see them.</p><button id="remember" class="go">Save character here</button><button id="forget">Delete saved character</button><p>Moving computers? Keep the backup private. It includes appearance, gear, settings and best score.</p><div class="teamBtns"><button id="export">Download backup</button><button id="import">Load backup</button></div><input type="file" id="backup" accept=".sunbreak" hidden>',
    );
    drive.mount($("driveBox"));
    status(
      enabled
        ? "Character autosave is on."
        : "Character stays in this tab until you save.",
    );
    $("remember").onclick = () => persist(true);
    $("forget").onclick = () => {
      try {
        localStorage.removeItem(key);
        enabled = false;
        label();
        status(
          "Saved character deleted. Reload to clear the current appearance.",
        );
      } catch {
        status("Browser storage is unavailable.");
      }
    };
    $("export").onclick = () => {
      const blob = new Blob([JSON.stringify(snapshot())], {
        type: "application/octet-stream",
      });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "Vega.sunbreak";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 20000);
    };
    $("import").onclick = () => $("backup").click();
    $("backup").onchange = async (e) => {
      const f = e.target.files[0];
      e.target.value = "";
      if (!f) return;
      try {
        check(f.size < 8000000);
        const backup = JSON.parse(await f.text()),
          options = preferences(backup.options);
        const decoded = await unpack(backup.pilot);
        put(decoded, options);
        persist();
        status(
          "Backup loaded." +
            (enabled
              ? " Saved in this browser."
              : " Choose Save character here to remember it."),
        );
      } catch {
        status("Couldn’t read this backup. Select a valid .sunbreak file.");
      }
    };
  };
  return { persist, load };
}
