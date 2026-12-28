# Last Seen V2 · D1 polish, D2 and D3

## Starting point and geographic plan

The clean starting revision was `32e6269` on `cloud-development`. The archived D1 views show the original street's close storefront rhythm and a visibly more open skyline beyond Jagat, Chowk and the planted edge. D1 initially had no NPCs. The five original NPCs followed time-indexed paths and shifted sideways near Meher without a physical body. All six original scooters were static scenery, including the protected investigation subject. The renderer uses shared gouache materials and existing GLTF materials. The Sculta recipe, preview and reproducible standalone WASM exporter are checked in, but this Cloud checkout has no Sculta executable or WASM. [D1 baseline, screenshots and measurement method](PHASE_2_MILESTONE_D1_REPORT.md)

The Sector 17 CAD plot depicts Street A continuing past the planted courts along the commercial block. The large crop in D0 shows car parking below the right-hand arm of Street A in sheet orientation, near the K.C. Theatre block. Under the authorized provisional Option A transform, sheet-right is world +Z and sheet-down is world +X. D2 continues the planted-edge walk in +Z and provides a visible pedestrian end and an approach along the near side of the surface parking. D3 uses an authored low-speed out-and-back on the parking side of that frontage, running parallel to Street A along +Z. A pedestrian access point joins it from D2. There is no vehicle path through the existing Service Lane, Chowk or the arcade. The routes are gameplay interpretations of the street/parking relationship. Genuine access, grades, distances, road connections and present-day facades remain unverified. [Sector 17 CAD plot](docs/references/maps/Sector-17-Model.pdf) · [Option A fit](PHASE_2_MILESTONE_D0_REPORT.md)

## D1 checkpoint

Baseline rerun at `32e6269` passed the six Node suites and built 2,254,638 gzip bytes. The baseline gallery and recorded original-street 133 draw-call sample are in the archived D1 report. The last comparable saved-stage Chromium route at `d2de62b` recorded 2,032,536 bytes at interaction, 2,035,068 at arrival, and construction P95 10.8 ms on SwiftShader. Those are historical measurements with their original commits, not a fresh GPU profile.

D1 adds a cinema annex, a low civic range with a stair volume and recessed openings, and two different service-court edges. They sit beyond the visible walking boundaries. The paper display and shaded arcade remain in use. Five new authored passerby variants add different heights, skin/palette selections, hats, hair, neckwear and bags. The existing five appearances remain. Logical bodies are independent of Babylon and detail tickets. Nearby meshes mount one per frame and dispose beyond the viewing radius. NPCs stop on contact, idle and can reverse a blocked path. Walking and jumping use the same occupied-space radius and tangential motion; the old player-triggered lateral displacement is removed. The full suite passed 38 tests, including sprint and airborne contact from four directions and a crowded arcade. The build passed at 2,256,189 gzip bytes.

## D2 checkpoint

Street A now crosses the planted-edge opening at Z=84, X=(86,92), with resident support and rails to the walking end at Z=108. The GPS graph passes through the same opening and retains its case goals. The parking-side geometry adds a maintenance range, stair silhouette, paved ribbon and marked surface-parking apron. A versioned D2 manifest uses the existing palette and stages its visual loads independently of traversal. A nearby puddle uses the shared wet/dry clock. The full 40-test suite and production build passed (2,256,975 gzip bytes). Tests cross in both directions with a failed request, block a closed part of the seam and route back to the clock.

## D3 code checkpoint

Two streamed cells share the existing parking apron and use a one-turnaround road envelope, X 105.4–122.6 and Z 87–129.75. Pedestrians enter via the frontage opening at X=104, Z=(94,100), beside a painted crossing. The boundaries are legible in resident geometry and drivers cannot leave the road footprint. The route has no link from the original case street into the parking roadway for cars.

