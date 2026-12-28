# Last Seen V2 · Phase 2, Milestone D1

D1 opens the approved Option A pedestrian route from the Service Lane through Jagat Cinema, the commercial arcade, Chowk and the planted edge. The baseline is D0 commit `f2682d0` on `cloud-development`.

## Implemented world

| Cell | X × Z footprint in game metres | Resident route and streamed detail |
| --- | --- | --- |
| Jagat Cinema approach | `[44,65) × [14,54)` | The former lane cap opens to a paved forecourt and a cinema mass with covered entrance. The staged exterior adds tall fins, a stepped screen, a marquee, recessed doors and warm canopy accents. |
| Commercial block | `[65,78) × [14,64)` | A pedestrian passage leads to Chowk. A colonnade faces the plaza along the block edge. Resident columns and roof bound the covered walk; four authored frontage bays add distinct screens, glazing, trims and the Paper & Print sign. |
| Chowk | `[78,104) × [14,64)` | Open paving links the commercial arcade to the gardens. Resident seating and planter walls bound the shared space. Streamed paving courses, inlay, tree crowns and underplanting define gathering and walking space. |
| Planted edge | `[78,104) × [64,84)` | A short path between two raised gardens ends at a visible rail. Streamed shallow planting, forked trees and low stone courses mark the edge of D1. |

The provisional Option A calculation uses the 1,700 px-wide raster of PDF page 1, scale `s = 124/307`, and the control `(u,v) = (944,484)` at world `(X,Z) = (44,26)`. Apply `X = 44 + s(v − 484)` and `Z = 26 + s(u − 944)` to review new geography. The rendered footprints snap the plotted relationships to the resident walking geometry. For example, the Jagat frontage sits at Z = 33.5 and the commercial facade stretches along the plaza edge to form a single arcade. Ground levels, finishes, signage and arcade elevations are authored. The PDF establishes relative topology and the landmark label. Jagat’s exterior is a **provisional interpretation** pending current photographs or elevations. The legacy map orientation, NOOR PHOTO investigation subjects, movement speeds, four checkpoints, save key and stored JPEG format stay compatible. [Sector 17 PDF](docs/references/maps/Sector-17-Model.pdf) · [D0 survey and design](PHASE_2_MILESTONE_D0_REPORT.md)

## Resident traversal and navigation

- The Service Lane cell still ends at **X=44**. The existing rail is split only at **Z=(23,29)**. The shared cross-street render ends at X=44 and the resident forecourt continues at Y=0. The old junction and other lane boundaries are retained. The other three thresholds are X=65 and X=78 over Z=(22,30), and Z=64 over X=(85,92).
- The resident floors are smaller than the cell rectangles. Boundary rails or building faces close unsupported edges. The movement sweep, orbit boom and photo sightline use the same resident wall set. Seating remains landable, while approaches, roofs and column contacts stay available through detail failure, cancellation and unload. The orbit camera also clips against the actual arcade/cinema roof volume.
- The A* graph follows the connected resident route and includes a commercial arcade spur. The minimap extends to the planted edge and draws the new paths, planting and building footprints. Navigation and the three investigation approaches remain independent of detail meshes.
- The legacy lighting, NPCs and traffic signals continue to run. Nearby night lights, two additional wet surfaces and roof shelter reuse the existing scene and rain flag. Water uses the existing fill/drain clock. D1 activity is limited to lighting and weather.

## Streaming integration

The existing spatial index, predictive ranking, two download slots and current/landing pins now include all four cells. Each cell validates its own manifest and leases the same versioned Sector 17 palette through the existing text cache. Detail uses per-cell disabled Babylon roots, built in generator stages with yields between facade bays, paving groups and vegetation. The existing D0 readiness deadline still bounds when another probe may start. Detail roots borrow scene materials, and signs own their textures and materials. Unload disposes the roots and removes their shadow registrations. The D1 active/retained transition only gates detail visibility. All required ground, walls, seats and roofs remain resident.

| Files | Contribution |
| --- | --- |
| `src/world/sector17-layout.ts`, `src/world/sector17-art.ts` | Approved bounds and passages, resident geometry and staged visual recipes. |
| `src/world/cell-map.ts`, `src/world/cells.ts`, `src/world/street.ts`, `src/world/service-lane.ts`, `public/world/cells/`, `public/world/assets/sector17-palette.json` | Cell registration, manifest/cache integration, roots, canopy lights and service-lane gate. |
| `src/world/layout.ts`, `src/player/motion.ts`, `src/main.ts` | Floor, collision, movement and camera support. |
| `src/world/navigation.ts`, `src/ui/minimap.ts`, `src/world/weather.ts`, `src/render/monsoon.ts` | GPS, map coverage, shelter and wet surfaces. |
| `tests/sector17.test.mjs`, `tests/cells.test.mjs` | Seam, routing, save, fault, cancellation, disposal and shelter coverage; updated lane endpoint expectation. |
| `README.md`, `docs/milestone-d1/` | Play instructions and rendered D1 views. |

