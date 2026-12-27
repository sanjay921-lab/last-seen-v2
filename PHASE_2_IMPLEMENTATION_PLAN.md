# Last Seen V2 · Phase 2 implementation plan

**Status: Proposed for approval.** This is the repository inspection and design proposal requested before Milestone A. Milestone A will reproduce the baseline and prepare the geographic review. The current game is the compatibility baseline.

## 1. Verified architecture

| Area | Current implementation and where to inspect it |
| --- | --- |
| Build and boot | `package.json`, `index.html`, `src/main.ts`. TypeScript, Vite, Babylon.js 9.40.0 and its glTF loader. One WebGL scene. Boot awaits the character and initial street setup and marks `interactive` after the first ready render. |
| Street and art | `src/world/street.ts`, `shops.ts`, `src/render/geometry.ts`, `light.ts`. Procedural road, cross street, pavements, props, trees, signals and facades use batched meshes and shared painted materials. Noor Photo loads the local shopfront GLB. Meher has a separate local skinned GLB and code-driven animation in `src/player/actor.ts`. |
| Coordinates and collision | `src/world/layout.ts` uses authored metres, with Y up, X across the street and Z along it. Playable Z runs from −38 to +86. Cross-street scenery extends sideways beyond the current movement clamp. This is one corridor and a junction split into three frontage regions. Ground and curb heights, benches and axis-aligned wall proxies are queryable independently of visuals. Motion uses substeps, a 0.28 m horizontal radius and ceiling limits. There is no general physics engine in the player path. |
| Movement and cameras | `src/player/motion.ts`, `src/ui/input.ts`, `src/main.ts`. Camera-relative movement, 2.65 m/s walk, 6.8 m/s sprint, and grounded jump. `syncCamera` uses a wall segment test for the orbit boom. Photo mode uses a separate aim position and keeps Space as shutter. The actor's facing and orbit yaw are distinct. |
| HUD | `index.html`, `src/ui/look.css`, `src/main.ts`. Branding and objective occupy the upper left, controls the upper right, with responsive touch controls below. The mission diamond is projected from a world point and clamped near screen edges. The photo view suppresses on-foot HUD elements. There is no navigation graph or minimap. |
| Streaming | `src/world/cells.ts`, `public/world/cells/`, `src/world/street.ts`. `Frontages` uses three Z bands named books, junction and arcade, two concurrent tickets, prediction capped at 10 m, 28 m entry and 40 m exit thresholds, aborts and late-handle disposal. It keeps a two-entry raw manifest cache. Road, collision, basic facade proxies, trees, props and Noor Photo's interior stay resident. This is frontage streaming, with no 2D chunk index or shared imported-asset registry. |
| Asset ownership and HTTP | `shops.ts` disposes facade-owned sign textures and materials. Scene materials and lighting are shared. `tools/serve.mjs` serves gzip locally and uses ETags and cache rules. The existing manifest cache measures manifest text only. It does not account for decoded or GPU resources. |
| Story and checkpoints | `src/gameplay/case.ts`, `src/main.ts`, `layout.ts`. Stage and JPEG evidence are saved under `last-seen:photo-walk:1`. The envelope, scooter and clock enforce interaction range and framing or line of sight as appropriate. Reload resumes at a predefined checkpoint. Preserve the save key, checkpoint coordinates, interaction rules and photography framing. |
| Weather and people | `src/render/monsoon.ts`, `src/world/weather.ts`, `actor.ts`, `street.ts`. World rain uses authored shelter rules. Four street puddles share fill and drain state. NPCs follow local paths, and street lights and signals update in the street loop. Future streamed shelters and puddle sites will query the existing world weather state. |
| Tests and measurements | `tests/{assets,cells,game,weather-motion}.test.mjs` cover GLBs, frontage tickets, traversal, case rules and weather. `tools/playtest.mjs`, `movement.mjs`, `traverse.mjs` exercise built output in Chrome. `tools/size.mjs` estimates gzip output size. The F3 panel shows location, speed, lift, weather, active/requested cells, manifest bytes, frame times and scene counters. |

Reviewed the workspace README and build notes, the seven documents in the earlier V2 ZIP, map tooling and draft traces, the Sector 17 sheet, relevant source and archived test records. The earlier documentation informs the design. The Phase 2 brief determines the current scope and approval gate.

## 2. Geographic integration

