# Last Seen V2 · Milestone C streaming proof

## Scope and verified architecture

Before this change, `Frontages` in `src/world/cells.ts` streamed three one-dimensional Z bands. A pair of in-flight requests and a two-entry manifest cache managed detailed facade roots. Pavement, basic facade silhouettes, the Noor Photo interior, collisions, trees, NPCs, signals and weather remained resident. Movement and the camera used the same authored wall and height queries. The case and Milestone B GPS were already independent of facade meshes.

Milestone C replaces the band scheduler with a two-dimensional cell index while keeping the three existing facade assignments. It opens a 34 m service-lane proof on the existing east arm of the junction. Two cells meet at X = 26. They use the existing cross-street surface and have a visible turnaround barrier at X = 44. The junction connection at X = 10 and the legacy Z = 4 and Z = 54 cross sections remain in their authored local coordinates. No geographic calibration, commercial block, plaza, or new investigation was added.

### Cell placement

| Cell | Footprint and purpose |
| --- | --- |
| books, junction, arcade | Original 44 m, 50 m and 34 m longitudinal frontage bands, limited to their X/Z corridor footprints |
| lane-entry | 16 m × 11 m, from the existing junction to a point past its first street-furniture group |
| lane-turn | 18 m × 11 m, from that handoff to the visible end barrier |

The lane is about five seconds long at 6.8 m/s. Its two sections provide approximately 2.35 and 2.65 seconds of sprint traversal, both with uninterrupted sight lines and only two small construction stages. They let the test drive X transitions independently of Z transitions and exercise evictions by returning north along the existing street. Those dimensions describe this proof and do not set a sector-wide grid size.

## Lifecycle, prediction and ownership

The catalog stores cell IDs, half-open footprint rectangles and connectors with axis, open interval and shared floor height. The spatial index validates overlaps and paired connector edges. Its bucket size comes from the median catalog footprint span. A cell enters a two-slot priority queue based on current footprint, projected landing, projected movement, facing visibility and connected neighbors. The loader uses separate manifests for each cell and keeps dependency fetching independent of Babylon.

The state transitions are **requested → downloaded → parsed → instantiated → GPU ready → active → retained → unloaded**. The manifest header is read to discover dependencies. The downloaded event marks delivery of the full text set. The parsed event marks the validated recipe ready for construction. Allocation and mesh-building occur behind an inactive root. Babylon mesh readiness is the GPU-ready signal for this WebGL proof. The first draw event separately records when a cell's mesh appears in Babylon's active rendering list. These signals do not measure hardware upload or a GPU fence.

Each ticket owns its staged root and cancellation state. An obsolete ticket releases its leases. A delayed async construction step can finish against its own inactive root, which is then disposed. It cannot activate the replacement ticket. A retained root is disabled and reusable. An unloaded root is disposed along with child meshes and its unique signs, materials, textures, and shadow registrations. Existing scene materials are borrowed, and the separately resident Noor Photo GLB and Meher are outside cell ownership. Facade recipes yield between storeys and detail groups, then yield again between the main and emissive mesh uploads. Babylon readiness checks resume at the first unchecked mesh.

The text cache shares promises by versioned URL and aborts an in-flight fetch only after its last lease is released. The cache evicts idle entries in least-recently-used order with a 64 KiB/12-entry idle budget. Live leases take priority over eviction. The lane cells receive the same small palette recipe and build their own geometry from it. Bounded trace and timing buffers keep diagnostics from growing with traversal time.

Preload distance uses **current travel speed, bounded by 2.65 and 6.8 m/s, × request-to-active latency budget + 8 m**. The cold estimate is 0.85 s, yielding 13.78 m at sprint before the visibility and predicted-position checks. After eight completed loads, the observed P95 can raise that estimate, with a 3 s prediction cap. Visibility also looks ahead 14 m along the view direction, separately from travel direction. The containing cell and estimated landing cell are pinned. Detail retention starts beyond the active envelope and eviction uses a wider distance, with the original corridor favored over the test lane for visible legacy detail. A 2 ms frame slice schedules construction and readiness work, with measurements retained for overruns by indivisible parts.

## Traversal safety and persistence

The existing asphalt mesh already spans the east arm. It and the fixed painted lane boundaries remain resident. Lane collision uses matching resident and detail seat footprints. When a detailed cell activates, it takes ownership of those contacts. When it unloads, the matching visible proxy and its collision take over at the same position and height. Failed or slow loads therefore never open an empty floor or create a temporary invisible blocking wall at an open connector. Collision and camera queries share the active wall set. Jump integration and the original player speeds stay unchanged. The existing end barriers elsewhere remain in place.

