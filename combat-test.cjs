// Development-only instrumentation. The shipped game has no test hooks.
const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("fs");
const read = (p) => fs.readFileSync(p, "utf8");
const extra = `
window.checks={
  inspect:()=>({hp,guard:duel?.guard,round:duel?.round,freeze:duel?.freeze,position:player.toArray(),rival:duel?.dest.toArray(),block:blockTime,spawns:duel?.spawns.length}),
  hit:(v)=>damage(enemies[0],v,true,"K2"),
  collect:()=>{player.copy(pickups[1].o.position);player.y=0},
  down:()=>{pitch=-1.4},
  solo:()=>{
    const check=(v,m)=>{if(!v)throw Error(m)};
    if(current.id>=3){
      const full=current.root.userData.originalDetail;
      const rays=Array.from({length:150},(_,i)=>new T.Raycaster(new V(0,1.62,14),new V(Math.sin(i*.65),Math.sin(i*2)*.38,Math.cos(i*.65)).normalize(),0,55));
      function query(target){
        const before=performance.now(),hits=rays.map(r=>r.intersectObject(target,true)[0]?.distance||-1);
        return [performance.now()-before,hits]
      }
      const [base,oldHits]=query(full),[fast,newHits]=query(current.root.userData.details);
      check(oldHits.every((v,i)=>Math.abs(v-newHits[i])<1e-5),"ray mismatch");
      console.log("150 rays (ms)",base,fast);
    }
    if(current.id===5){
      const before=enemies.map(e=>e.p.clone()),excursion=enemies.map(()=>0);
      for(const sign of [-1,1]){
        player.set(sign*12,0,sign*12.9);yaw=sign===1?0:Math.PI;vel.set(0,0,0);keys.clear();
        for(const h of [1.3,2.55]){
          ground=false;vel.y=8.42;keys.add("KeyW");
          for(let i=0;i<68;i++){if(i===37)keys.clear();step(1/90);enemies.forEach((e,n)=>excursion[n]=Math.max(excursion[n],dist(e.p,before[n])))}
          check(Math.abs(player.y-h)<.01,"gallery step "+h+" at "+player.toArray());
        }
        player.set(sign*9,0,0);for(let i=0;i<60;i++)move(player,sign*.1,0);
        check(Math.abs(player.x-sign*15)<.1,"underpass");
      }
      check(excursion.every(d=>d>.5),"stationary bot "+JSON.stringify([excursion,before,enemies.map(e=>e.p)]));
      for(let i=0;i<3;i++){
        elapsed=i*24+.1;step(.01);check(zoneIndex===i&&zone.position.x===zones[i][0]&&zone.position.z===zones[i][1],"rotation")
      }
      respawn();scatter();
    }
    check(!legsRig.g.visible,"duplicate weapon");
    for(const [x,z] of [...current.plan.bots,...current.plan.spots,...zones,current.plan.start]){
      check(walkable({x,z})&&zonePaths.every(path=>path[cell({x,z})]>=0),"unreachable "+x+","+z);
    }
    for(const axis of ['x','z'])for(const sign of [-1,1]){
      const test=new V(0,0,0);
      for(let j=0;j<350;j++)move(test,axis==='x'?sign*.18:0,axis==='z'?sign*.18:0);
      check(Math.abs(test[axis])<=limit-.38,"out of bounds");
      check(!walls.some(w=>w.low===0&&test.x>w.x1&&test.x<w.x2&&test.z>w.z1&&test.z<w.z2),"walked through cover");
    }
    hp=60;player.copy(pickups[1].o.position);suppliesTick(.01);check(stock[1]===1&&hp===60,"collect");
    startAid(1);fire=true;suppliesTick(.1);fire=false;check(!treatment&&stock[1]===1,"cancel");
    startAid(1);suppliesTick(2.95);check(hp===60,"early heal");
    suppliesTick(.06);check(hp===145&&!stock[1],"medkit");
    const pairs=spawnPairs("78340176");
    check(pairs.length>=9,"spawn count "+pairs.length);
    check(new Set(pairs.map(p=>p[0].toArray().join())).size===pairs.length,"duplicate spawns");
    for(const pair of pairs)check(pair.every(walkable)&&pair[0].distanceTo(pair[1])>=18,"spawn safety");
    for(const e of enemies)e.hp=0;
    const e=enemies[0];e.hp=100;e.root.visible=true;
    player.set(0,0,5);eye.set(0,1.62,5);
    for(const [low,y] of [[0,0],[1,0],[0,1.4]]){
      e.crouch=low;e.p.set(0,y,0);e.air=+!!y;
      pose(e,1/60,1,0,0,0);
      const d=e.head.getWorldPosition(new V()).sub(eye).normalize();
      check(pickTarget(eye,d,60)?.critical,"head "+low+"/"+y);
      check(!pickTarget(eye,d,1),"cover");
      const torso=e.body.localToWorld(new V(0,0.26,0)).sub(eye).normalize();
      check(pickTarget(eye,torso,60)?.critical===false,"torso");
      gunId=0;e.hp=100;trigger=0;dir.copy(d);shoot();check(e.hp===48,"damage "+e.hp);
    }
    check(defended(1,0,player,e.p)&&!defended(1,PI,player,e.p),"guard direction");
    check(!defended(1,0,player,new V(5,0,4))&&defended(2,0,player,new V(5,0,4)),"wide");
    gunId=9;inv=0;yaw=0;hp=150;
    for(let i=0;i<100;i++)hostile(e,new V(0,0,1),5);
    check(hp===150&&blockTime>0,"bot guard");
    staminaTick(6,true); check(!stamina && exhausted,"exhaustion");
    staminaTick(3,false);check(stamina===0,"rest");
    staminaTick(1,false);check(stamina===.25&&!exhausted,"recovery");
    e.crouch=0;e.p.set(0,0,0);e.hp=150;
    const other=enemies[1];other.hp=100;other.p.set(1.8,0,0);
    gunId=4;trigger=0;dir.set(0,-.62,-5).normalize();shoot();
    check(e.hp===150,"early explosion");effects(.16);
    check(blasts.length&&e.hp<150&&other.hp<100,"blast damage");
    return pairs.length;
  }
};`;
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
    p.on("console",m=>{if(m.text().startsWith("150 rays"))console.log(m.text())});p.on("pageerror", (e) => {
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
    const a = await page();
    for (let i = Number(process.env.FIRST_MAP||0); i < 6; i++) {
      await a.click("#matchSetup");
      await a.click("#arenas button:nth-child(" + (i + 1) + ")");
      await a.click("#applyMatch");
      await a.click("#start");
      await a.waitForSelector("#hud");
      console.log(
        "Map",
        i,
        "safe pairs",
        await a.evaluate(() => checks.solo()),
      );
      await a.keyboard.press("p");
      await a.click("#back");
    }
    if(process.env.MAPS_ONLY){assert.deepEqual(errors,[]);return}
    const c = await page();
    for (const p of [a, c]) {
      await p.click("#gear");
      await p.click('[data-item="9"]');
      await p.click("#carry button:nth-child(2)");
      await p.click("#back");
    }
    await a.click("#createTeam");
    await a.waitForSelector("#copyTeam");
    const code = await a.textContent("#number");
    await c.click("#joinTeam");
    await c.fill("#teamInput", code);
    await c.click("#connectTeam");
    const both = (fn) => Promise.all([a, c].map(fn));
    await both((p) => p.click("#ready"));
    const wait = async (r) =>
      both((p) =>
        p.waitForFunction((r) => {
          const s = checks.inspect();
          return s.round === r && s.freeze === 0;
        }, r),
      );
    const status = (p) => p.evaluate(() => checks.inspect());
    await wait(0);
    const [host, guest] = await both(status);
    assert.equal(host.spawns, guest.spawns);
    assert.deepEqual(host.position, guest.rival);
    assert.deepEqual(guest.position, host.rival);
    for (const [defender, attacker] of [
      [c, a],
      [a, c],
    ]) {
      await defender.keyboard.press("2");
      await attacker.waitForFunction(() => checks.inspect().guard === 1);
      await attacker.evaluate(() => checks.hit(52));
      await defender.waitForFunction(() => checks.inspect().block > 0);
      assert.equal((await status(defender)).hp, 150);
      await defender.keyboard.press("1");
      await attacker.waitForFunction(() => checks.inspect().guard === 0);
    }
    await c.evaluate(() => checks.hit(52));
    await a.waitForFunction(() => checks.inspect().hp === 98);
    await a.evaluate(() => checks.hit(52));
    await c.waitForFunction(() => checks.inspect().hp === 98);
    await c.evaluate(() => checks.collect());
    await c.waitForFunction(
      () => document.querySelector("#kitCount").textContent === "×1",
    );
    await c.keyboard.press("5");
    await c.waitForFunction(() => checks.inspect().hp === 150);
    await a.evaluate(() => checks.hit(190));
    await wait(1);
    const [h, g] = await both(status);
    assert.notDeepEqual(h.position, host.position);
    assert.deepEqual(h.position, g.rival);
    assert.deepEqual(g.position, h.rival);
    assert.deepEqual(errors, []);
    console.log(
      "Both shields, guest damage, synchronized random respawn passed",
    );
  } finally {
    await b.close();
  }
})();
