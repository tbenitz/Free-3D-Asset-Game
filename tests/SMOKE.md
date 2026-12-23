# Living City verification

Run `python tools/verify-assets.py`; serve project over HTTP(S). With Chromium, open the menu, drive/walk, stop against other cars, enter/exit vehicles, use phone, open doors and garage shutters, visit the lake and models, vote on a model, complete missions and register/paint/store a vehicle.

Automated local Chromium checks performed using in-page deterministic input/state test harness:
- All 140 model resources loaded; no failed HTTP requests or JavaScript initialization errors.
- On-foot held-forward test: 180 fixed steps, each advanced exactly ~0.0375 m; no backward displacement. Locomotion clips also have horizontal hip motion pinned.
- Parked-car collision: the player stopped 4.43 m center-to-center from the parked vehicle; no pass-through, collision damage observed.
- Closed front door physically blocked the player; E opened it, allowing walking through the entrance. Closed garage shutter blocked driving; after opening the player drove through.
- All 116 labeled exhibits present; Review opened, KEEP selection persisted in profile.
- DMV registration, $150 paint fee, registered vehicle list and saved position checked. Special code test opened the panel directly; in normal play visit its marker/garage.
- Sidearm equipped, fired against an active hostile NPC, and decremented magazine from 12 to 11.
- Autonomous incidents: two crime reports resolved by police without the player completing them; actual officer arrival and civilian conversation state observed.
- 20 newly accessible facilities and four preexisting bank branches (24 total); 40 operable doors/shutters. Some houses also have visual-only exterior buildings on their lots.
- Initial low graphics render after tighter LOD/culling: approximately 527 draw calls / 1.23M triangles in the headless test. Not a real Chromebook performance benchmark.
- First circuit actually driven with steering and accelerator inputs: all eight checkpoints reached in 26.93 simulated seconds, 100% condition, successful result. Ambient traffic is temporarily excluded from designated racing circuits to avoid gridlock; rivals and parked cars retain collision shapes.
- Individual call outcomes and races are not exhaustively playtested. Physical input was simulated, not manually controlled by a human.

Controls: WASD, E, P, F/X, 1/2, Q, T, B, C, Tab. For a web deployment, verify the hosted title and check actual served module/asset bytes against the local build.

## Version 4 — neighborhood overhaul
Verified using a local headless Chromium/WebGL browser on the final source and asset set:
- 154 model resources initialized with zero JavaScript errors or HTTP failures.
- 57 walk-in homes (23 Westfield, 34 Garden District), 66 walk-in house/service interiors, four bank branches, 417 interactive doors/shutters citywide, 124 gallery entries.
- 526/526 connected road graph vertices, 635 edges including 400 curved residential segment edges, 10 named local streets.
- Neighborhood directory opened and showed all 57 addresses. Tour button started free drive on an actual connected neighborhood street.
- Closed front and room doors each blocked the character about 0.415 m before the doorway center. After opening, physical movement crossed the opening into the hallway and then the living room. Captured external street, hallway and room screenshots for visual inspection.
- 57 named households initialized. After 210 seconds of resident simulation, 45 residents had reached a workplace, with 47 completed commute/return trips and two return trips completed. This is a fixed-step simulation check, not exhaustive long-duration traffic QA.
- 180 forward walking steps advanced 0.0375 m per step; no backwards movement. Parked car collision stopped the player 4.43 m center-to-center and caused damage.
- Initial Low-quality render: 518 draw calls / 1.24M triangles. Furnished living-room view: 514 calls / 1.00M triangles. Actual Chromebook FPS has not been measured.
- The first circuit was actually driven via simulated steering and throttle, reached all eight checkpoints and completed successfully. 
- Manifest verification: 223 file hashes and sizes, zero mismatches.

The prior v3 records above document earlier tests; v4 does not claim exhaustive regression or photoreal AAA quality.

## Version 5
- Local verifier: 426 asset files, 0 errors; 351 distinct model catalog entries.
- Headless Chromium initialized 194 core models; 308 building records, 13 districts, 66 enterable house/service interiors plus four banks; 417 doors; 351 exhibit positions. Initial view rendered ~525 calls / 1.26M triangles. 87/4995 static collider descriptors active at start. No page errors or HTTP errors in initial contract test.
- Orientation contract acceptance, simulated travel, on-foot collection and delivery completed; cash $0 → $392, XP 0 → 130; IndexedDB write/read returned both.
- This is automated headless WebGL verification, not a real device benchmark. Simulated teleports used to test contract transitions; the missions themselves use normal movement.
- A second browser run restored the saved $392, 130 XP, completed contract and on-foot state after reload. Forward walking moved +4.5 m with every observed increment positive (minimum +0.0375 m per frame). The closed home door stopped walking within 0.44 m; opening it enabled passage. A parked-car impact stopped forward travel with 4.43 m remaining between centers and reduced condition to 96.93%. Routed from Airfield to downtown (84 route points); inspected the lazy-loaded Compact SUV in its separate WebGL preview. Zero page errors or failed HTTP requests in this run.

## Version 6 — renderer smoke verification
- Manifest verifier: 442 files, zero missing or changed assets; 16 new physically matching roughness/AO textures.
- Chromium WebGL2/SwiftShader browser: Performance, Balanced, and Cinematic render paths initialized and rendered; 16-bit HDR target, temporal history, depth-based AO, bloom, and output pass active.
- Balanced/Cinematic actor velocity pass initialized; Cinematic six-face local vehicle probe completed; planar lake reflection pass activated near Willow Lake. Day and night rendered. Zero console errors, JavaScript exceptions or failed HTTP requests.
- Actual driving reached 19.5 m/s under W input. Orientation contract progressed through four stages via QA relocation and normal interaction hooks; $392 reward and 130 XP successfully written to IndexedDB. Active contract cleared.
- Browser software rendering verifies correctness, not real GPU frame rate. High preset was substantially slower in the software test, as expected; not recommended for an 8GB Chromebook without testing. Last changes restrict reflection capture to the view frustum, throttle non-play frames, and improve resource cleanup and diagnostics; code syntax and manifest verified after these adjustments.
