# SOUTHLINE — City Drivers

A standalone, original WebGL city-driving game. No account, API key, npm install, CDN or external asset URL is needed to play. Serve this directory as a static website; the project root is the hosting root.

## Play

- Open the hosted index; enter the city, then press **J** to choose a job. **G** opens the garage.
- **WASD / arrow keys**: steer, accelerate, brake/reverse. **Shift**: boost. **Space**: handbrake and drift. **V**: chase, cabin/hood and aerial camera. **R**: recover. **Esc**: settings.
- **E** while stopped: exit/enter a car in free drive; collect/drop off a taxi passenger during a taxi event.
- Career credits, vehicle unlocks, upgrades, reputation, scores and settings are saved locally in the browser.

Ten replayable jobs: three competitive race events, two passenger jobs, express delivery, fragile cargo, drift, pace-car following and time trial. The free-driving mode is always available. Missions launch directly in the car without walking to start points.

## Development

Serve locally using `python -m http.server 8000` from this directory and open `http://localhost:8000/`. File:// is not supported because ES modules, glTF subresources and service workers require a web origin.

- `src/main.js`: application lifecycle, renderer, HUD, jobs and progression.
- `src/config.js`: world settings, car specs, mission definitions.
- `src/world.js`: instanced detailed city blocks, streets, collision geometry, lamps/trees and chunk visibility.
- `src/actors.js`: Rapier-based character/vehicle controller, pedestrians, traffic and rival routes.
- `src/assets.js`: batched local asset loading and glTF meshopt decoding.
- `assets/`: local optimized architecture, streets, vehicles, rigged humans, HDR lighting, and third-party engine bundle.
- `asset-manifest.json`: provenance, licenses, local file paths, source and derivative hashes.
- `sw.js`: caches verified same-origin resources after use on HTTPS.

Development engine: Three.js r170 + Rapier 0.14. Bundled to ESM so any static server can host it. Graphics quality allows smaller render resolution and a smaller detailed-model/shadow budget. Image maps and geometry are optimized, distant architecture switches to reduced geometry, repeated static scenery is instanced, and distant pedestrians are culled. WebGL2 required. Run `python tools/verify-assets.py` to check every asset against the manifest.

## Assets and licensing

The free Quaternius Downtown City MegaKit supplies authored detailed, textured architecture, pavement, roads and street details. Microsoft Rocketbox via Avatar Studio supplies realistic rigged animated people. Khronos Car Concept supplies the detailed lead car; five AI-generated CC0 Mint models supply traffic and optional cars. Poly Haven supplies HDRIs, a streetlamp and tree assets. No commercial game assets are reused. Credits and required third-party notices are in the manifest and licenses directory.

Car Concept by Eric Chadwick / Darmstadt Graphics Group GmbH, CC BY 4.0, modified. Microsoft Rocketbox is MIT, copyright Microsoft 2020. Quaternius and used Poly Haven/Mint assets are CC0. This project is not affiliated with the cited asset authors or any commercial game franchise.

## Deployment

GitHub Pages: Settings → Pages → Deploy from a branch → main, root. No build pipeline or Git LFS is required. Existing repository history is preserved; the previous contents are also retained on the archive branch.

## Scope

This is a browser-scale game, not a recreation of a commercial game or a full AAA open world. Walking, vehicle entry, traffic and motion-captured pedestrian activity are functional; interiors are modeled in the hero car and represented by the asset kit's window imagery rather than all buildings being traversable. Performance depends on GPU and browser; choose Low for Chromebook.
