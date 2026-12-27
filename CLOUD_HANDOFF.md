# Last Seen V2 cloud handoff

## Checkpoint

Private GitHub repository [sanjay921-lab/last-seen-v2](https://github.com/sanjay921-lab/last-seen-v2), default branch `main`. The initial commit is titled **Checkpoint Last Seen V2 after Milestone C**. Use `git rev-parse HEAD` to verify the checked-out revision against the migration record.

**Latest completed milestone is Phase 2, Milestone C.** The playable Babylon.js and TypeScript game includes Meher, the Noor Photo investigation, saved photos, GPS routing, movement and jumping, weather, and a short service lane demonstrating two-dimensional streaming. At the main junction, take the east arm to reach the lane. F3 shows current and retained cells. The [Milestone C report](PHASE_2_MILESTONE_C_REPORT.md) records the exact implementation, measured budgets, test cases and limitations.

The next feature milestone is D, Sector 17 expansion. Its geographic placement and scale remain open. Review the [Phase 2 plan](PHASE_2_IMPLEMENTATION_PLAN.md) and [candidate connections](docs/PHASE_2_SECTOR_17_TIE_INS.html) before proposing new roads. Approval to perform the migration covers repository setup and portability. Start Milestone D only with separate approval.

## Start from a phone

1. Open Codex in the ChatGPT mobile app and start a Cloud task in an available environment. Connect the same GitHub account if prompted. Allow access to this one private repository in the GitHub connection settings if it is missing from the picker.
2. Select the repository and `main`. If the mobile picker only shows an environment, ask Codex to check out the approved repository and branch there. A reusable environment can be configured from [Cloud settings on web or desktop](https://learn.chatgpt.com/docs/environments/cloud-environments).
3. Ask Codex to read this handoff, verify the checked-out SHA, install dependencies and run the core checks below. A sample first task is “Open `sanjay921-lab/last-seen-v2` on `main`, read `CLOUD_HANDOFF.md`, run the core checks and start a private game preview. Keep the Milestone C checkpoint intact.”
4. Reopen the same Cloud task on your phone to continue it. For new work, commit and push changes to a separate branch or use a pull request before ending a task. Work you have not pushed can remain specific to that task.

## Install, build and test

Use Node 22.12 or later within the Node 22 line. This project was tested with Node **22.23.5** and npm **10.9.9**. The lockfile fixes the dependency versions. With nvm, `nvm install` and `nvm use` read the Node 22 selection from `.nvmrc`.

```sh
npm ci --ignore-scripts
npm test
npm run build
```

These commands work from the repository root. Windows PowerShell can use `npm.cmd` in place of `npm`. Core test and build commands do not need a browser, Unity, Blender, Python, Poppler or Sculta. `dist/` is rebuilt locally or in Cloud. It is not part of the checkpoint.

For a local preview, run `npm run preview` and open [port 4173](http://127.0.0.1:4173/). For Cloud, select an available HTTP Preview port in the environment. If 3000 is available and configured, run the following after the build. Open the authenticated HTTP Preview from the Cloud task on your phone. The address in the phone's own loopback interface is unrelated to the Cloud machine.

```sh
HOST=0.0.0.0 PORT=3000 npm run preview
```

Keep the preview within the environment's authenticated access. `npm run dev` is the local Vite development command. The game needs WebGL 2.

### Optional verification and asset tools

- Windows desktop Chrome is the default for browser scripts. In Cloud, if Chromium is absent, run `npx --no-install playwright-core install --with-deps chromium` during environment setup, or install Chromium and its system dependencies through the environment configuration. Use `PLAYTEST_CHANNEL=chromium node tools/playtest.mjs` to use the Playwright-managed browser. The minimap and streaming stress scripts accept the same channel setting. Chromium emulation validates touch input and layout. Physical-phone performance needs separate testing.
- Regenerate Meher with `python3 tools/character/meher.py` from the repository root. The turnaround art and its generated GLB are checked in. The same command works with `python` on Windows.
- The shopfront GLB and its Sculta recipe are checked in. Re-exporting the shop is optional. The local tool archive is separate from the workspace. On Windows, pass its file path explicitly to `tools/prepare-local.ps1 -Sculta <archive-path>`. On Linux, extract the standalone `sculta-main/wasm/sculta.wasm` to `tmp/sculta.wasm`, then run `node tools/sculta/export.mjs`.
- Run `node tools/maps/audit.mjs` with Poppler's `pdftoppm` installed to regenerate the map overlays from the checked-in PDFs. An alternate PDF folder can be supplied as an argument.

## Project data and remaining issues

- `public/models/` holds both runtime GLBs. `public/iris.svg` and `public/world/` hold the HUD mark, cell manifests and shared lane recipe. Some textures are embedded in the GLBs, and the game draws other textures at runtime. The largest tracked asset is Meher's roughly 1.66 MB GLB. Ordinary Git is sufficient for this checkpoint.
- `world/` contains the draft sector index and feature traces. `docs/references/maps/` contains the five supplied CAD plot PDFs for Sectors 8, 9, 10, 16 and 17. `docs/references/design/` preserves the earlier supplied design brief. The Phase 2 reports describe what is actually implemented. Keep the repository private and confirm reference-art rights before redistribution.
- `node_modules/`, `dist/`, temporary conversions, browser traces and `captures/` stay out of Git. Historical report links to those captures refer to local evidence that can be regenerated. The raw older Blender character, its license-uncertain assets and its local GLB are outside the runtime and excluded.
- The measured Milestone C scheduler still exceeds the 2 ms CPU build budget at P95 on the tested desktop. Larger assets, longer sessions, current geographic accuracy and physical phone performance still need testing. Chrome's prior shader startup bug was fixed, with evidence in the [incident report](docs/PHASE_2_CHROME_STARTUP.md).
- Game saves and photos live in browser localStorage for the browser profile and preview origin. Git migrates development files. Existing player saves stay in their original browser. Returning to the same local preview URL and browser keeps that local state.

## Resume on Windows

In the existing project directory, first run `git status --short --branch`. Keep any uncommitted local work and fetch remote updates. If Cloud work was merged into `main` and your working tree is clean, run `git switch main` followed by `git pull --ff-only origin main`. If Cloud work remains on another branch, fetch and check out that branch when ready. Run `npm.cmd ci --ignore-scripts`, `npm.cmd test` and `npm.cmd run build` after switching to the intended revision. Use the launcher or `npm.cmd run preview` to open the game locally again.
