const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  { pathToFileURL } = require("node:url"),
  path = require("node:path");
(async () => {
  const b = await chromium.launch({
    channel: "chrome",
    headless: true,
    args: ["--ignore-gpu-blocklist",...(process.env.UNCAPPED?["--disable-frame-rate-limit","--disable-gpu-vsync"]:[])],
  });
  try {
    const p = await b.newPage({ viewport: { width: 1366, height: 768 } }),
      errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(
      process.argv[2] || pathToFileURL(path.resolve("Play.html")).href,
    );
    const click = (s) => p.click(s);
    await p.waitForSelector("#boot", { state: "hidden" });
    await p.screenshot({ path: "field-home.jpg" });
    console.log(
      b.version(),
      await p.evaluate(() => {
        const gl = document.querySelector("#world").getContext("webgl2");
        return [
          gl.drawingBufferWidth,
          gl.drawingBufferHeight,
          gl.getParameter(
            gl.getExtension("WEBGL_debug_renderer_info")
              .UNMASKED_RENDERER_WEBGL,
          ),
        ];
      }),
    );
    for (let i = Number(process.env.FIRST_MAP||0); i < Number(process.env.LAST_MAP||5); i++) {
      if(process.env.DISTRICTS&&[1,2].includes(i))continue;
      await click("#matchSetup");
      await click("#arenas button:nth-child(" + (i + 1) + ")");
      await p.waitForTimeout(400);if (i === 4) await p.screenshot({ path: "field-menu.jpg" });
      const arena = await p.textContent("#mapTitle");
      await click("#applyMatch");
      await click("#start");
      await p.waitForSelector("#hud");
      await p.waitForSelector("#briefing",{state:"hidden"});await p.waitForTimeout(380);
      await p.mouse.down();
      await p.waitForTimeout(270);
      await p.screenshot({ path: "field-" + i + ".jpg", quality: 90 });
      const m = await p.evaluate(async () => {
        const frame = () => new Promise(requestAnimationFrame);
        let t = await frame(),
          start = t,
          frames = [];
        while (t - start < 10000) {
          let n = await frame();
          frames.push(n - t);
          t = n;
        }
        frames.sort((a, b) => a - b);
        return {
          fps: (1000 * frames.length) / (t - start),
          p95: frames[Math.floor(0.95 * frames.length)],
          frames: frames.length,
        };
      });
      console.log(arena, m);
      await p.mouse.up();
      await p.keyboard.press("p");
      await click("#back");
    }
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();
