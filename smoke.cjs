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
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await page.goto(
      process.argv[2] || pathToFileURL(resolve("docs/index.html")).href,
    );
    await page.waitForSelector("#boot", { state: "hidden", timeout: 15000 });
    const press = (k) => page.keyboard.press(k),
      click = (s) => page.click(s);
    const wait = (s, t) =>
      page.waitForFunction(
        ([s, t]) => document.querySelector(s).textContent.includes(t),
        [s, t],
        { timeout: 5000 },
      );
    await click("#suit");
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
    await click("#dyes button:nth-child(3)");
    await click("#gear");
    assert.equal(await page.locator("#items button").count(), 12);
    await click("#items button:nth-child(8)");
    await click("#lenses button:nth-child(6)");
    await wait("#gearInfo", "5×");
    await click("#reticles button:nth-child(3)");
    await click("#items button:nth-child(5)");
    await wait("#gearName", "Talon");
    await click("#items button:nth-child(1)");
    await click("#back");
    await click("#modes button:nth-child(3)");
    await click("#start");
    await page.waitForFunction(() => document.pointerLockElement);
    await page.mouse.down({ button: "right" });
    await page.waitForSelector("#cross.aim");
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
    await press("4");
    await page.mouse.down({ button: "right" });
    await page.waitForSelector("#scope", { state: "visible", timeout: 5000 });
    await page.mouse.down();
    await wait("#ammo", "5 / 6");
    await page.mouse.up();
    await page.mouse.up({ button: "right" });
    for (const [key, name] of Object.entries({
      2: "Jolt",
      3: "Comet",
      5: "Talon",
      6: "Vortex",
      7: "Solstice",
      8: "Echo",
      9: "Aurora",
      0: "Crescent",
      "-": "Orbit",
      "=": "Obsidian",
    })) {
      await press(key);
      await wait("#ammo", name);
      if (name === "Echo") {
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
    await wait("#notice", "SCAN ACTIVE");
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
      await click("#start");
      await wait("#mode", mode === 2 ? "Blitz" : "Relay Rush");
      await page.waitForTimeout(550);
      if (mode === 2) {
        await press("p");
        await click("#back");
      }
    }
    await page.mouse.down();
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
