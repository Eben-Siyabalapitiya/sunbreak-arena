const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({
    channel: "chrome",
    headless: true,
    args: ["--ignore-gpu-blocklist", "--enable-unsafe-swiftshader"],
  });
  try {
    const p = await b.newPage({ viewport: { width: 1280, height: 720 } }),
      errors = [];
    p.on("pageerror", (e) => {
      console.error(e.message);
      errors.push(e.message);
    });
    p.setDefaultTimeout(20000);
    await p.goto(process.argv[2] || "http://127.0.0.1:4173/");
    const click = (s) => p.click(s),
      shot = (s) => p.screenshot({ path: s + ".jpg", quality: 86 });
    await p.waitForSelector("#boot", { state: "hidden" });
    await click("#gear");
    assert.equal(await p.locator("#items button").count(), 10);
    for (let j = 5; j <= 10; j++)
      await click("#items button:nth-child(" + j + ")");
    await click("#back");
    for (const i of [1, 2, 0]) {
      await click("#matchSetup");
      await click("#arenas button:nth-child(" + (i + 1) + ")");
      await p.fill("#mm", "0");
      await p.fill("#ss", i === 1 ? "12" : "3");
      await p.check("#fullClock");
      if (i === 1) await shot("mapSetup");
      await click("#applyMatch");
      console.log(await p.textContent("#matchSetup"));
      await click("#start");
      await p.waitForSelector("#hud");
      if (i === 1) {
        for (const key of ["5", "6", "7", "8", "9", "0"]) {
          await p.keyboard.press(key);
          await p.waitForFunction(
            (k) =>
              document.querySelector("#ammo").dataset.a?.startsWith(k + "-"),
            (+key + 9) % 10,
          );
          await p.waitForTimeout(380);
          console.log(await p.textContent("#ammo"));
          await shot("slot" + key);
          await p.mouse.down();
          await p.waitForTimeout(80);
          await p.mouse.up();
        }
      }
      await p.keyboard.press("1");
      await p.waitForTimeout(450);
      await shot("arena" + i);
      await p.waitForSelector("#replay", { timeout: 45000 });
      await click("#back");
    }
    assert.deepEqual(errors, []);
    console.log("All maps passed");
  } finally {
    await b.close();
  }
})();
