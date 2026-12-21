# SOUTHLINE — Living City 4.0
Original open-world browser game built with Three.js r170 and Rapier 0.14, with locally hosted assets. [Play Southline](https://tbenitz.github.io/Free-3D-Asset-Game/?v=4). No installation or account required.

## Play
- **N / HOMES** opens the neighborhood directory. Start a street tour or set the route to an address. Park, press **E** to walk, and press **E** near doors or garage shutters. Inside homes the camera automatically moves into first person.
- **WASD / arrows** drive or walk; **Shift** boost / sprint; **Space** handbrake; **V** camera; **R** recover to the closest road.
- **P / J** contacts, missions and live calls; **Tab** map; **C** route to DMV/customs; **G** career garage.
- **Q** equip/holster; **1** stun, **2** sidearm; click when aimed at hostile NPC; **T** reload; **F / X** quick stun/fire. Non-graphic fictional arcade system, hostile incident actors only.
- **B** opens model review. Visit labeled exhibits, mark Keep/Remove, copy preferences. Preferences stay on the device; they do not automatically delete models.
- DMV & Customs: register, repaint eligible vehicles, store or retrieve registered rides.

## Version 4
Two residential precincts replace the former grid blocks, preserving arterial roads and missions. The road graph links curved local streets, cul-de-sacs and arterials; routing, map, traffic and recovery use the same graph. A low-rise buffer transitions into downtown. 57 genuinely walkable furnished houses, four layout families with actual bedroom, bathroom, living room, kitchen/dining and guest room/study divisions, plus garage. Doors and walls have separate physics collision shapes. Photo-based diffuse and normal maps for siding, brick, roof, plaster, wood, tile and asphalt; eight newly sourced home models. Central lake, garden trees and street planting. Interior camera changes automatically to first-person, with a localized warm light.

Every house has a named resident assigned a distinct appearance, vehicle, address and workplace. Residents follow room, doorway, driveway, road-lane and workplace waypoints, leave for work, visit shops and return home. The simulated routine proceeds regardless of player distance, while character meshes and vehicles stream according to proximity; vehicles have active colliders nearby. Neighborhood directory shows each household's current activity. Resident and street NPCs are separate systems. Residents use deterministic schedules and a connected road graph, not a general-purpose navmesh or machine-learning AI.

The original 12 driving contracts, seven dynamic incident types, autonomous patrol dispatch, player roles, career progression, car storage, and 124 model exhibits are retained.

## Assets and attribution
See asset-manifest.json, assets/catalog.json and licenses/. Fourteen Microsoft Rocketbox / Avatar Studio rigged characters with eight skeletal clips each use compressed locally hosted texture maps. Photo-derived textures and authored furniture from Poly Haven, building kit parts from Quaternius, and selected Mint CC0 generated household fixture models. All downloads and licenses documented; no proprietary commercial game assets.

## Development
Serve locally: `python -m http.server 8000`, then open http://localhost:8000/. File:// unsupported. WebGL2 required. Run `python tools/verify-assets.py`. No build step. Low/Medium/High adjust resolution, detail range, shadows, animation rate and world streaming. HTTPS service worker caches assets. Actual Chromebook FPS not benchmarked. This is a browser-scale original game, not AAA photorealism. Most city commercial-building shells remain exterior-only, water is decorative, NPC routines are rule-based, paint is available only on models with separable body paint materials.
