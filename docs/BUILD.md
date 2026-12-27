# Street study · development notes

## Baseline and ownership

The selected Sectors directory was empty with no Git history. The V2 ZIP contained seven Markdown documents. The earlier Unity project in Projects is a separate first-person greybox and was left untouched. The project retrospective in Downloads matched the local archived copy. It describes a discontinued prototype. The older male protagonist sheet and architecture reference informed the direction only. There was no existing Babylon application in the selected project to reuse.

The student from the supplied varsity jacket turnaround is the playable Meher. The retired Girl.blend study has been removed from the runtime and production output. The shop names, missing roll, receipt, clock time and checkpoint locations are authored examples for a short investigation. These are open for review. The proposed 5 km² area remains unmeasured.

| Resource | Provenance and use |
| --- | --- |
| public/models/meher.glb | Original 3D geometry fitted to the user-supplied turnaround. 20 joints, 7,124 triangles, single skinned mesh. The embedded texture is the supplied PNG. |
| tools/character/meher.py | Builds a mesh from cross sections in the sheet's pixel coordinates. Separate UVs for the front, back, sleeve and shoe profiles. The other pose images informed movement. No image cutouts or external skeletons are used. |
| src/player/actor.ts and motion.ts | Distance-based leg motion, arm drive, fist curl, ponytail rotation, airborne and landing poses. The mesh and motion remain an approximation of the drawings. |
| public/models/shopfront.glb | Original eight-metre shop module made with tools/sculta/shopfront.sculta. The supplied sculta-main.zip contained a standalone WASM module with no host imports. Only this build-time module was used. It is not part of the client download. |
| src/render and src/world | Original batched geometry, vertex colours, repeated grain, canvas signs, lighting, pedestrians and street props. No third-party city models, fonts or music. |

Sculta exported nine meshes with normals and UVs, 102,256 bytes before network compression, a threshold-centred pivot, and a 2.3 m clear opening. The command emits strict geometry results and assembly lint. Lint flags overlapping trim, long thin components and disconnected arrays of decorative slats. These are independent decorative parts in this prototype. The gameplay opening uses its own proxy. Compare the in-engine shop view with the Sculta preview in tools/sculta. A controlled size and visual comparison against a procedurally identical storefront remains open.

## Technical map

- **src/main.ts** owns the render loop, orbit and photo cameras, evidence capture, notes, input and debug display. The camera boom uses a line test against simplified collision boundaries.
- **src/world/layout.ts** stores local metres with +Y up, X across the street and +Z along the route. Movement uses a 0.28 m horizontal radius, kerb height sampling and a low shop threshold. Jumps have a 5.45 m/s launch velocity and 17 m/s² gravity. Bench seats support landings, bench backs and shop walls block movement. The original corridor still spans z = −38 to +86. Its east junction now opens onto a short service-lane streaming proof.
- **src/render/monsoon.ts** draws depth-tested streaks on the street and omits the covered shop areas. Water expands from four independent pothole origins with a 16 s fill and a 38 s drain. The shelter volumes and rates are authored for this street.
- **src/world/cell-map.ts**, **cells.ts** and **asset-cache.ts** index the three frontage bands and two service-lane cells by X/Z footprint and connectors. The scheduler predicts demand, shares requests, stages mesh construction, retains inactive detail briefly, and disposes distant roots and their owned resources. A resident road and visible collision proxies remain usable when the lane detail is unavailable. Scene materials, the shop interior and original NPCs remain resident. The [Milestone C report](../PHASE_2_MILESTONE_C_REPORT.md) records the stress tests and scope limits.
- **src/gameplay/case.ts** tracks three discoveries independently of the streamed meshes. Note progress and small JPEGs use a versioned localStorage key. No photos leave the browser. The game saves by stage and resumes at safe fixed points.
- **tests** checks pure game rules and **tools/playtest.mjs** drives real keyboard, pointer and touch input against the production build. The helper collects samples of browser animation frames. Brief samples cannot establish long-session performance.

