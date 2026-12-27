# Phase 2 · Milestone A audit

**Result: Baseline reproduced. Geographic placement ready for review.** No production source, game content, save format or preview configuration changed. The build and browser audit used the current playable slice. Candidate A is the recommended first extension and is still a design proposal.

The subsequent Chrome startup investigation and repaired-build timings are recorded in the [startup incident report](PHASE_2_CHROME_STARTUP.md).

## Reproduced baseline

Windows, Node 22.23.5, npm 10.9.9, headless Chrome 159.0.8154.113 and AMD Ryzen 7 7445HS with Radeon 740M, using ANGLE/D3D11. The tests used the existing gzip loopback server on an ephemeral port. Browser Resource Timing transfer sizes include estimated header overhead. Warm reload can reuse a local body or revalidate it and therefore transfers fewer bytes. One recorded run per profile is the comparison baseline, with frame distributions reported separately.

| Scenario | Observed transfer | Interactive or frame timing |
| --- | ---: | --- |
| Cold desktop, 1280 × 720, fresh context | 2,028,857 B to ready frame | 2.779 s to interactive |
| Warm desktop, normal reload in the same context | 3,358 B to ready frame | 0.847 s to interactive |
| Cold touch emulation, 390 × 844, 80 ms latency, 10 Mbps down, 4 Mbps up | 2,028,857 B to ready frame | 2.768 s to interactive |
| Cold desktop sprint, outbound from Z = −4 to Z = 73.1 | 2,029,249 B cumulative | 1,539 intervals, P50 7.0 ms, P95 13.3 ms, P99 14.3 ms |
| Same sprint, return to Z = −4.3 without reload | 2,029,549 B cumulative | 1,632 intervals, P50 7.0 ms, P95 7.4 ms, P99 7.6 ms |

Both sprint ends reported 6.80 m/s. The start, junction and arcade frontage regions participated. The return added 300 B in Resource Timing for a revalidation of the books manifest. JavaScript heap snapshots were 95.5 MB outbound and 92.9 MB on return. These samples cover one round trip. GPU memory and long-session retention are unmeasured. The emulated phone uses the desktop GPU.

The current slice is below the 8 MB startup and 20 MB cumulative transfer budgets in the runs above. Both sprint legs stayed inside the 16.7 ms desktop target at P95. The 20 MB budget must be tested again with the first new plaza included. The build's complete gzip estimate is 2,244,217 B including lazy output. Vite still reports the 1.50 MB uncompressed entry chunk. The main entry is 372,778 B gzip and the character GLB 1,464,836 B gzip. Optimize those only if later measurements warrant it.

## Resource ownership and measurement gaps

| Lifetime | Current resources | What to measure in B and C |
| --- | --- | --- |
| Scene | Meher, shared materials and grain, sun and shadows, core rain and puddle state, road and kerbs, collision, camera queries, signals, furniture, trees, NPC objects and the Noor Photo interior | Keep these stable while the first GPS route and cell transition are tested. Track mesh/texture/draw counts and time tails on the same run. |
| Frontage activation | Visual detail for three bands. Cell handles dispose meshes and local sign assets. The proxy frontage, ground and walls persist. | Time fetch, validation, creation, installation and first presentation independently. Exercise failure/abort and disposal on the boundary actually being introduced. |
| Network/cache | Three raw manifests total 243 B on disk. Two stay in the current raw manifest cache. Meher and the shopfront are imported separately. Browser HTTP caching can revalidate an evicted manifest. | Log requests by version and consumers, retained decoded bytes, object/resource counts, and actual transfer separately. |
| Navigation and case | Case stage, save data, objective position and ground/camera queries are independent of the frontage lifetime. No route graph exists yet. | Keep graph and mission state separate from cell geometry. Check persisted stages while routing and while a visual cell rebuilds. |

The recorded sprint crossed frontage bands over permanent pavement. It establishes a comparison run for visual streaming and cannot validate eviction of a physics cell. The debug overlay quantizes location samples and describes current scene resources. It does not timestamp seam readiness or isolate GPU upload. For C, add test-only traces for intent, fetch, decode, build, physics-ready, first draw and crossing, tied together with stable cell IDs. Keep aggregate and near-seam frame samples, and use the existing cold/warm profiles before adding a throttled continuous sprint and repeated return loops.

