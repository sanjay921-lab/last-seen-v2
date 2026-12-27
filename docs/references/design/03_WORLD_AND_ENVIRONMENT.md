# Last Seen V2 — Chandigarh World and Environment

## Sources and geographic accuracy
Primary supplied source drawings: `Sector-8-Model.pdf`, `Sector-9-Model.pdf`, `Sector-10-Model.pdf`, `Sector-16-Model.pdf`, `Sector-17-Model.pdf`. These are **planning/layout drawings**, not a verified contemporary GIS survey. They establish roads, plots, public sites and sector relationships; they do not by themselves establish current shop occupants, current traffic, flooding frequency, or exact contemporary facades.

**Important:** Reconcile orientation, scale and junction continuity across all five PDFs before generating any production roads. Never fabricate missing coordinates. Digitize major road centerlines, plot polygons, parks, landmarks and inter-sector connectors into version-controlled structured data. Attach source page, confidence and any design deviation to each feature. Preserve sector adjacency even if game scale is compressed.

## Map-grounded sector anchors
- **Sector 8:** supplied plan labels housing groups, schools, dispensary, markets/shopping, taxi/rickshaw stands, parking and green spaces. Favor lived-in residential and neighborhood services.
- **Sector 9:** supplied plan labels Carmel Convent School, a park, shopping center, offices, housing and perimeter roads including Himalaya Marg and Jan Marg.
- **Sector 10:** supplied plan labels Hotel Mountview, DAV College, tennis stadium, School of Art, art gallery/museum, parks and residential blocks.
- **Sector 16:** supplied plan labels Zakir Hussain Rose Garden, Shanti Kunj/Leisure Valley, cricket stadium, hospital, school and housing. Use green-space and institutional transitions.
- **Sector 17:** supplied plan shows a commercial/pedestrian core with shop-cum-offices, central greens, parking, Town Hall, cinemas, public buildings, cycle routes and multiple carriageways. This is the strongest candidate for a recognizable investigation hub.

## Visual world contract
**Chandigarh-inspired, lived-in, imperfect and hand-painted**: orderly planned road hierarchy alongside chipped curbs, uneven sidewalks, repaired asphalt, potholes, utility cables, faded posters, wet patches, parked scooters, delivery riders, vendors, traffic lights, officers, and believable pedestrians. No uniformly pristine showroom city; equally, do not turn every block into an implausible slum.

Weather: dry morning, overcast monsoon, heavy rain, pooled water, dusk and night. Flooding/waterlogging is a **scenario-specific art/gameplay layer**, not a claim that every street floods. Reflections must be budgeted; prefer selective puddle meshes/materials over universal expensive planar reflections. There is no natural ocean in this five-sector brief: do not add one without explicit scope change.

## Environment systems
- Road hierarchy: fast/slow carriageways, cycle tracks, crossings, roundabouts, sidewalks, green verges and parking based on the plans.
- Architecture: Chandigarh modernist geometry, deep recesses, brise-soleil, balconies, shutters, varied shops, institutional facades and residential typologies. Use procedural modular kits plus authored landmark meshes; avoid repeating one facade everywhere.
- Vegetation: canopy clusters, trunks and understory with LOD/impostors; avoid per-leaf mesh explosion.
- NPC ecology: commuters, students, pedestrians, vendors, officers and people resting; schedule small local behaviors. Traffic rules can be broken occasionally by NPCs, but crossings and signal states must remain legible.
- Interactions: accessible storefronts/interiors selectively, investigable objects, readable signage, ambient audio, collision-consistent steps/ramps/railings.
- Sector 17 plaza/nighttime: a potential narrative anchor; do not lock story placement before gameplay design approval.

## Vertical slice before world expansion
Build **one connected 100–200 m street** (size adjustable after map digitization) with 2–3 differentiated facades, one enterable shop, an intersection, pedestrian crossing, trees, scooters, 3–5 NPCs, traffic light, wet/dry weather toggle, a puddle, pothole, signage and one investigation interaction. Make it visually convincing at walking speed, under daylight and night lighting, before sector-scale generation.

## Data deliverables
`world/sector-index.json`, digitized road/plot data, `world/cells/*.json`, asset registry, landmark registry, authored-vs-procedural flags, source-confidence annotations, and screenshots of map overlay validation. All coordinates must be labeled with coordinate system and units.
