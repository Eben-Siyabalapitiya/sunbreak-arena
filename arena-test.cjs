const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({
    channel: "chrome",
    args: ["--ignore-gpu-blocklist", "--enable-unsafe-swiftshader"],
  });
  try {
    const p = await b.newPage({ viewport: { width: 1366, height: 768 } }),
      errors = [];
    p.on("pageerror", (e) => {
      console.log(e.message);
      errors.push(e.message);
    });
    await p.goto(process.argv[2] || "http://127.0.0.1:4173/");
    const click = (s) => p.click(s),
      press = (s) => p.keyboard.press(s),
      shot = (s) => p.screenshot({ path: s + ".jpg", quality: 87 });
    await p.waitForSelector("#boot", { state: "hidden" });
    await shot("newHome");
    await click("#gear");
    assert.equal(await p.locator("#items button").count(), 11);
    for (const [j, i] of [
      [10, 1],
      [4, 2],
      [7, 3],
    ]) {
      await click('[data-item="' + j + '"]');
      await click("#carry button:nth-child(" + i + ")");
    }
    await click('[data-item="10"]');
    await shot("newGear");
    await click("#back");
    await click("#settings");
    await click("#quickKeys summary");
    await p.selectOption('[data-key="4"]', "G");
    await click("#back");
    await p.reload();
    await p.waitForSelector("#boot", { state: "hidden" });
    for (const i of [4, 3, 0, 1, 2]) {
      await click("#matchSetup");
      await click("#arenas button:nth-child(" + (i + 1) + ")");
      await p.fill("#mm", "0");
      await p.fill("#ss", i === 4 ? "12" : "2");
      await p.check("#fullClock");
      if (i === 4) await shot("newMap");
      await click("#applyMatch");
      console.log(await p.textContent("#matchSetup"));
      await click("#start");
      await p.waitForSelector("#hud");
      if (i === 4) {
        const held = (k) =>
          p.waitForFunction(
            (k) =>
              document.querySelector("#belt .active").textContent.includes(k),
            k,
            { timeout: 5000 },
          );
        await held("Tempest");
        await press("4");
        await held("Tempest");
        await press("3");
        await held("Falcon");
        await press("g");
        await held("Comet");
        await p.waitForTimeout(500);
        await p.evaluate(() =>
          window.onmousemove({ buttons: 1, movementX: 0, movementY: 110 }),
        );
        await p.mouse.down();
        await p.waitForTimeout(200);
        await p.mouse.up();
        await shot("newBlast");
        await press("1");
        await held("Tempest");
        await p.keyboard.down("w");
        await p.keyboard.down("Shift");
        await p.waitForFunction(
          () => document.querySelector("#runLabel").textContent === "SPRINTING",
        );
        await shot("newHUD");
        await p.keyboard.up("Shift");
        await p.keyboard.up("w");
        await p.mouse.down();
        await p.waitForTimeout(200);
        await p.mouse.up();
      }
      if (i === 3) await shot("newCourt");
      await p.waitForSelector("#replay", { timeout: 45000 });
      await click("#back");
    }
    assert.deepEqual(errors, []);
    console.log("Five maps, loadout, custom key, sprint and launcher passed");
  } finally {
    await b.close();
  }
})();