The GPS uses local layout data, including the open lane, independent of mesh lifetime. The stage, saved JPEGs, localStorage key and reload checkpoints are unchanged. The world maintains one rain flag and one puddle timer. Rain's X tiling extends onto the lane and still uses the existing shop shelter rule. NPCs stay in the original corridor and follow their existing deterministic time-based paths. The lane has no new NPC simulation.

## Files

| Work | Files |
| --- | --- |
| Spatial index, cache, lifecycle and connection | `src/world/cell-map.ts`, `src/world/asset-cache.ts`, `src/world/cells.ts`, `src/world/service-lane.ts` |
| Game integration | `src/world/street.ts`, `src/world/shops.ts`, `src/world/layout.ts`, `src/player/motion.ts`, `src/main.ts`, `src/render/monsoon.ts` |
| GPS topology and basemap | `src/world/navigation.ts`, `src/ui/minimap.ts` |
| Lane data | `public/world/cells/lane-entry.json`, `public/world/cells/lane-turn.json`, `public/world/assets/lane-kit.json` |
| Validation and docs | `tests/cells.test.mjs`, `tools/stream-stress.mjs`, order-independent cell assertions in `tools/playtest.mjs` and `tools/traverse.mjs`, `README.md`, `docs/BUILD.md`, and run records under `captures/` |

## Verification

The fresh baseline passed 25 Node tests and the build. Chrome recorded 2,021,974 B cold transfer in 2.254 s and 3,492 B on warm reload in 0.801 s. The original through-corridor sprint recorded 13.8 ms P95 outbound, 7.4 ms return and 2,022,666 B cumulative. The old system had no two-dimensional crossing or detailed cell timing instrumentation.

The streaming suite passes 29 Node tests. It covers overlap and connector validation, 24 airborne seam traversals under the motion model, shared request leases, last-consumer abort, bounded eviction, stale async completion, invalid and failed resources, retention, movement pins and proxy-equivalent seat contacts. The TypeScript/Vite build passes with the existing large-entry warning. Complete gzip output including lazy files is roughly 2.25 MB.

### Desktop, touch and persistence

**Chrome 159.0.8154.113, AMD Radeon 740M and ANGLE/D3D11.** The four-loop sprint reached 25 seams, eight airborne, with no unsupported frames. All 12 entries into lane cells found the destination detail active. The smallest sampled detail lead was 2.31 s. The fault run deliberately rejected a lane-entry request, held the lane-turn request while Meher crossed it in midair, then reversed far enough to cancel it. No old ticket activated. Returning retried successfully and kept the preloaded stage-two JPEG and GPS objective.

| Chrome post-change metric | Observation |
| --- | --- |
| Cold initial transfer and time | 2,027,006 B, 1.771 s |
| Warm saved-game load | 3,791 B, 0.828 s |
| Cumulative after four circuits | 2,028,637 B |
| All stress frame intervals | 7.0 / 7.4 / 20.7 ms P50/P95/P99 |
| At sprint speed | 7.0 / 7.4 / 14.3 ms P50/P95/P99 |
| Across all streamed seams | 7.0 / 14.0 / 20.9 ms P50/P95/P99 |
| Near instantiation / unload events | 7.7 / 7.4 ms frame P95 |
| Request to safe detail activation | 28.9 / 841.6 / 841.6 ms P50/P95/P99 over 14 activations |
| Staged construction CPU work | 2.3 / 4.1 / 9.5 ms P50/P95/P99 over 138 work frames, 14.8 ms maximum |
| Disposal CPU work | 0.5 / 3.0 ms P50/P95, 12 disposals |

The normal Chrome session fetched each of the five manifests and the shared lane kit once before the warm reload. The asset cache ended at six entries and 593 text bytes. After each loop the lane roots had unloaded. At the same north-corridor stop there were 134 scene meshes, 29 textures, 41 materials, two active facade cells and no retained cells. The dry visits drew 78 calls and 194,304 triangles. Rain raised those samples to 79 calls and 200,024 triangles. Raw heap samples were 95.2, 110.8, 127.2 and 89.2 MB. Resource counts were stable and the short heap sample varied with collection. These data cannot establish a long-duration memory bound.

