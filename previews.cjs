const fs = require("fs"),
  { chromium } = require("playwright");
const extra = `
window.captureArena=(i)=>{
loadStage(i);
for(const e of enemies)e.root.visible=e.shadow.visible=false;
zone.visible=false;
const c=new T.PerspectiveCamera(62,2,.1,200);
const [x,y,z,dx,dy,dz]=[[1,5.4,15,0,3,-3],[-3,4.8,17,2,4,-6],[1,5.4,16,6,4,-3],[0,5.6,19,8,3,-7],[0,3.8,17,-2,3.8,-5]][i];
c.position.set(x,y,z);c.lookAt(dx,dy,dz);renderer.setPixelRatio(1);renderer.setSize(840,420,false);
renderer.shadowMap.needsUpdate=true;renderer.clear();renderer.render(map,c);return cv.toDataURL("image/jpeg",0.88).split(",")[1];
}`;
const read = (p) => fs.readFileSync(p, "utf8");
const bundle = require("esbuild").buildSync({
  stdin: { contents: read("game.js") + extra, resolveDir: process.cwd() },
  loader: { ".jpg": "dataurl", ".hdr": "binary", ".glb": "binary" },
  bundle: true,
  write: false,
  minify: true,
  target: "es2020",
}).outputFiles[0].text;
const html = read("shell.html")
  .replace("/*CSS*/", () => read("ui.css"))
  .replace("/*GAME*/", () => bundle.replace(/<\/script/gi, "<\\/script"));
(async () => {
  const b = await chromium.launch({
    channel: "chrome",
    args: ["--ignore-gpu-blocklist", "--enable-unsafe-swiftshader"],
  });
  try {
    const p = await b.newPage();
    p.on("pageerror", (e) => console.log(e.message));
    await p.route("http://127.0.0.1:4173/", (r) =>
      r.fulfill({ body: html, contentType: "text/html" }),
    );
    await p.goto("http://127.0.0.1:4173/");
    await p.waitForSelector("#boot", { state: "hidden" });
    for (let i = 0; i < 5; i++)
      fs.writeFileSync(
        "assets/map" + i + ".jpg",
        Buffer.from(await p.evaluate((i) => captureArena(i), i), "base64"),
      );
  } finally {
    await b.close();
  }
})();
