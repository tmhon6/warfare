# Xiangyang and Luoyang

This standalone art study tests whether you can follow the same road from overhead to a gate and tell the cities apart with their names hidden. It has no campaign entry point, save access or game controls. Keep the live game unchanged pending owner review.

## Try it

From the repository root, run `python3 -m http.server 8000 --directory three-kingdoms` and open [the viewer](http://localhost:8000/city-art/). The bundled Three.js and the game's two painted sprite sheets are the only external files it loads.

1. Hold the phone upright. Pick **Region** and **Gate** in turn. Reverse halfway, then stop between them with the slider. Pinch or drag vertically to zoom. Drag horizontally to change the angle.
2. At the same distance, switch cities. **Hide** clears the controls. Tap the scene to restore them.
3. In Xiangyang follow the wooden bridge across the moat to a double roof with blue-green ridges. The town bends along the river. In Luoyang follow the paved avenue through the three-tiered entrance toward the northern palace. Warm walls and vermilion timber pick out the central axis.
4. Check both places with **FPS** on. Compare several full trips after warm-up in the OnePlus 13 browser. Rotate during a trip and check again. An emulated viewport only tests composition. A physical-device performance check is still due.

These are imagined, compressed plans for play. Luoyang uses the later palace arrangement described in [the campaign notes](../CITY-PLANS.md). Individual buildings, gate details and the river course are illustrative. This study has no year or owner variants.

## Integration notes for Claude

- `plans.js` defines `WARFARE.cityPlates.xiangyang` and `WARFARE.cityPlates.luoyang`. Local points are [east, south] in game metres. Y is up. The centre of the south gate passage stays at [0, 0]. Keep the same wall, road and landmark coordinates through all levels of detail. Use the named anchors for camera targets and interactions.
- `ink.js`, `land.js` and `pavilions.js` supply the materials, landscape and example building assembly. The shader uses display-space pigments, fixed light and painted contact shadows. It assumes a local origin and an unrotated district. Keep that local frame for texture coordinates and avoid applying a second output colour conversion. The trees and distant ink accents use the existing art in `dist/art/biomes.js` and `dist/art/landmarks.js`.
- For a single local scene, follow the load order in `index.html`. After both sheets decode, call `const art = W.cityStudy(THREE, W.cityPlates[id], W)` with `W = window.WARFARE`. Add `art.group` to the scene once. Call `art.update(distance)` with the camera distance to the focal point for haze. Read `art.anchors` for the gate, hall and watchtower. Call `art.dispose()` when leaving the district.
- The scene includes a sky and valley for inspection. A shared campaign world will need a shared sky, terrain edges matched to the map, ownership colours, period variants and distance-based simplification. Keep the production camera, engine and character work on their own branch. The controls and camera in `study.js` are for review only.
- `speed.js` adjusts moving resolution using repeated frame samples. Full still resolution returns at rest, subject to a 3.4 megapixel buffer cap across all devices. Screen width affects framing only. The meter shows the last moving average while idle. The viewer stops rendering when stationary.

## Checks

Run `node three-kingdoms/city-art/check.cjs`. It checks repeatable layouts, stable geometry through zoom, open gate passages, solid flanking piers, mesh indices, triangle budgets and resolution recovery. It uses a stub canvas for geometry tests. Inspect colour, alignment, frame rate and gesture behaviour separately in a browser.
