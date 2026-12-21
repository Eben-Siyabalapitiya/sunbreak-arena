import { Peer } from "peerjs";
const $ = (id) => document.getElementById(id),
  prefix = "sunbreak-club-1-",
  random = () => crypto.getRandomValues(new Uint32Array(1))[0];
export function teams(modal, close, start, receive, quit, selectedMap, name) {
  let active;
  function stop() {
    let r = active;
    active = null;
    if (r) {
      clearInterval(r.watch);
      clearTimeout(r.timer);
      r.peer.destroy();
    }
  }
  function join(host) {
    const code = host
      ? String(10000000 + (random() % 90000000))
      : $("teamInput").value.replace(/\s/g, "");
    if (!/^\d{8}$/.test(code))
      return ($("teamError").textContent = "Enter the eight-digit room code.");
    stop();
    const peer = new Peer(host ? prefix + code : prefix + "p-" + random(), {
      secure: true,
      host: "0.peerjs.com",
      port: 443,
      config: { iceServers: [{ urls: "stun:stun.l.google.com:19302" }] },
    });
    const r = (active = {
        code,
        peer,
        host,
        arenaId: selectedMap(),
        id: 0,
        mode: 0,
        list: [],
      }),
      links = new Map();
    const clean = (s) =>
      String(s || "Vega")
        .slice(0, 15)
        .replace(/[^a-z0-9 _-]/gi, "")
        .trim() || "Vega";
    if (host) r.list.push({ id: 0, name: clean(name()), side: 0, ready: true });
    modal(
      '<div class="tag">Private match</div><div class="clubCode"><strong id="number">Connecting</strong><button hidden id="copyTeam">Copy code</button></div><div id="format"><button>Teams</button><button>Free for all</button><button>Duel</button></div><div id="sides"><button id="blue">Blue</button><button id="red">Red</button></div><div id="players"></div><p id="teamStatus">Connecting…</p><button class="go" hidden id="ready"></button>',
      () => {
        stop();
        close();
      },
    );
    $("panel").className = "club";
    $("back").textContent = "Leave room";
    function fail(msg) {
      if (active !== r) return;
      stop();
      quit();
      modal('<h2>Room closed</h2><p id="why"></p>', close);
      $("why").textContent = msg;
    }
    const error =
      "Unable to connect. Check the room code and that both networks allow WebRTC.";
    r.timer = setTimeout(() => fail(error), 20000);
    const send = (id, m) => {
      const c = links.get(id);
      if (c?.open) c.send(m);
    };
    function all(m, except) {
      for (const i of links.keys()) if (i !== except) send(i, m);
    }
    function sync() {
      if (host)
        for (const id of links.keys())
          send(id, ["lobby", id, r.mode, r.arenaId, r.list]);
      if (active !== r || r.started) return;
      const me = r.list.find((p) => p.id === r.id);
      if (!me) return;
      $("players").replaceChildren();
      for (const p of r.list) {
        const row = document.createElement("div"),
          n = document.createElement("b"),
          tag = document.createElement("span");
        n.textContent = p.name + (p.id === r.id ? "   • You" : "");
        tag.textContent = p.id === 0 ? "Host" : p.ready ? "Ready" : "Choosing";
        row.className = r.mode ? "neutral" : p.side ? "red" : "blue";
        row.append(n, tag);
        $("players").append(row);
      }
      Array.from($("format").children).forEach((b, i) => {
        b.disabled = !host || (i === 2 && r.list.length > 2);
        b.classList.toggle("on", r.mode === i);
      });
      $("sides").hidden = !!r.mode;
      $("blue").classList.toggle("on", !me.side);
      $("red").classList.toggle("on", !!me.side);
      const enough = r.list.length >= 2,
        balanced = r.mode || new Set(r.list.map((p) => p.side)).size === 2,
        ready = r.list.every((p) => p.ready);
      $("teamStatus").textContent =
        r.list.length +
        " / " +
        (r.mode === 2 ? 2 : 6) +
        "   ·   " +
        (!enough
          ? "Share your code with friends"
          : !balanced
            ? "Choose at least one player per side"
            : !ready
              ? "Waiting for players"
              : r.mode === 2
                ? "First to 5 rounds"
                : "First to 15 kills");
      $("ready").hidden = false;
      $("ready").disabled = host && !(enough && balanced && ready);
      $("ready").textContent = host
        ? "Start match"
        : me.ready
          ? "Cancel ready"
          : "Ready";
    }
    function begin() {
      r.started = true;
      r.multi = r.mode !== 2;
      start(r);
    }
    function choice(id, key, n) {
      const p = r.list.find((p) => p.id === id);
      if (!p || r.started) return;
      if (key === "side" && !r.mode && (n === 0 || n === 1)) {
        p.side = n;
        p.ready = id === 0;
      }
      if (key === "ready" && id) p.ready = !p.ready;
      sync();
    }
    Array.from($("format").children).forEach(
      (b, i) =>
        (b.onclick = () => {
          if (host) {
            r.mode = i;
            for (const p of r.list) p.ready = !p.id;
            sync();
          }
        }),
    );
    $("blue").onclick = () =>
      host ? choice(0, "side", 0) : send(0, ["side", 0]);
    $("red").onclick = () =>
      host ? choice(0, "side", 1) : send(0, ["side", 1]);
    $("ready").onclick = () => {
      if (!host) return send(0, ["ready"]);
      all(["start"]);
      begin();
    };
    r.send = (m) => all(["data", r.id, ...m]);
    r.broadcast = (m) => all(["data", -1, ...m]);
    r.watch = setInterval(() => {
      for (const [id, c] of links)
        if (c.open) {
          if (performance.now() - c.last > 20000) c.close();
          else send(id, ["ping"]);
        }
    }, 3000);
    function attach(c) {
      const id = host ? [1, 2, 3, 4, 5].find((n) => !links.has(n)) : 0;
      if (
        id === undefined ||
        r.started ||
        (host && r.mode === 2 && links.size)
      ) {
        c.on("open", () => {
          c.send(["full"]);
          setTimeout(() => c.close(), 300);
        });
        return;
      }
      links.set(id, c);
      c.on("open", () => {
        c.last = performance.now();
        if (!host) send(0, ["hello", clean(name())]);
      });
      c.on("data", (m) => {
        if (
          active !== r ||
          links.get(id) !== c ||
          !Array.isArray(m) ||
          m.length > 24
        )
          return;
        c.last = performance.now();
        if (!host && m[0] === "full")
          return fail("Room is full or already playing.");
        if (!r.started) {
          if (host && m[0] === "hello" && !r.list.some((p) => p.id === id)) {
            const side = +(
              r.list.filter((p) => !p.side).length >
              r.list.length / 2
            );
            const base = clean(m[1]);
            let display = base,
              n = 2;
            while (r.list.some((p) => p.name === display))
              display = base.slice(0, 12) + " " + n++;
            r.list.push({ id, name: display, side, ready: false });
            sync();
          } else if (host && ["side", "ready"].includes(m[0])) choice(id, ...m);
          else if (
            !host &&
            m[0] === "lobby" &&
            Array.isArray(m[4]) &&
            m[4].length <= 6 &&
            [0, 1, 2, 3, 4].includes(m[3])
          ) {
            clearTimeout(r.timer);
            r.id = m[1];
            r.mode = m[2];
            r.arenaId = m[3];
            r.list = m[4].map((p) => ({ ...p, name: clean(p.name) }));
            sync();
          } else if (!host && m[0] === "start" && r.list.length >= 2) begin();
          return;
        }
        if (
          m[0] !== "data" ||
          !m.slice(3).every((x) => Number.isFinite(x) && Math.abs(x) < 1e5)
        )
          return;
        const from = host ? id : m[1],
          packet = m.slice(2);
        if (host && r.multi && ["move", "blast", "tactic"].includes(packet[0]))
          all(["data", id, ...packet], id);
        receive(packet, from);
      });
      function drop() {
        if (active !== r || links.get(id) !== c || r.finished) return;
        links.delete(id);
        if (!host) return fail("Host disconnected.");
        r.list = r.list.filter((p) => p.id !== id);
        if (!r.started) return sync();
        if (
          !r.multi ||
          r.list.length < 2 ||
          (!r.mode && new Set(r.list.map((p) => p.side)).size < 2)
        )
          return fail("No opponents remain in this room.");
        r.broadcast(["left", 0, id]);
        receive(["left", 0, id], -1);
      }
      c.on("close", drop);
      c.on("error", drop);
    }
    peer.on("error", () => {
      if (!r.started && !links.size) fail(error);
    });
    peer.on("connection", (c) => (host ? attach(c) : c.close()));
    peer.on("open", () => {
      if (active !== r) return;
      $("number").textContent = code.slice(0, 4) + " " + code.slice(4);
      if (!host)
        return attach(
          peer.connect(prefix + code, {
            reliable: true,
            serialization: "json",
          }),
        );
      clearTimeout(r.timer);
      $("copyTeam").hidden = false;
      $("copyTeam").onclick = async () => {
        try {
          await navigator.clipboard.writeText(code);
          $("copyTeam").textContent = "Copied";
        } catch {
          $("teamStatus").textContent = "Select the code to copy it.";
        }
      };
      sync();
    });
  }
  $("createTeam").onclick = () => join(true);
  $("joinTeam").onclick = () => {
    modal(
      '<div class="tag">Private match</div><h2>Join room</h2><input id="teamInput" inputmode="numeric" placeholder="Room code" maxlength="9"><p id="teamError"></p><button class="go" id="connectTeam">Join</button>',
    );
    $("teamInput").focus();
    $("teamInput").onkeydown = (e) => {
      if (e.key === "Enter") join(false);
    };
    $("connectTeam").onclick = () => join(false);
  };
  addEventListener("pagehide", stop);
  return stop;
}
