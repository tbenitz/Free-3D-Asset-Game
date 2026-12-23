# Architecture 8 verification

## Manual walkthrough
1. Start the game, H → directory; search by building, district or type. Route to a generated office or condo tower. Exit the car and physically walk through the open street entrance; walls remain solid.
2. Approach the elevator at the rear of the central corridor and press E. Choose an upper level; walk into the labeled rooms and return to the elevator. Condos can be toured before buying. I → buy / customize, choose a supported furniture slot.
3. P → Interior contracts, or H → Contracts. Select an inspection, delivery, assistance or survey. Follow markers to the correct building and floor; press E at each goal. Completed contracts pay cash and a time bonus. Active progress is held in the save profile.
4. Visit a bank and choose the two-branch vault or protection game relay. Match four abstract game symbols, collect the virtual prize and reach the marked finish. Complete the second branch. Alarm failures reduce the reward. This is a fictional arcade game, not an actual bank security model.
5. Set Cinematic in settings; after the interior probe has captured its six faces, reflective surfaces use the local HDR cube. Change floors or leave the building and verify the probe is released.
6. Drive in the existing city and start legacy jobs. Use F3 diagnostics to inspect quality, resolution and draw counts.

## Scope
280 registered buildings, 198 generated, 820 floor levels in the expanded directory;
264 purchasable houses/condos, 752 contract listings built from four reusable templates.
The asset-showroom models are exhibits, not registered city buildings. There is
no continuous stair traversal or autonomous elevator simulation. Property
furnishing is slot-based. Browser software-WebGL tests verify behavior, not
performance on an actual Chromebook.

## Verification commands
- `python tools/verify-assets.py`
- `node tests/road-network.mjs`
- `node --check src/architecture.js` and each other source module.