The supplied `D:/Unity/Sector-17-Model.pdf` is a one-page A3 AutoCAD plot titled *Layout Plan of Sector-17*. It shows perimeter roads, distinct commercial blocks, pedestrian space, green pockets, parking, and labeled features including Town Hall and Jagat Cinema. The printed scale field appears blank in the rendered sheet. PDF page dimensions establish print size only. Poppler reported font substitutions, so verify small labels against the source before assigning names. The PDF is a planning reference for topology and relative placement. Present-day use, facade details, entrances and exact dimensions need separate evidence.

1. Trace road centerlines, sidewalks, passages, crossings, plazas, plots, green areas, parking and selected landmarks. Store original normalized sheet coordinates, page number, feature ID, confidence, and any authored deviation. Confirm connection type at each crossing so paths never join merely because their polylines intersect.
2. Preserve the current slice at its existing local coordinates as an authored inset. Compare the two longitudinal ends and the junction approaches with candidate tie-ins near a commercial block. Prepare two fit options if the sheet geometry and current play space differ materially. Review the overlay and choose an attachment point before generating new roads. Pair each visible exit with a matching walkable continuation and retire only the temporary caps on approved connections.
3. Store the sheet-to-game transform separately from traced data. Test orientation against the north symbol and neighbor joins. Fit a consistent scale if dimensions become available. Otherwise pick and document gameplay compression, retain topology and label game metres as approximate. Keep any local transitions explicit and preserve the original Noor Photo block exactly through the prototype.
4. Reconcile the five supplied sheets' outlines and shared junction anchors before committing Sector 17's permanent perimeter connectors. The draft `world/sector-index.json` and `world/features.json` are page-local samples. Sector 17's top and right edges face 16 and 9 in sheet space. Verify those matches using multiple shared points and record fit residuals and uncertain joins. Future sectors can attach through stable connector IDs and versioned transforms. Only Sector 17 gets new playable geometry in this phase.
5. Grow through a connected commercial block, pedestrian plaza and parking/green edge first. Use differences in frontage rhythm, recesses, canopies, planted areas and silhouettes to distinguish each place. Author one recognizable landmark with a visible arrival route and review day, night and rain captures at walking height before repeating the kit across the sector.

## 3. Minimap and mission routing

- Use a small Canvas 2D overlay. Cache simplified road, plaza and path layers as tiles or reusable paths. Clip to the viewport, cap device-pixel ratio, and redraw on player/heading changes at up to 30 Hz initially. Separate the static basemap from the marker and route. Use charcoal, light-gray roads, muted amber routing, and an original destination symbol. No second Babylon camera or 3D render pass.
- Start with a fixed orientation and rotating Meher arrow. During the authored-slice prototype, map-up means +Z. Switch to calibrated north after approving the map transform. Convert world X/Z and actor facing together and verify each cardinal direction. Orbiting the camera alone leaves both map and player arrow steady. A separate view wedge is optional after playtesting.
- Put the minimap below the branding in the upper-left HUD stack. Place the objective beside it on wide screens and under it on narrow portrait screens. Use safe-area insets and a compact map in short landscape view. Layout the objective diamond's permitted region around HUD bounds. Preserve touch controls and photo framing. Hide the minimap in photo mode and keep it outside keyboard/pointer navigation unless an interactive map control is added later.
- Generate basemap and navigation data from the same reviewed feature set. Use stable nodes for crossings, doors and path connections. Edges have polylines, direction, walkability and cost at least their geometric length. Build a compact persistent graph independent of active meshes. Nav traverses sidewalks, usable crossings and paths. Treat inaccessible courtyards and separated crossings according to the connectivity review.
- Use A* with straight-line distance under the stated edge-cost rule. Compare route costs with Dijkstra in fixtures. Snap Meher to a reachable segment using proximity and spatial candidates, then connect to its endpoints with partial costs. For Noor Photo, route through the entrance to the usable approach. For photo targets, route to verified shot positions with valid range and sight lines. Keep the original world-space target and interaction logic. Update on stage change, checkpoint load, graph version change, or sustained detour. Rate-limit movement-driven reroutes and retain a visible destination when a route is unavailable. Clear route and destination when the case completes.

## 4. Streaming design and resource lifecycle

**Incremental integration.** Keep the original base corridor and Noor Photo resident in the proof of concept. Adapt `Frontages` behind a two-dimensional bounds index, then give adjacent cells ownership of their own content. Separate stable walkable coverage from volatile visual detail. Reuse the existing movement, camera, case and weather code through narrow spatial queries for ground, obstacles, ceilings and shelter. Widen the corridor clamps and remove specific end barriers only after those exits have validated connected coverage.

