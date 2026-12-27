# Phase 2 · Chrome startup incident

## Reproduction and cause

The affected desktop Chrome profile hung on `http://127.0.0.1:5173/`, the local Vite development server. The installed Edge profile was on the same origin. Chrome reproduced the hang on both a normal reload and a hard reload. Isolated Chrome runs could reach gameplay before the fix, including with the network cache disabled. This was a reproducible failure in the affected profile rather than an all-Chrome failure.

Temporary diagnostics in the affected profile showed WebGL 2 creation, a running render loop, the restored arcade-clock objective, zero pending Babylon scene items, and unready meshes including the sky and trees. The compiler reported a vertex syntax error on `<`. The GLSL source had `<!DOCTYPE html>` immediately after the generated shader preamble. This was observed in the RGBD decode post-process path, alongside repeated fallback requests for `/src/Shaders/default.vertex.fx` and `default.fragment.fx`. A direct request to the same Vite server for `default.vertex.fx` returned HTTP 200 with `text/html` and the game document.

The immediate cause was unavailable shader entries at effect creation. Babylon fell back to fetching legacy shader files that do not exist in this project. Vite's history fallback answered with the HTML shell. Invalid GLSL prevented the scene readiness check from succeeding, so the splash stayed visible. No evidence showed a failed GLB request, pending startup import, absent WebGL context, or a CSS visibility failure. The workspace registers no service worker, and isolated profiles reported no service-worker controller. The reason the affected profile hit the missing registration path while isolated profiles worked was not independently established. A cache bypass did not resolve the affected run.

## Fix

`src/main.ts` explicitly imports and registers the stock Babylon WebGL standard-material vertex/fragment shaders, post-process vertex shader, and RGBD decode fragment shader before creating the engine or importing GLBs. The existing scene-readiness gate and WebGL features remain in use. The temporary shader dump was removed. Startup now records timing marks for engine creation, both initial asset paths, first render scheduling and readiness, and surfaces startup failures in the existing splash. A 30-second watchdog reports a persistent shader or startup-stage failure. It never bypasses readiness.

`tools/startup-check.mjs` compares Chrome and Edge with normal startup, warm reload, fresh contexts, a cache-disabled Chrome reload, and a restored stage-two save. It records console messages, request failures and pending requests, shader fallback requests, renderer, model delivery and timing. `tools/playtest.mjs` accepts an optional browser channel and report path for repeating the full case in Edge.

The affected Chrome tab, on its original origin and with its original save, subsequently entered the scene at the arcade-clock checkpoint. The existing scooter photo was visible in the notebook. The Edge desktop tab also reloaded through to the playable street. The owner confirmed that their test passed.

## Verification and timing

Times below are navigation start to the existing `interactive` mark, measured in isolated headless Chrome 159.0.8154.113 and Edge 159.0.4402.78. Each value represents a single run. The affected desktop Chrome run had no before-fix interactive timestamp. The isolated runs provide comparable timing samples, with normal run-to-run variation.

| Profile | Vite before → after | Production before → after |
| --- | ---: | ---: |
| Chrome cold | 3.742 → 3.625 s | 3.746 → 3.427 s |
| Chrome warm | 1.161 → 1.736 s | 1.713 → 1.724 s |
| Chrome cache disabled | 1.043 → 2.426 s | 1.746 → 1.485 s |
| Chrome fresh context | 1.542 → 2.360 s | 1.759 → 1.797 s |
| Chrome saved stage two | 0.860 → 1.683 s | 1.235 → 1.440 s |
| Edge cold | 3.596 → 3.485 s | 3.821 → 1.367 s |
| Edge warm | 1.127 → 1.820 s | 1.348 → 0.720 s |
| Edge fresh context | 1.423 → 2.437 s | 1.769 → 0.695 s |
| Edge saved stage two | 0.960 → 1.632 s | 1.430 → 0.594 s |

The original and repaired builds used the same respective server implementations. The production server was launched on a temporary loopback port for each batch. Both GLBs, movement, and saved-stage reload were checked. There is no change to the save format, street streaming algorithm, movement, or weather. Startup still requires a functioning WebGL 2 implementation. Other GPU/driver combinations and physical phones were outside this incident's verification.

Both post-fix matrices had no failed requests, pending HTTP requests when readiness was sampled, shader fallback requests, console warnings, or uncaught page errors. A separate negative test blocked `meher.glb` and confirmed that startup stopped with a useful error naming the asset. All 18 Node tests passed. The TypeScript and Vite build passed with its existing large-chunk warning. Explicit shader registration moved code into the entry chunk (373 kB to 405 kB gzip). The entire gzip estimate stayed about 2.24 MB.

The full Noor Photo investigation passed in both browsers, including both photos, saved-game reload, restart, and touch input. One short desktop movement sample in the Edge case run measured 48.6 ms P95. Treat that as an uncharacterized performance observation rather than a startup failure or a measured regression. No matching pre-fix Edge case sample was collected.

The post-fix 6.8 m/s sprint also passed across the three frontage regions and back, with 2,018,942 B cumulative transfer and no page errors. The two legs recorded 13.9 ms and 7.3 ms P95. [Streaming traversal report](../captures/traverse.json)

### Evidence

- [Vite before](../captures/startup-vite-before.json) and [Vite after](../captures/startup-vite-after.json)
- [Production before](../captures/startup-dist-before.json) and [production after](../captures/startup-dist-after.json)
- [Chrome investigation](../captures/startup-case-chrome.json) and [Edge investigation](../captures/startup-case-edge.json)
