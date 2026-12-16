# Movement, materials and character design

Sunbreak is a browser game with original procedural characters and equipment. The production references below informed specific decisions. All animation curves and 3D shapes were created for this game.

## Where the weight goes

[Valve’s animation update](https://blog.counter-strike.net/2015/09/12492/) describes making a player’s actions easy to read in motion. The [Art Bully character portfolio](https://www.artbully.co/counter-strike-go) shows how the outline, bulk of the jacket, straps and boot shapes work together. Vega uses a layered collar, separate head rotation, a reflective visor and fitted sleeves. Check the side view in Character to see the changes in torso angle and leg position.

[Epic’s animation presets](https://dev.epicgames.com/documentation/en-us/fortnite/animation-presets-in-unreal-editor-for-fortnite) describe directional movement and foot contact. In runner.js a stride has a grounded phase and a swing phase. During contact the foot moves back relative to the hips. When it lifts, the heel rolls up and the knee bends. Two-link inverse kinematics connects each foot to its hip and each hand to its shoulder. Speed and direction blend over time. An airborne pose and short landing compression take over on jumps. These are computed poses, so rapid direction changes can still produce some foot sliding.

## Hands near the camera

[Animation Mentor’s hand posing tutorial](https://www.animationmentor.com/blog/tutorial-how-to-animate-hand-gestures/) covers wrist motion and how fingers work together. The [GDC session overview on first-person animation](https://www.gdcvault.com/play/1024319/Animation-Bootcamp-The-First-Person) discusses fitting expressive animation into gameplay timing.

The support glove uses a single tapered palm connected to the forearm. The four fingers curl with staggered timing and the thumb has its own path. During a recharge, the hand follows the flux pack for part of its travel. The release and return are timed to the sound effects. Press V to check the silhouette from the side. Aim, sprint and swap transitions have their own timing so the player can interrupt inspection.

## Light and materials

[Infinity Ward’s art interview](https://blog.activision.com/call-of-duty/2019-06/Initial-Intel-How-Photogrammetry-is-Helping-to-Shape-Call-of-Duty-Modern-Warfare-into-a-new-high-watermark-for-graphics-in-gaming) discusses the surface variation that photography can capture. Sunbreak uses [CC0 materials and a sky panorama](README.md#art-credits) for the station, with procedural cloth, brushed metal and worn decals. The camera-relative view of the gloves uses the arena sun direction, an occlusion test and a rotating environment reflection.

[Riot’s graphics engineering article](https://www.riotgames.com/en/news/valorant-shaders-and-gameplay-clarity) explains the visibility benefits of light along the silhouette. A subtle cool highlight on oblique surfaces helps separate dark clothing from shaded walls. Static details are combined into shared geometry and the transport labels use one texture atlas. Fast quality reduces pixel count and skips the sun shadow map.