**Cell contract.** A manifest describes a stable sector/cell ID, bounded X/Z footprint, named edge connectors, shared asset IDs and versions, procedural recipes, and content for terrain/collision, shelter, props, interaction and the appropriate detail levels. An always-ready small set of connector and ground records keeps open paths usable even when decorative content is late. Source geography and routing live separately from this runtime manifest. Match seam coordinates, ground heights, curb ramps and obstacle edges in both neighbors. Assign each spanning feature one owner and expose collision to adjacent queries at the seam.

| Stage | Work and ownership |
| --- | --- |
| Requested / downloaded | Prioritize the spawn cell and required neighbors, then predicted movement and visible approaches. Use a limited request queue. Fetch per content key and share the in-flight promise across subscribers. Abort only when the last subscriber releases it. |
| Parsed / decoded | Validate version, bounds, referenced assets and seam contracts before building. Time JSON parsing and asset decoding separately. For large procedural data, profile a worker for CPU-only generation before adopting one. |
| Instantiated | Create meshes in frame-budgeted jobs into a cell-owned inactive root. Reuse scene materials, GLB templates, deterministic batches or instances by asset type. Track mesh creation and material/texture preparation separately. |
| GPU ready / collision active | Record Babylon readiness and first drawn frame as separate signals. Measure upload or GPU timing where the browser exposes it. Install prepared collision and shelter coverage at a simulation boundary, before enabling traversal or replacing a proxy. Validate the incoming support at a shared seam. |
| Visible / retained | Nearby cells get full visuals. Mid-distance cells use low-cost proxies and shared silhouettes. Use hysteresis for visibility, residency and physics. Pin cells under the player's footprint and impending jump landing, plus cells needed by safe spawn/checkpoint or camera queries. Pinning takes precedence over eviction. |
| Unloaded | Cancel queued work and invalidate generation tokens. Dispose stale completions and owned meshes, lights, unique textures and shadow registrations, then release shared references. Use reference counts for active resources and byte-bounded least-recently-used caches for idle data. HTTP caching remains independent. Measure retained heap and estimated GPU resource bytes separately. |

Choose boundaries around blocks, junctions and sight lines. Compare smaller irregular blocks against merged blocks of lower density. Size lookahead from **6.8 m/s × measured P95 time from request to safe activation**, plus reserve for scheduling delay and the next turn or jump. Preserve fast backtracking and consider the camera's view and plaza visibility independently of the movement direction. Track time between readiness and crossing. On late decoration, keep the traversal surface and proxy visible. For an unopened expansion with no safe coverage, keep the existing continuous boundary until the connector is ready. Ordinary movement has no loading screen or new invisible barriers.

## 5. Performance and baseline

The existing records are from the previous build on Chrome with Windows ANGLE/D3D11 and an AMD Radeon 740M. This planning pass did not collect new gameplay benchmarks.

| Recorded case | Previous build result |
| --- | --- |
| Cold desktop through interactive | 2,028,857 bytes in 2.280 s |
| Warm desktop reload | 3,358 bytes in 0.648 s |
| Cold 6.8 m/s sprint through three frontage regions | 2,029,249 bytes outbound, then 300 additional bytes on return |
| Sprint frame times | P95 7.4 ms outbound and 7.3 ms return |
| Throttled touch viewport on desktop hardware | 2,028,857 bytes in 2.670 s |

Reproduce the baseline and run matched comparisons after each milestone. Use cold fresh profiles, normal warm reloads, and documented throttling. Count compressed network transfer, including initial resources, from navigation to first interactive frame (≤8 MB), then to completion of a declared first-area route covering the current case and the first new plaza (≤20 MB cumulative). Report bytes separately by resource class and report cache/revalidation behavior. Do not substitute disk size or gzip estimates for browser transfer.

Target 60 FPS desktop and 30 FPS mobile on named devices. Record P50/P95/P99, long tasks, slow boundary frames, time-to-safe-activation, dropped or cancelled work, active cells, draw calls, triangles, resource counts and memory after repeated loops. Measure the same sprint circuit at 6.8 m/s from cold and warm starts, with turns, returns, weather and a longer soak. Compare minimap on/off and chunk staging traces. Use a small initial main-thread build budget of 2 ms per frame, tune to observed stalls, and identify expensive indivisible imports separately. Treat GPU/heap estimates as estimates. Touch emulation verifies layout and input. Phone frame-rate acceptance requires profiling a physical device.

## 6. Milestones and acceptance

