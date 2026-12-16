# Sunbreak

[Play in your browser](https://eben-siyabalapitiya.github.io/sunbreak-arena/)

A single-player desktop arcade FPS against five animated competitors on a coastal solar station. The arena, pilots, equipment, effects and sounds are generated locally. There are no accounts, external asset requests or online multiplayer services.

Open **docs/index.html** directly in a WebGL 2 desktop browser, choose a finish and starting item, then click **Deploy**. The game captures the mouse during play. Use a keyboard and mouse. Progress and preferences are local to this browser.

## Match rules

- **Relay Rush** rotates between three relay pads every 24 seconds. Stand inside an uncontested pad for 2 points a second. Each knockout adds 2 points. The opposing team scores by holding the pad. First to 60 wins.
- **Blitz** gives you eight lives to score 20 knockouts.
- **Practice** has passive opponents and no score limit. Press T to toggle running and jumping.

Scan reveals opponents for 4.5 seconds. Shock orbs burst on impact. Green crosses restore 60 health. Health regenerates after four seconds without damage. Every third knockout in a streak resets ability cooldowns and grants five seconds of Overdrive.

| Input | Action |
| --- | --- |
| WASD, Space | Move, jump |
| Mouse | Look |
| Left, right mouse | Fire, aim. Hold both to fire while aiming |
| 1–5 or wheel | Switch equipment |
| R | Reload the fictional flux pack, even at full charge |
| Shift | Tap to dash, hold while moving forward to sprint |
| V | Inspect equipment |
| T | Toggle moving opponents in Practice |
| Q, E | Scan, shock orb |
| P or Escape | Pause and release mouse |

## Build and check

Use Node.js and npm. Run `npm ci` then `npm run build`. The standalone Play.html and docs/index.html are identical. The docs directory is served by GitHub Pages from main. No server is needed locally. For local HTTP testing, run `python -m http.server 4173 --bind 127.0.0.1 --directory docs`.

Run `npm test` with Chrome installed for a Playwright smoke test and ten-second animation frame sample. To run it against the hosted version use `npm test -- https://eben-siyabalapitiya.github.io/sunbreak-arena/`. Frame timings depend on the browser, display refresh rate and hardware.

- **game.js** runs menus, inputs, camera, matches, bot navigation, effects and audio.
- **art.js** builds and batches equipment geometry.
- **motion.js** poses the first-person glove, sleeve and flux pack.
- **runner.js** builds the competitors and solves elbow, knee and foot positions.
- **surface.js** configures the environment, surface maps and procedural finishes.
- **world.js** creates Sol Station and defines its collision bounds.
- **shell.html** and **ui.css** define the menu and HUD.
- **build.cjs** bundles the game and embeds fonts and third-party notices.

Built with Three.js, Space Grotesk and Barlow Condensed. Their licenses are included in the standalone HTML.


## Art credits

The bundled HDR panorama and texture maps are from [Poly Haven](https://polyhaven.com/license) under CC0. The standalone build embeds them for offline play.

- [Kloofendal 48d Partly Cloudy (Pure Sky)](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky)
- [Concrete Wall 004](https://polyhaven.com/a/concrete_wall_004)
- [Asphalt 02](https://polyhaven.com/a/asphalt_02)

The competitors, equipment and movement curves are original procedural designs.
