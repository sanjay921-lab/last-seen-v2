# Last Seen V2 — Performance and Streaming Contract

## Non-negotiable product goal
A browser-first, third-person explorable stylized Chandigarh spanning a **proposed 5 km² playable footprint** across Sectors 8, 9, 10, 16 and 17. The 5 km² number is a planning target, **not** a measured area from the supplied plans. A 5 km × 5 km square would be 25 km² and is not the brief. Geographic coverage and scale must be reconciled with maps before committing to bounds.

## Transfer budgets (measured, not promised)
- **≤8 MB** cold initial network transfer, measured as compressed bytes from navigation through first interactive frame, including HTML, JS, CSS, shaders, essential assets and first loading UI. This is a target; report failures honestly.
- **≤20 MB cumulative** network transfer by first playable slice (including the initial 8 MB), under an explicitly recorded cache state.
- Desktop **60 FPS** target (~16.7 ms/frame); mobile **30 FPS** (~33.3 ms/frame) on named representative devices. Record P50/P95 frame times, CPU/GPU pressure where measurable, and memory.
- No automatic download of the entire 5-sector map at startup. Never equate world footprint with downloaded mesh size.

## Streaming architecture
1. Load only engine-critical modules, loading UI, minimal protagonist and first street assets.
2. Partition world into **configurable** cells (initial experiment: 64–128 m square; profile and tune). Use cell metadata with world bounds, asset manifest, priority, dependencies, and version/hash.
3. Maintain separate **downloaded / decoded / instantiated / visible / physics-active** states. A downloaded asset is not automatically rendered or collidable.
4. Near cells: high-detail visuals, interactables, collision and relevant NPCs. Mid cells: simplified facade/foliage, no unnecessary interiors. Far cells: skyline/impostors or low-detail proxies; unload beyond hysteresis radius.
5. Predict movement direction and preload adjoining cells before the player crosses a boundary. Use limited concurrent requests, cancellation or deprioritization, hysteresis and a bounded LRU asset cache.
6. Guarantee safe traversal when a cell is late: never let the player fall through unloaded geometry. Maintain a lightweight always-ready traversal/collision corridor or pause at a believable boundary until ready.
7. Shared materials, geometry instancing/thin instances where appropriate, texture atlases, GPU-compressed textures when supported, compressed geometry if net win. Verify decoder overhead and browser support.
8. Stream interiors only when entering or approaching entrances; preserve gameplay state separately from scene meshes.
9. Use visibility culling, mesh merging selectively, shadow casters budget, texture mipmaps, distance-based animation/NPC update rates. Avoid individual leaf meshes on every tree.
10. Keep service-worker/browser cache versioned; measure both cold and warm visits. Do not rely on a cache to meet cold-load budgets.

## Instrumentation and acceptance
- Provide a debug overlay: current cell, active cells, requested cells, bytes transferred, cached bytes, draw calls, triangles, meshes, textures, FPS and frame-time percentiles.
- Produce repeatable browser measurements: cold cache, throttled network, warm cache, fast traversal, return trip, mobile viewport, and long-session memory growth.
- Automated tests: cell state transitions, dependency resolution, duplicate requests, unloading, collision safety, and persistence across cell unload/reload.
- **Gate:** no expansion beyond the polished street until first-playable download, traversal stability, and visuals are measured and accepted. If targets fail, report exact numbers and prioritized reductions; do not silently lower fidelity.

## Scope exclusions
Do not implement full-world persistent simulation, multiplayer, or full traffic physics for every distant car. Simulate only near-field behavior; use deterministic or approximate distant state.
