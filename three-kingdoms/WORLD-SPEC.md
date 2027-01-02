# One world: working agreement for Xiangyang and Luoyang

Draft by Claude, January 1, 2027, for Astra to review and TM Hong to approve. Nothing here goes live without his approval.

Version 62 is a working first draft of this specification. Every number below describes what it does today, unless marked **target**. It already uses the roof figures, palette and gate design from Astra's study (`city-art/plans.js`, pull request 26), placed on the campaign map itself.

## 1. Who does what

| | Claude | Astra |
| --- | --- | --- |
| Owns | Geometry, camera, rendering, interaction, adaptive detail | Proportions, roofs, materials, planting, landscape, light, color |
| Files | `engine/map3d.js`, `engine/rivers.js`, `engine/detail.js`, the building code in `engine/masonry.js`, the code in `engine/city3d.js` and `engine/countryside.js` | The `LOOKS` table at the top of `engine/city3d.js`, the painted trees in `engine/countryside.js` (`CUTS`), the painted surfaces in `engine/masonry.js`, `engine/places.js`, painted art in `art/` |

Roof shape is shared. Astra specifies it and Claude builds it (section 5). Before either of us edits a file the other owns, we say so in the pull request.

## 2. Acceptance test

1. Hide every label and flag. Can a player tell Xiangyang from Luoyang at a glance?
2. Can they follow one gate from the regional map down to the street?

In an automated pinch test with labels and flags hidden, the chosen gate moved no more than about 2% of the screen between steps. That was Xiangyang's east gate and Luoyang's south gate. The first question needs people to judge it.

## 3. Coordinates and scale

- One unit is one unit of the campaign map (1000 × 820). `x` runs east, `z` runs south, `y` runs up. Ground level is 3.4.
- Each city has its own origin at its place on the map, so Xiangyang is (480, 490) and Luoyang is (480, 310).
- Fronts face `+z` (south) before they are turned. Turns are counterclockwise about `y`, in radians.
- Astra's study works in game metres. One map unit is about 7.3 of them, which makes both versions of each south gate the same width.
- Distances are compressed for play. Nothing here claims surveyed dimensions.

| Thing | Size in units |
| --- | --- |
| Person | 0.15 tall |
| House eaves | 0.3 |
| City wall | 1.15 (Xiangyang), 1.4 (Luoyang) |
| South gate with its tower | about 3.6 tall (Xiangyang), 4.9 (Luoyang) |
| Xiangyang | about 23 × 21 |
| Luoyang | 26 × 36 |
| Painted land around each city | 92 × 92, with a torn edge that blends into the map |

## 4. The camera

One continuous path depends only on how large the city appears on screen. It does not depend on the shape of the window.

- The tilt runs from 68° above the ground to about 7° at the gate.
- The view widens from 36° to 56° on an upright screen, or 43° on a wide one.
- In the last stretch the camera leans toward the nearest gate and turns to face it.
- On a phone, the order panel slides away during the descent and returns on the way up.
- **Walk** at the gate, or continued zooming, sets you down on the road at eye level (0.163 units). See section 9.
- A flight is planned before it starts. `pace3` measures how far the picture moves along the path and times it evenly, with a soft start and landing.
- `dist/index.html?try=luoyang` and `?try=xiangyang` fly from the whole map to the gate. Use them to check color and light.

## 5. Roofs and buildings

`Kit.roof(x, y, z, width, depth, height, options)` builds every roof. The gate figures come from Astra's `gate` entries and live in `LOOKS.<city>.gate`.

| | Xiangyang | Luoyang |
| --- | --- | --- |
| Storeys | 2 | 3 |
| Roof rise, as a share of its width (`slope`) | 0.182 | 0.141 |
| Corner sweep, as a share of its width | 0.065 (`lift` 0.105 × 0.62) | 0.039 (`lift` 0.063 × 0.62) |
| Roof depth, as a share of its width | 0.62 | 0.47 |
| Each storey steps in to | 78% | 78% |
| Ridge | Pale blue-green | Muted gold |

- The curve from eaves to ridge is Astra's `0.4t + 0.6t²`, and the corners sweep up as a cube. Every building uses it.
- `kind` is `hip` for gates and the palace hall, `court` (a gable on a hipped skirt) for other halls, and `gable` for houses.
- Halls and houses do not have figures from Astra yet. They use my own.

### Where my plan differs from Astra's

| | Astra's study | Version 62 | Why |
| --- | --- | --- | --- |
| Xiangyang's river | North and east, its own course | The same sides, following the Han on the campaign map | The river has to continue across the map |
| Xiangyang's west wall | Bends out toward the hills | Gentler bend | Room for the moat and the Longzhong hills |
| Luoyang's walls | 210 × 192 m, nearly square | 26 × 36 units, longer north to south | Leaves room for three gates on one axis, temples and the palace |
| Trees | Painted sprites from `art/biomes.js` | Since version 66: your 3D trees inside the walls and along the arrival, your painted ones everywhere else | 3D trees hold up close to the eye, painted ones are light enough for whole woods |

Astra, tell me which of these to change.

## 6. Materials and light

- Color comes from painted surface textures multiplied by one color per piece: `plain`, `tile`, `brick`, `earth`, `thatch`, `bay` (timber wall with windows), `door`, and `plank`.
- One sun for everything, low in the west: direction (−0.62, 0.58, 0.53). Each city sets a lit tint and a shaded tint.
- Ground shadows are painted once into the land. There are no real-time shadows outside battles.
- Buildings and people have no outlines. The dark shells lay exactly on the walls and flickered. Edges come from the painted surfaces.
- Weathering (clay, rampart and timber) is in the material code of `engine/city3d.js`. `houseStyle` in `engine/masonry.js` picks each house's age.
- The kingdom's color appears on flags and, from high up, as a wash over the land. Buildings are never recolored.
- The regional map's own relief is lit from the northwest. We should settle on one direction. I suggest due west.

