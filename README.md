# Sunbreak

[Play in your browser](https://eben-siyabalapitiya.github.io/sunbreak-arena/)

A desktop arcade FPS with three arenas, solo matches against five bots and private online parties of up to eight.

Open **docs/index.html** directly in a WebGL 2 desktop browser, choose a finish and starting item, then click **Deploy**. The game captures the mouse during play. Use a keyboard and mouse. Progress and preferences are local to this browser.

## Map and time

Choose **Map & time** below the lobby title. Dustline has sandstone alleys and a domed market square. Frostport has long open lanes between snowy shipping containers. Blackout has connected rooftop heights and a rain-slick courtyard. Your choice is saved in this browser. Set minutes and seconds for Hardpoint or Team Deathmatch. Check **Ignore score limits** for a full timed match. With that checked, 00:00 gives endless play. Practice stays unlimited. The party leader chooses the online map.

In **Loadouts**, click an item and then its slot. Slots 1 and 2 hold two different guns or a gun and Bastion. Slot 3 holds a knife or axe. Assign extra keys in **Settings → Weapon shortcuts**. Comet explodes on impact, damaging nearby rivals within 4.6 m with a clear line to the blast. Bastion automatically blocks frontal shots in bot matches and online. Hold right click to widen the guard. Melee and frag grenades bypass it. Direct firearm headshots deal double damage. Online respawns are placed away from living opponents. Models adapted in scale, orientation and palette from [Weapon Pack of 10/100 Part 7](https://sketchfab.com/3d-models/weapon-pack-of-10100-part-7-5df895ad4114498d89775a226ee51c3b) by OBUR Games under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

## Play with a friend

Choose **Create team** and give the eight-digit number to one trusted friend. They choose **Join team** and enter it. Both players click **Ready to play**. Click the arena to capture the mouse if needed. First to five points wins. The match continues while the menu is open. Closing the host tab ends the room.

Duels use [PeerJS](https://peerjs.com/client/getting-started) with public signaling and a direct WebRTC connection. Players may learn each other’s network address. Restricted networks may prevent a connection. Each player sees a standard rival. The connection carries game events and position updates without sharing personal images. This is a casual peer-hosted mode that trusts hit reports.

## Saving a operator

**Profile → Save character here** remembers the fitted character on this browser, including the face texture, mesh and outfit panels. Character autosave starts after you choose this option. Avoid it on shared computers. Delete the saved character and reload to clear the appearance. Game preferences are automatically stored separately.

**Download backup** saves a private .sunbreak file with the fitted appearance, settings, loadout and best score. Use **Load backup** on a second device. The backup is unencrypted. Keep it private.

### Google Drive saves

On the hosted game, use **Profile → Connect Google Drive**. During testing only accounts on the project's tester list can connect. Sign in, then choose **Load from Drive** to restore an existing operator or **Save to Drive** to store the current one. Connecting alone never uploads your character. Keep a backup before replacing either copy.

**Autosave during this session** saves the current operator immediately and updates it after changes. It stops if another device has changed the cloud copy. Reconnect after reloading or when the Google session expires. **Disconnect** clears the in-memory session. It leaves the save in Google Drive.

The game requests only [Drive app data](https://developers.google.com/workspace/drive/api/guides/appdata). The private save includes fitted face geometry, image textures, clothing, settings, gear and best score. Original image files and account tokens are excluded. Only save images you have permission to use. The game does not send this data to your opponent. To remove cloud data, manage Sunbreak's hidden data in Google Drive settings. The offline build supports local saves and backup transfer.

Run `node cloud-test.cjs` with the local server on port 4173 to exercise cloud saves against simulated Google responses.


## Character and armory

Open **Operators** to rotate Vega and preview five poses in motion. Look down during play to see your legs. The first-person gloves, boots and body use separate animation controls. [Design notes](DESIGN.md) describe the animation and lighting references.

**Loadouts** holds six guns, a shield, three knives and an axe. Choose a finish for each or let it follow the suit. Each ranged item remembers its own optic from 1.25× to 5×. The reticle shape and color apply across all optics. **Settings** includes separate mouse, aim and scope adjustments, camera motion, field of view, quality, volume, toggle crouch and the FPS counter.

### Fit a local photo

Go to **Operators → Face mask → Use a photo** and select a single, front-facing portrait in JPEG, PNG or WebP format up to 20 MB. Use your own image or ask the other person first. For the best fit, use even lighting, a neutral expression and a clear view of both eyes. Drag the operator to check the profile. Adjust width and depth, then switch between **Full body** and **Close-up**. During matches the custom operator appears next to health on desktop screens wider than 960 pixels.

For a complete fit, choose **Operators → Full body → Fit body**. Include your shoes. The game estimates proportions from the outline of clothing and the relative positions of joints. It tries to fit the face from the same image. You can replace the face separately with a close-up. Four sliders adjust the build even without a photo. **Clear full body and face** removes the fitted appearance. Full body samples your visible top, sleeves, pants and shoes and wraps those panels around animated clothing. Use a fully clothed, front-facing picture with your arms slightly apart. Sides, hair and the back are approximate. First-person hands still wear game gloves. **Face mask** switches back to the original equipment. You can switch between these looks at any time. Collision size, movement and camera height in matches stay the same for all builds.

The fitting step runs in your browser. Photo fitting runs locally. The original files stay on your device. Saving to Drive uploads fitted images and geometry. See the profile options above for saving or clearing a fitted character. On the hosted version the first fit requests the game’s static model package from this site. The standalone Play.html includes that package. Use a recent browser with WebGL 2, WebAssembly SIMD and gzip decompression.

A single picture gives approximate depth. Face mask keeps the helmet, suit and body. Hair, hidden features and the back of the head cannot be reconstructed from a front view.

## Match rules

- **Hardpoint** rotates between three capture zones every 24 seconds. Stand inside an uncontested pad for 2 points a second. Each kill adds 2 points. The opposing team scores by holding the pad. First to 60 wins.
- **Team Deathmatch** gives you eight lives to score 20 kills.
- **Practice** has passive opponents and no score limit. Press T to toggle running and jumping.

Flashbangs disrupt vision and smoke blocks bot sight. Frag grenades burst on impact. Walk over supplies to store them, even at full health. Press 4 for a wrap (+35 HP in 1.5 seconds) or 5 for a medkit (+85 HP in 3 seconds). Firing or changing weapons cancels use and keeps the item. Carry up to four wraps and two medkits. Six supplies spawn per match and reappear at random open spots after 12–21 seconds. Every third kill in a streak resets equipment cooldowns and grants five seconds of rapid fire.

| Input | Action |
| --- | --- |
| WASD, Space | Move, jump |
| Mouse | Look |
| Left, right mouse | Fire, aim. Hold both to fire while aiming |
| 1, 2, 3 or wheel | Switch equipment |
| R | Reload the fictional flux pack, even at full charge |
| Shift | Sprint for up to six seconds. After three seconds of rest, stamina refills over four seconds |
| F | Smoke grenade |
| Tab | Hold for scoreboard |
| C or Ctrl | Crouch |
| V | Inspect equipment |
| T | Toggle moving opponents in Practice |
| Q, E | Flashbang, frag grenade |
| P or Escape | Pause and release mouse |

Try the stepped ventilation units on Blackout to reach the roofs.

## Build and check

Run `node previews.cjs` to render the comparison JPGs and refresh the three picker pictures before building. Run `node bench-arenas.cjs` for a 10-second firing sample per arena and `node combat-test.cjs` for navigation, items, and hit detection. Run `node party-test.cjs 8` for a full online party test with eight browsers. It requires access to PeerJS.

Use Node.js and npm. Run `npm ci` then `npm run build`. Play.html contains the whole game in one file. The hosted docs/index.html loads docs/portrait-data.js on first photo fit and docs/body-data.js on first body fit. The docs directory is served by GitHub Pages from main. No server is needed locally. For local HTTP testing, run `python -m http.server 4173 --bind 127.0.0.1 --directory docs`.

Run `npm test` with Chrome installed for a Playwright smoke test and ten-second animation frame sample. To run it against the hosted version use `npm test -- https://eben-siyabalapitiya.github.io/sunbreak-arena/`. Frame timings depend on the browser, display refresh rate and hardware.

- **game.js** runs menus, inputs, camera, matches, bot navigation, effects and audio.
- **art.js** builds and batches equipment geometry.
- **motion.js** and **glove.js** build and animate the first-person gloves, sleeves and flux pack.
- **portrait.js** fits a local face, texture and blinking eyelids to Vega.
- **runner.js** builds the competitors and solves elbow, knee and foot positions.
- **surface.js** configures the environment, surface maps and procedural finishes.
- **world.js** builds the three arenas and defines their collision bounds.
- **shell.html** and **ui.css** define the menu and HUD.
- **build.cjs** bundles the game and embeds fonts and third-party notices.

Built with Three.js, Space Grotesk and Barlow Condensed. Their licenses are included in the standalone HTML.


## Art credits

The three bundled HDR panoramas and six sets of diffuse, normal and roughness textures are [CC0 assets from Poly Haven](assets/arenas/SOURCES.md). The standalone build embeds them for offline play.

Photo fitting uses [MediaPipe Tasks Vision](https://github.com/google-ai-edge/mediapipe) by Google LLC and the [Pose Landmarker Lite model](https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task) and the [Face Landmarker model](https://developers.google.com/edge/mediapipe/solutions/vision/face_landmarker). See the [Apache 2.0 license](assets/MediaPipe-LICENSE). The build compresses the WebAssembly runtime, loader and [original v1 model](https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task) for local use.

## Progress and media

Finish a bot match or online match to earn 75 XP plus 35 per kill, 15 per headshot and 125 for a win. Every 500 XP adds a level. Levels 2, 3 and 4 unlock Abyss, the Prism optic and Gilded. Accuracy counts trigger rounds that hit at least one opponent. Practice is unranked. Team Deathmatch is a solo challenge against five bots.

[Audio credits](assets/audio/CREDITS.md) cover the CC0 sources. Click or press a key to enable browser audio. Native and Ultra run screen-space ambient shading, highlight bloom, colour grading and FXAA. Fast disables these passes.

The default operator uses Mixamo Vanguard and motion clips from the [Three.js Soldier example](https://threejs.org/examples/webgl_animation_skinning_blending.html). The build uses curl to cache a verified copy on the first build. The source model is excluded from version control. Keep it embedded in the game. Photo-based avatars retain the custom fitting rig.
