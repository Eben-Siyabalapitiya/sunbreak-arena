// Development-only instrumentation. The shipped game has no test hooks.
const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("fs");
const read = (p) => fs.readFileSync(p, "utf8");
const extra = `window.mapId=()=>current.id;window.lastPoint=()=>{duel.players.get(0).k=14;duel.totals[0]=14};window.hitPlayer=i=>damage(duel.players.get(i).e,155,true,"K2");window.statsRoom=()=>[duel.freeze,kills,losses,hp,duel.players.size]`;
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
    }),
    errors = [];
  async function page() {
    const p = await b.newPage({ viewport: { width: 960, height: 600 } });
    p.on("console", (m) => {
      if (m.text().startsWith("150 rays")) console.log(m.text());
    });
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.error(e.message);
    });
    await p.route("http://127.0.0.1:4173/", (r) =>
      r.fulfill({ body: html, contentType: "text/html" }),
    );
    await p.goto("http://127.0.0.1:4173/");
    await p.waitForSelector("#boot", { state: "hidden" });
    return p;
  }
  try {
    const a = await page(),
      c = await page(),
      d = await page();
    await a.click("#matchSetup");await a.click("#arenas button:nth-child(6)");await a.click("#applyMatch");await a.click("#createTeam");
    await a.waitForSelector("#copyTeam");
    const code = await a.textContent("#number");
    if (process.env.FFA) await a.click("#format button:nth-child(2)");
    for (const [p, n] of [
      [c, "Jet"],
      [d, "Alex"],
    ]) {
      await p.fill("#callsign", n);
      await p.click("#joinTeam");
      await p.fill("#teamInput", code);
      await p.click("#connectTeam");
      await p.waitForSelector("#ready");
      if (!process.env.FFA) await p.click("#red");
      await p.click("#ready");
    }
    await a.waitForSelector("#ready:enabled");
    await a.waitForTimeout(350);
    await a.screenshot({ path: "friends.jpg" });
    await a.click("#ready");
    await Promise.all(
      [a, c, d].map((p) =>
        p.waitForFunction(() => window.statsRoom()[0] === 0),
      ),
    );
    for(const p of [a,c,d])assert.equal(await p.evaluate(()=>mapId()),5);
    await c.evaluate(() => hitPlayer(2));
    await a.waitForTimeout(400);
    if (!process.env.FFA) {
      assert.equal((await d.evaluate(() => statsRoom()))[3], 150);
      await a.evaluate(() => hitPlayer(1));
    }
    const winner = process.env.FFA ? c : a;
    await winner.waitForFunction(() => statsRoom()[1] === 1);
    await winner.screenshot({
      path: process.env.FFA ? "solo.jpg" : "sides.jpg",
    });
    await winner.keyboard.down("Tab");
    await winner.waitForTimeout(350);
    await winner.screenshot({ path: "leader.jpg" });
    await (process.env.FFA ? d : c).waitForFunction(
      () => statsRoom()[3] === 150,
    );
    await d.close();
    await a.waitForFunction(() => statsRoom()[4] === 2);
    await Promise.all([a, c].map((p) => p.evaluate(() => lastPoint())));
    await a.evaluate(() => hitPlayer(1));
    await Promise.all(
      [a, c].map((p) =>
        p.waitForFunction(() =>
          document.querySelector("#panel").textContent.includes("XP"),
        ),
      ),
    );
    assert.deepEqual(errors, []);
    console.log("3 player scoring, respawn, leave passed");
  } finally {
    await b.close();
  }
})();