The compact car, scooter and tirri use original painted procedural shells and separate speed, steering, acceleration, brake and reverse settings. The scooter uses a slow backward roll. They have keyboard and touch input, an orbit-based trailing driving view, and proximity entry and clearance-checked exits. Vehicles and NPCs keep physical shapes separate from their visual roots. Vehicle positions last for the session and reload starts from the original case checkpoint with the parked defaults. The evidence record is unchanged. The existing scenery scooters remain parked. The 45-test suite and production build passed at 2,261,321 gzip bytes. Deterministic tests exercise vehicle/body contact, tight turns, braking and reversing, exit clearance, case records, and a road seam when detail fails.

## Asset-by-asset improvement inventory

Priorities are **high** for a remaining contact/readability issue, **medium** for polish, and **low** for optional work. Cost figures in this inventory are rough incremental design allowances, not measured bytes or draw counts. One draw refers to one added color-pass batch. “Paint” links refer to the checked-in procedural/original source. “Plan” is the supplied Sector 17 drawing. No external photo, model or texture was added.

### Characters and vehicles

| Asset and in-game location | Implemented in this task | Weakness and proposed improvement | Reference | Sculta fit and estimated cost |
| --- | --- | --- | --- | --- |
| Meher · every playable view | Pose for mounted scooter and tirri; existing character and controls retained | Medium · refine hand-to-grip and seat fit after testing on a larger display. Existing jacket and face need no material change | [Actor](src/player/actor.ts), [turnaround](tools/character/reference/turnaround.png) | No for skin/animation. Pose-only tuning adds no texture or draw |
| Original teal passerby · west pavement | Physical contacts and distance-owned mesh | Medium · silhouette can use a softer shoulder-to-neck transition | [Actor](src/player/actor.ts) | No for body rig; roughly 100 triangles budget |
| Original rust cap passerby · east pavement | Physical contacts and distance-owned mesh | Low · separate cap brim from crown across a wider view | [Actor](src/player/actor.ts) | Only rigid hat possible; use current batch; <100 triangles |
| Original plum passerby · north arcade side | Physical contacts and distance-owned mesh | Medium · dark hair and shirt merge under night lighting; differentiate values | [Actor](src/player/actor.ts) | No for actor; palette-only |
| Original ochre cap passerby · western north footway | Physical contacts and distance-owned mesh | Low · pocket seam and cleaner arm silhouette close up | [Actor](src/player/actor.ts) | No for animation; <100 triangles in same batch |
| Original blue passerby · junction | Physical contacts and distance-owned mesh | Low · face needs a clearer profile when passing | [Actor](src/player/actor.ts) | No for actor rig; <100 triangles |
| Taupe cap passerby · Jagat forecourt | New silhouette, scarf/bag and physical path | Medium · hand shape and turnaround blend at endpoints | [Crowd](src/player/crowd.ts), [actor](src/player/actor.ts) | No for animation; procedural pose refinement |
| Teal passerby · outer commercial walk | New height/garment variation and physical path | Medium · longer garment shape would differentiate at distance | [Crowd](src/player/crowd.ts), [actor](src/player/actor.ts) | No for rig; <150 triangles |
| Clay and cream passerby · inside commercial arcade | New smaller silhouette, long hair and bag; physical constrained route | High · review sideways player movement and compressed camera during close passing on hardware | [Crowd contact tests](tests/crowd.test.mjs), [actor](src/player/actor.ts) | No; profiling and path tuning have no asset cost |
| Slate cap passerby · Chowk | New taller silhouette, headwear and physical path | Low · customize idle glance by the seats | [Crowd](src/player/crowd.ts), [actor](src/player/actor.ts) | No; one rotation update |
| Ochre bag passerby · garden path | New shade/warm palette and shoulder bag; physical path | Medium · distinguish garment hem in walks away from camera | [Crowd](src/player/crowd.ts), [actor](src/player/actor.ts) | No for body; <100 triangles |
| Olive passerby · parking crossing | New variant and physically present across service road | High · test early yielding and visibility in night rain with a moving vehicle | [Crowd](src/player/crowd.ts), [driver](src/player/driving.ts) | No for animation; measured path tuning preferred |
| Compact car · first parking bay | Original beveled shell, roof, panes, hubs, lamps; playable | Medium · wheel arches and clearer rear pillar shape from the driving camera | [Vehicle art](src/world/vehicle-art.ts) | Yes for rigid shell, after reproducible GLB validation; budget <30 KiB gz and one batch |
| Scooter · middle parking bay | Original body, saddle, bars and stalk mirrors; playable | High · finer seated grip/ankle alignment and visible steering at the front wheel | [Vehicle art](src/world/vehicle-art.ts), [actor](src/player/actor.ts) | Yes for fairing only; preserve lightweight rotating parts; <20 KiB gz |
| Tirri · outer parking bay | Original open-sided cabin, canopy, front wheel and bench; playable | Medium · strengthen rear roof taper and bench upholstery separation | [Vehicle art](src/world/vehicle-art.ts), [Plan](docs/references/maps/Sector-17-Model.pdf) | Yes for chassis and canopy; <30 KiB gz if visibly better |
| Six legacy scenery scooters and yellow case subject · original street | Kept static, with case coordinates and colliders preserved | No change recommended for clue silhouette or signage. Low · retain parked color variety if detail is revisited | [Street](src/world/street.ts), [case](src/gameplay/case.ts) | Possible for shared rigid template, but careful same contact and no extra draws |