### Provisional boundaries

- Existing map coordinates use local X/Z metres. Keep the three legacy facade bands with borders at Z = 4 and Z = 54 as instrumentation checkpoints. Preserve the authored units, collision, weather rules, scene geometry and save positions during B.
- For the first extension, test the existing cross-street approach as one handoff and divide new content into an approach block and a plaza block. Use the next confirmed junction or pedestrian opening as a content seam. Keep continuous pavement and support data through those seams. Keep the long-axis ends capped until their continuations are validated.
- Start preloading as soon as the relevant approach becomes a likely turn. At 6.8 m/s each second of measured request-to-safe-ready delay consumes 6.8 m of runway. As an example, 2 seconds plus 1 second of reserve needs about 20.4 m. This example sets no fixed chunk size or preload radius. Use measured latency and reserve on the new content, keep visible proxies at longer plaza sight lines, and prefer smaller work units inside any dense block that misses the frame budget.

## Geographic review

[Interactive candidate map](PHASE_2_SECTOR_17_TIE_INS.html) · [Five-sheet draft overlays](../captures/plan-review.html)

The PDF renders as a one-page A3 CAD plot. It shows the Sector 17 commercial core, internal streets, pedestrian spaces, parking, green areas and named landmarks. The printed scale field is blank in the inspected render. Poppler reported font substitution and an AutoCAD character collection warning, so use the source to check any small labels. The overlays use page pixels for review. The alignment, dimensions, actual entrances and public access remain provisional.

| Candidate | Fit | What remains uncertain |
| --- | --- | --- |
| **A · Commercial approach, recommended** | Set the existing longitudinal street along the internal street on the upper side of the commercial core in sheet orientation. Use the junction approach toward the pedestrian core near Jagat Cinema as the first expansion route. This keeps the existing corridor intact and gives a short arrival at the plaza. | Exact tie-in, grades, pedestrian access, and how the authored four-way junction connects to the plaza without admitting vehicles into it. |
| **B · Southern service street** | Follow the lower internal road by the southern blocks. Use a central service approach for a longer pedestrian link toward the core. This leaves more room for parking and service-frontage variety between the case and the plaza. | Requires a transition at the street junction and more changes to the walking route around service traffic. |

The existing five-sheet index has reciprocal candidate joins for 8↔9, 9↔10, 10↔16, 9↔17 and 16↔17. The audit script confirmed the edge labels, including 9 right to 17 right and 16 top to 17 top in sheet coordinates. This checks adjacency labels, with no metric fit residual yet. Before placing permanent perimeter connectors, mark at least two shared physical correspondences per edge, account for differing rotations, and record a fitting residual. If no dimensioned map is available, seek approval for gameplay compression and keep it explicit in the map data. No new survey or reference is needed to draft the GPS map for the original corridor.

## Commands and evidence

| Command | Result |
| --- | --- |
| `npm.cmd test` | 18 passed, zero failed |
| `npm.cmd run build` | TypeScript and Vite passed, with the existing chunk-size warning |
| `node tools/playtest.mjs` | Completed case, preserved JPEGs through reload, restarted, and verified simulated touch camera and movement. [Report](../captures/playtest.json) |
| `node tools/traverse.mjs` | Reached the arcade and returned at 6.8 m/s with no reported page errors. [Report](../captures/traverse.json) |
| `node tools/movement.mjs` | Verified on-foot speeds, jump and landing with simulated touch, and progressive puddle readings of 3%, 57%, 100% and 95% after rain stopped. Reviewed the dry interior and outdoor rain through the doorway. [Report](../captures/movement.json) |
| `node tools/maps/audit.mjs 'D:/Unity'` | Rendered five supplied plan sheets and verified reciprocal draft labels. [Review](../captures/plan-review.html) |
| Local Chrome overlay smoke check | Both candidate toggles redraw independently. On a 390 px viewport the map scrolls inside its panel. No page errors. |

## Review before B

Milestone B can route the envelope, scooter and clock using the existing game coordinates. Final Sector 17 placement can be decided before Milestone D. The next implementation step is a small 2D map and a pedestrian graph for the current corridor, using the baselines in this report for HUD and performance comparisons. A physical phone profile, long-session streaming test and verified scale remain open.
