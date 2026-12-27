# Last Seen V2 — Technical Architecture and Sculta

## Stack
- TypeScript + Vite + **Babylon.js**, with selective imports and build-size auditing. Keep Babylon rather than migrating to Three.js absent a measured blocker.
- Havok where justified for near-field collision/physics; static collision proxies should be simpler than rendered art.
- **Sculta** from supplied `sculta-main.zip`: Rust headless modeling tool. Its `AGENTS.md` documents Codex integration via MCP or CLI, GLB export and PNG preview. Treat claims as repository documentation until tested locally.
- glTF/GLB asset exchange; authored painted textures; optional compression and atlases after validation.

## Architecture boundaries
`src/core/` engine lifecycle, `src/world/` geospatial index and streaming, `src/assets/` manifest/cache/import, `src/render/` materials/lighting/LOD, `src/player/` movement/animation, `src/npc/` local simulation, `src/traffic/`, `src/gameplay/` interactions/quests, `src/ui/`, `src/debug/`, `tools/sculta/`, `tools/maps/`, `tests/`.

Define clear interfaces: `WorldCell`, `AssetDescriptor`, `CellLifecycle`, `SpawnDescriptor`, `PersistenceRecord`, `QualityProfile`. All cell loading must be cancellable/idempotent; unloading must dispose Babylon meshes/material instances/textures only when no other cell references them. Track ownership and shared resource refcounts.

## Sculta integration, not wishful automation
1. Inspect `sculta-main/AGENTS.md`, README, docs and actual installed commands before editing tool configuration.
2. Choose local binary or MCP based on availability and user approval; do not silently download untrusted executables.
3. Make a **shopfront proof of concept** with shutter, awning, pillars and entrance. Export `shopfront.glb` plus preview. Validate units, pivots, normals, UVs, material assignments, dimensions and import into Babylon.
4. Run geometry checks/lint and compare transfer size and visual quality to the procedural Babylon alternative.
5. Use Sculta for repeatable props, architecture and rigid character accessories. Do not infer automatic professional character skinning, facial animation or painted textures from its modeling/export features.
6. Store reproducible source scripts next to outputs. Cache generated assets; avoid regenerating unchanged geometry at every app startup.

## Build and quality gates
- A scene is not done merely because it compiles. Require in-browser screenshot, traversal recording and a documented comparison with the visual references.
- Test camera-relative walking, sprint, collisions, stairs, ramps, railings, enterable spaces, physics fallbacks, asset round trips, world-cell seams, NPC spawning and shader behavior.
- Budget shaders, dynamic shadows, transparency, reflections and texture sizes per device tier. Measure on real desktop and mobile browser profiles.
- Add an automated size report for initial chunks and first playable network waterfall; no unmeasured 'optimized' claims.

## Engine decision
Three.js and Babylon.js both render high-quality meshes. The previous failure was an **art pipeline/production sequencing problem**, not evidence of an engine graphics ceiling. Revisit engine choice only after a reproducible Babylon-specific limitation with measured impact.