### Architecture and signs

| Asset and in-game location | Implemented in this task | Weakness and proposed improvement | Reference | Sculta fit and estimated cost |
| --- | --- | --- | --- | --- |
| Meher's original shop row · bookstore to junction | Preserved | No change recommended for established shop/pavement rhythm. Low · reduce repeated fine slat cost in distant facades | [Shop renderer](src/world/shops.ts) | Yes for reusable rigid trim; no new draw if merged |
| Kapoor Books displays and sign · original street | Preserved | No change recommended for books and recognizable sign. Low · atlas if a larger reused signage set lands | [Shop renderer](src/world/shops.ts) | Suitable mesh sign back only; texture-atlas budget <32 KiB if generated |
| Noor Photo marquee, shopfront and glazed opening | Existing Sculta GLB and handcrafted trim retained | No change recommended. Preserve exact thresholds and photo framing | [Sculta recipe](tools/sculta/shopfront.sculta), [build instructions](docs/BUILD.md) | Existing rigid fit is appropriate; preserve current GLB budget |
| Noor Photo counter, collection envelope, shelves and lamps | Preserved | No change recommended for placement and readability. Low · resolve low-light envelope contrast if measured | [Shops](src/world/shops.ts), [case](src/gameplay/case.ts) | Yes for rigid cabinet only; collision and clue unchanged |
| Original upper facades, balconies, rooftop water tanks and signs | Preserved | Medium · show fewer repeated floor details from afar | [Shops](src/world/shops.ts) | Yes for repeating grilles; shared meshes before binary transfer |
| Arcade clock and original warm windows | Preserved | No change recommended for clock position, hands or glow | [Shops](src/world/shops.ts), [case](src/gameplay/case.ts) | Yes for rigid clock bezel if ever replaced; no reason to replace |
| Lane panels, directional sign and safety rails | Preserved | Low · add distance legibility before adjusting paint or lettering | [Lane art](src/world/service-lane.ts) | Rigid panel bracket possible; same draw and no external atlas required |
| Jagat cinema mass, marquee, doors and poster cases | Added projection stair and annex scene edge | Medium · obtain current exterior references before claiming an accurate elevation | [Plan](docs/references/maps/Sector-17-Model.pdf), [Sector 17 art](src/world/sector17-art.ts) | Yes for stepped cinema trim only if visible improvement; <35 KiB gz |
| Commercial columns, roof, shutters, display goods and Paper & Print | Preserved strongest D1 bays | No change recommended for layered display fronts. Medium · close-range shop shutter reveal depth in future | [Sector 17 art](src/world/sector17-art.ts), [Plan](docs/references/maps/Sector-17-Model.pdf) | Yes for repeated trim; retain grouped draws and resident columns |
| Chowk civic backdrop and stair bay | Added a low facade and one taller vertical range | Medium · give the vertical range better parapet detail from distant approaches | [Plan](docs/references/maps/Sector-17-Model.pdf), [Sector 17 art](src/world/sector17-art.ts) | Yes for a rigid facade template; keep within 500 added triangles |
| Garden-edge service ranges and slatted windbreak | Framed both sides with different profiles | Medium · tie roof and window silhouettes into the approach on physical-device FOV | [Sector 17 art](src/world/sector17-art.ts) | Yes for slatted module, currently no new material required |
| Street A maintenance facade, stair tower and wayfinding | Added streamed frontage and sign | Medium · add use-specific poster/livery after geographic reference review | [Plan](docs/references/maps/Sector-17-Model.pdf), [Sector 17 art](src/world/sector17-art.ts) | Yes for rigid stairs; use current sign canvas before adding a texture |

