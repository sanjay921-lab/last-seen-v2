# Last Seen V2 · The missing roll

This local Babylon.js playtest follows Meher, a student photographer, on a roughly 124 m street inspired by Chandigarh. The character uses the owner-supplied varsity jacket turnaround. All story text, businesses, clues and local positions are provisional.

## Play

Open [the local build](http://127.0.0.1:4173/). If the preview is stopped, double-click **Play Last Seen.cmd** in this directory. Keep the window open while playing. The preview listens only on this computer. The game needs WebGL 2. No login or external game service is used.

| Action | Desktop | Touch |
| --- | --- | --- |
| Move | WASD, hold Shift to run | Push the stick, to the edge to run |
| Jump | Space while on foot | Up-arrow button above the camera |
| Look and zoom | Drag or arrow keys, wheel for distance | Drag outside the stick |
| Read or set up a photo | E near the gold marker | Tap the gold prompt |
| Take the photo | Click, Space or E in a green frame | Tap Take photo |
| Free camera view | C to toggle, Esc to put away | Camera button |
| Notebook and restart | J, then Restart the case | Notebook icon |
| Night and rain | N and R | Sun and cloud icons |
| Controls or performance | ? and F3 | Question mark for controls |

## First playtest

Follow the amber line on the GPS to the current clue or photo spot. The white arrow shows Meher's facing, and the map keeps +Z at the top as you orbit the camera. GPS distance follows the walking route. The gold diamond in the scene shows direct distance to the subject. The minimap hides while you are framing a photo.

Take the east arm of the main junction through the Service Lane to the Jagat Cinema approach. Continue through the commercial passage to Chowk, then follow the plaza path into the planted edge. F3 shows which cells are active, retained, or loading. The amber GPS route still points to the current investigation objective. Follow Street A beyond the planted edge to the parking frontage. Enter through its pedestrian crossing to find the compact car, scooter and tirri. Press E or tap the action button to enter or exit. Drive with WASD or the touch stick, and hold Space or the square brake button to stop. The parking road ends at a marked turnaround.

Walk at 2.65 m/s and sprint at 6.8 m/s. Try jumping onto the benches from the road side. Switch rain on with R and watch a pothole for 16 seconds. Enter Noor Photo and look back through the doorway. Rain should remain outdoors. Switch rain off to watch water drain over 38 seconds from full. F3 shows speed, jump height and water level.

Try the case without reading the solution. See whether the gold marker leads you through the correct door. Try a tight turn inside, then sprint outside. Try taking a photo off centre. Reload after taking it. Your notes and evidence should return at a nearby checkpoint. Only the current browser profile and origin store progress.

Please record the first moment you were unsure what to do, whether the walk or the camera felt awkward, and whether finding the next subject felt too easy or too obscure. For a problem, include the last input, what happened, and a screenshot with F3 if possible. Day, night and rain can be changed during play.

<details>
<summary>Route and expected result</summary>

Start on the bookstore side. Enter Noor Photo through its striped awning. Approach the envelope on the right side of the collection counter and press E. Read the note. Leave the shop, go to the intersection and cross to the yellow scooter by the tea cart. From a few metres away press E to aim, then take the photograph. Continue past the cart to the arcade on the opposite side. Step away from the facade until the clock is visible and photograph it. Both photographs should appear in Notes. Walk back to the start or restart from the notebook.
</details>

## Build and verification

[Cloud handoff and portability notes](CLOUD_HANDOFF.md)

Node 22.23.5 and npm 10.9.9 were used here. Babylon.js 9.40.0, TypeScript, Vite and Playwright Core are pinned by the lockfile. The local build includes both GLBs. To rebuild Meher alone run **python tools/character/meher.py**. The script uses the checked-in turnaround and Python's standard library. The earlier Blender archive is no longer used.

~~~powershell
npm.cmd ci --ignore-scripts
python tools/character/meher.py
npm.cmd test
npm.cmd run build
npm.cmd run playtest
node tools/movement.mjs
node tools/traverse.mjs
npm.cmd run preview
~~~

Use **npm.cmd run dev** for iteration. To regenerate both Meher and the shopfront, pass the supplied Sculta archive to **tools/prepare-local.ps1 -Sculta**. No Blender installation is required. Playtest defaults to installed Chrome, starts an ephemeral loopback server, and writes evidence under **captures/**. Run **node tools/maps/audit.mjs** to update the plan review from the checked-in sector PDFs. You can pass a different PDF directory as its argument. This requires Poppler on PATH.

- [Development notes and limits](docs/BUILD.md)
- [Phase 2 GPS minimap and verification](docs/PHASE_2_MILESTONE_B.md)
- [Phase 2 streaming proof and stress tests](PHASE_2_MILESTONE_C_REPORT.md)
- [Sector 17 expansion and verification](PHASE_2_MILESTONE_D1_REPORT.md)
- [Browser test report](captures/playtest.json)
- [Cold-cache round trip](captures/traverse.json)
- [Motion study](captures/walk.webm)
- [Sprint and jump](captures/sprint-jump.webm)
- [Movement and weather results](captures/movement.json)
- [Plan overlays](captures/plan-review.html)
