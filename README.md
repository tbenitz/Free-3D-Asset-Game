# SOUTHLINE — Living City 8.0
An original open-world browser life/action game using locally hosted Three.js r170, Rapier, and licensed 3D assets. [Play Southline](https://tbenitz.github.io/Free-3D-Asset-Game/?v=8).

## Controls
- WASD / arrows: drive or walk. Shift: boost/sprint. Space: handbrake in car, jump on foot. Ctrl: crouch. V: camera. R: recovery.
- E: exit/board, open doors and garage shutters, perform context actions, collect/deliver, talk or inspect. Follow objective prompts.
- P / J: in-game phone, driving jobs and emergency calls. L: career, contracts, skills, equipment and property. Tab: interactive route map. G: garage. C: DMV. N: neighborhood tours. H: property and business directory. I: purchase or furnish the home/condo you are inside.
- Q: equip/holster; 1: stun; 2: sidearm; T: reload; F/X: quick stun/fire. Aim and click when equipped; the arcade combat system targets hostile incident actors.
- B: inspect Asset Park. Filter by category or search name/code, rotate models, play available character animations, visit the physical exhibit, mark Keep/Improve/Remove and copy your feedback.
- Settings: Low/Medium/High graphics, avatar, audio, time of day, diagnostics, three local save slots and JSON backup.

## Version 8 — A city you can enter
- 198 new deterministic modular buildings replace the previous exterior-only city blocks and outer landmarks. All 280 registered buildings, including existing homes and facilities, have walk-in interiors. The expanded directory covers 820 floor levels; towers, offices and hotels use physical elevated floor layouts reached by elevators. Asset Park display models remain exhibits.
- Four architecture profiles, PBR facades, recessed window details, balconies, canopy entrances, labeled room doors, actual room partitions and streamed furniture/collision. Homes, condos, offices, hotels, shops, clinics, cafés, storage buildings and libraries are furnished by use with existing licensed models. Layouts are generated from reusable plans, not individually authored.
- 264 personal properties, including 207 condos and 57 houses. Tour before purchasing; customize eligible furniture slots with I. H provides a searchable directory, property listings and interior contracts. Select a floor with E at the lift.
- 752 building-specific contract listings using four repeatable mission templates: inspection, priority delivery, occupant assistance and interior survey. Follow floor-aware goals, get paid with a time bonus, track best payments, and resume saved active contracts. Upper commercial floors include animated corridor staff.
- Added two-branch fictional arcade vault/protection relays, four-symbol puzzle, alarm consequences, and up to $8,200/$5,800 rewards. The original shorter challenges and other career/incident/driving jobs remain available.
- Interior lighting follows fixtures and room locations; high graphics adds a nearby HDR interior cubemap captured over six frames for reflective surfaces. Elevated shadows follow the player. Previous HDRI/PBR/AO/TAA/bloom/velocity pipeline applies to the new architecture. See [RENDERING.md](RENDERING.md).
- See [tests/ARCHITECTURE.md](tests/ARCHITECTURE.md) for verification and remaining limitations.

## Version 7 — Property & Places
- 16 new or rebuilt walk-in destinations: four residential towers, four Civic Exchange bank branches, two equipment shops, and a café, furniture showroom, office, market, hotel lobby and reading room.
- 80 purchasable personal properties: 57 existing suburban homes and 23 condos on distinct physical upper floors. Walk in from the street, use the elevator (E), tour a fully furnished unit before purchase, and manage it with I. Living, kitchen/dining, bedroom, bathroom and study furnishings use locally hosted licensed assets.
- H opens the property/business directory; choose a listing or route to a building. Tab → Enterable places shows the 16 sites. I inside a unit opens its purchase or room-slot furnishing menu. Personal property is separate from the existing career investment shares. Existing NPC residents are not evicted.
- Purchase, replace, rotate, remove and restore eligible furniture in predefined slots. Collision shapes update with furnishings. Property ownership, furniture choices, current condo floor, equipment ammunition and completed arcade challenges persist in local saves.
- Bank arcade missions offer vault and protection roles, an abstract three-symbol console challenge, a camera meter, alarm sound/light, prize room gate, timed collection and exit, rewards and reputation. No real security system is modeled. Existing incident encounters remain separate. Challenge progress itself is not saved.
- Enterable shops offer in-game equipment, reserve ammunition and healing; staffed lobbies, real licensed furniture, PBR façade/interior materials, local interior lighting, streamlined first-person room HUD, and streamed furniture/colliders. Upper floors load one furnished unit at a time. Other downtown landmarks were exterior-only in version 7; version 8 replaces those gameplay buildings.

## Version 6 — HDR rendering
The entire main city view now passes through the same HDR pipeline: prefiltered
photographic IBL, metallic/roughness shading, added real roughness/AO maps,
stabilized sun shadows, screen-space contact shading, depth-aware TAA,
camera/rigid actor velocity blur, soft-knee bloom and cinematic ACES output.
Balanced/Cinematic use planar lake reflections; Cinematic adds an amortized
local vehicle cubemap. Settings → Advanced rendering exposes individual toggles
and adaptive render resolution. Existing game rules, missions and saves remain.
See [RENDERING.md](RENDERING.md) for exact implementation and limitations.

## Version 5
- 351 distinct locally hosted catalog models, including 20 rigged characters and 38 vehicle models; 18 drivable garage vehicles. Distinct exhibit entries exclude LOD variants and texture maps. New models include authored Poly Haven objects, Rocketbox characters, and Mint CC0 generated vehicle/building meshes. Not every vehicle is drivable.
- Three physically visitable themed asset blocks; each model has a permanent location and is loaded on demand with nearby label, preview and feedback. Imported geometry was optimized with Meshopt and resized textures; complete attribution and file hashes in the manifest.
- 1 km by 1 km playable city footprint, 13 neighborhoods/districts, new curved outer roads, airfield, regional transit, construction site, farm ridge, woods and logistics extension. Airport and outer service structures are exterior landmarks, not flyable or enterable.
- 57 walk-in homes with four layouts, separate furnished rooms, garages/door physics; nine additional facility interiors and four bank branches; 417 operable doors/shutters. Residents use scheduled home-to-work/shop-to-home trips with vehicles and streamed animation.
- 24 multi-stage career contracts (subject to available sites), 12 retained driving contracts, seven dynamic incident types. Collect, deliver, talk, inspect, report and choose a resolution, plus equipment purchases, six skills, career XP, unlocks, business/property investment income and fuel/service costs.
- Map-selectable contracts/properties, waypoint navigation, phone calls, separate career and inventory UI, garage ownership, DMV registration and eligible repainting. 
- Versioned IndexedDB save slots, autosave, export/import, legacy profile migration. Saves include profile, position, current career contract, inventory, ownership, doors and resident trip totals. Active legacy racing/incident simulation and the exact in-progress NPC routine do not serialize.
- Spatially indexed scenery and static collider streaming, distance bands, selective shadows, instancing, lazy model queue, optional asset eviction and service-worker caching.

## Development
Serve over HTTP with `python -m http.server 8000` and open http://localhost:8000/. WebGL2 required. Run `python tools/verify-assets.py` to check every manifest file's bytes/hash. See `tests/SMOKE.md`, `tests/PLACES.md` and `DEVELOPMENT-CHECKLIST.md`. No build step or runtime third-party asset hotlinks. Actual 8GB ChromeOS FPS is not benchmarked.

## Sources and limitations
See asset-manifest.json, assets/catalog.json and licenses/ for per-asset source, author, license, local location, optimizations and verification. Poly Haven CC0 assets are photographic/authored where applicable; some Mint meshes are generated CC0 and not scans. Microsoft Rocketbox characters are rigged textured models under MIT. This is browser-scale art, not AAA photorealism. Registered city buildings are enterable, but Asset Park showcase models are decorative exhibits. Upper floors use elevators rather than a continuous stair simulation; interiors use generated layouts and predefined furnishings rather than unique authored rooms. Weather is time-of-day presets, water is decorative, NPC simulation is rule-based, and paint applies only to compatible models. The asset park is a review catalog, not 351 hand-placed production-world props.