### Surfaces, vegetation, fixtures and effects

| Asset and in-game location | Implemented in this task | Weakness and proposed improvement | Reference | Sculta fit and estimated cost |
| --- | --- | --- | --- | --- |
| Original asphalt, crossings, painted centerlines and pothole rims | Preserved | No change recommended for existing wet response and scene contrast | [Street](src/world/street.ts), [wet rendering](src/render/monsoon.ts) | No for diffuse/specular response; paint remains shared |
| Original pavement slabs, dropped curbs and leaves | Preserved | Low · streamline tiny marks at distance before adding any other scattered detail | [Street](src/world/street.ts) | Rigid curb optional; existing geometry matches collision |
| D1 Jagat and commercial stone ribbons | Preserved | No change recommended for thresholds and stone tone | [Sector 17 art](src/world/sector17-art.ts) | No for simple painted planes |
| Chowk paving, inlay and seat court | Kept prior follow-up treatment; new distant composition | Medium · compare legibility under night rendering and lower phone resolution | [Sector 17 art](src/world/sector17-art.ts) | No for flush paint; no added draw planned |
| Street A paving and curb lip | Added resident support and staged painted bands | Medium · inspect wet transition between plaza and asphalt at walking height | [Sector 17 art](src/world/sector17-art.ts), [layout](src/world/sector17-layout.ts) | Yes for distinct rigid curb only; same mesh/material preferred |
| Parking asphalt, bay stripes, crosswalk and turnaround | Built short service road surface and resident curb envelope | Medium · finer drain and tire wear near turnaround if it reads under fog | [Plan](docs/references/maps/Sector-17-Model.pdf), [Sector 17 art](src/world/sector17-art.ts) | No for painted asphalt markings; <50 triangles same mesh |
| Railings, bollards and visible end barriers | Opened only approved links and added road-end/crossing shapes | High · verify both sticking and ease of turning beside curb boundaries on touch | [Layout](src/world/sector17-layout.ts), [driving tests](tests/driving.test.mjs) | Suitable rigid mesh; keep collision shape independent |
| Original trees, trunk accents and verge understory | Preserved | No change recommended for silhouettes. Low · distance LOD if original shadows dominate on hardware | [Street](src/world/street.ts) | Limited benefit for irregular foliage; foliage batching first |
| Chowk and planted-edge trees, shrubs and beds | Preserved varied crowns, changed distant enclosure | Low · more variation in crown height at distance, subject to profile | [Sector 17 art](src/world/sector17-art.ts) | Only planter shell, not foliage; <300 triangles in existing group |
| Benches, lane seat proxies and Chowk stone seats | Preserved shape/landing parity | No change recommended for collider handoff. Low · wood color or bevel if helpful | [Lane art](src/world/service-lane.ts), [sector layout](src/world/sector17-layout.ts) | Yes for rigid seat, near identical visual justified only after comparison |
| Tea cart, kettle, stools and shop/street props | Preserved | No change recommended around the case. Medium · one readable civic prop on Street A before any more scatter | [Street](src/world/street.ts), [Plan](docs/references/maps/Sector-17-Model.pdf) | Yes for a single cart/fixture; <15 KiB gz, one draw at most |
| Noticeboards, poster cases and garden screen | Preserved board and new skyline profiles | Low · improve eye-level contrast for the darkest authored notices | [Sector 17 art](src/world/sector17-art.ts) | Rigid board support possible; current paint needs no texture |
| Original lamp posts, wires, traffic signals and buttons | Preserved | No change recommended for visual spacing and signal cycle | [Street](src/world/street.ts) | Yes for rigid posts; keeping signal materials and code matters |
| Jagat and arcade warm lights | Kept existing near-night lights | Medium · inspect under filled rain at hardware exposure before adding lamps | [Street](src/world/street.ts), [light](src/render/light.ts) | No for lighting behavior; no new forward-light cost proposed |
| Puddles, ripple rings and shelter | Added Street A pool; shared clock, lighting and rain | Medium · compare joint runoff/small dark pools in the parking road at night; keep shelter tests | [Wet rendering](src/render/monsoon.ts), [weather](src/world/weather.ts) | No; planar surface/ripple draw before any new pool is budgeted |
| Rain streaks and fog | Extend using the current resident world and global state | No change recommended to global palette. Medium · profile fill rate with shadows on physical phone | [Wet rendering](src/render/monsoon.ts), [light](src/render/light.ts) | No for particles/fog; reduce area if phone profile requires it |
| Sky, distant skyline, closed sector edges | Added asymmetric low civic/maintenance silhouettes inside the review area | Medium · polish distant outline using approved references before extending; keep unbuilt routes visibly closed | [Light](src/render/light.ts), [sector art](src/world/sector17-art.ts), [Plan](docs/references/maps/Sector-17-Model.pdf) | Yes for static skyline shell; use current resident batch rather than extra loads |

