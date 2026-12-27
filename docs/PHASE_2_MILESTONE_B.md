# Phase 2 · Milestone B GPS minimap

The existing street, playable bounds, storefront streaming and case save remain the basis of the map. This milestone uses authored game metres, with +Z at the top and +X to the right. The Sector 17 survey scale and street tie-in decisions remain open and do not affect this local map.

| Change | Files |
| --- | --- |
| Added routing and rendering | `src/world/navigation.ts`, `src/ui/map-projection.ts`, `src/ui/minimap.ts` |
| Integrated into the game | `src/main.ts`, `index.html`, `src/ui/look.css` |
| Added automated and browser checks | `tests/navigation.test.mjs`, `tools/minimap-check.mjs` |
| Extended existing browser workflows | `tools/playtest.mjs`, `tools/traverse.mjs` |
| Documented controls, results and evidence | `README.md`, this report, and GPS captures and reports under `captures/` |

## Navigation

`src/world/navigation.ts` builds a 15-node pedestrian graph independently of Babylon and the streamed storefront cells. Bidirectional links run along both pavements, across the two marked crossings, through Noor Photo's door and to two camera positions. The southern crossing link follows the part of the stripes between the bench and the signal. The basemap shows the playable section of the cross street. It omits the cross street scenery outside the movement bounds.

Each link costs its geometric length in metres. A* uses straight-line distance as its admissible heuristic. To start a route, Meher attaches to the nearest visible projection on a walkable segment, including a short approach from her world position. The projected start offers both endpoints to A* with their actual partial distances. Routing clips progress along the chosen path. A deviation over 2.2 m sustained for roughly half a second prompts a reroute with a minimum interval between searches. When no safe connection is available, the GPS keeps its destination and reports the route unavailable. It can retry after Meher moves back toward the graph.

| Objective | GPS endpoint in local metres | Interaction |
| --- | --- | --- |
| Film envelope | X −13, Z 8 | Inside Noor Photo, via the threshold. |
| Yellow scooter | X 3.5, Z 33 | On the crossing approach with range and line of sight for the scooter photo. |
| Arcade clock | X −1.5, Z 60 | Clear shot near the arcade with enough distance to frame the clock. |

The GPS reads the active case stage, checkpoint and player's position. It uses the existing `reachable` rules in validation and leaves live interaction, sight line, framing, photo evidence and save rules intact. Advancing, loading or restarting the case selects the corresponding approach. Case completion clears the route and its destination.

## HUD and rendering

`src/ui/minimap.ts` paints the existing street into one cached 304 × 1040 Canvas 2D bitmap, then crops it as Meher moves. It adds the remaining path, an edge indicator for an off-map destination and the white player arrow. `src/ui/map-projection.ts` transforms local east and north into screen coordinates and derives arrow direction from Meher's facing. Orbit yaw is absent from this calculation. There is one Babylon render path. The map caps redraw frequency at 30 Hz and backing resolution at twice the CSS size. It skips an idle frame if the map position, heading and route are unchanged. The F3 overlay reports the P95 CPU wall time of the last 600 drawn updates, including routing maintenance on those updates. This is a Canvas command timing. Browser compositing and GPU costs are included only indirectly in whole-frame measurements.

The HUD puts the map under the branding and places the objective beside it on wide and short landscape screens. Portrait puts the objective below the map. The mission diamond avoids those HUD bounds and continues to indicate the actual subject. The map hides in the viewfinder. It cannot intercept the stick, jump, camera or scene gestures.

## Verification

The Node suite covers cardinal projections, connectivity, link collision and endpoint reachability, every node-pair A* cost against Dijkstra, detours, invalid destinations, stage changes, checkpoints and case completion. The browser checks run the original case, verify the GPS at each stage, test camera-only orbit, move off route, inspect day and rainy night maps, check HUD rectangles and exercise a touch jump. All mobile measurements use desktop touch emulation.

| Evidence | Captures |
| --- | --- |
| Chrome layouts | [Desktop](../captures/gps-chrome-desktop.png), [portrait](../captures/gps-chrome-portrait.png), [short landscape](../captures/gps-chrome-landscape.png), [night and rain](../captures/gps-chrome-night-rain.png) |
| Edge layouts | [Desktop](../captures/gps-msedge-desktop.png), [portrait](../captures/gps-msedge-portrait.png), [short landscape](../captures/gps-msedge-landscape.png) |

All 25 Node tests and the TypeScript/Vite build passed. Chrome 159.0.8154.113 and Edge 159.0.4402.78 completed the case, checked the new route on each objective, restored both photographs across the test reloads, verified completion and restart, and passed the three layout checks. No page errors were reported by those runs.

| Measure | Chrome | Edge |
| --- | ---: | ---: |
| Cold desktop transfer to the interactive frame | 2,021,954 B | 2,021,954 B |
| Cold desktop time to interactive | 1.281 s | 1.384 s |
| Warm reload transfer to interactive | 3,490 B | 3,490 B |
| Moving desktop frame time, P95 | 7.3 ms | 7.5 ms |
| Emulated portrait frame time, P95 | 7.6 ms | 7.5 ms |
| GPS update, short detour sample P95 | 1.0 ms over 27 draws | 0.7 ms over 26 draws |
| GPS update during case check, P95 at end of return | 0.3 ms over 342 draws | 0.3 ms over 347 draws |

The measurements used headless Windows browsers, ANGLE/D3D11 and AMD Radeon 740M with the loopback gzip server. The portrait context used 390 × 844 with 80 ms latency and 10 Mbps downstream in the case test. It uses the same desktop GPU. Desktop initial transfer is below 8 MB. The current three-region sprint is below 20 MB cumulative. The build retains Vite's entry-chunk warning. The whole gzip estimate including lazy output is about 2.24 MB.

### Matched sprint

At 6.8 m/s the Chrome run with GPS reached the arcade and back with 2,022,646 B cumulative. Whole-frame P95 was 7.7 ms outbound and 7.4 ms on return. With the map hidden for traversal, whole-frame P95 was 7.6 ms outbound and 7.4 ms on return, with the same cumulative transfer. GPS draw P95 was 0.5 ms outbound and 0.2 ms on return. These single-run samples put GPS below its 1 ms P95 update budget on this machine.

- [Chrome case](../captures/gps-case-chrome.json), [Edge case](../captures/gps-case-msedge.json)
- [Chrome HUD](../captures/gps-chrome.json), [Edge HUD](../captures/gps-msedge.json)
- [Sprint with GPS visible](../captures/gps-traverse-on.json), [sprint with GPS hidden](../captures/gps-traverse-off.json)

Run `npm.cmd test`, `npm.cmd run build`, `node tools/minimap-check.mjs`, `node tools/playtest.mjs`, and `node tools/traverse.mjs` to reproduce the checks. Use `PLAYTEST_CHANNEL=msedge` for the Edge browser checks and `TRAVERSE_HIDE_GPS=1` for the sprint without map updates.

## Scope and limitations

- The graph describes the current walkable corridor and authored crossings. It does not navigate newly mapped areas, closed shops or space beyond the existing barriers.
- GPS guidance selects valid approach points. The player can still use any other location that satisfies the case's photo rules.
- The arrow faces with Meher in a fixed local orientation. Geographic north and route expansion wait for approved sector alignment.
- Peak CPU render time varies by browser and scene. Mobile input and layout were emulated. Physical phone performance remains open.
