# Southline City Stories — smoke test
Run `python tools/verify-assets.py` from the repository root. Serve the project over HTTP(S).
- Load menu to completion, enter city, drive with WASD, brake, exit/re-enter with E.
- Open P; select a contact, read messages, choose a driving contract or live call.
- Respond to a robbery as law: approach, exit, subdue hostile actors with F, secure with E, receive reward.
- Accept rescue call: reach victim, interact, receive payment.
- Choose outlaw bank score: acquire loot, escape pursuit, reach handoff, receive reward.
- Open map with Tab; visit Harbor Works; verify bank location and streaming.
- Try Low/Medium/High; check camera and pause/settings; refresh and confirm career data persists.

## Automated local Chromium run
110 shipped asset files checked against the manifest. Game initialized, loaded all requested models and textures with no failed requests or JS exceptions, and displayed the phone with six selectable contacts. Lawful response, assistance and outlaw bank completion were exercised using a deterministic test harness with repositioning between stages and normal interaction APIs. Outlaw pursuit reached three stars and cleared on successful handoff. Verified 121 blocks, 330 buildings, four bank locations, and nine districts; low-quality chunk streaming was exercised in Harbor Works. No actual Chromebook measurement has been performed. This does not establish full continuous play coverage of every incident variant.
