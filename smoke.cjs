const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const { resolve } = require("node:path");

async function test() {
  const browser = await chromium.launch({
    channel: "chrome",
    headless: true,
    args: [
      "--enable-webgl",
      "--ignore-gpu-blocklist",
      "--enable-unsafe-swiftshader",
    ],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1366, height: 768 },
    });
    const errors = [];
    page.on("pageerror", (e) => {
      console.error(e.stack?.slice(0, 300));
      errors.push(e.message);
    });
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    page.setDefaultTimeout(15000);
    await page.goto(
      process.argv[2] || pathToFileURL(resolve("docs/index.html")).href,
    );
    await page.waitForSelector("#boot", { state: "hidden", timeout: 15000 });
    const capture = async (name) => {
      if (!process.env.STAGE) return;
      require("fs").mkdirSync("milestones", { recursive: true });
      await page.waitForTimeout(240);
      await page.screenshot({
        path: "milestones/" + process.env.STAGE + "-" + name + ".jpg",
        quality: 92,
      });
    };
    await capture("menu");
    const press = (k) => page.keyboard.press(k),
      click = (s) => page.click(s);
    const wait = (s, t) =>
      page.waitForFunction(
        ([s, t]) => document.querySelector(s).textContent.includes(t),
        [s, t],
        { timeout: 5000 },
      );
    await click("#suit");
    await click("#customFace summary");
    await click("#bodyMode");
    await page.locator("#shoulders").press("End");
    assert.equal(await page.inputValue("#shoulders"), "132");
    await click("#resetBody");
    assert.equal(await page.inputValue("#shoulders"), "100");
    await click("#faceMode");
    for (let i = 2; i <= 5; i++)
      await click("#poses button:nth-child(" + i + ")");
    await click("#lockerBack");
    await click("#settings");
    for (const id of [
      "sense",
      "adsSense",
      "scopeSense",
      "motion",
      "fps",
      "toggleC",
    ])
      await page.waitForSelector("#" + id);
    await click("#fps");
    await click("#fps");
    await page.selectOption("#quality", { index: 0 });
    await page.selectOption("#quality", { index: 1 });
    await click("#back");
    await click("#suit");
    await click("#dyes button:nth-child(3)");
    await click("#lockerBack");
    await click("#gear");
    assert.equal(await page.locator("#classes button").count(), 9);
    await click("#classes button:nth-child(5)");
    await click('[data-item="3"]');
    await page.evaluate(() => document.querySelector("#equip:not(:disabled)")?.click());
    await click("#lenses button:nth-child(6)");
    await wait("#gearInfo", "5×");
    await click("#reticleBox summary");
    await click("#reticles button:nth-child(3)");
    await click("#classes button:nth-child(2)");
    await click('[data-item="1"]');
    await wait("#gearName", "Vanta-9");
    await click("#classes button:nth-child(1)");
    await click('[data-item="0"]');
    await click("#back");
    await click("#modes button:nth-child(3)");
    await click("#start");
    await page.waitForFunction(() => document.pointerLockElement);
    await page.mouse.down({ button: "right" });
    await page.waitForSelector("#cross.aim");
    if (+process.env.STAGE >= 7) {
      await page.waitForSelector("#briefing", { state: "hidden" });
      await capture("aim");
    }
    await page.mouse.down();
    await wait("#feed", "Flint");
    await page.mouse.up();
    await page.mouse.up({ button: "right" });
    await press("r");
    await wait("#notice", "RELOADING");
    await wait("#ammo", "30 / 30");
    await press("t");
    await wait("#status", "Stop runners");
    await press("v");
    await page.waitForTimeout(480);
    await press("3");
    await page.mouse.down({ button: "right" });
    await page.waitForSelector("#scope", { state: "visible", timeout: 5000 });
    await page.mouse.down();
    await wait("#ammo", "9 / 10");
    await page.mouse.up();
    await page.mouse.up({ button: "right" });
    for (const [key, name] of Object.entries({
      3: "Warden",
      4: "Tanto",
    })) {
      await press(key);
      await wait("#ammo", name);
      if (name === "Warden") {
        await page.mouse.down({ button: "right" });
        await page.waitForSelector("#scope.optic5", {
          state: "visible",
          timeout: 5000,
        });
        await page.mouse.up({ button: "right" });
      }
    }
    await press("1");
    await page.keyboard.down("c");
    await wait("#posture", "Crouched");
    await page.keyboard.up("c");
    await page.keyboard.down("Shift");
    await page.keyboard.down("w");
    await wait("#posture", "Sprint");
    await page.mouse.down({ button: "right" });
    await page.waitForSelector("#cross.aim");
    await page.mouse.up({ button: "right" });
    await page.keyboard.up("w");
    await page.keyboard.up("Shift");
    await press("q");
    await wait("#feed", "Flashbang");
    await press("e");
    await press("f");
    await press("Space");
    await wait("#posture", "Airborne");
    await press("p");
    await click("#resume");
    await page.waitForFunction(() => document.pointerLockElement);
    await press("p");
    await click("#back");
    for (let mode of [2, 1]) {
      await click("#modes button:nth-child(" + mode + ")");
      if (mode === 1) {
        await click("#matchSetup");
        await page.fill("#mm", "0");
        await page.fill("#ss", "15");
        await page.check("#fullClock");
        await click("#applyMatch");
      }
      await click("#start");
      await wait("#mode", mode === 2 ? "Team Deathmatch" : "Hardpoint");
      await page.waitForTimeout(550);
      await page.waitForSelector("#briefing", { state: "hidden" });
      if (mode === 2) {
        await press("p");
        await click("#back");
      }
    }
    await page.mouse.down();
    await capture("play");
    await page.keyboard.down("Tab");
    await page.waitForSelector("#standings");
    await capture("scores");
    await page.keyboard.up("Tab");
    const metrics = await page.evaluate(async () => {
      const gl = document.querySelector("canvas").getContext("webgl2");
      const gpu = gl.getParameter(
        gl.getExtension("WEBGL_debug_renderer_info").UNMASKED_RENDERER_WEBGL,
      );
      let last = await new Promise(requestAnimationFrame),
        start = last,
        frames = [];
      while (last - start < 10000) {
        const t = await new Promise(requestAnimationFrame);
        frames.push(t - last);
        last = t;
      }
      frames.sort((a, b) => a - b);
      return {
        gpu,
        frames: frames.length,
        duration: last - start,
        fps: (frames.length * 1000) / (last - start),
        p95: frames[Math.floor(0.95 * frames.length)],
      };
    });
    console.log(browser.version(), metrics);
    await page.mouse.up();
    await page.waitForSelector("#replay");
    await wait("#panel", "XP");
    await capture("results");
    assert.deepEqual(errors, []);
    console.log("Smoke checks passed");
  } finally {
    await browser.close();
  }
}
test().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
