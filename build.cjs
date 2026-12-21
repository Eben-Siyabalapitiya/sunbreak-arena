require("./fetch-operator.cjs");
const fs = require("fs"),
  es = require("esbuild");
const read = (p) => fs.readFileSync(p, "utf8");
const js = es.buildSync({
  entryPoints: ["game.js"],
  bundle: true,
  loader: {
    ".mp3": "binary",
    ".jpg": "dataurl",
    ".hdr": "binary",
    ".glb": "binary",
  },
  minify: true,
  write: false,
  legalComments: "inline",
  target: "es2020",
}).outputFiles[0].text;
let fonts = "";
for (let [name, font, weight, style] of [
  ["Display", "barlow-condensed", 800, "italic"],
  ["UI", "space-grotesk", 700, "normal"],
  ["UI", "space-grotesk", 500, "normal"],
  ["Hud", "chakra-petch", 700, "normal"],
]) {
  const path =
    "node_modules/@fontsource/" +
    font +
    "/files/" +
    font +
    "-latin-" +
    weight +
    "-" +
    style +
    ".woff2";
  fonts +=
    "@font-face{font-family:" +
    name +
    ";font-weight:" +
    weight +
    ";src:url(data:font/woff2;base64," +
    fs.readFileSync(path).toString("base64") +
    ') format("woff2")}';
}
const gamePage = read("shell.html")
  .replace("/*CSS*/", () => fonts + read("ui.css"))
  .replace("/*GAME*/", () => js.replace(/<\/script/gi, "<\\/script"));

const credits =
  read("assets/audio/CREDITS.md") +
  "\nMixamo Vanguard and motion clips, adapted from the Three.js Soldier example for use within Sunbreak.\n" +
  [
    "peerjs",
    "three",
    "@fontsource/barlow-condensed",
    "@fontsource/space-grotesk",
    "@fontsource/chakra-petch",
  ]
    .map((key) => read("node_modules/" + key + "/LICENSE"))
    .join("\n\n") +
  '\n"Weapon Pack of 10/100" Parts 1, 2, 3, 4, 7 and 8 by OBUR Games (https://sketchfab.com/OburGames), and "Weapon Pack of 10/100 Part 7" by OBUR Games (https://sketchfab.com/3d-models/weapon-pack-of-10100-part-7-5df895ad4114498d89775a226ee51c3b), resized and recolored, licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/).\n' +
  '\n"Game Ready Low Poly Tactical Character" by DanlyVostok (https://sketchfab.com/3d-models/game-ready-low-poly-tactical-character-68213c7d97a04b1b963599180210f5bd), licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/).\n"Elle - Sci-Fi Anime Girl" by Kai Sama (https://sketchfab.com/3d-models/elle-sci-fi-anime-girl-e16bf07a62e54b8ea99ca2653675bb41), licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/).\n"Anime Character Model - Boy" by VR Avatars (https://sketchfab.com/3d-models/anime-character-model-boy-c6a4ffb843c04103a3586e794c493846), licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/).\n' +
  "\nMediaPipe Tasks Vision and Face and Pose Landmarkers, Google LLC. Packaged for offline use.\n" +
  read("assets/MediaPipe-LICENSE");
const page = gamePage + "\n<!--\n" + credits + "\n-->\n";
fs.mkdirSync("docs", { recursive: true });
fs.writeFileSync("docs/index.html", page);

const pack = (p) =>
  require("node:zlib")
    .gzipSync(fs.readFileSync(p), { level: 7 })
    .toString("base64");
const path = "node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal";
const data =
  "window.pilotModel=" +
  JSON.stringify([
    pack(path + ".js"),
    pack(path + ".wasm"),
    pack("assets/face_landmarker.task"),
  ]) +
  ";";
fs.writeFileSync("docs/portrait-data.js", data);
const pose =
  'window.pilotPose="' + pack("assets/pose_landmarker_lite.task") + '";';
fs.writeFileSync("docs/body-data.js", pose);
fs.writeFileSync(
  "Play.html",
  page.replace(
    "<script>",
    () => "<script>" + data + pose + "</script><script>",
  ),
);

for (const f of ["Play.html", "docs/index.html", "docs/portrait-data.js"])
  console.log("Built", f, fs.statSync(f).size);
