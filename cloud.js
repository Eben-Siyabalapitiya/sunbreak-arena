// Public web client. Google tokens are kept in memory only.
const CLIENT =
  "1055980196131-olnj9gat7albfcui82mpfcqf0ulmvb35.apps.googleusercontent.com";
const SCOPE = "https://www.googleapis.com/auth/drive.appdata";
const FILE = "sunbreak-v1.json";
const API = "https://www.googleapis.com/drive/v3/files";
const UPLOAD = "https://www.googleapis.com/upload/drive/v3/files";
const hosted = [
  "https://eben-siyabalapitiya.github.io",
  "http://127.0.0.1:4173",
].includes(location.origin);
let script;
function identity() {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  return (script ??= new Promise((ok, fail) => {
    const el = document.createElement("script");
    el.src = "https://accounts.google.com/gsi/client";
    el.onload = ok;
    el.onerror = () => {
      script = null;
      el.remove();
      fail();
    };
    document.head.append(el);
  }));
}
export function cloud(snapshot, restore) {
  let root,
    token = "",
    expires = 0,
    known = null,
    checked = false,
    busy = false,
    auto = false,
    timer,
    dirty = false,
    note = "",
    expiry,
    clientReady = false;
  const field = (id) => root?.querySelector("#" + id);
  function render() {
    if (!root?.isConnected) return;
    const connected = !!token;
    field("driveStatus").textContent =
      note ||
      (connected
        ? "Connected to Google Drive."
        : "Save your character, fitted images, gear, settings and best score in your Google Drive. Only Sunbreak’s app folder is requested.");
    field("driveConnect").hidden = connected;
    field("driveConnect").disabled = busy || !clientReady;
    field("driveControls").hidden = !connected;
    field("driveSave").disabled = busy || !checked;
    field("driveLoad").disabled = busy || !known;
    field("driveAuto").disabled = busy || !checked;
    field("driveAuto").checked = auto;
    field("driveOut").disabled = busy;
    field("driveTime").textContent = known
      ? "Cloud copy · " + new Date(known.modifiedTime).toLocaleString()
      : checked
        ? "No cloud copy yet"
        : "";
  }
  function disconnect(msg) {
    token = "";
    expires = 0;
    known = null;
    checked = auto = dirty = false;
    clearTimeout(timer);
    clearTimeout(expiry);
    note = msg;
    render();
  }
  async function request(url, options = {}) {
    if (!token || Date.now() >= expires) throw Error("auth");
    const r = await fetch(url, {
      ...options,
      headers: { ...options.headers, Authorization: "Bearer " + token },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(25000),
    });
    if (r.status === 401) throw Error("auth");
    if (!r.ok) throw Error("drive");
    return r.json();
  }
  async function latest() {
    const params = new URLSearchParams({
      spaces: "appDataFolder",
      q: "name = '" + FILE + "' and trashed = false",
      orderBy: "modifiedTime desc",
      fields: "files(id,modifiedTime,version,size)",
      pageSize: "1",
    });
    return (await request(API + "?" + params)).files?.[0] || null;
  }
  async function run(fn) {
    if (busy) return;
    busy = true;
    render();
    try {
      await fn();
    } catch (e) {
      auto = false;
      if (e.message === "auth")
        disconnect("Session expired. Reconnect to Google Drive.");
      else
        note =
          e.message === "invalid"
            ? "Couldn’t read this save. Your local operator is unchanged."
            : "Drive request failed. Check your connection and reconnect to retry.";
    } finally {
      busy = false;
      render();
      if (auto && dirty) change();
    }
  }
  function change() {
    if (!auto) return;
    dirty = true;
    clearTimeout(timer);
    timer = setTimeout(() => write(false), 1800);
  }
  async function write(manual) {
    if (!checked || (!manual && !auto) || busy) return;
    if (
      manual &&
      known &&
      !confirm(
        "Replace the cloud save with this operator, including fitted images and settings?",
      )
    )
      return;
    await run(async () => {
      dirty = false;
      note = "Checking cloud copy…";
      render();
      const current = await latest();
      if (current?.id !== known?.id || current?.version !== known?.version) {
        known = current;
        auto = false;
        note =
          "Cloud copy changed. Autosave stopped. Load that copy or explicitly save over it.";
        return;
      }
      const json = JSON.stringify(snapshot());
      const fields = "&fields=id,modifiedTime,version,size";
      note = "Saving to Drive…";
      render();
      if (known) {
        known = await request(
          UPLOAD +
            "/" +
            encodeURIComponent(known.id) +
            "?uploadType=media" +
            fields,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: json,
          },
        );
      } else {
        const boundary = "sunbreak_" + crypto.randomUUID();
        const body =
          "--" +
          boundary +
          "\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n" +
          JSON.stringify({
            name: FILE,
            parents: ["appDataFolder"],
            mimeType: "application/json",
          }) +
          "\r\n--" +
          boundary +
          "\r\nContent-Type: application/json\r\n\r\n" +
          json +
          "\r\n--" +
          boundary +
          "--\r\n";
        known = await request(UPLOAD + "?uploadType=multipart" + fields, {
          method: "POST",
          headers: {
            "Content-Type": "multipart/related; boundary=" + boundary,
          },
          body,
        });
      }
      note = auto
        ? "Saved to Drive. Autosave is on for this session."
        : "Saved to Google Drive.";
    });
  }
  function connect() {
    if (busy) return;
    busy = true;
    note = "Choose your Google account…";
    render();
    const fail = () => {
      busy = false;
      disconnect(
        "Connection cancelled or unavailable. Allow Google pop-ups and try again.",
      );
    };
    try {
      google.accounts.oauth2
        .initTokenClient({
          client_id: CLIENT,
          scope: SCOPE,
          include_granted_scopes: false,
          prompt: "select_account",
          error_callback: fail,
          callback: (r) => {
            if (!r.access_token || !r.scope?.split(" ").includes(SCOPE))
              return fail();
            token = r.access_token;
            expires = Date.now() + Number(r.expires_in) * 1000;
            expiry = setTimeout(
              () =>
                disconnect(
                  "Google session expired. Connect again to continue.",
                ),
              Math.max(0, expires - Date.now()),
            );
            busy = false;
            note = "Checking for a saved operator…";
            run(async () => {
              known = await latest();
              checked = true;
              note = known
                ? "Connected. Choose which copy to use."
                : "Connected. Save your current operator when ready.";
            });
          },
        })
        .requestAccessToken();
    } catch {
      fail();
    }
  }
  function mount(el) {
    root = el;
    if (!hosted) {
      el.innerHTML =
        '<p>Google Drive saves are available in the <a style="color:var(--acid)" href="https://eben-siyabalapitiya.github.io/sunbreak-arena/" target="_blank" rel="noopener">online game</a>. Transfer your operator using a backup.</p>';
      return;
    }
    el.innerHTML =
      '<div class="tag">Google Drive · Testing &nbsp; <a style="color:inherit;text-decoration:underline" href="./privacy.html" target="_blank" rel="noopener">Privacy</a></div><p id="driveStatus" role="status"></p><button id="driveConnect" style="width:100%;background:white;color:#202124;text-transform:none">Connect Google Drive</button><div id="driveControls" hidden><small id="driveTime"></small><div class="teamBtns"><button id="driveSave">Save to Drive</button><button id="driveLoad">Load from Drive</button></div><label class="line"><input type="checkbox" id="driveAuto">Autosave during this session</label><button id="driveOut">Disconnect</button></div>';
    field("driveConnect").onclick = connect;
    field("driveOut").onclick = () =>
      disconnect("Disconnected. Your cloud copy stays in Drive.");
    field("driveAuto").onchange = (e) => {
      auto = e.target.checked;
      if (
        auto &&
        !confirm(
          "Save this character, fitted images and settings to Drive now and after changes this session? This replaces any existing cloud copy.",
        )
      )
        auto = false;
      clearTimeout(timer);
      dirty = false;
      if (auto) write(false);
      else note = "Cloud autosave off.";
      render();
    };
    field("driveSave").onclick = () => write(true);
    field("driveLoad").onclick = () => {
      if (
        !known ||
        !confirm(
          "Load from Drive? This replaces the current character, settings and any enabled browser save.",
        )
      )
        return;
      auto = dirty = false;
      clearTimeout(timer);
      run(async () => {
        known = await latest();
        if (!known || Number(known.size) > 8000000) throw Error("invalid");
        const data = await request(
          API + "/" + encodeURIComponent(known.id) + "?alt=media",
        );
        if (!el.isConnected || document.getElementById("dialog").hidden) {
          note = "Load cancelled. Reopen Profile and try again.";
          return;
        }
        try {
          await restore(
            data,
            () => el.isConnected && !document.getElementById("dialog").hidden,
          );
        } catch {
          throw Error("invalid");
        }
        note = "Cloud operator loaded. Autosave is off.";
      });
    };
    render();
    identity()
      .then(() => {
        clientReady = true;
        render();
      })
      .catch(() => {
        note = "Google didn’t load. Check your connection and reopen Profile.";
        render();
      });
  }
  return { mount, change };
}