## Render and asset decisions

A local review fixture placed matched material samples inside the running Street A scene. The bottom row uses the production painted materials and the top row uses Babylon PBR with the same grain and authored colors. From left to right the pairs are plaster, stone, metal, glazing, vehicle paint and wet road. The PBR material and specimens exist only in the capture build.

| Candidate | Daylight, rain and night review | Production decision |
| --- | --- | --- |
| Plaster | The PBR sample lightens and flattens the warm painted color. In rain it stays lighter than the adjoining wall. At night its value separates from the architecture more than intended. | Shared gouache retained |
| Stone | PBR lifts the stone value substantially. The lower row retains warmer trim in day, better contrast with rainy pavement, and darker, quieter stone at night. | Shared gouache and the existing paving response retained |
| Metal | PBR describes a cooler tint but gives modest readable edge benefit at this scale in all three conditions. | Painted metal retained for hinges, grilles and hardware |
| Glazing | Without an environment map the PBR pane does not add convincing reflection. The painted pane reads clearly in day and rain and stays in balance with emissive shop lights at night. | Painted panes with grouped trim and selective emissive details retained |
| Vehicle paint | PBR lightens the muted red and could benefit from a dedicated reflection setup, which these comparisons did not justify. Rain and night retain more coherent color in the lower row. | Original painted vertex colors and facet shading retained |
| Wet road | The two rows favor the existing darker asphalt, especially in rain and at night, where it keeps lane paint and puddles separate. The test used lower PBR roughness in rain. | Existing wet street shader retained |

No new material texture, panorama or imported asset is required at startup. The Sculta storefront remains the checked-in rigid precedent. The standalone exporter reads `tmp/sculta.wasm` and verifies NORMAL and TEXCOORD_0 in its GLB. That runtime is absent in this checkout, so no new Sculta comparison export was run. The vehicle originals use one batched mesh per body and no new visual network resource. The relevant export and source remain reproducible from their assets. [Export script](tools/sculta/export.mjs) · [Shopfront recipe](tools/sculta/shopfront.sculta) · [Art direction](docs/references/design/05_ART_DIRECTION.md)