| Milestone | Acceptance before moving on |
| --- | --- |
| A · Audit | Reproduce the current build and test suite. Record cold/warm and throttled transfer, desktop sprint frame times and resident versus streamed resources. Annotate the Sector 17 sheet with the candidate ties and known uncertainties. Establish a route baseline, provisional chunk boundaries and repeatable measurement profiles. Review baselines and fit options before locking geography. |
| B · GPS | Show correct road/path topology for the existing corridor and route all three objectives to valid approaches. Verify four cardinal headings, camera-only orbit, missed-turn reroute, update on stage/reload/restart, and clearing on case completion. No branding, mission, photo or touch overlap at 1280×720, 390×844 and short landscape. Provisional minimap budget is ≤1 ms P95 for a drawn update on the desktop baseline, with unchanged transfer targets. |
| C · Streaming proof | Partition the corridor's surrounding content and open a test connection with a 2D successor. Test at least 20 seam crossings, including grounded, airborne, reversals and late loads. Require zero gaps or lost supporting collision, zero simultaneous duplicate asset requests, zero stale activations, and bounded live resources after repeated loops. Protected gameplay tests pass on the proof build. |
| D · Expand Sector 17 | Review the traced plan and playable inset. Ship a connected commercial block, pedestrian plaza, parking access and landscaped edge as the first expansion route, then extend through the approved Sector 17 blocks in reviewed batches. Verify every open connector in both directions, one recognizable landmark per reviewed area where supported, distinct silhouettes, and dry/rain/night visual continuity. Keep other sectors as connector data. |
| E · Validation | Repeat the complete validation matrix and publish transfer, frame-time, streaming and memory evidence. Log any target miss with the exact profile and bottleneck. Record which physical devices were exercised and which targets remain unverified. |

## 7. Acceptance test matrix

| Level | Cases |
| --- | --- |
| Automated rules | Graph connectivity and admissible route cost, approaching each objective, unavailable and changed destinations, connector geometry and height, collision queries at seams, ticket races, shared requests, invalid dependencies, reference counts, teardown and pinned cells. Rerun existing movement, camera occlusion, case and weather rules. |
| Desktop browser | Fresh load and saved-stage boot, full existing photo case, notebook/JPEG reload and restart, 6.8 m/s seam sprint under cold/warm/throttled profiles, jump across a seam, abrupt turn/cancel, look behind during transition, revisit and observe stable resources. Check GPS heading, position, destination updates and HUD. Verify outdoor rain from inside the dry studio and compare puddle behavior before and after repeated streaming. Inspect NPC paths and signal timing. |
| Emulated touch | Portrait and landscape HUD, camera drag, stick walk/sprint, jump, photo and notebook controls. Check route updates and safe-area placements. |
| Physical devices | Named desktop and phone profiles. Repeat movement and camera input, rain readability, exterior/interior transition, frame timing and thermal/long-session behavior. Record devices unavailable at the time of testing. |

## 8. Risks, missing evidence and open decisions

| Risk or decision | Proposed handling |
| --- | --- |
| Unknown survey scale, mixed sheet orientations, or unclear modern access | Keep source and game geometry separate. Request a dimensioned plan, GIS data or verified control distances if true metric fidelity is desired. Approve the inset's physical tie-in and an approximate scale using the overlay if those sources are unavailable. Current access and landmark details may benefit from owner-supplied street photos. |
| Visible seam or missing collision | Shared connector geometry, stable support coverage, pinning and seam compatibility checks, with injected slow/failing loads in browser tests. |
| Mesh/texture creation stalls or memory growth | Time distinct stages, cap queues and idle caches, dispose partial work, sample repeat loops, and keep visual proxies during upgrades. Chunk boundaries, asset capacity and quality tiers remain tuning decisions until measured. |
| Misleading GPS guidance | Route to reachable approaches and derive navigation from reviewed crossings. Compare graph and collision fixtures, then follow every route by hand or in the browser. |
| Repetitive environment | Review one showcase block and a distinct public plaza first. Reuse existing procedural tools and the verified rigid GLB pipeline. Any new asset tool or graphics dependency needs a demonstrated gap. |
| Phone target | The previous viewport run used a desktop GPU. Choose a representative phone and browser in Milestone A. |

The five sector PDFs, earlier V2 documentation ZIP and local project are available. The missing geographic evidence is a reliable metre calibration, confirmed present-day pedestrian access at selected tie-ins, and landmark appearance references if exact reconstruction is desired. Those gaps permit work on a topology-led prototype with documented approximations.

**Approval requested before starting Milestone A or making production changes.**
