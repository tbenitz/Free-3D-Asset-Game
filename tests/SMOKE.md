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