## Verification and captures

Code checkpoints are [D1 `b2dc51e`](https://github.com/sanjay921-lab/last-seen-v2/commit/b2dc51e), [D2 `2087351`](https://github.com/sanjay921-lab/last-seen-v2/commit/2087351) and [D3 `a75ea14`](https://github.com/sanjay921-lab/last-seen-v2/commit/a75ea14). The full Node suite and production build ran at every checkpoint. Case saves retain the original stage, photo array and origin-local storage key. There is no D4 or additional case progression in this work.

The final static Babylon NullEngine probe counted 4,788 resident Sector 17 triangles across two meshes and 9,608 across its seven detail recipes. The measured individual CPU generator steps had P50 0.209 ms, P95 0.484 ms and a 33.723 ms maximum over 1,275 resumes, with nine calls over 2 ms. These are software CPU samples without browser shaders, Canvas rasterization or upload. A separate actual-mesh disposal probe mounted and disposed the nearby vehicle and character art eight times. Scene mesh and test caster counts returned to baseline each pass. The three separate vehicle mesh counts were **780, 668 and 664 triangles** for car, scooter and tirri. Four visible NPCs in the Chowk sample used 20 meshes and 4,176 triangles. The construction-slice target remains open.

### Production Chromium measurement

Chromium 156 at 640 × 360 used ANGLE Vulkan SwiftShader. From a cold browser context with an original stage-two save and a seeded JPEG, real WASD input walked to the parking frontage, mounted the compact car, drove from parking-access to parking-turn, reversed across the seam, repeated the arrival and exited. The recorded JPEG/save string was unchanged and the run returned zero captured browser console or page errors.

| Scope | Measurement |
| --- | ---: |
| Initial transfer through interaction | 2,040,470 bytes in 15.389 s |
| First pedestrian and driving route through parking-turn | 2,044,294 bytes |
| Browser animation-frame intervals, P50 / P95 / P99 | 183.4 / 533.2 / 700 ms over 643 software-rendered frames |
| Scene draw calls / active triangles at first parking-turn arrival | 57 / 108,230 |
| Live NPC visuals / vehicle visuals at arrival | 1 / 3 |
| First route: all cell entries in active state | 9 of 9 |
| Active lead before crossing | 7.654–24.397 s across the route |
| Streaming construction slice P50 / P95 / P99 and max | 2.4 / 6.2 / 2,887.6 and 2,887.6 ms over 71 slices |
| Near-repeat counts at parking-turn | 95 → 92 meshes, 25 → 25 materials, 13 → 13 textures, one NPC and three vehicle visuals both times |

The lead intervals include the slow software-rendered traversal and do not establish hardware prefetch margin. The repeated sample was a short revisit with slightly different pose and elapsed time. It cannot establish a memory bound. The full-case cold/warm/throttled matrix, long-duration soak, accelerated Chrome/Edge, physical-phone FPS and hardware GPU timings remain open. The measured saved-stage route fits under the 8 MB and 20 MB transfer budgets. The 2 ms construction and desktop/mobile frame budgets have no hardware pass.

In the capture fixture, three separate keyboard tests mounted each parked vehicle, moved and steered it, braked and exited. The car, scooter and tirri each retained the same stage-two JPEG record. Camera positioning between individual screenshots was controlled locally. The production run above used the stock build and normal game inputs. In a separate 390 × 700 Chromium touch emulation, the action button mounted the car, a stick drag moved and steered it, the square brake stopped it, and the action button dismounted it with the same save. No physical touch or phone frame-rate result is inferred.

The matched passerby views show original and D1 models at the same walking-camera scale. The original teal figure still has a compact top/leg silhouette and coarse eyes. The arcade figure reads differently through the lower height, longer hair, warm outfit, nose/profile, neck trim and bag silhouette. Both share the scene material and directional shadows. Shoulders and face anatomy remain intentionally simpler than Meher's rig. The constrained-route capture followed a walk toward a passerby at a measured center gap of 0.675 game m before reframing. The moving paths and solid contacts have automated coverage from four directions and in a narrow aisle. The image is a proximity frame, not a substitute for those tests.

### Screenshot gallery

Every row lists location, weather and the game source commit. The renderer for all rows is **Chromium 156 · ANGLE Vulkan SwiftShader**. Views use normal game cameras. PBR rows are explicitly test-only material specimens inside the running world. The (32e6269) baseline is linked separately from current footage.

| Location and framing | Weather | Source commit | In-game image |
| --- | --- | --- | --- |
| Original street, archived matched baseline | Daylight | `32e6269` | [Original street before](docs/milestone-d1/street.jpg) |
| Original street, same viewpoint after changes | Daylight | `a75ea14` | [Original street](docs/milestone-d123/street.jpg) |
| Jagat Cinema, walking and service-lane approach | Daylight | `a75ea14` | [Walking](docs/milestone-d123/jagat.jpg) · [Distant](docs/milestone-d123/jagat-distant.jpg) |
| Commercial arcade, walking and plaza approach | Daylight | `a75ea14` | [Walking](docs/milestone-d123/arcade.jpg) · [Distant](docs/milestone-d123/arcade-distant.jpg) |
| Chowk, walking and commercial approach | Daylight | `a75ea14` | [Walking](docs/milestone-d123/chowk.jpg) · [Distant](docs/milestone-d123/chowk-distant.jpg) |
| Planted edge, walking and from Chowk | Daylight | `a75ea14` | [Walking](docs/milestone-d123/planting.jpg) · [Distant](docs/milestone-d123/planting-distant.jpg) |
| Street A, from D1 through the planted-edge threshold | Daylight | `a75ea14` | [Transition](docs/milestone-d123/transition.jpg) |
| D2 surface parking frontage | Daylight | `a75ea14` | [Parking walk](docs/milestone-d123/parking.jpg) |
| Compact car, parking access driving view | Daylight | `a75ea14` | [Car](docs/milestone-d123/drive-car.jpg) |
| Scooter, parking access driving view | Daylight | `a75ea14` | [Scooter](docs/milestone-d123/drive-scooter.jpg) |
| Tirri, driving toward the road turnaround | Daylight | `a75ea14` | [Tirri](docs/milestone-d123/drive-tirri.jpg) |
| Meher and passerby sharing the covered commercial walk | Daylight | `a75ea14` | [Arcade contact](docs/milestone-d123/crowd.jpg) |
| Original and D1 pedestrian appearance at walking scale | Daylight | `a75ea14` | [Original passerby](docs/milestone-d123/legacy-npc.jpg) · [D1 passerby](docs/milestone-d123/d1-npc.jpg) |
| Chowk during rain | Rain | `a75ea14` | [Wet plaza](docs/milestone-d123/rain.jpg) |
| Jagat entrance and canopy lights | Night | `a75ea14` | [Cinema after dark](docs/milestone-d123/night.jpg) |
| Street A, six temporary PBR/painted comparisons | Daylight, rain, night | `a75ea14` + capture fixture | [Daylight](docs/milestone-d123/pbr-day.jpg) · [Rain](docs/milestone-d123/pbr-rain.jpg) · [Night](docs/milestone-d123/pbr-night.jpg) |

## Remaining limits

The Sector 17 road, trees, civic massing and local vehicle silhouettes remain authored gameplay interpretations of the layout. The last closed railing marks the end of the drivable demonstration. Further geography, case writing and D4 are outside these checkpoints. Full physical-device timing, hardware shadow/material comparisons, long-run resource stability across repeated eviction and live touch ergonomics are unfinished. NPC turning and seated hand placement are the most visible remaining motion polish. A production browser fault and cache-pressure soak would complement the deterministic fault and resource checks.
