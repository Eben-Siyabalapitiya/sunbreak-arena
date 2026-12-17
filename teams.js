import { Peer } from "peerjs";
const $ = (id) => document.getElementById(id);
const rand = () => crypto.getRandomValues(new Uint32Array(1))[0];
const prefix = "sunbreak-duel-v3-";
export function teams(modal, close, start, receive, quit, selectedMap) {
  let active = null;
  function stop() {
    const old = active;
    active = null;
    if (!old) return;
    clearTimeout(old.timer);
    clearInterval(old.watch);
    old.peer.destroy();
  }
  function join(host) {
    const code = host
      ? String(10000000 + (rand() % 90000000))
      : $("teamInput").value.replace(/\s/g, "");
    if (!/^\d{8}$/.test(code)) {
      $("teamError").textContent = "Enter the eight digits from your friend.";
      return;
    }
    stop();
    const room = (active = {
      host,
      arenaId: selectedMap(),
      code,
      peer: new Peer(
        host ? prefix + code : prefix + "p-" + rand() + "-" + rand(),
        {
          secure: true,
          host: "0.peerjs.com",
          port: 443,
          config: { iceServers: [{ urls: "stun:stun.l.google.com:19302" }] },
        },
      ),
    });
    const peer = room.peer;
    modal(
      '<div class="tag">Private duel / First to 5</div><h2>' +
        (host ? "Create team" : "Join team") +
        '</h2><div id="number">•••• ••••</div><p id="teamStatus">Connecting…</p><button hidden id="copyTeam">Copy number</button><button class="go" hidden id="ready">Ready to play</button>',
      () => {
        stop();
        close();
      },
    );
    const status = (t) => {
      if (active === room && $("teamStatus")) $("teamStatus").textContent = t;
    };
    function fail(note) {
      if (active !== room) return;
      stop();
      quit();
      modal(
        '<h2>Team closed</h2><p id="why"></p><button id="again">Try again</button>',
        close,
      );
      $("why").textContent = note;
      $("again").onclick = () => join(host);
      if (!host) $("again").onclick = () => $("joinTeam").click();
    }
    const network =
      "Could not connect. Check the number, keep the host tab open and make sure both networks allow WebRTC.";
    room.timer = setTimeout(() => fail(network), 20000);
    peer.on("error", (err) => {
      if (!room.conn?.open)
        fail(
          err.type === "unavailable-id"
            ? "Number in use. Create another team."
            : network,
        );
    });
    peer.on("disconnected", () => {
      if (!room.conn?.open) fail(network);
    });
    room.send = (m) => {
      if (room.conn?.open) room.conn.send(m);
    };
    function begin() {
      if (room.started || !room.here || !room.there) return;
      room.started = true;
      start(room);
    }
    function attach(c) {
      if (active !== room || room.conn || !c) return c?.close();
      room.conn = c;
      c.on("open", () => {
        if (active !== room) return c.close();
        clearTimeout(room.timer);
        room.last = performance.now();
        room.watch = setInterval(() => {
          if (performance.now() - room.last > 16000)
            fail("Your friend disconnected.");
          else room.send(["ping"]);
        }, 2000);
        status("2 / 2 connected · Both players press Ready.");
        $("ready").hidden = false;
        $("ready").onclick = () => {
          room.here = true;
          $("ready").disabled = true;
          status("Waiting for your friend to press Ready…");
          room.send(["ready", room.arenaId]);
          begin();
        };
      });
      c.on("data", (m) => {
        if (active !== room || !Array.isArray(m) || m.length > 18) return;
        room.last = performance.now();
        if (m[0] === "ready") {
          if (!host) room.arenaId = [0, 1, 2, 3, 4].includes(m[1]) ? m[1] : 0;
          room.there = true;
          begin();
        } else if (
          room.started &&
          m.slice(1).every((v) => Number.isFinite(v) && Math.abs(v) < 100000)
        )
          receive(m);
      });
      c.on("close", () => fail("Your friend left the team."));
      c.on("error", () => fail(network));
    }
    peer.on("connection", (c) => (host ? attach(c) : c.close()));
    peer.on("open", () => {
      if (active !== room) return;
      $("number").textContent = code.slice(0, 4) + " " + code.slice(4);
      if (host) {
        clearTimeout(room.timer);
        status(
          "1 / 2 · Give this number to one friend you trust. Keep this tab open.",
        );
        $("copyTeam").hidden = false;
        $("copyTeam").onclick = async () => {
          try {
            await navigator.clipboard.writeText(code);
            $("copyTeam").textContent = "Copied";
          } catch {
            status("Select the number above to copy it.");
          }
        };
      } else {
        status("Joining your friend…");
        attach(
          peer.connect(prefix + code, {
            reliable: true,
            serialization: "json",
          }),
        );
      }
    });
  }
  $("createTeam").onclick = () => join(true);
  $("joinTeam").onclick = () => {
    modal(
      '<div class="tag">Private duel / 1v1</div><h2>Join team</h2><label>Team number<input id="teamInput" inputmode="numeric" placeholder="0000 0000" maxlength="9" autocomplete="off"></label><p id="teamError"></p><button class="go" id="connectTeam">Join team</button>',
    );
    $("teamInput").focus();
    $("teamInput").onkeydown = (e) => {
      if (e.key === "Enter") join(false);
    };
    $("connectTeam").onclick = () => join(false);
  };
  window.addEventListener("pagehide", stop);
  return stop;
}