## Automated validation

- `npm test` passed on Node 22.24.0. The same six files with per-test reporting passed **36/36**. The D1 seam test covers 32 combinations of direction, walk/sprint pace and grounded/airborne movement. It checks floor height, destination cell and the camera's clear route. Separate probes check closed boundaries, canopy obstruction and weather coverage.
- The navigation suite checks A* against Dijkstra and validates graph edges and legacy photo approaches. D1 tests route from the planted edge back to each investigation goal and check the original checkpoints, subject coordinates and a stage-two JPEG record.
- Streaming tests cover rejected and retried manifests, a shared palette fetch, a delayed build crossing, stale ticket cancellation on reversal and disposal of old and replacement roots. A separate Babylon NullEngine run built and disposed the actual D1 meshes 30 times per cell and returned mesh, material, texture and registered-caster counts to their resident baseline in each iteration.
- `npm run build` passed TypeScript and Vite with the existing large-entry warning.

## D1 implementation measurements at `d2de62b`

### Geometry and CPU construction

| D1 geometry | Triangles | Color-pass submeshes |
| --- | ---: | ---: |
| Resident paving, rails and massing | 2,448 | 2 |
| Jagat detail | 824 | 4 |
| Commercial detail | 1,546 | 4 |
| Chowk detail | 2,794 | 4 |
| Planted-edge detail | 2,362 | 3 |
| Resident plus all detail | **9,974** | **17** |

These are geometry totals from the actual Babylon meshes before frustum culling. The two nearby wet surfaces can add up to four color-pass draws including ripples. Shadow passes, material variants and the original scene are outside these incremental counts. The geometry is within the D0 45k visible-detail allocation and the modeled incremental draw count is within the approximate 21-draw allocation.

