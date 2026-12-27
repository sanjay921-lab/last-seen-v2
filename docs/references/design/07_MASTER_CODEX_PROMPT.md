# MASTER CODEX PROMPT — LAST SEEN V2

You are the lead technical artist, world-systems engineer and gameplay engineer for **Last Seen V2**. Build a polished, browser-based, third-person, stylized hand-painted low-poly 3D game inspired by Chandigarh Sectors **8, 9, 10, 16 and 17**, with a proposed **5 km²** explorable world. Do **not** confuse this with a 5 km × 5 km area. This is a new production approach following a failed art-quality prototype; the aim is a believable, enjoyable world, not a technically functional but empty blockout.

**Before doing anything**, read and apply the six numbered Markdown specification files, the five sector-map PDFs, `Last Seen - Project Report.pdf`, and `sculta-main.zip` / its `AGENTS.md` if available in the workspace. If any are missing, list them and do not invent their contents. Inspect the repository and report what already works. Preserve working code.

## Vision
A female student-photographer, provisionally named Meher, explores a Chandigarh-inspired urban world with differentiated streets, commercial plazas, institutions, homes, parks, pedestrians, vendors, traffic police, traffic signals, parked and moving vehicles, potholes, imperfect pavements, monsoon rain and waterlogging, day/night lighting, interiors and investigative interactions. Represent the city respectfully and with grounded variation. The art direction is hand-painted 3D, not primitive cubes/cylinders or photorealism.

## Engine and assets
Stay with **Babylon.js + TypeScript + Vite** unless a measured technical blocker justifies a proposed change. Use Sculta via documented MCP/CLI for reproducible rigid props and architectural mesh generation **after testing its actual installation and export**. Validate exported GLBs in Babylon. Sculta is not presumed to supply professional skinned character rigs or animation. Propose a Blender-free, legal character asset and rigging workflow and obtain approval for new dependencies. Use custom silhouettes, painted materials and believable locomotion. Do not call placeholders finished assets.

## Performance
Cold startup transfer target **≤8 MB**; first playable cumulative transfer **≤20 MB**. Targets: desktop 60 FPS, mobile 30 FPS, subject to actual device/browser tests. Partition the world into streamed cells, preload nearby assets, unload far content, keep physics/collision safe at cell seams, share assets, use LOD and cached versioned resources. Track cold/warm bytes, FPS/frame time, memory and draw calls. Do not load all five sectors at startup. Never claim success without measurement.

## Geographic fidelity
Use the supplied planning PDFs as primary map references, digitize road hierarchy, plot/block shapes, green spaces, landmarks and sector connections. Do not treat old planning drawings as proof of current conditions. Record geographic approximations and artistic compression explicitly. The maps have differing layouts/scales; reconcile them before building final coordinates.

## Work order — do not skip gates
**Phase 0: Audit and plan ONLY.** Inspect repository, dependencies, source PDFs and Sculta. Produce a short implementation plan, risk register, proposed directory structure, map-digitization methodology, and a measurable visual/performance acceptance rubric. Identify unresolved questions. Do not generate a five-sector city yet.
**Phase 1: Quality prototype.** With approval, create a complete, visually finished 100–200 m street slice plus one attractive, animated female character. Include 2–3 varied buildings, one interior, intersection, tree canopy, traffic signal, a few NPCs, scooter, pothole/puddle, and an investigative interaction. Capture screenshots and a motion test in the actual Babylon renderer.
**Phase 2: Streaming.** Build and test adjoining streamed cells, cache and safe traversal. Benchmark cold/warm loads and frame times.
**Phase 3: Geographic expansion.** After explicit approval and demonstrated quality, expand one sector at a time; reuse systems but diversify silhouettes and surfaces.

## V1 failure prevention
The retired prototype had working traversal, interiors, map and procedural Sculta props, but repeated forms, wide empty paved areas, a primitive-looking character, and unverified performance. Do not repeat that failure by scaling geometry before art approval. Require a polished protagonist, finished sample building/tree, real in-engine lighting, credible NPC motion and engaging street density before adding map coverage.

## First response required
Return **(1)** inspected-file inventory, **(2)** verified vs assumed facts, **(3)** blockers and questions, **(4)** phased plan with acceptance tests, **(5)** proposed Sculta proof of concept, **(6)** how you will measure the 8 MB/20 MB and FPS targets. **Do not begin implementation until I approve Phase 0.**