The first whole-facade scheduler recorded 10.4 ms P95 construction work under the Chrome stress run. Splitting the procedural work and readiness checks lowered that to 4.1 ms. The 2 ms scheduling budget still overshoots when a single geometry upload or engine readiness check takes longer than the remaining slice. The sampled 841.6 ms P95 from request to active detail fits within the 0.85 s cold lookahead budget for this build. Untested devices and larger assets will need fresh calibration.

On the matched dry through-corridor sprint, the staged build recorded 7.8 and 7.4 ms P95 outbound and back, with 2,027,398 B cumulative. At the arcade stop it drew 75 calls and 186,634 triangles, versus 74 and 186,022 on the baseline. The saved-return and GPS behavior remained intact.

**Edge 159.0.4402.78, same desktop.** The repeated trial also crossed 25 seams with eight airborne crossings, zero unsupported frames, and all 12 lane entries active on arrival. Its minimum sampled detail lead was 2.31 s. Cold transfer was 2,027,006 B in 1.934 s, warm transfer 3,791 B in 0.590 s, and cumulative traversal transfer 2,028,637 B. Stress frame times were 7.0 / 7.2 / 7.7 ms P50/P95/P99. Seam frame P95 was 7.1 ms. Request-to-active P95 was 895.6 ms, above the initial estimate and within the measured adaptive lookahead. Construction work P50 and P95 were 2.4 and 5.5 ms. Disposal P95 was 2.9 ms. The four resource snapshots matched the Chrome counts. The heap samples rose to 127.3 MB and returned to 97.2 MB on the last loop.

The existing case browser test covered Noor Photo, the scooter and the clock, saved evidence, reload, restart and GPS state changes in both desktop browsers. The weather and movement script exercised rain outside the dry shop, gradual puddle fill and drain, both movement speeds and touch jumping. The Edge portrait check used touch input to cross a cell boundary and jump on the streamed corridor. The simulated mobile viewport is desktop hardware. A physical-phone frame-rate pass remains open.

The sampled desktop frame-time P95 stayed within 16.7 ms during normal stressed traversal in both final scheduler runs. Chrome had individual long frame intervals, including 20.9 ms at one seam. The 2 ms construction slice remains an optimization target. The recorded transfer is within both the 8 MB initial and 20 MB first-area budgets for this proof.

After the measured runs, the two decorative boards were raised to clear the old storefront geometry. The final build, all 29 tests, the junction replay, the weather and movement replay, and a Chrome startup on the existing Vite preview passed after that visual adjustment. The cell layout, scheduling and collision geometry did not change.

### Evidence

- [Existing-build baseline case](captures/stream-before-case.json) and [corridor sprint](captures/stream-before-traverse.json)
- [Initial construction profile](captures/stream-chrome-initial-staging.json) and [matched staged corridor sprint](captures/stream-after-traverse.json)
- [Chrome sustained stress](captures/stream-chrome-normal.json), [Edge sustained stress](captures/stream-msedge-normal.json), [Chrome fault recovery](captures/stream-chrome-fault.json)
- [Chrome case](captures/stream-after-case-chrome.json), [Edge case](captures/stream-after-case-edge.json), [Edge emulated touch](captures/stream-msedge-touch.json)
- [Weather, puddles and movement](captures/movement.json)
- [Junction connection](captures/stream-chrome-connection-junction.png), [inside the lane](captures/stream-chrome-connection-lane.png), [rain at the end](captures/stream-chrome-normal-rain.png), [resident surface during delayed detail](captures/stream-chrome-fault-fallback.png)

Reproduce with `npm.cmd test`, `npm.cmd run build`, `node tools/stream-stress.mjs normal`, `node tools/stream-stress.mjs fault`, `node tools/playtest.mjs` and `node tools/traverse.mjs`. Set `PLAYTEST_CHANNEL` to `msedge` for Edge and use `node tools/stream-stress.mjs touch` for the emulated stick and jump check. In a local tab with `?streamProbe=1`, `streamProbe()` in DevTools shows the bounded stage trace and current resource and collision ownership.

## Limits

This proof covers static terrain and placeholder collision handoff in one connected authored lane. A full sector needs validated geographic connectors, reviewed asset budgets, and spatial partitioning of additional physical and environment systems. The procedural and JSON sample does not measure large GLB decode, asynchronous GPU uploads, physical-phone performance or an entire sector's memory footprint. The script records desktop JS heap and Babylon resource counts, not VRAM.