The CPU-only Cloud run discarded five warmup passes and timed 1,000 D1 generator resumes over 25 measured passes. Times were **0.131 ms P50, 0.612 ms P95 and 4.505 ms max**. Eight steps exceeded 2 ms. The longest observed step was the fourth commercial frontage bay. Chowk planting and Jagat sign work also produced overruns. A separate run concurrent with build work showed a higher tail, up to 25.272 ms, illustrating sensitivity to shared Cloud CPU load. The untimed NullEngine scaffolding used a stub Canvas and excluded text rasterization, effect compilation and hardware upload. These are generator-step timings. The Milestone C Windows 4.1/5.5 ms P95 figures and the 2 ms target refer to the whole construction slice. Hardware frame rate and the hard cost of a readiness call still require measurement. [Milestone C baseline](PHASE_2_MILESTONE_C_REPORT.md#verification)

The production build totals **2,253,273 gzip bytes** across assets and lazy chunks, an increase of **5,298 bytes** over the D0 size-script result. The four manifests and shared palette are **607 gzip bytes** before HTTP headers. The extended scene uses procedural geometry and the existing material set.

### Chromium traversal and visuals

Chromium 156.0.8078.79 at 640 × 360 used ANGLE/SwiftShader software WebGL. The production build booted from the original stage-two checkpoint, restored the seeded JPEG entry, and reached the planted edge at approximately `(88.78,67.22)` through normal keyboard input. The probe recorded all six crossings from the junction, including both service-lane transitions and all four D1 connectors. Every destination cell was active on entry. The arrival floor was Y=0, the GPS stayed at stage two, and the saved record was byte-for-byte identical. Chromium reported zero console or page errors in the run.

| Software-rendered production sample | Observation |
| --- | ---: |
| Initial transfer through first interaction | 2,032,536 bytes |
| Cumulative at the planted edge | 2,035,068 bytes |
| Transfer for four new cell manifests and one shared palette, with Resource Timing header estimates | 2,107 bytes |
| Construction slice samples through arrival, including legacy cells | 61 |
| Construction slice P50 / P95 / max | 3.2 / 10.8 / 840 ms |

First interaction took 17.059 s in this Cloud session. The measured transfers are within the initial 8 MB and cumulative 20 MB limits for this saved-stage route. Full-case cold/warm and throttled route comparisons remain open. The SwiftShader construction overruns are real in this session; they do not establish an individual GPU upload cost or hardware performance. Hardware Chrome, Edge, a physical phone, the full browser fault/long-soak matrix and the 60/30 FPS targets remain unverified.

## Visual quality follow-up

The original street was inspected in the existing 1280 × 720 game capture and in a new matched set from the running Babylon scene. The baseline has strong asphalt-to-stone separation, ochre and terracotta fronts, deep shutters and window frames, cool signage, close canopy shadows, and evidence of daily use in displays and roadside props. Meher and the repeated curb, door and column dimensions establish pedestrian scale. Rain shifts the scene cool, darkens the paving and makes low spots visible through the shared puddle system.

The follow-up keeps the existing scene lighting and gouache grain. The commercial lower facade now sits behind a visible continuous sill, with a shutter, paper shelves, cloth swatches and a service counter at different depths. Its screened return wraps the arcade around the side seen from Jagat. Simplified upper window bands stay resident so the building still reads from Chowk while the shop details are out of range. The cinema uses a dark entry, muted poster cases and layered lintel accents. Chowk gets a darker seat court, staggered stone, a flush inlay and a notice board set within an existing planter. The planted edge uses varied crowns, a slatted screen and restrained leaf litter. The custom surfaces reuse the street's wet-response material. Doorways, passable widths, resident collision volumes, roof cover, lighting logic and case data are unchanged.

| View | Result against the original street |
| --- | --- |
| Jagat Cinema | The marquee, fins and framed burgundy/teal notices establish a distinct landmark and guide the approach. The CAD sheet supports the site and relationship to the plaza. The elevation and notices are authored. |
| Commercial arcade | The darker displays, projected sill and layered screens read at Meher's height and are the closest match to the original's storefront depth and pedestrian detail. The repeated upper arcade structure is intentional. |
| Chowk | Stone tones and rain response match the street. The inlaid seating court and notice board establish a focal area, with a clear lane past it. The plaza has fewer street props and a simpler distant enclosure than the original street. |
| Planted edge | Warm masonry and layered olive foliage carry through from the original verges. The slatted screen and leaf accents break symmetry. The terminal skyline is still a simpler boundary view. |

The 640 × 360 daylight captures use the normal third-person orbit at the same pitch, nominal distance, ground elevation and weather, with yaw adjusted to show each area. The matched rain views advance the normal fill clock to the same starting level using a local capture fixture. Only the camera/player positions and capture timing were controlled. The source geometry, materials, lights and shadows render in the game. No third-party asset or photo was incorporated. [CAD source](docs/references/maps/Sector-17-Model.pdf)

- [Original street baseline](docs/milestone-d1/street.jpg)
- [Jagat Cinema approach](docs/milestone-d1/jagat.jpg)
- [Commercial arcade](docs/milestone-d1/arcade.jpg)
- [Chowk](docs/milestone-d1/chowk.jpg)
- [Planted edge](docs/milestone-d1/planting.jpg)
- Paired rain views at about 43% of the fill cycle. [Original street](docs/milestone-d1/street-wet.jpg) · [Chowk](docs/milestone-d1/chowk-wet.jpg)

The final seven views were captured in software-rendered Chromium 156. The original dry street recorded 133 scene draw calls both before and after the follow-up at the matched viewpoint. The capture results support the foreground art review. The outer plaza and garden still have less urban enclosure and density than the original street.

### Visual cost and remaining review

| Measure | D1 initial | After the visual follow-up |
| --- | ---: | ---: |
| Resident and all D1 detail triangles | 9,974 | 11,692 |
| Modeled color-pass draws, dry / with up to four wet draws | 17 / 21 | 17 / 21 |
| Complete gzip build | 2,253,273 bytes | 2,254,638 bytes |
| NullEngine generator-step P95 / maximum | 0.612 / 4.505 ms | 0.403 / 4.255 ms |
| Generator steps above 2 ms | 8 of 1,000 | 2 of 1,100 |

Most of the extra triangles are at eye level in the storefronts, planting and seating, batched into existing meshes. The gzip distribution grew by 1,365 bytes. The final isolated NullEngine run used 25 measured passes after five warmups and confirmed that mesh, sign texture, material and caster counts returned to the resident baseline after disposal. This small sample excludes rasterization, shader readiness and GPU upload. The timing differences do not establish a speedup. SwiftShader screenshots support art review. Hardware frame rates, night lighting and long-range urban enclosure still need review. All 36 automated tests and the production build passed again.

## Unresolved issues and proposed D2

Current pedestrian access, grade, the Jagat exterior and exact distances still need reference evidence. Hardware profiling should isolate mesh apply, dynamic signs and first-time effect readiness behind the 2 ms construction target, then repeat the route in desktop browsers and on a representative physical phone. A longer fault/backtracking run should verify visibility, warm reload, heap and resource stability and the night/rain composition on hardware.

For D2, review a single Street A continuation beyond the planted edge toward a documented surface-parking frontage. Use a short pedestrian connector and a visible turnaround, with parking circulation retained as context. Verify public access, grade and landmark references before opening that boundary, and establish D1 hardware baselines before adding imported assets. D1 ends at the current planted-edge rail. D2 requires a separate decision.
