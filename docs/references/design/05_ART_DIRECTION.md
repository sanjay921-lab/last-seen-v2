# Last Seen V2 — Art Direction and Visual Acceptance

## North star
A **playable hand-painted low-poly 3D Chandigarh** with believable humans, rich but economical surfaces, distinctive urban silhouettes, varied facades, and weathered public spaces. Not photorealistic, not voxel, not primitive blockouts disguised as finished art.

## Style rules
- Geometry: coherent custom silhouettes; chamfers, tapered edges, recessed windows, irregular wear, carefully shaped character anatomy. Flat planes are an aesthetic choice, not an excuse for unmodeled forms.
- Textures: painted albedo gradients, edge wear, restrained brush variation, selective decals, intentional roughness. Reuse texture atlases and trim sheets. Do not depend on normal maps to compensate for poor silhouettes.
- Lighting: warm sunlight with cool shadow fill, stable exposure and toned-down highlights; night lamps and shop glow; overcast low-contrast rainy mode. Avoid bleaching the protagonist white with overbright lights.
- Atmospheric effects: selective fog, wet asphalt, puddles, dust, rain streaks, light shafts where cheap; progressive quality tiers for mobile.
- Environment variety: street markets, tree-lined residential roads, educational/institutional frontage, commercial plaza, parks, rainwaterlogged intersections, construction and potholes, alleys, bus stops and night scenes.
- Character variety: student silhouettes, different ages/body shapes, wardrobe, accessories, expressive faces, readable movement; no copy-pasted mannequin crowd.

## Visual references
The earlier 16-environment/8-character concept board is a **mood board**, not authoritative game geometry. Source city layouts from PDFs and approve actual character/environment turnarounds separately. Do not assume generated collage labels are geographically correct.

## Minimum style validation pack
Produce an in-engine gallery showing: one finished female protagonist (front/side/back/motion); one shopfront; one residential facade; one tree; one scooter; one road section with curb/pothole/puddle; one NPC; one daytime and one night lighting comparison. Screenshots must be taken from the actual game engine, not substituted with offline concept art.

## Failure checks from V1
- Repetitive blocks, uniform pavements and empty streets: reject.
- Procedural head with basic hair shapes and stiff gait: reject as final.
- Too-bright lights washing out clothing/skin: reject.
- Beautiful static preview but poor motion, collisions or camera: reject.
- Excessive texture/draw-call costs that break first playable target: redesign, do not hide measurements.

## Approval gates
**A:** reference board and 3D turnarounds approved. **B:** one complete character and street assets pass in-engine visual review. **C:** 100–200 m slice is engaging while moving. **D:** measured transfer and FPS within agreed targets or documented exceptions. Only then expand the map.
