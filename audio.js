import files from "./samples";
let ctx,
  bus,
  bed,
  theme,
  step = 0;
const clips = {};
export function unlock() {
  if (!ctx) {
    ctx = new AudioContext({ latencyHint: "interactive" });
    bus = ctx.createGain();
    bus.connect(ctx.destination);
    for (const [id, data] of Object.entries(files))
      ctx.decodeAudioData(data.slice().buffer).then((b) => (clips[id] = b));
  }
  if (ctx.state === "suspended") ctx.resume();
}
export function mix(volume, scene, eye, yaw) {
  if (!ctx) return;
  bus.gain.value = volume * 0.008;
  const l = ctx.listener;
  l.setPosition(eye.x, eye.y, eye.z);
  l.setOrientation(-Math.sin(yaw), 0, -Math.cos(yaw), 0, 1, 0);
  const name = ["birds", "wind", "city", "music"][scene];
  if (theme !== name && clips[name]) {
    bed?.stop();
    theme = name;
    bed = play(name, scene === 3 ? 0.19 : 0.115, null, 1, true);
  }
}
function play(id, level, point, rate = 1, loop = false) {
  if (!clips[id]) return;
  const node = ctx.createBufferSource(),
    gain = ctx.createGain();
  node.buffer = clips[id];
  node.loop = loop;
  node.playbackRate.value = rate;
  node.connect(gain);
  gain.gain.value = level;
  let out = bus;
  if (point) {
    out = new PannerNode(ctx, {
      positionX: point.x,
      positionY: point.y,
      positionZ: point.z,
      refDistance: 3,
      rolloffFactor: 1.15,
    });
    out.connect(bus);
  }
  gain.connect(out);
  if (id.startsWith("gun")) {
    const delay = ctx.createDelay(),
      filter = ctx.createBiquadFilter(),
      tail = ctx.createGain();
    delay.delayTime.value = 0.14 + Math.random() * 0.055;
    filter.frequency.value = 1560;
    tail.gain.value = 0.18;
    gain.connect(delay).connect(filter).connect(tail).connect(out);
  }
  node.start();
  return node;
}
export function cue(type, j, source, surface) {
  if (!ctx) return;
  if (type === "step" || type === "land")
    return play(
      surface + (step++ % 2),
      type === "land" ? 0.42 : 0.23,
      source,
      0.94 + Math.random() * 0.13,
    );
  if (type === "gun" || type === "bot")
    return play(
      clips["gun" + j] ? "gun" + j : "slice",
      j === 2 ? 0.31 : 0.66,
      source,
      0.97 + Math.random() * 0.06,
    );
  play(
    { orb: "cloth", dash: "cloth", snap: "bolt" }[type] || type,
    {
      ui: 0.18,
      hover: 0.08,
      boom: 0.82,
      impact: 0.26,
      cloth: 0.19,
      head: 0.32,
    }[type] || 0.4,
    source,
    type === "head" ? 1.65 : 1,
  );
}
