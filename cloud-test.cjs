const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({
    channel: "chrome",
    headless: true,
    args: ["--ignore-gpu-blocklist"],
  });
  try {
    const p = await b.newPage({ viewport: { width: 1366, height: 768 } });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(12000);
    let file,
      info,
      version = 0,
      requests = [];
    await p.route("https://accounts.google.com/gsi/client", (r) =>
      r.fulfill({
        contentType: "text/javascript",
        body: 'window.google={accounts:{oauth2:{initTokenClient:o=>({requestAccessToken:()=>o.callback({access_token:"simulated",expires_in:3600,scope:o.scope})})}}}',
      }),
    );
    await p.route("https://www.googleapis.com/**", async (r) => {
      const req = r.request(),
        u = new URL(req.url()),
        method = req.method();
      requests.push(method);
      assert.equal(req.headers().authorization, "Bearer simulated");
      if (method === "GET") {
        if (u.searchParams.has("alt")) return r.fulfill({ json: file });
        assert.equal(u.searchParams.get("spaces"), "appDataFolder");
        return r.fulfill({ json: { files: info ? [info] : [] } });
      }
      if (method === "POST") {
        const payload = req.postData().split("\r\n");
        assert.deepEqual(JSON.parse(payload[3]).parents, ["appDataFolder"]);
        file = JSON.parse(payload[7]);
      } else {
        assert.equal(method, "PATCH");
        file = req.postDataJSON();
      }
      info = {
        id: "fake",
        version: String(++version),
        modifiedTime: new Date().toISOString(),
        size: JSON.stringify(file).length,
      };
      await r.fulfill({ json: info });
    });
    p.on("dialog", (d) => d.accept());
    await p.goto(process.argv[2] || "http://127.0.0.1:4173/");
    const click = (id) => p.click("#" + id);
    const wait = (s) =>
      p.waitForFunction(
        (s) => document.getElementById("driveStatus")?.textContent.includes(s),
        s,
      );
    await click("profile");
    await click("driveConnect");
    await wait("Connected");
    assert.equal(version, 0);
    await click("driveSave");
    await wait("Saved to Google");
    assert.equal(version, 1);
    const original = file.options.skin;
    await click("back");
    await p.click("#dyes button:nth-child(3)");
    await click("profile");
    await click("driveLoad");
    await wait("Cloud operator loaded");
    assert.equal(
      await p.evaluate(() => JSON.parse(localStorage.sunbreak1).skin),
      original,
    );
    await click("driveAuto");
    await wait("Autosave is on");
    await click("back");
    await p.click("#dyes button:nth-child(2)");
    await p.waitForTimeout(2600);
    assert.equal(file.options.skin, 1);
    info.version = "999";
    await click("profile");
    await click("driveSave");
    await wait("Cloud copy changed");
    assert.equal(version, 3);
    await click("driveOut");
    assert.ok(
      !(await p.evaluate(() =>
        JSON.stringify(localStorage).includes("simulated"),
      )),
    );
    assert.deepEqual(errors, []);
    console.log("Drive simulation passed", requests);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
