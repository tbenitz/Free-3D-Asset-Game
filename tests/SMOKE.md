# Validation

Run `python tools/verify-assets.py` before publishing. It verifies every asset listed in the manifest.

Browser smoke checks performed in Chromium/WebGL2 with software rendering:
- 35 glTF/GLB model entries initialized, including three building LODs.
- No browser page errors or HTTP failures during startup and exercises.
- Real keydown/up acceleration moved the car normally; stopped vehicle exit worked.
- First Light Circuit: automated steering with the actual in-game driving inputs completed all eight gates; no teleporting for this race.
- Other race, courier, taxi, cargo, time trial, pace-car and championship event progression tested by positioning at targets and stepping the regular simulation. Fare pickups advanced through boarding and drop-off; pace-car following accumulated the required duration. Drift steering increased the score.
- Rewards and career progress updated on successful events.
- High, Balanced and Low quality can be selected from settings; lower quality is selected automatically on devices reporting <=8 GB.

The Chromebook itself was not physically benchmarked. Hardware GPU performance and subjective handling should be checked on the target device. The targeted event tests above are not full playthroughs of every event.
