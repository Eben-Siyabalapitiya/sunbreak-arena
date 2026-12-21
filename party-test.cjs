// Real party test: separate browsers join one leader over PeerJS (needs internet).
// node party-test.cjs [players] [screenshot folder]
const { chromium } = require("playwright"),
  assert = require("assert");
const n = +process.argv[2] || 4,
  dir = process.argv[3];
const url = require("url").pathToFileURL(__dirname + "/Play.html").href + "?test";
(async () => {
  const b = await chromium.launch({
    channel: "chrome",
    headless: true,
    args: ["--enable-webgl", "--ignore-gpu-blocklist", "--disable-background-timer-throttling", "--disable-renderer-backgrounding"],
  });
  const errors = [],
    pages = [];
  const shot = (p, name) => dir && p.screenshot({ path: dir + "/" + name + ".jpg", type: "jpeg" });
  const info = (p) => p.evaluate(() => sbNet.info());
  const until = async (what, fn, ms = 40000) => {
    for (const end = Date.now() + ms; Date.now() < end; ) {
      if (await fn()) return console.log("ok  ", what);
      await new Promise((r) => setTimeout(r, 150));
    }
    throw Error("timed out: " + what);
  };
  async function load(i) {
    const c = await b.newContext({ viewport: { width: 960, height: 600 } }),
      p = await c.newPage();
    p.setDefaultTimeout(60000);
    p.on("pageerror", (e) => errors.push(i + ": " + e.message));
    await p.goto(url);
    await p.waitForSelector("#boot", { state: "hidden", timeout: 120000 });
    await p.evaluate((i) => {
      const s = JSON.parse(localStorage.sunbreak1 || "{}");
      s.callsign = "Player" + i;
      s.operator = i % 4;
      s.render = 0;
      localStorage.sunbreak1 = JSON.stringify(s);
    }, i);
    await p.reload();
    await p.waitForSelector("#boot", { state: "hidden", timeout: 120000 });
    pages.push(p);
    return p;
  }
  const lead = await load(0);
  await lead.click("#createTeam");
  await lead.waitForSelector("#copyTeam:not([hidden])");
  assert(await lead.isDisabled("#partyStart"), "cannot start alone");
  const code = (await lead.textContent("#number")).replace(/\s/g, "");
  for (let i = 1; i < n; i++) {
    const p = await load(i);
    await p.click("#joinTeam");
    await p.fill("#teamInput", code);
    await p.click("#connectTeam");
    await until("player " + i + " joined", async () => (await lead.locator(".mate[data-id]").count()) === i + 1);
  }
  const team = (p, t) => p.$$eval(".side" + t + " .mate[data-id]", (l) => l.map((x) => +x.dataset.id));
  const guest = pages[1];
  assert(await guest.isDisabled("#partyStart"), "guests cannot start");
  assert.equal(await guest.locator(".mate .swap").count(), 0, "guests cannot move people");
  await shot(lead, "lobbyTeams");
  await shot(guest, "lobbyGuest");
  if (n === 8) {
    assert.equal((await team(lead, 0)).length, 4);
    await lead.locator(".side0 .swap").nth(1).click();
    assert.match(await lead.textContent("#partyNote"), /full/);
    const x = (await team(lead, 0))[1], y = (await team(lead, 1))[0];
    await lead.dragAndDrop(`.mate[data-id="${x}"] span`, `.mate[data-id="${y}"] span`);
    assert((await team(lead, 1)).includes(x) && (await team(lead, 0)).includes(y), "drag swaps players");
    console.log("ok   full sides swap by dragging");
  } else {
    await lead.locator('.mate[data-id="1"] .swap').click();
    await until("move shows for guests", async () => (await team(guest, 0)).includes(1));
    await lead.locator('.mate[data-id="1"] .swap').click();
    await until("move back", async () => (await team(guest, 1)).includes(1));
  }
  const sides = [await team(lead, 0), await team(lead, 1)];
  await lead.selectOption("#partyMap", "2");
  await lead.selectOption("#partyGoal", "10");
  await lead.click("#partyStart");
  for (const p of pages) await until("in match", async () => (await info(p)).state !== "home");
  for (const p of pages) assert.equal((await info(p)).men.length, n - 1);
  const friends = (await info(lead)).men.filter((m) => m.friend).map((m) => m.id);
  assert.deepEqual(friends.sort(), sides[0].filter((i) => i).sort(), "teams match the lobby");
  await until("countdown over", async () => (await info(lead)).freeze === 0);
  await lead.waitForTimeout(1500);
  // Movement travels guest -> leader -> other guests.
  const foe = sides[1][0], foeP = pages[foe];
  const at = (await info(lead)).me;
  await foeP.evaluate(([x, z]) => sbNet.go(x, z, 0), [at[0], at[2] - 4]);
  const other = pages.find((p, i) => i && i !== foe) || lead;
  for (const p of new Set([lead, other]))
    await until("movement seen", async () => {
      const m = (await info(p)).men.find((m) => m.id === foe);
      return Math.hypot(m.at[0] - at[0], m.at[2] - at[2] + 4) < 0.4;
    });
  await lead.evaluate(([x, z]) => sbNet.go(x, z, 0), [at[0], at[2]]);
  await lead.waitForTimeout(400);
  await shot(lead, "matchLead");
  // Friendly fire is off.
  if (friends.length) {
    await lead.evaluate((id) => sbNet.hit(id), friends[0]);
    await lead.waitForTimeout(400);
    assert.equal((await info(pages[friends[0]])).hp, 150, "no friendly fire");
    console.log("ok   no friendly fire");
  }
  // Leader hits guest, guest hits leader, everyone agrees.
  await lead.evaluate((id) => sbNet.hit(id), foe);
  await until("leader's hit lands", async () => (await info(foeP)).hp === 90);
  await foeP.evaluate(() => sbNet.hit(0));
  await until("guest's hit lands", async () => (await info(lead)).hp === 90);
  await foeP.evaluate(() => sbNet.hit(0, 200));
  for (const p of pages)
    await until("kill counted", async () => {
      const i = await info(p), id = pages.indexOf(p);
      return sides[1].includes(id) ? i.score === 1 && i.enemyScore === 0 : i.enemyScore === 1 && i.score === 0;
    });
  assert((await info(lead)).dead > 0);
  await until("respawn", async () => (await info(lead)).hp === 150 && !(await info(lead)).dead);
  await foeP.keyboard.down("Tab");
  await foeP.waitForTimeout(500);
  await shot(foeP, "matchBoard");
  await foeP.keyboard.up("Tab");
  // Someone leaving mid-match disappears for everyone else.
  if (n > 3) {
    const quitter = sides[1][1];
    await pages[quitter].close();
    for (const p of [lead, foeP])
      await until("leaver removed", async () => !(await info(p)).men.some((m) => m.id === quitter), 30000);
    pages[quitter] = null;
  }
  const live = pages.filter(Boolean);
  for (let k = 1; k < 10; k++) {
    await until("leader alive", async () => (await info(foeP)).men.find((m) => m.id === 0).hp === 150);
    await foeP.waitForTimeout(1700);
    await foeP.evaluate(() => sbNet.hit(0, 200));
    await until("kill " + (k + 1), async () => (await info(foeP)).score === k + 1);
  }
  for (const p of live) await until("match ended", async () => (await info(p)).state === "end");
  assert.match(await foeP.textContent("#panel h2"), /Victory/);
  assert.match(await lead.textContent("#panel h2"), /Defeat/);
  await shot(foeP, "matchEnd");
  // Same party, second match, free for all.
  for (const p of live) await p.click("#again");
  await lead.click('#partyMode [data-m="0"]');
  await until("mode reaches guests", async () => (await foeP.locator("#partySides.solo").count()) === 1);
  await shot(lead, "lobbyFFA");
  await lead.click("#partyStart");
  for (const p of live)
    await until("second match", async () => {
      const i = await info(p);
      return i.state !== "home" && i.men.length === live.length - 1 && i.men.every((m) => !m.friend) && i.score === 0;
    });
  await shot(lead, "matchFFA");
  // The leader leaving closes the party cleanly, and bots return.
  await lead.close();
  await until("party closed", async () => /closed/i.test((await foeP.textContent("#panel h2")) || ""), 30000);
  await foeP.click("#back");
  await foeP.click("#start");
  await foeP.waitForTimeout(1500);
  const solo = await info(foeP);
  assert.deepEqual(solo.men.map((m) => m.name), ["Flint", "Nova", "Lynx", "Echo", "Vex"]);
  assert.deepEqual(errors, []);
  console.log("PARTY OK with " + n + " players");
  await b.close();
})().catch((e) => {
  console.error("FAILED", e);
  process.exit(1);
});
