const fs = require("fs"),
  { chromium } = require("playwright");
const extra = `
window.captureArena=async(i,big=false)=>{
prepareArena(i);
await new Promise(resolve=>setTimeout(resolve,900));
console.log(arenas[i],spawnPairs("12345678").length,JSON.stringify([...current.plan.spots,...current.plan.bots,...zones,current.plan.start].filter(([x,z])=>!walkable({x,z})||zonePaths[0][cell({x,z})]<0)));
for(const e of enemies)e.root.visible=e.shadow.visible=false;
zone.visible=false;
const c=new T.PerspectiveCamera(63,big?16/9:2,.1,230);c.position.set(0,2.8,16);c.lookAt(0,6.6,-8);if(i===5){c.position.set(-1.3,3.55,15);c.lookAt(0,4.2,0)}renderer.setPixelRatio(1);renderer.setSize(big?1600:960,big?900:480,false);
renderer.shadowMap.needsUpdate=true;renderer.clear();renderer.render(map,c);return cv.toDataURL("image/jpeg",0.94).split(",")[1];
}`;
const read = (p) => fs.readFileSync(p, "utf8");
const bundle = require("esbuild").buildSync({
  stdin: { contents: read("game.js") + extra, resolveDir: process.cwd() },
  loader: {
    ".mp3": "binary",
    ".jpg": "dataurl",
    ".hdr": "binary",
    ".glb": "binary",
  },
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
    p.on("console", (m) => {
      if (m.type() === "log" || m.type() === "error")
        console.log(m.text().slice(0, 200));
    });
    p.on("pageerror", (e) => console.log(e.message));
    await p.route("http://127.0.0.1:4173/", (r) =>
      r.fulfill({ body: html, contentType: "text/html" }),
    );
    await p.goto("http://127.0.0.1:4173/");
    await p.waitForSelector("#boot", { state: "hidden" });
    for (let i = Number(process.env.FIRST_MAP||0); i < 6; i++) {
      fs.writeFileSync(
        i<3?"assets/map" + i + ".jpg":i===3?"assets/gate.jpg":i===4?"assets/port.jpg":"assets/prism.jpg",
        Buffer.from(await p.evaluate((i) => captureArena(i), i), "base64"),
      );
      fs.mkdirSync("comparison", { recursive: true });
      fs.writeFileSync(
        "comparison/" + ["Dustline", "Frostport", "Blackout","Saffron Gate","Saltwatch","Prism Court"][i] + ".jpg",
        Buffer.from(
          await p.evaluate((i) => captureArena(i, true), i),
          "base64",
        ),
      );
    }
  } finally {
    await b.close();
  }
})();