## Map audit

Each of the supplied plans is a one-page CAD plot. Sectors 8, 9 and 16 are A2. Sectors 10 and 17 are A3. Poppler warned about missing display fonts and one AutoCAD character collection. Check any small lettering against the original before relying on it. The map tool overlays approximate junctions, selected centre lines, plots and green sites. The coordinates describe the 900 px raster of each page. No sheet has been converted to geographic metres.

The candidate joins are reciprocal in the sheet labels. Sector 17's right edge faces 9's right edge. Its top edge faces 16's top edge. Fitting a common sheet orientation will require rotating the Sector 17 trace relative to the others. Junction marks and printed drawing scale need independent calibration. Verify two or more correspondences per edge, test centreline residuals and check the central four-sector junction before accepting a metric layout. The current draft contains sample traces only. No game streets were built from guessed GIS coordinates.

## Early street test record

The figures below are from the initial street study. For the current build, use the [Milestone C baseline and measurements](../PHASE_2_MILESTONE_C_REPORT.md#verification).

The production build and all 18 Node tests passed. Vite warned about the 1.50 MB main JavaScript chunk, which compresses to about 373 kB. The entire build including lazy chunks compresses to 2.24 MB. Chrome completed the case, verified both JPEGs, restored progress on reload, returned to the opening section and restarted. The movement test measured 2.65 m/s walking and 6.8 m/s sprinting, confirmed a touch jump and landing, and observed puddle fill at 3%, 54% and 100% before draining to 95%. See the [case test](../captures/playtest.json), [movement test](../captures/movement.json) and [round trip](../captures/traverse.json).

The tests used headless Chrome 159.0.8154.113, Windows ANGLE D3D11 and AMD Radeon 740M, with the gzip loopback server. Browser Resource Timing transfer sizes include estimated header overhead, not packet capture. Cold starts used fresh browser contexts. Warm results use a normal reload in the same context. The marker for interaction follows the first ready scene render.

| Test | Observation |
| --- | --- |
| Cold, 1280 × 720 | 2,028,857 B transferred by interaction in 2.280 s |
| Warm reload | 3,358 B transferred by interaction in 0.648 s |
| Cold three-section sprint | 2,029,249 B cumulative through the far section and 300 additional bytes on return |
| Outbound, 1,573 browser frame intervals | 138.2 FPS mean, 6.9 ms P50, 7.4 ms P95 |
| Return, 1,645 intervals | 143.7 FPS mean, 6.9 ms P50, 7.3 ms P95 |
| Touch emulation, 390 × 844, 80 ms latency, 10 Mbps downstream | 2,028,857 B, 2.670 s to interactive on the same desktop GPU |

Both transfer targets were met locally. The sprint samples stayed within the 16.7 ms desktop frame budget at P95. JS heap samples were 96.8 MB outbound and 101.1 MB on return, with ordinary garbage collection. Phone performance, separate GPU timing and long-session stability still need testing.

## Review gates

1. Review Meher from the front, side, rear and in motion. Check shoulders, jacket hem, knees and feet for clipping or sliding. Test walk-to-sprint transitions and landings near the benches.
2. Play the route at walking speed. Check entry, counter visibility, NPC paths, clue order, camera wall contact and weather readability. Current NPCs are simpler than the lead. Repetition remains on distant shop bays, there is no sound pass, and the surfaces need an authored painted art pass.
3. Inspect transfer and frame measurements on target hardware. Targets are ≤8 MB through first interaction and ≤20 MB cumulative through the playable slice, 60 FPS desktop and 30 FPS mobile. Capture long sessions, asset pressure, GPU timings and an actual phone run before accepting performance.
4. Resolve geographic scale, art and traversal feedback before increasing coverage. Keep the project local until rights for the supplied character are resolved.
