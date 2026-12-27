# Last Seen V2 — Main Character Specification

## Identity and role
**Meher** is the proposed female student-photographer protagonist, continuing the earlier narrative concept. Her exact age, appearance, costume and backstory details remain **design proposals** until approved. The player sees her in third person and must recognize her silhouette at walking-camera distance.

## Target art style
- Stylized **hand-painted low-poly 3D**, not voxel, cube-person, generic primitive mannequin or photoreal scan.
- Human anatomy readable from front, side and rear: tapered torso, coherent shoulders, articulated elbows/knees, correctly shaped hands/feet, distinct neck and jaw, expressive eyes and hair mass.
- Student attire suitable for Chandigarh: layered casual clothing, practical footwear, backpack or crossbody bag, camera/phone as context props. Weather variants (rain jacket, damp fabric) can be later milestones.
- Stylized face with readable expressions; controlled proportions, asymmetry and surface detail. No exaggerated doll-like proportions unless separately approved.
- Shared painted palette with environments; deliberate roughness, subtle baked color variation, limited outlines/stepped shadows where tested.

## Production pipeline
1. Make turnaround/reference: front, side, back, 3/4, facial closeups, color/material callouts and animation poses.
2. Build one high-quality **game-ready skinned GLB**. Sculta may generate rigid accessories, camera, backpack, and preliminary shapes; its built-in rigging/skin-weight workflow has **not been validated** from the supplied repository. Do not claim Sculta alone makes a polished animated human.
3. Use a permitted rigging/skinning tool or a licensed pre-rigged base if needed; maintain the no-Blender-install constraint. Identify and approve any additional tool before use.
4. Require correct UVs, normals, skeleton, skin weights, animation clips and export scale; test in Babylon.js with movement and camera.
5. Animation minimum: idle, walk, run, turn, start/stop, stair traversal, basic interaction; blend and foot placement without foot sliding. Add investigation/camera poses after core locomotion.
6. Keep capsule collision separate from visible mesh. Ensure stairs, balconies and doors remain collision-safe.

## Quality gates
- Show in-engine turnaround and 10-second movement capture under actual game lighting, not just a studio render.
- Compare to approved reference: silhouette, hands, face, clothing folds, material response and motion.
- Do not accept boxes/cylinders joined into a human as final art. Primitive placeholders are allowed only with explicit temporary labels.
- Capture triangle count, texture dimensions, compressed transfer bytes, skeleton/animation costs, mobile FPS and LOD plan; choose actual budgets after profiling.

## NPC variants
Create 8 distinct archetype targets: Meher; college peer; tech-savvy friend; shopkeeper; traffic officer; street vendor; resident/landlord; person experiencing homelessness. Vary age, silhouette, clothes and gait respectfully; avoid making poverty a visual gag or default criminal cue. Use shared animation rigs only when proportions and deformation remain credible.
