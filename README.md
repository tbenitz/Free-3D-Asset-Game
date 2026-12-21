# SOUTHLINE — Living City

Original open-world browser game built with Three.js r170 and Rapier 0.14, all assets locally hosted. [Play Southline](https://tbenitz.github.io/Free-3D-Asset-Game/?v=3). No installation, account or external asset requests required.

## Play

- **WASD / arrows** drive or walk; **Shift** boost / sprint; **Space** handbrake; **V** camera; **R** recover.
- **E** enter/exit vehicle, operate doors and shutters, interact with people, recover property and use facilities.
- **P / J** contacts, missions and live calls; **Tab** map; **C** route to DMV/customs; **G** career garage.
- **Q** equip/holster; **1** stun tool, **2** sidearm; aim at hostile NPC and click; **T** reload; **F / X** quick stun/fire. Combat is a non-graphic fictional arcade system. Only hostile mission actors are valid targets.
- **B** opens the model-review interface. Browse, search, visit the labeled in-world model displays, mark Keep/Remove and copy your feedback. Preferences are saved locally; they do not automatically delete models.
- At DMV & Customs, park inside the opened garage or walk to the service counter. Register your current vehicle, optionally repaint an eligible model, save it, or retrieve a registered ride. Registration, body paint and stored parking location persist.

## World and simulation
121 blocks across nine districts. Four walk-in banks plus residential homes, cafes, clinic, library, markets, residential lobby, repair shop, warehouse and DMV/customs. Interactive front doors and garage shutters, room geometry, furniture and separate collision shapes. Five dedicated asset-review blocks display 116 labeled unique models. Additional models are placed throughout the city. Sculpted hillside parks and a landscaped lake use a deterministic height function with an animated reflective water surface.

Ambient cars brake for traffic and have Rapier colliders; designated racing circuits temporarily exclude ambient moving traffic while parked cars and race rivals retain colliders. Pedestrians walk, converse and flee incidents. Each nearby crime can progress independently: witnesses call for help, a crew gathers cargo and attempts a getaway, patrol vehicles drive to the scene, officers get out and confront/arrest suspects, and unresolved calls can close without the player's participation. Roles, 12 driving contracts, seven incident types and rewards persist in browser storage.

## Assets and attribution
See `asset-manifest.json` and `assets/catalog.json`. 83 newly added display models include authored Poly Haven CC0 props, plants, furnishings, garage equipment, Quaternius door/roof modules and four Mint CC0 AI-generated suburban exterior shells. The eight Microsoft Rocketbox / Avatar Studio characters retain original hair where supplied, with improved textures and eight compatible skeletal clips. Detailed downtown architecture uses Poly Haven/Quaternius; the two repaintable vehicles use dedicated body materials. Other models have baked vehicle textures and are not fully repaintable. Third-party license notices are in `licenses/`. No commercial game assets are used.

## Development
Serve from this directory with `python -m http.server 8000`, visit `http://localhost:8000/`. File:// is unsupported. WebGL2 is required. Run `python tools/verify-assets.py`. No build step is necessary. Low, Medium, High graphics settings change pixel ratio, shadows, detail range, distance-based model LOD, animation updates and chunk visibility. HTTPS service worker caches local assets; code is versioned and network-first.

## Limitations
Original browser-scale game, not an AAA reproduction. Only designated buildings have walkable rooms; the Mint exterior houses and most downtown buildings are exterior-only. Water is decorative (not a swimming simulation). Autonomous agents use grid routes and local waypoint logic, not a fully general navmesh. Vehicle registration is a fictional game mechanic. Body paint is available for Concept GT and Executive Sport, which have separately identifiable paint materials. Low is recommended on integrated graphics; actual Chromebook FPS has not been measured.
