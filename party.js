import { Peer } from "peerjs";
// Private parties of up to eight. Everyone connects to the leader, who owns
// the lobby (mode, map, teams) and referees the match.
export const MAX = 8,
  SIDE = 4;
const $ = (id) => document.getElementById(id);
const rand = () => crypto.getRandomValues(new Uint32Array(1))[0];
const prefix = "sunbreak-party-v1-";
const goals = [10, 20, 30, 50];
const el = (tag, cls, text) => {
  const o = document.createElement(tag);
  if (cls) o.className = cls;
  if (text != null) o.textContent = text;
  return o;
};
const whole = (v, max) => (Number.isInteger(v) && v >= 0 && v <= max ? v : 0);
const cleanName = (s) =>
  String(s ?? "").replace(/[^\p{L}\p{N} _.\-]/gu, "").trim().slice(0, 14) || "Player";

export function party(hooks) {
  const { modal, close, arenas } = hooks;
  let room = null;

  function stop() {
    const old = room;
    room = null;
    homeButtons();
    if (!old) return;
    clearTimeout(old.timer);
    clearInterval(old.watch);
    old.peer.destroy();
  }
  function homeButtons() {
    $("createTeam").textContent = room?.ready ? "Open party" : "Create";
    $("joinTeam").hidden = !!room?.ready;
  }
  function fail(note, from = room) {
    if (!from || room !== from) return;
    stop();
    hooks.quit();
    modal('<div class="tag">Party</div><h2>Party closed</h2><p id="why"></p>', close);
    $("why").textContent = note;
  }
  const lost =
    "Could not connect. Check the code, keep the leader's tab open and make sure both networks allow direct connections.";

  // ---- leader ----
  const count = (t) => room.players.filter((p) => p.team === t).length;
  const lobby = () => ({
    players: room.players,
    mode: room.mode,
    goal: room.goal,
    arenaId: room.arenaId,
    playing: room.playing,
  });
  function sync() {
    if (!room) return;
    if (room.host)
      for (const [id, c] of room.conns)
        if (c.open) c.send(["lobby", { ...lobby(), id }]);
    hooks.roster(room);
    render();
  }
  function add(id, name, op) {
    let label = cleanName(name),
      n = 2;
    while (room.players.some((p) => p.name === label))
      label = cleanName(name).slice(0, 11) + " " + n++;
    room.players.push({
      id,
      name: label,
      op: whole(op, 3),
      team: count(0) <= count(1) ? 0 : 1,
      wait: room.playing,
    });
  }
  function drop(id) {
    const c = room.conns.get(id);
    room.conns.delete(id);
    room.players = room.players.filter((p) => p.id !== id);
    if (c?.open) setTimeout(() => c.close(), 300);
    sync();
  }
  // Move a player across; onto a full side it needs someone to swap with.
  function move(id, team, swapWith) {
    const p = room.players.find((q) => q.id === id);
    if (!p || p.team === team || room.playing) return;
    if (count(team) >= SIDE) {
      const other = room.players.find((q) => q.id === swapWith && q.team === team);
      if (!other) return note("That side is full. Drag onto a player to swap them.");
      other.team = p.team;
    }
    p.team = team;
    note("");
    sync();
  }
  function shuffle() {
    const list = [...room.players];
    for (let i = list.length - 1; i > 0; i--) {
      const j = rand() % (i + 1);
      [list[i], list[j]] = [list[j], list[i]];
    }
    list.forEach((p, i) => (p.team = i % 2));
    sync();
  }
  function blocker() {
    if (room.playing) return "Match in progress";
    if (room.players.length < 2) return "Waiting for a friend to join";
    if (room.mode && (!count(0) || !count(1))) return "Both teams need a player";
    return "";
  }
  function begin() {
    if (!room?.host || blocker()) return;
    room.playing = true;
    for (const p of room.players) p.wait = false;
    room.round++;
    const data = { ...lobby(), round: room.round, spots: hooks.spots(room) };
    for (const [id, c] of room.conns) if (c.open) c.send(["begin", { ...data, id }]);
    room.spots = data.spots;
    hooks.begin(room);
  }
  function accept(c) {
    const owner = room;
    let id = 0,
      last = performance.now();
    c.on("data", (m) => {
      if (room !== owner || !Array.isArray(m)) return;
      c.last = last = performance.now();
      if (!id) {
        if (m[0] !== "hello") return;
        if (room.players.length >= MAX) {
          c.send(["full"]);
          return setTimeout(() => c.close(), 500);
        }
        for (id = 1; room.players.some((p) => p.id === id); ) id++;
        room.conns.set(id, c);
        add(id, m[1], m[2]);
        hooks.joined(room.players.at(-1).name);
        return sync();
      }
      if (room.conns.get(id) !== c || !room.playing || m.length > 14) return;
      if (room.players.find((p) => p.id === id)?.wait) return;
      if (m.slice(1).every((v) => Number.isFinite(v) && Math.abs(v) < 100000))
        hooks.receive(id, m);
    });
    const gone = () => {
      if (room === owner && id && room.conns.get(id) === c) drop(id);
    };
    c.on("close", gone);
    c.on("error", gone);
  }

  // ---- everyone ----
  function open(host, code) {
    stop();
    const self = (room = {
      host,
      code,
      id: 0,
      players: [],
      conns: new Map(),
      mode: 1,
      goal: 20,
      round: 0,
      arenaId: hooks.arenaId(),
      playing: false,
      ready: false,
      peer: new Peer(host ? prefix + code : prefix + "p-" + rand() + "-" + rand(), {
        secure: true,
        host: "0.peerjs.com",
        port: 443,
        config: { iceServers: [{ urls: "stun:stun.l.google.com:19302" }] },
      }),
      // Leader: to everyone (except one). Guest: to the leader.
      send(m, except) {
        if (!host) return self.conn?.open && self.conn.send(m);
        for (const [id, c] of self.conns) if (id !== except && c.open) c.send(m);
      },
    });
    show();
    self.timer = setTimeout(() => fail(lost, self), 20000);
    self.peer.on("error", (e) => {
      if (!self.ready)
        fail(e.type === "unavailable-id" ? "Code already in use. Create the party again." : lost, self);
    });
    self.peer.on("disconnected", () => {
      if (room !== self) return;
      if (!self.ready) fail(lost, self);
      else if (host) setTimeout(() => room === self && self.peer.reconnect(), 1500);
    });
    if (host) self.peer.on("connection", (c) => (room === self ? accept(c) : c.close()));
    self.peer.on("open", () => {
      if (room !== self || self.ready) return;
      const me = hooks.me();
      if (host) {
        clearTimeout(self.timer);
        self.ready = true;
        add(0, me.name, me.op);
        self.watch = setInterval(() => {
          self.send(["ping"]);
          for (const [id, c] of [...self.conns])
            if (performance.now() - c.last > 16000) drop(id);
        }, 2000);
        homeButtons();
        return sync();
      }
      const c = (self.conn = self.peer.connect(prefix + code, {
        reliable: true,
        serialization: "json",
      }));
      let last = performance.now();
      c.on("open", () => c.send(["hello", me.name, me.op]));
      c.on("data", (m) => {
        if (room !== self || !Array.isArray(m)) return;
        last = performance.now();
        if (m[0] === "full") return fail("That party already has 8 players.", self);
        if (m[0] === "kick") return fail("The party leader removed you.", self);
        if (m[0] === "lobby" || m[0] === "begin") {
          if (!read(m[1])) return;
          if (!self.ready) {
            clearTimeout(self.timer);
            self.ready = true;
            homeButtons();
            self.watch = setInterval(() => {
              if (performance.now() - last > 16000) fail("Lost the party leader.", self);
              else c.send(["ping"]);
            }, 2000);
          }
          if (m[0] === "begin") {
            self.round = m[1].round;
            self.spots = m[1].spots;
            return hooks.begin(self);
          }
          hooks.roster(self);
          return render();
        }
        if (m[0] !== "ping" && self.playing && m.slice(1).every(Number.isFinite))
          hooks.receive(0, m);
      });
      c.on("close", () => fail("The party leader left.", self));
      c.on("error", () => fail(lost, self));
    });
  }
  function read(d) {
    if (!d || !Array.isArray(d.players) || d.players.length > MAX) return false;
    room.players = d.players.map((p) => ({
      id: whole(p.id, MAX - 1),
      name: cleanName(p.name),
      op: whole(p.op, 3),
      team: whole(p.team, 1),
      wait: !!p.wait,
    }));
    room.id = whole(d.id, MAX - 1);
    room.mode = whole(d.mode, 1);
    room.goal = goals.includes(d.goal) ? d.goal : 20;
    room.arenaId = whole(d.arenaId, arenas.length - 1);
    room.playing = !!d.playing;
    return true;
  }

  // ---- lobby screen ----
  const note = (t) => $("partyNote") && ($("partyNote").textContent = t);
  function show() {
    modal(
      '<div id="party"><div class="top"><div><div class="tag">Private party</div><h2>Party lobby</h2></div>' +
        '<div class="code"><small>Party code</small><b id="number">•••• ••••</b><button id="copyTeam" hidden>Copy</button></div></div>' +
        '<div class="rules"><label>Mode<span class="seg" id="partyMode"><button data-m="0">Free for all</button><button data-m="1">Teams</button></span></label>' +
        '<label>Map<select id="partyMap"></select></label><label>Kills to win<select id="partyGoal"></select></label></div>' +
        '<div id="partySides"></div><p id="partyNote"></p>' +
        '<button class="go" id="partyStart" disabled>Connecting…</button></div>',
      () => {
        stop();
        close();
      },
    );
    $("panel").className = "wide";
    $("back").textContent = "Leave party";
    arenas.forEach((name, i) => $("partyMap").add(new Option(name, i)));
    goals.forEach((g) => $("partyGoal").add(new Option(g, g)));
    for (const b of $("partyMode").children)
      b.onclick = () => {
        if (!room?.host || room.playing) return;
        room.mode = +b.dataset.m;
        sync();
      };
    $("partyMap").onchange = (e) => {
      room.arenaId = +e.target.value;
      sync();
    };
    $("partyGoal").onchange = (e) => {
      room.goal = +e.target.value;
      sync();
    };
    $("partyStart").onclick = begin;
    $("copyTeam").onclick = async () => {
      try {
        await navigator.clipboard.writeText(room.code);
        $("copyTeam").textContent = "Copied";
      } catch {
        note("Select the code to copy it.");
      }
    };
    render();
  }
  function card(p, team) {
    const lead = room.host && !room.playing,
      row = el("div", "mate" + (p ? "" : " empty"));
    if (!p) {
      row.append(el("span", "", "Open slot"));
      return row;
    }
    row.dataset.id = p.id;
    if (p.id === room.id) row.classList.add("you");
    const name = el("span", "", p.name);
    if (p.id === 0) name.append(el("i", "", "Leader"));
    if (p.id === room.id) name.append(el("i", "", "You"));
    if (p.wait) name.append(el("i", "", "Next match"));
    row.append(name);
    if (lead && room.mode) {
      row.draggable = true;
      row.ondragstart = (e) => e.dataTransfer.setData("text/plain", p.id);
      const b = el("button", "swap", team ? "‹ Move" : "Move ›");
      b.title = "Move " + p.name + " to the other team";
      b.onclick = () => move(p.id, 1 - team);
      row.append(b);
    }
    if (lead && p.id) {
      const x = el("button", "kick", "×");
      x.title = "Remove " + p.name;
      x.onclick = () => {
        room.conns.get(p.id)?.send(["kick"]);
        drop(p.id);
      };
      row.append(x);
    }
    return row;
  }
  function render() {
    if (!room || !$("party")) return;
    const lead = room.host;
    $("number").textContent = room.code.slice(0, 4) + " " + room.code.slice(4);
    $("copyTeam").hidden = !room.ready;
    if (!room.ready) return;
    for (const b of $("partyMode").children) {
      b.classList.toggle("on", +b.dataset.m === room.mode);
      b.disabled = !lead || room.playing;
    }
    $("partyMap").value = room.arenaId;
    hooks.view?.(room.arenaId);
    $("partyGoal").value = room.goal;
    $("partyMap").disabled = $("partyGoal").disabled = !lead || room.playing;
    const box = $("partySides");
    box.replaceChildren();
    box.className = room.mode ? "sides" : "solo";
    const column = (title, list, size, team) => {
      const col = el("div", team == null ? "side" : "side side" + team),
        head = el("h3", "", title);
      head.append(el("small", "", list.length + " / " + size));
      col.append(head);
      const grid = el("div", "mates");
      for (let i = 0; i < size; i++) grid.append(card(list[i], team));
      col.append(grid);
      if (team != null && lead) {
        col.ondragover = (e) => {
          e.preventDefault();
          col.classList.add("over");
        };
        col.ondragleave = () => col.classList.remove("over");
        col.ondrop = (e) => {
          e.preventDefault();
          col.classList.remove("over");
          const on = e.target.closest(".mate")?.dataset.id;
          move(+e.dataTransfer.getData("text/plain"), team, on == null ? -1 : +on);
        };
      }
      box.append(col);
    };
    if (room.mode)
      for (const t of [0, 1])
        column("Team " + (t + 1), room.players.filter((p) => p.team === t), SIDE, t);
    else column("Players", room.players, MAX);
    if (room.mode && lead && !room.playing) {
      const b = el("button", "shuffle", "Shuffle teams");
      b.onclick = shuffle;
      box.append(b);
    }
    const why = blocker(),
      go = $("partyStart");
    go.disabled = !lead || !!why;
    go.textContent = why || (lead ? "Start match »" : "Waiting for the leader to start");
  }

  $("createTeam").onclick = () =>
    room?.ready ? show() : open(true, String(10000000 + (rand() % 90000000)));
  $("joinTeam").onclick = () => {
    modal(
      '<div class="tag">Private party</div><h2>Join a party</h2><label>Party code<input id="teamInput" inputmode="numeric" placeholder="0000 0000" maxlength="9" autocomplete="off"></label><p id="teamError"></p><button class="go" id="connectTeam">Join party</button>',
    );
    const join = () => {
      const code = $("teamInput").value.replace(/\s/g, "");
      if (/^\d{8}$/.test(code)) open(false, code);
      else $("teamError").textContent = "Enter the eight digits from the party leader.";
    };
    $("teamInput").focus();
    $("teamInput").onkeydown = (e) => e.key === "Enter" && join();
    $("connectTeam").onclick = join;
  };
  window.addEventListener("pagehide", stop);
  homeButtons();
  return {
    stop,
    show,
    // The match is over; the party stays together.
    over() {
      if (!room) return;
      room.playing = false;
      if (room.host) {
        for (const p of room.players) p.wait = false;
        sync();
      }
    },
  };
}
