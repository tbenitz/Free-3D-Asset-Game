# Version 7 property & places verification

Browser-run smoke test via the QA build (`?qa=1` disables the automatic render loop, exposes deterministic stepping, and never enables cheats in the production URL).

## Manual play
1. Enter the city. Press **H**, choose **Condos**, view units, then select a route to The Meridian. On arrival exit the car, walk through its open street-facing door, and approach the elevator. Press **E**.
2. Enter a floor. Verify continuous WASD navigation keeps the avatar at the selected elevation, glass/structural walls prevent leaving the footprint, and the first-person camera switches automatically. Tour the living room, kitchen/dining, primary bedroom, bathroom and study.
3. Earn sufficient money from city contracts or bank arcade challenges, then **I** inside the unit → Buy. Choose Customize Furniture, select an alternate sofa, rotate or remove a permitted furnishing, and restore it. Inspect the changed model and collision. Save, reload, verify personal ownership, furnishing state and condo floor. Press E at the elevator near the entry, then Ground Floor to leave.
4. **H → Houses**: navigate to a suburban home, use E on real front/interior doors, tour its furnished rooms, buy it, and use I to customise the supported furniture slots.
5. **H → Businesses**: route to either equipment store. Walk to the counter and E. Buy ammunition and verify reserve increases; purchase a med kit to restore health. Reload and verify reserve persists.
6. Visit Civic Exchange Bank. E by the desk, select Vault Challenge. The camera meter rises only during the fictional challenge inside the branch. Wait until it reaches 100%, verify red alarm, siren and shortened timer. E at marked game console, match the game's three abstract symbols, collect the prize room token, return to the exterior marker. Verify payout and completion count. Repeat with Protection to test the alternate role.
7. Press Tab and filter Enterable Places. Set route from a place marker, resume existing races, career contracts, random incidents and vehicle handling.
8. Low/Medium/High graphics: check lighting and rendering, monitor F3 diagnostics. Real Chromebook GPU/CPU performance requires a device benchmark; automated headless software rendering is not a hardware FPS test.

## Browser automation exercised
- 16 new/rebuilt sites (4 banks, 4 towers, 2 shops, 6 other businesses), 80 personal properties.
- Physical walk through a tower's front entrance, elevator to floor 2, held W for 60 simulation ticks while remaining at 3.6 m floor offset.
- Purchased condo and replaced its sofa; purchased ammo; triggered the alarm, solved the game puzzle, collected prize and exited, checked completion count and saved state.
- No page-level JS errors or HTTP asset failures in the initial end-to-end test.
- Existing manifest verification: 442 files, zero errors; connected road network: 981 vertices / 1094 edges.
