# SOUTHLINE — City Stories

An original static Three.js / Rapier open-world city game. No account, API key, npm install, CDN or external asset URLs are required. [Play on GitHub Pages](https://tbenitz.github.io/Free-3D-Asset-Game/?v=2).

## Play
- Enter the city. **P / J** opens the phone: read texts, choose a contact or contract, respond to live calls or choose a career. **Tab** opens the city map. **G** opens the garage.
- **WASD / arrows**: drive or walk. **Shift**: boost / sprint. **Space**: handbrake. **V**: change camera. **R**: recover. **Esc**: pause/settings.
- **E** while stopped: enter/exit a vehicle; interact with objectives. On foot, **F** subdues nearby hostile NPCs, and **X** eliminates them in non-graphic arcade combat.
- Choose citizen, patrol officer or outlaw. Follow live incidents, intercept fleeing vehicles, secure suspects or help residents; alternatively take a score and evade pursuit. Rewards, loot, law/crew reputation, vehicle upgrades and settings persist locally.
- Twelve driving contracts, seven types of emergent incidents, four walk-in banks, ten playable vehicles, eight rigged human models, 121 city blocks and nine neighborhoods.

## Development
Serve with `python -m http.server 8000` from the project directory; visit `http://localhost:8000/`. File:// is not supported.
- `src/main.js`: renderer, lifecycle, navigation, jobs, HUD, save data.
- `src/config.js`: neighborhoods, world layout, vehicle profiles, contracts.
- `src/world.js`: detailed authored modular buildings, walk-in banks, Rapier colliders, instanced scenery and distance-based chunk streaming.
- `src/actors.js`: vehicle and pedestrian controllers, traffic and rival routes.
- `src/incidents.js`: dynamic incident generation, factions, NPC crews, getaways, pursuit, rewards and outcomes.
- `src/phone.js`: contact messages, live calls, career and mission selection.
- `src/assets.js`: local asset loading and meshopt decoding.
- `assets/`: optimized architecture, PBR textures, characters, vehicles, lighting and bundled engines.
- `asset-manifest.json`: licenses, source and local paths, attribution and verified hashes.
- `sw.js`: same-origin asset caching with network-first code updates.
- `tools/verify-assets.py`: verify manifest files. `tests/SMOKE.md`: QA notes.

Three.js r170 + Rapier 0.14. Low, Medium and High quality settings scale pixel ratio, detailed-scene range, pedestrians and shadows. Distant architecture uses reduced geometry, including baked texture impostors made from the authored models. WebGL2 required. GitHub Pages serves the root of main with no build step.

## Assets and licenses
Includes Quaternius Downtown City MegaKit, Microsoft Rocketbox/Avatar Studio rigged people and motion clips, detailed Poly Haven apartment and factory modules, street furniture, textures and photograph-based HDR environments, Khronos Car Concept (Eric Chadwick / Darmstadt Graphics Group GmbH, CC BY 4.0, modified), and the detailed Executive Sport sedan (SRT Performance, CC BY 4.0, modified). Secondary vehicle assets include CC0 Mint AI-generated models. Exact provenance, modifications, attribution, and third-party notices are in the asset manifest and licenses directory. No assets from commercial game franchises are used.

## Scope
This is a browser-scale original game, not a AAA commercial game's reproduction. The four banks have walk-in interiors; most other buildings have solid exterior colliders and illustrated/reflective windows, not full interiors. Combat and city incidents are arcade abstractions. Choose Low on integrated graphics. Actual Chromebook frame rate must be measured on that hardware.