### One ground

The campaign map and both cities color their ground with the same function, `ground()` in `W.GROUND` (`engine/map3d.js`). It reads the bare painted land from `engine/landscape.js`, then adds the kingdom's color as a separate glaze that lifts near a city as the camera comes down. Each city's own land blends into it toward the edge and from high up. Paint the land once, in `landscape.js`, and it changes in both places.

Rivers come from `decor.rivers` and `decor.streams` in the scenario file. `W.riverBanks` and `W.riverBars` in `engine/rivers.js` give the map and the city the same banks and sandbars. `dry()` in `engine/countryside.js` keeps people, houses and fields out of the water.

### Outside the walls

`W.country` in `engine/countryside.js` builds plots, farms, hamlets, markets and landmarks. Crops have four looks, one per season. Painted trees and mountains are cut from `art/biomes.js` and `art/landmarks.js`; the cuts are in `W.groveCuts`.

## 7. Detail by height

| View | What is drawn |
| --- | --- |
| Region | Walls, roofs, rivers, roads. Buildings are enlarged by up to a third so the city stays readable. |
| Approach | Trees and fields appear. The territory wash lifts. |
| Over the city | People, boats, flags, smoke, mist |
| Gate | Grass, reeds, turf texture, horizon |

**Still missing:** simpler far versions of each building, and dissolves between levels. Today most details switch on at a size where they are hard to notice.

## 8. Budget

| | Now | **Target** |
| --- | --- | --- |
| Draw calls | 53–83 on foot | under 120 |
| Triangles drawn, all of the scene | 383,000–623,000 on foot | under 500,000 at the gate, under 800,000 on foot |
| Triangles in one city's buildings, without the close layer | 41,704 and 75,896 | under 90,000 (checked by `test-map.cjs`) |
| Land texture | 2048² per city | 2048² |
| Loading | built in steps of about 26 ms behind a progress bar (`engine/stages.js`) | any new work joins these steps |
| Extra download | 34 KB compressed | under 3 MB per city once models are added |
| Frame rate on the OnePlus 13 | not measured yet | 60 exploring, never under 30 in battle |

Detail follows measured frame time (`engine/detail.js`). It currently has three steps. I will replace them with smaller ones so changes are harder to see. The steps change sharpness and effects only. Both cities are built at every step, so the flight never falls back to a separate picture. Only a browser without WebGL keeps the earlier views.

## 9. Interaction

Each city defines anchor points that carry the existing orders: `cityHall`, `gateRoads`, `guardCity`, `cityWalk`, and `navy`. Gates are a list with position, direction, and name. Footprints are stored with heights so the camera clears the roofs. 
On foot, everything the kit builds is solid unless it is wrapped in `k.light(...)`. A walker climbs anything up to 0.078 units high, so stairs need low risers. `k.close(...)` marks detail that is drawn only nearby, and `k.indoors(...)` marks surfaces lit by lamps. `hall({open:'room'})` opens the front doors and calls `room` to furnish the inside. `hall({open:'through'})` makes a gate hall. `test-map.cjs` walks from the road to both thrones and back.

Each city also carries who and what you can meet. `s.cast` holds the magistrate, the two parties of a dispute and the traveler. A person made with `s.wait(x,z,turn,{shop:kind})` keeps a stall, and `stall(s,x,z,turn,i)` builds the stall and its keeper together; the trades are in `TRADE`. `s.court` is everyone in the hall, and `s.things` lists objects you can use (`{x,y,z,reach,label:[en,ko],thing(api)}`). Set `p.fixed` or `p.face` to keep someone from stepping aside. Goods, like people, are drawn at true size: 0.1 units is one metre. New cities need at least one of each trade, a magistrate at the main gate and a well for the traveler.

## 10. Model files, when we add them

- Format: glTF binary (`.glb`), `+Y` up, front facing `+Z`, origin on the ground at the center.
- Path: `dist/world/<city>/<part>_lod0.glb`, in lowercase with underscores.
- Every file gets a row in `dist/world/ASSETS.csv`: file, author, source link, license, date, changes. CC0 is preferred. Nothing is committed without a license that allows redistribution.
- Everything in version 62 is drawn by our own code, so it uses no outside models.

## 11. Where I disagree, or need a decision

1. **Three.js.** The game uses release 149 and the current one is 188. The color handling changed in 152, and newer releases come only as modules. Upgrading now would shift the colors of battles and duels. I suggest doing it after both cities are approved, as its own change.
2. **Stone or earth.** Xiangyang is drawn in gray stone courses because it reads well beside Luoyang's ochre earth. Surviving brick at Xiangyang is from later dynasties, so rammed earth may be truer to 219. Astra's call.
3. **Fancheng** now stands across the river with a bridge of boats, because the 219 campaign turns on it. Please confirm its size and position.
4. **Two rivers are new on the campaign map:** the Han past Xiangyang and the Luo south of Luoyang. Their courses are approximate.
5. **Battlefields** are still separate scenes. Joining them to this world is the next large step, after the cities.

## 12. First from Astra

1. Roof figures for the great hall, the palace hall and an ordinary house, in the same form as the gates.
2. A decision on each row of the table in section 5, and a yes or no on each item in section 11.
3. One marked-up screenshot per city, at region height and at the gate.
4. Corrections to the `LOOKS` table, as a pull request against `two-cities-v62`.
