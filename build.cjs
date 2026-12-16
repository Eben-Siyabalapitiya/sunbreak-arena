const fs = require("fs"),
  es = require("esbuild");
const read = (p) => fs.readFileSync(p, "utf8");
const js = es.buildSync({
  entryPoints: ["game.js"],
  bundle: true,
  loader: { ".jpg": "dataurl", ".hdr": "binary" },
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
fs.writeFileSync(
  "Play.html",
  read("shell.html")
    .replace("/*CSS*/", () => fonts + read("ui.css"))
    .replace("/*GAME*/", () => js.replace(/<\/script/gi, "<\\/script")),
);
console.log("Built Play.html", fs.statSync("Play.html").size);

const credits = [
  "three",
  "@fontsource/barlow-condensed",
  "@fontsource/space-grotesk",
]
  .map((key) => read("node_modules/" + key + "/LICENSE"))
  .join("\n\n");
fs.appendFileSync("Play.html", "\n<!--\n" + credits + "\n-->\n");
fs.mkdirSync("docs", { recursive: true });
fs.copyFileSync("Play.html", "docs/index.html");
