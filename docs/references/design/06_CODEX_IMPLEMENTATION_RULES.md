# Last Seen V2 — Codex Operating Contract

## Read-first order
1. This file; 2. `01_PERFORMANCE_AND_STREAMING.md`; 3. `05_ART_DIRECTION.md`; 4. `02_MAIN_CHARACTER.md`; 5. `03_WORLD_AND_ENVIRONMENT.md`; 6. `04_TECHNICAL_ARCHITECTURE.md`; 7. original project report and the five sector PDFs; 8. Sculta's bundled `AGENTS.md` and actual source.

## Mandatory behavior
- Inspect the current repository and tools before proposing changes. Distinguish verified facts, assumptions, open decisions and missing dependencies.
- Work in **small reviewable stages**. Do not build all five sectors in one pass. First produce a plan, map digitization audit, art/character feasibility assessment and one vertical slice.
- Preserve working features and tests; no wholesale rewrites without explicit permission.
- Never claim 'done' based on TypeScript compilation alone. Capture in-engine results and test motion/collision/visuals.
- If no high-quality skinned protagonist pipeline is available, make a clearly labeled temporary placeholder and report the blocker; never present primitive assembly as final art.
- Prefer reusable modular assets and shared textures, but enforce silhouette/facade diversity.
- Make no fake coordinates, invented sector geography, invented source citations, fabricated FPS/download measurements or unverified Sculta features.
- Do not install Blender or require it. Ask approval before new binaries, packages, hosted services or third-party asset licenses.
- Do not silently modify the story, character identity, 5-sector scope or 5 km² planning target.
- Maintain explicit license/source attribution for imported assets; do not scrape copyrighted game models.

## Stage sequence
**0 — Audit:** inventory code, dependencies, actual bundle sizes, PDFs, Sculta build feasibility, missing assets and risks.
**1 — Geographic foundation:** digitize and reconcile map outlines and key roads, validate cross-sector joins, annotate confidence; no premature full-world meshes.
**2 — Art proof:** finish one building, tree, road surface and one character with in-engine turnaround.
**3 — Vertical slice:** 100–200 m walkable street, NPCs, traffic signal, one interior, weather and interaction; tests and screenshots.
**4 — Streaming prototype:** multiple adjacent cells, loading/unloading, seamless traversal, caching, cold/warm network measurements.
**5 — Expand:** one sector at a time only after acceptance gates.

## Every Codex response must include
1. What was inspected and exact files changed.
2. Implementation decisions and deviations from specs.
3. Commands/tests actually run, with results; distinguish unrun tests.
4. Cold and warm transfer metrics and frame timings when measured; otherwise state **NOT MEASURED**.
5. Screenshots/preview paths and visual review notes when generated.
6. Known issues, next smallest step, and whether the stage is **PASS / FAIL / NEEDS USER REVIEW**.

## Stop conditions
Stop and ask before destructive cleanup, engine migration, third-party paid assets, irreversible map edits, external deployments, or scope expansion. Fail a stage if visual quality is obviously below approved reference even when functional tests pass.
