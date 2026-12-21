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
